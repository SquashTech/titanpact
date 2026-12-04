// The run -> combat seam: a picked Squad per side becomes a CombatState.
// Equipment/Evolution/relic grants land as baselineStatModifiers (kept apart
// from statModifiers, which is reserved for in-combat deltas).

import type { HeroLookup, CombatState, Side, Combatant, CombatItem, StatModifiers } from '../engine/state';
import { createCombatant, getMaxHp, getMaxMana } from '../engine/state';
import { combatantIdFor, koRosterIdsOf, rosterIdOfCombatant } from './combatantIds';
import { standingMana, woundedHp } from './wounds';

export { koRosterIdsOf, rosterIdOfCombatant };
import { createRng } from '../engine/rng/seededRng';
import type { PassiveDefinition, PassiveId, StatusId } from '../engine/content';
import type { RosterEntry } from './state';
import type { Squad } from './squad';
import type { EquipmentDefinition } from './equipment';
import { entryPassiveCounts, entryStatModifiers } from './entryStats';
import { innatePassiveIdsFor } from './innate';
import { formIdFor, scheduleFor } from './progression';
import { levelOf } from './growth';
import { moves as moveCatalog } from '../data/moves';
import type { MoveTier } from '../engine/content';
import { turnedCurse } from './curse';
import { enduranceOf, refusalOf, sideImmunitiesOf, switchLockOf, toPassiveInstances, unbreakableOf } from './passives';
import { equipmentStatusGrants, mergeStatusGrants, toStatusInstances } from './statusGrants';

export interface SquadPlacement {
  side: Side;
  squad: Squad;
  /** The roster the squad's ids are drawn from — the AI's own fixture roster for the non-player side. */
  roster: readonly RosterEntry[];
  /** Team-wide relic stat grants, applied to every combatant on this side alongside its own equipment/Evolution grants. */
  teamStatModifiers?: StatModifiers;
  /** Team-wide passive grants (relics), as stack counts. */
  teamPassiveGrants?: Record<PassiveId, number>;
  /** Team-wide status-magnitude grants (relics — currently Elemental Force only). */
  teamStatusGrants?: Record<StatusId, number>;
}

// HP and Mana start where the act left them (run/wounds.ts).
// Both computed AFTER grants, so a +HP item raises the fight's starting resources.
function placeEntry(
  entry: RosterEntry,
  side: Side,
  heroes: HeroLookup,
  equipmentLookup: Record<string, EquipmentDefinition>,
  passiveDefs: Record<PassiveId, PassiveDefinition>,
  teamStatModifiers: StatModifiers,
  teamPassiveGrants: Record<PassiveId, number>,
  teamStatusGrants: Record<StatusId, number>
): Combatant {
  const hero = heroes[entry.heroId];
  // Both halves come from entryStats.ts, shared with the hero sheet — never recompute inline.
  const passiveCounts = entryPassiveCounts(entry, equipmentLookup, teamPassiveGrants, innatePassiveIdsFor(hero, entry));
  const passives = toPassiveInstances(passiveCounts);
  const baselineStatModifiers = entryStatModifiers(entry, equipmentLookup, passiveDefs, passiveCounts, teamStatModifiers);
  const baselineStatusMagnitudes = mergeStatusGrants(equipmentStatusGrants(entry.equipment, equipmentLookup), entry.bonusStatusGrants, teamStatusGrants);
  const statuses = toStatusInstances(baselineStatusMagnitudes);
  const grantedTypes = entry.evolutionTypeGraft ? [entry.evolutionTypeGraft] : [];
  const formPathId = formIdFor(entry);
  const withMods = {
    ...createCombatant(combatantIdFor(side, entry.rosterId), entry.heroId, side, 0, 0),
    baselineStatModifiers,
    grantedTypes,
    baselineStatusMagnitudes,
    passives,
    statuses,
    enduresLeft: enduranceOf(passiveCounts, passiveDefs),
    switchLocked: switchLockOf(passiveCounts, passiveDefs),
    ...(unbreakableOf(passiveCounts, passiveDefs) ? { unbreakable: true as const } : {}),
    ...(refusalOf(passiveCounts, passiveDefs, 'refusesStatDrops') ? { refusesStatDrops: refusalOf(passiveCounts, passiveDefs, 'refusesStatDrops') } : {}),
    ...(refusalOf(passiveCounts, passiveDefs, 'refusesAfflictions') ? { refusesAfflictions: refusalOf(passiveCounts, passiveDefs, 'refusesAfflictions') } : {}),
    ...(sideImmunitiesOf(passiveCounts, passiveDefs) ? { sideStatusImmunities: sideImmunitiesOf(passiveCounts, passiveDefs) } : {}),
    ...(entry.blessed ? { blessed: true } : {}),
    ...(entry.permanentPassiveGains ? { permanentStatPrior: entry.permanentPassiveGains } : {}),
    ...(turnedCurse(entry) ? { typeOverride: turnedCurse(entry)!.types } : {}),
    ...(entry.inkLines ? { inkLines: entry.inkLines } : {}),
    ...(formPathId ? { formPathId } : {}),
    ...quiverStamp(entry, hero),
    ...(holdsMixedKit(entry, hero) ? { mixedKit: true as const } : {}),
    ...(combatItemFor(entry, equipmentLookup) ? { item: combatItemFor(entry, equipmentLookup) } : {}),
  };
  return { ...withMods, currentHp: woundedHp(getMaxHp(hero, withMods), entry.wounds), currentMana: standingMana(getMaxMana(hero, withMods), entry) };
}

