// Map-node progression (docs/run-loop.md): moving across a RunMap and
// resolving what each node type grants. Pure RunState transforms.

import { patrons } from '../data/patrons';
import { PATRON_ROWS } from './map';
import { seatIndexFor, withSeatOffers } from './patrons';
import type { HeroDefinition, StatKey, StatusId } from '../engine/content';
import { SEAL_ACTS, type BrokenSeal, type RunState, type RosterEntry } from './state';
import { FINALE_LOCATION_ID } from '../data/locations';
import type { EncounterNodeKind } from './difficulty';
import type { EnchantmentId, EquipmentDefinition, EquipmentRarity } from './equipment';
import { actAllowsRarity, ENCHANTMENT_IDS, equipItem, equipmentIdFor, nextRarity, parseEquipmentId, seatCapForAct } from './equipment';
import { generateMap } from './map';
import { mergeStatMods } from './statMods';
import { mendRoster } from './wounds';
import { rosterIdOfCombatant } from './combatantIds';
import type { CombatState, Side } from '../engine/state';

export class RunProgressError extends Error {}

/** The start row if the map hasn't been entered yet, otherwise the current node's outgoing edges. */
export function reachableNodeIds(run: RunState): string[] {
  if (!run.map) return [];
  if (run.currentNodeId === null) return run.map.startNodeIds;
  return run.map.nodes[run.currentNodeId]?.nextIds ?? [];
}

/** Moves onto `nodeId` once it has been resolved (fight won, reward claimed, shop exited). */
export function advanceToNode(run: RunState, nodeId: string): RunState {
  if (!run.map) throw new RunProgressError('Run has no map');
  if (!run.map.nodes[nodeId]) throw new RunProgressError(`${nodeId} is not a node on this map`);
  if (!reachableNodeIds(run).includes(nodeId)) {
    throw new RunProgressError(`${nodeId} is not reachable from the current node`);
  }
  return withReachableSeatOffers({
    ...run,
    currentNodeId: nodeId,
    visitedNodeIds: run.visitedNodeIds.includes(nodeId) ? run.visitedNodeIds : [...run.visitedNodeIds, nodeId],
  });
}

/** A patron seat's two patrons are drawn the moment it comes into reach, off the Trust held then (run/patrons.ts). */
export function withReachableSeatOffers(run: RunState): RunState {
  if (!run.map) return run;
  let next = run;
  for (const id of reachableNodeIds(run)) {
    const node = run.map.nodes[id];
    if (node?.type !== 'patronSeat') continue;
    const seat = seatIndexFor(run.actNumber, node.row, PATRON_ROWS);
    if (seat !== null) next = withSeatOffers(next, seat, patrons);
  }
  return next;
}

/**
 * A Guardian's fall, snapshotted so the finale can field it again at the power it was
 * beaten at (docs/lore.md §6). Idempotent per act — a re-resolved boss node never
 * double-records.
 */
export function recordBrokenSeal(run: RunState, seal: BrokenSeal): RunState {
  if (run.brokenSeals.some((s) => s.actNumber === seal.actNumber)) return run;
  return { ...run, brokenSeals: [...run.brokenSeals, seal] };
}

/**
 * Fresh map for the next act, per-act position fields reset, the roster made whole — the one
 * free mend in a run (run/wounds.ts). Gold/relics/contracts untouched; callers own the
 * TOTAL_ACTS check.
 */
export function advanceToNextAct(run: RunState, seed: number): RunState {
  const actNumber = run.actNumber + 1;
  // The Threshold is where five broken seals lead, not a place to pick, so it seats itself;
  // a seal act seats nothing and opens on the location choice instead (run/locations.ts).
  const locationIds = actNumber > SEAL_ACTS && run.locationIds.length < actNumber ? [...run.locationIds, FINALE_LOCATION_ID] : run.locationIds;
  // The one place an item's meter empties (docs/active-items.md).
  const mended = mendRoster(run);
  const emptied = (entry: RosterEntry) => (entry.itemCharge ? { ...entry, itemCharge: 0 } : entry);
  return {
    ...mended,
    roster: mended.roster.map(emptied),
    reserve: mended.reserve.map(emptied),
    map: generateMap(seed, actNumber),
    currentNodeId: null,
    visitedNodeIds: [],
    actNumber,
    locationIds,
  };
}

/** Duplicates are allowed (grants stack); the reward screen is expected to offer only unowned relics. */
export function grantRelicReward(run: RunState, relicId: string): RunState {
  return { ...run, relics: [...run.relics, relicId] };
}


/**
 * What a `permanent` passive statDelta banked this fight (Combatant.permanentStatGains — Rex's
 * Tyrant's Due), written onto the roster's bonusStatGrants. Called where
 * wounds are recorded, on the same side, after a fight that was not replayed.
 */
export function recordPermanentStatGains(run: RunState, state: CombatState, side: Side): RunState {
  const gains = new Map<string, Partial<Record<StatKey, number>>>();
  for (const combatant of Object.values(state.combatants)) {
    if (combatant.side !== side || !combatant.permanentStatGains) continue;
    gains.set(rosterIdOfCombatant(combatant.combatantId), combatant.permanentStatGains);
  }
  if (gains.size === 0) return run;
  return {
    ...run,
    roster: run.roster.map((entry) => {
      const gain = gains.get(entry.rosterId);
      if (!gain) return entry;
      const bonusStatGrants = { ...entry.bonusStatGrants };
      const permanentPassiveGains = { ...entry.permanentPassiveGains };
      for (const [stat, amount] of Object.entries(gain)) {
        bonusStatGrants[stat as StatKey] = (bonusStatGrants[stat as StatKey] ?? 0) + (amount ?? 0);
        permanentPassiveGains[stat as StatKey] = (permanentPassiveGains[stat as StatKey] ?? 0) + (amount ?? 0);
      }
      return { ...entry, bonusStatGrants, permanentPassiveGains };
    }),
  };
}