/** The seat's active item, with the uses it has left this act (docs/durability.md). */
export function combatItemFor(entry: RosterEntry, equipmentLookup: Record<string, EquipmentDefinition>): CombatItem | undefined {
  const held = entry.equipment.map((id) => equipmentLookup[id]).find((def) => def?.active);
  if (!held?.active) return undefined;
  return { ...held.active, itemId: held.id, usesLeft: Math.max(0, held.active.uses - (entry.itemUsesSpent ?? 0)) };
}

/** A kit holding both a physical and a magical attack (Either Hand). */
export function holdsMixedKit(entry: RosterEntry, hero: HeroLookup[string]): boolean {
  const kit = entry.unlockedMoveIds.length > 0 ? entry.unlockedMoveIds : hero.moveIds;
  const attacks = kit.map((id) => moveCatalog[id]).filter((m) => m?.kind === 'damage');
  return attacks.some((m) => m!.category === 'physical') && attacks.some((m) => m!.category === 'magical');
}

/**
 * A kit holding a locking metamorphic move (Quiver, docs/archers.md) carries the kit itself — so a cast
 * can tell a face from a held move — and the tiers the hero's level has opened, the bands its offers
 * read. Nothing is stamped for any other kit.
 */
export function quiverStamp(entry: RosterEntry, hero: HeroLookup[string]): { kitMoveIds?: readonly string[]; openTiers?: readonly MoveTier[] } {
  const kit = entry.unlockedMoveIds.length > 0 ? entry.unlockedMoveIds : hero.moveIds;
  if (!kit.some((id) => typeof moveCatalog[id]?.metamorphic === 'object')) return {};
  const schedule = scheduleFor(hero);
  const level = levelOf(entry);
  const openTiers: MoveTier[] = ['early'];
  if (level >= schedule.midLevel) openTiers.push('mid');
  if (level >= schedule.lateLevel) openTiers.push('late');
  return { kitMoveIds: [...kit], openTiers };
}

export function buildCombatState(
  seed: number,
  heroes: HeroLookup,
  equipmentLookup: Record<string, EquipmentDefinition>,
  placements: readonly SquadPlacement[],
  /** Omitted (most tests) = no passive-held stat contribution. Real fights pass the full data/passives.ts catalog. */
  passiveDefs: Record<PassiveId, PassiveDefinition> = {}
): CombatState {
  const combatants: CombatState['combatants'] = {};
  const active: CombatState['active'] = { A: [null, null], B: [null, null] };
  const bench: CombatState['bench'] = { A: [], B: [] };
  const reinforcements: NonNullable<CombatState['reinforcements']> = {};

  for (const { side, squad, roster, teamStatModifiers, teamPassiveGrants, teamStatusGrants } of placements) {
    active[side] = squad.activeIds.map((id) => (id ? combatantIdFor(side, id) : null)) as [string | null, string | null];
    const phaseOf = new Map<string, number>();
    (squad.reserves ?? []).forEach((phase, i) => phase.forEach((id) => phaseOf.set(id, i + 1)));
    const reserveIds = [...phaseOf.keys()];
    bench[side] = [...squad.benchIds, ...reserveIds].map((id) => combatantIdFor(side, id));
    const entriesById = new Map(roster.map((r) => [r.rosterId, r]));

    const downIds = new Set(squad.downIds ?? []);
    for (const rosterId of [...squad.activeIds, ...squad.benchIds, ...reserveIds, ...downIds]) {
      if (!rosterId) continue;
      const entry = entriesById.get(rosterId);
      if (!entry) throw new Error(`${rosterId} is not on the roster`);
      const combatant = placeEntry(
        entry,
        side,
        heroes,
        equipmentLookup,
        passiveDefs,
        teamStatModifiers ?? {},
        teamPassiveGrants ?? {},
        teamStatusGrants ?? {}
      );
      const reservePhase = phaseOf.get(rosterId);
      // A hero the act left down enters fallen, on no slot and no bench.
      if (downIds.has(rosterId)) combatants[combatant.combatantId] = { ...combatant, fainted: true, enteredDown: true, currentHp: 0 };
      else combatants[combatant.combatantId] = reservePhase !== undefined ? { ...combatant, reservePhase } : combatant;
    }
    if (squad.reinforcements?.length) {
      reinforcements[side] = squad.reinforcements.map((entry) =>
        placeEntry(entry, side, heroes, equipmentLookup, passiveDefs, teamStatModifiers ?? {}, teamPassiveGrants ?? {}, teamStatusGrants ?? {})
      );
    }
  }

  return {
    seed,
    rngState: createRng(seed),
    round: 1,
    active,
    bench,
    combatants,
    koCount: { A: 0, B: 0 },
    activeFieldEffect: null,
    ...(Object.keys(reinforcements).length > 0 ? { reinforcements } : {}),
  };
}