// --- Seats (docs/seats-and-copies.md §3) ---

/** What placing an item in a hero's seat would do — what the seat screen's card reads. */
export type ItemReceipt = { kind: 'take' } | { kind: 'none'; reason: 'full' };

/** A seat takes an item while it is under the act's cap; it never replaces one. */
export function itemReceiptFor(run: RunState, entry: RosterEntry): ItemReceipt {
  return entry.equipment.length < seatCapForAct(run.actNumber) ? { kind: 'take' } : { kind: 'none', reason: 'full' };
}

/** Whether any seated hero's seat has room; when none, the item is left (leaveItem) and no screen is raised. */
export function anyoneCanReceive(run: RunState): boolean {
  return run.roster.some((entry) => itemReceiptFor(run, entry).kind === 'take');
}

/** The item goes into `rosterId`'s seat. Throws on a full seat or a hero not seated. */
export function seatItem(run: RunState, rosterId: string, itemId: string, equipmentLookup: Record<string, EquipmentDefinition>): RunState {
  const entry = run.roster.find((r) => r.rosterId === rosterId);
  if (!entry) throw new RunProgressError(`${rosterId} is not seated`);
  if (!equipmentLookup[itemId]) throw new RunProgressError(`Unknown equipment ${itemId}`);
  if (itemReceiptFor(run, entry).kind !== 'take') throw new RunProgressError(`${rosterId}'s seat is full`);
  return { ...run, roster: run.roster.map((r) => (r.rosterId === rosterId ? { ...r, equipment: equipItem(r.equipment, itemId) } : r)) };
}

/** The who-screen's one decline: the item is left behind for nothing. */
export function leaveItem(run: RunState, itemId: string, equipmentLookup: Record<string, EquipmentDefinition>): RunState {
  if (!equipmentLookup[itemId]) throw new RunProgressError(`Unknown equipment ${itemId}`);
  return run;
}

// --- The Forge and merging (docs/equipment.md §5) ---

/** Where an item the player owns is sitting: on a hero, in a socket. The Forge works on it in place. */
export type ItemRef = { rosterId: string; index: number };

function readItemRef(run: RunState, ref: ItemRef): string {
  const entry = run.roster.find((r) => r.rosterId === ref.rosterId);
  if (!entry) throw new RunProgressError(`${ref.rosterId} is not on the roster`);
  const itemId = entry.equipment[ref.index];
  if (!itemId) throw new RunProgressError(`${ref.rosterId} has nothing in item slot ${ref.index}`);
  return itemId;
}

/** Swaps one item for another in place. Never changes how many items exist, so no capacity check is owed. */
function writeItemRef(run: RunState, ref: ItemRef, itemId: string): RunState {
  return {
    ...run,
    roster: run.roster.map((r) =>
      r.rosterId === ref.rosterId ? { ...r, equipment: r.equipment.map((held, i) => (i === ref.index ? itemId : held)) } : r
    ),
  };
}

/** The tier one owned item can be lifted to here, or null: a Unique has no ladder, nothing stands above Mythic, and the act's window caps the target. */
export function liftTarget(
  run: RunState,
  itemId: string,
  equipmentLookup: Record<string, EquipmentDefinition>
): { targetId: string; targetRarity: EquipmentRarity } | null {
  const item = equipmentLookup[itemId];
  if (!item || item.familyId === undefined) return null;
  const target = nextRarity(item.rarity);
  if (target === null || !actAllowsRarity(run.actNumber, target)) return null;
  return { targetId: equipmentIdFor(item.familyId, target, item.enchantId), targetRarity: target };
}

/**
 * The Forge node (docs/run-loop.md "The Forge and the Ley Line"; 2026-09-24, per user direction:
 * "Upgrade and Enchant an item"): one worn piece, free, lifted a tier AND bound to the element the
 * player picks, in one piece of work. The lift reads `liftTarget`, and a piece that cannot be
 * lifted is still bound, so the node is only dead for a roster that wears nothing.
 * Returns the piece it would make, or null when the work would change nothing.
 */
export function forgeTarget(
  run: RunState,
  itemId: string,
  enchantId: EnchantmentId,
  equipmentLookup: Record<string, EquipmentDefinition>
): string | null {
  if (!equipmentLookup[itemId]) return null;
  const parsed = parseEquipmentId(itemId);
  const quote = liftTarget(run, itemId, equipmentLookup);
  const targetId = equipmentIdFor(parsed.base, quote ? quote.targetRarity : parsed.rarity, enchantId);
  if (targetId === itemId || !equipmentLookup[targetId]) return null;
  return targetId;
}

/** True when the Forge has some work to do on this piece — a lift, or at least one element to bind. */
export function forgeable(run: RunState, itemId: string, equipmentLookup: Record<string, EquipmentDefinition>): boolean {
  return ENCHANTMENT_IDS.some((enchantId) => forgeTarget(run, itemId, enchantId, equipmentLookup) !== null);
}

/** The Forge's work: the lift (where there is one) and the binding, free, once. */
export function forgeItem(
  run: RunState,
  ref: ItemRef,
  enchantId: EnchantmentId,
  equipmentLookup: Record<string, EquipmentDefinition>
): RunState {
  const itemId = readItemRef(run, ref);
  const targetId = forgeTarget(run, itemId, enchantId, equipmentLookup);
  if (!targetId) throw new RunProgressError(`${itemId} cannot be forged with ${enchantId}`);
  return writeItemRef(run, ref, targetId);
}
