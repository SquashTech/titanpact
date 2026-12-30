// Run-tier state (docs/architecture.md "State shapes (three tiers)"). Combat
// state is built FROM this (buildCombatState.ts) and never writes back.

import type { InkLine, PassiveId, StatKey, StatusId, TypeId } from '../engine/content';
import type { EquipmentLoadout } from './equipment';
import { createEmptyLoadout } from './equipment';
import type { RunMap } from './map';
import { xpForLevel } from './growth';
import type { Gem } from './gems';

export const ROSTER_CAP = 6;

/** Heroes the reserve holds past the six seated (docs/ranks.md §2b). Full, a new hero's copies are Pages. */
export const RESERVE_CAP = 4;

/** Five chapters of three fights (docs/chapters.md), then the finale act. */
export const TOTAL_ACTS = 6;

/** Acts that break a seal — the ones with a Guardian, a location draw and a §1 map. */
export const SEAL_ACTS = 5;

/** The final battle, the one node of its map (docs/run-loop.md §4). */
export const FINALE_ACT = TOTAL_ACTS;

export interface RosterEntry {
  rosterId: string;
  /** The Inkmaster's Hands only (docs/the-last-page.md): the lines they write, one a chapter of the run. */
  inkLines?: readonly InkLine[];
  heroId: string;
  equipment: EquipmentLoadout;
  /** Starts as a copy of HeroDefinition.moveIds; grows via progression.ts. */
  unlockedMoveIds: string[];
  /** Learned and not carried: the rest of the known list (progression.ts knownMoveIds), swapped in from the Roster or the level-up report. */
  spareMoveIds: readonly string[];
  /** Spare moves the player has not looked at yet — the card's quiet mark. */
  newMoveIds: readonly string[];
  /**
   * Every move already offered to this hero — taught, declined, or taught and later swapped
   * away. levelUpMovePool filters these out: an offer is spent by being made, not by being taken.
   */
  offeredMoveIds: readonly string[];
  /**
   * Cumulative XP on the run's one curve (growth.ts xpForLevel). Level is DERIVED from it
   * (growth.ts levelOf), never stored beside it: two figures for one fact drift.
   */
  xp: number;
  /** The campaign's Evolution form worn now (data/forms.ts), a path id for its look; its typing and stats sit in the graft and evolutionStatGrants. */
  formId?: string;
  /** Evolution path ids chosen so far, in order. */
  chosenPathIds: string[];
  // The four stat-grant sources below are kept separate (not folded into one)
  // so a hero sheet can answer "where did this Speed come from".
  /** Permanent grants from chosen Evolution paths. */
  evolutionStatGrants: Partial<Record<StatKey, number>>;
  /** Passives granted by chosen Evolution paths. */
  evolutionPassiveGrants: readonly PassiveId[];
  /** Passives granted by map events. Duplicates stack. */
  bonusPassiveGrants: readonly PassiveId[];
  /** Permanent grants from map-node rewards and event stat shifts. */
  bonusStatGrants: Partial<Record<StatKey, number>>;
  /** The part of bonusStatGrants a `permanent` passive banked (Tyrant's Due), kept apart so a run-long cap can count it. */
  permanentPassiveGains?: Partial<Record<StatKey, number>>;
  /**
   * Magnitude-shape statuses the hero itself carries into every fight — the Ley Line's Elemental
   * Force (runProgress.ts grantLeyLine), summed with its gear's at build (statusGrants.ts). Kept
   * apart from the gear so the sheet can say which is which.
   */
  bonusStatusGrants: Record<StatusId, number>;
  /** Everything this hero's levels have rolled up (run/growth.ts). Automatic; never a decision. */
  growthStatGrants: Partial<Record<StatKey, number>>;
  /**
   * How many of this hero's schedule entries it has taken, in order (progression.ts
   * scheduleEntries). What is owed is DERIVED — the next entry, once the level has reached it.
   * A contract hero arrives with everything below its level taken; a Guild hire with none.
   */
  scheduleTaken: number;
  /**
   * Pips toward the Evolution (at MASTERY_EVOLUTION) and the signature (at MASTERY_CAP),
   * run/mastery.ts. Bought one Scroll each on the map, never in a fight; an enemy, a contract
   * hero and a hire read theirs off the act (masteryForAct).
   */
  mastery: number;
  /** Copies of this hero merged into it (run/copies.ts): three are its Evolution, six master its innate. */
  copies: number;
  /** What the bought spheres grant (run/moveTree.ts), derived from treeSpheres. */
  treeStatGrants?: Partial<Record<StatKey, number>>;
  /** What the hero's owned Palettes grant (campaignShop.ts), worked out from the campaign's `looks` and never saved. */
  paletteStatGrants?: Partial<Record<StatKey, number>>;
  /** What the campaign's Treasures grant (treasures.ts), worked out and never saved. */
  treasureStatGrants?: Partial<Record<StatKey, number>>;
  /** The tree's stat spheres bought, by node id. */
  treeSpheres?: string[];
  /** What the hero has spent of its element's pool (run/moveBoard.ts). */
  essenceSpent?: number;
  /** The campaign move tree finished: the innate is mastered (run/moveTree.ts). */
  innateMastered?: boolean;
  /** The Gems placed on this hero, in order (run/gems.ts) — each one also lit a pip. */
  gems: readonly Gem[];
  /** A rewire path has traded Attack and Intelligence — base, growth and grades (EvolutionPath.swapsOffense). */
  offenseSwapped: boolean;
  /** Current secondary-type grant from the latest type-graft path; a later graft overwrites. Innate primary never changes. */
  evolutionTypeGraft: TypeId | null;
  /**
   * The curse an event MARKED this hero with (data/curses.ts, Werewolf Bite —
   * docs/wild-innates-and-events.md §3.3). A mark alone changes nothing; see `curseTurned`.
   */
  curseId: string | null;
  /**
   * The Turn has landed (run/curse.ts): from here the hero IS the curse — its typing in both slots
   * (the one override of the innate primary), its base line, its innate and its art. Set on the beat
   * the curse's pip raises, or on the spot when the hero was already past it.
   */
  curseTurned: boolean;
  /** Fights without its innate, a Titanspawn's Mark among them: a lesson's fighters, so nothing fires that it has not taught. */
  innateQuiet?: true;
  /**
   * HP missing going into the next node (run/wounds.ts): a fight writes it, the act's end clears
   * it, and buildCombatState places the hero that far down.
   */
  wounds: number;
  /**
   * Knocked out and still down (run/wounds.ts, 2026-09-17): a fight that KO'd the hero wrote it,
   * and until a Rest, the Camp's Mend or the act's end clears it the hero is not
   * fielded. Its own flag rather than `wounds >= max`, so a max that rises mid-act (a growth
   * roll) cannot quietly stand a downed hero back up.
   */
  down: boolean;
}

/**
 * One Guardian's fall, recorded so the finale can field it again at the power it was
 * beaten at (docs/lore.md §6). Level and the act-scaling roll are the ONLY things that
 * ever differ from the authored champion (`enemyGen.ts appendFinalEnemy` sets exactly
 * those two), so snapshotting them is snapshotting the fight.
 */
export interface BrokenSeal {
  /** 1-indexed, and also the order the seals return in — Act 1's first, Act 5's last. */
  actNumber: number;
  locationId: string;
  /** The champion's id. The finale fields `unsealedIdFor` it. */
  championId: string;
  level: number;
  /** The champion's flat grants, if any, and what its level rolled — the power it was beaten at. */
  statGrants: Partial<Record<StatKey, number>>;
  growthStatGrants: Partial<Record<StatKey, number>>;
}

export interface RunState {
  /** The seated six: the heroes that fight (docs/seats-and-copies.md §2.4). */
  roster: RosterEntry[];
  /** Every other hero the run holds. Uncapped; it levels and learns with the seated, and never fights. */
  reserve: RosterEntry[];
  /** The items of seats left open, first filled first: a seat's items stay when its hero leaves (docs/seats-and-copies.md §3). */
  openSeats: EquipmentLoadout[];
  /** Owned relic ids — duplicates stack. */
  relics: string[];
  /** Heroes dismissed from the roster this run: the Recruit node never rolls them again (run/recruitNode.ts). */
  departedHeroIds?: readonly string[];
  /** Null for a RunState that never gets a map (enemyGen.ts throwaway rosters). */
  map: RunMap | null;
  /** Null = map generated but not yet entered. */
  currentNodeId: string | null;
  /** Current act only; advanceToNextAct clears it. */
  visitedNodeIds: string[];
  /** `fight` nodes entered this run (whole run, not per act) — drives the one-time 2v2 breather. */
  fightsStarted: number;
  /**
   * Encounters won this run, every node kind included. Display only (the run summary) — kept
   * apart from `fightsStarted`, which is a gameplay flag that deliberately counts less.
   */
  encountersWon: number;
  /** 1-indexed. */
  actNumber: number;
  /**
   * Where the run has been and where it stands, index 0 = Act 1 — a history, appended by the
   * act's location choice (run/locations.ts), never a plan. Empty on throwaway RunStates;
   * locationForAct falls back.
   */
  locationIds: readonly string[];
  /** Appended on each Guardian win, in act order — the Pact Seal's filled sockets and the finale's enemy side. */
  brokenSeals: readonly BrokenSeal[];
  /** The Cycle this run plays under (run/cycles.ts), 1-based. Chosen at run start, never changed. */
  cycle: number;
  /** The deck the run was sealed with (run/deck.ts), fixed for the run: its recruitable pool. Null on a run saved before decks, which reads the owned roster whole. */
  deck: readonly string[] | null;
  /** Last fight's MVP (run/mvp.ts) — the no-repeat rule reads it. Null before the first win. */
  lastMvpRosterId: string | null;
  /** Pages held (run/pages.ts): paid by fights, spent at the Shop. */
  pages: number;
}

export function createRunState(cycle = 1): RunState {
  return {
    roster: [],
    reserve: [],
    openSeats: [],
    relics: [],
    map: null,
    currentNodeId: null,
    visitedNodeIds: [],
    fightsStarted: 0,
    encountersWon: 0,
    actNumber: 1,
    locationIds: [],
    brokenSeals: [],
    cycle,
    deck: null,
    lastMvpRosterId: null,
    pages: 0,
  };
}

export function createRosterEntry(rosterId: string, heroId: string, startingMoveIds: readonly string[]): RosterEntry {
  return {
    rosterId,
    heroId,
    equipment: createEmptyLoadout(),
    unlockedMoveIds: [...startingMoveIds],
    spareMoveIds: [],
    newMoveIds: [],
    offeredMoveIds: [],
    xp: xpForLevel(1),
    chosenPathIds: [],
    evolutionStatGrants: {},
    evolutionPassiveGrants: [],
    bonusPassiveGrants: [],
    bonusStatGrants: {},
    bonusStatusGrants: {},
    growthStatGrants: {},
    scheduleTaken: 0,
    mastery: 0,
    copies: 1,
    gems: [],
    offenseSwapped: false,
    evolutionTypeGraft: null,
    curseId: null,
    curseTurned: false,
    wounds: 0,
    down: false,
  };
}

/** The seated and the reserve together — every hero the run holds. */
export function heldEntries(run: Pick<RunState, 'roster' | 'reserve'>): RosterEntry[] {
  return [...run.roster, ...run.reserve];
}

/** The fewest a side may seat — doubles leads two. */
export const MIN_SEATED = 2;

/** Into an open seat, taking the items that seat was left holding. */
function intoOpenSeat(run: RunState, entry: RosterEntry): RunState {
  const [held, ...rest] = run.openSeats ?? [];
  const seated = held ? { ...entry, equipment: [...held, ...entry.equipment] } : entry;
  return { ...run, roster: [...run.roster, seated], openSeats: rest };
}

/** No room for a hero not already held: six seated and the reserve at its cap. */
export function rosterFull(run: Pick<RunState, 'roster' | 'reserve'>): boolean {
  return run.roster.length >= ROSTER_CAP && run.reserve.length >= RESERVE_CAP;
}

/** A hero joins a seat while one is open, else the reserve. */
export function joinRun(run: RunState, entry: RosterEntry): RunState {
  if (heldEntries(run).some((r) => r.rosterId === entry.rosterId)) throw new Error(`rosterId ${entry.rosterId} already exists`);
  return run.roster.length < ROSTER_CAP ? intoOpenSeat(run, entry) : { ...run, reserve: [...run.reserve, { ...entry, equipment: [] }] };
}

/**
 * Seat a reserve hero: into an open seat, or in place of `seatedId`, who goes to the reserve in its
 * place. The seat's gear stays in the seat (docs/seats-and-copies.md §3).
 */
export function seatFromReserve(run: RunState, reserveId: string, seatedId?: string): RunState {
  const incoming = run.reserve.find((r) => r.rosterId === reserveId);
  if (!incoming) throw new Error(`${reserveId} is not in the reserve`);
  if (!seatedId) {
    if (run.roster.length >= ROSTER_CAP) throw new RosterFullError('Every seat is taken');
    return intoOpenSeat({ ...run, reserve: run.reserve.filter((r) => r.rosterId !== reserveId) }, incoming);
  }
  const outgoing = run.roster.find((r) => r.rosterId === seatedId);
  if (!outgoing) throw new Error(`${seatedId} is not seated`);
  const seated = { ...incoming, equipment: outgoing.equipment };
  const benched = { ...outgoing, equipment: [] };
  return {
    ...run,
    roster: run.roster.map((r) => (r.rosterId === seatedId ? seated : r)),
    reserve: run.reserve.map((r) => (r.rosterId === reserveId ? benched : r)),
  };
}

/** Send a seated hero to the reserve without a replacement; its seat's items stay with the seat. Never below MIN_SEATED. */
export function sendToReserve(run: RunState, rosterId: string): RunState {
  const entry = run.roster.find((r) => r.rosterId === rosterId);
  if (!entry) throw new Error(`${rosterId} is not seated`);
  if (run.roster.length <= MIN_SEATED) throw new Error(`At least ${MIN_SEATED} heroes stay seated`);
  const holds = entry.equipment.length > 0;
  const openSeats = holds ? [...(run.openSeats ?? []), entry.equipment] : (run.openSeats ?? []);
  return { ...run, roster: run.roster.filter((r) => r.rosterId !== rosterId), reserve: [...run.reserve, { ...entry, equipment: [] }], openSeats };
}

/** Two seated heroes trade seats; each seat keeps its items, so the heroes trade gear. */
export function swapSeats(run: RunState, aId: string, bId: string): RunState {
  const i = run.roster.findIndex((r) => r.rosterId === aId);
  const j = run.roster.findIndex((r) => r.rosterId === bId);
  if (i < 0 || j < 0) throw new Error(`${i < 0 ? aId : bId} is not seated`);
  if (i === j) return run;
  const roster = [...run.roster];
  roster[i] = { ...run.roster[j], equipment: run.roster[i].equipment };
  roster[j] = { ...run.roster[i], equipment: run.roster[j].equipment };
  return { ...run, roster };
}

/** A seated hero moves into an open seat, taking its items; the seat it left stays open with its own. */
export function moveToOpenSeat(run: RunState, rosterId: string, openIndex: number): RunState {
  const entry = run.roster.find((r) => r.rosterId === rosterId);
  if (!entry) throw new Error(`${rosterId} is not seated`);
  if (openIndex < 0 || openIndex >= ROSTER_CAP - run.roster.length) throw new Error(`No open seat ${openIndex}`);
  const openSeats = [...(run.openSeats ?? [])];
  while (openSeats.length <= openIndex) openSeats.push([]);
  const taken = openSeats[openIndex];
  openSeats[openIndex] = entry.equipment;
  return { ...run, roster: [...run.roster.filter((r) => r.rosterId !== rosterId), { ...entry, equipment: taken }], openSeats };
}

/** Dismissed for good. Only from the reserve, which holds no items. */
export function dismissFromReserve(run: RunState, reserveId: string): RunState {
  const entry = run.reserve.find((r) => r.rosterId === reserveId);
  if (!entry) throw new Error(`${reserveId} is not in the reserve`);
  return { ...run, reserve: run.reserve.filter((r) => r.rosterId !== reserveId), departedHeroIds: [...(run.departedHeroIds ?? []), entry.heroId] };
}

export class RosterFullError extends Error {}

/** Enforces only the cap; how a hero joins is the caller's. */
export function addRosterEntry(run: RunState, entry: RosterEntry): RunState {
  if (run.roster.length >= ROSTER_CAP) {
    throw new RosterFullError(`Roster is at the ${ROSTER_CAP}-hero cap — terminate a hero before adding another`);
  }
  if (run.roster.some((r) => r.rosterId === entry.rosterId)) {
    throw new Error(`rosterId ${entry.rosterId} already exists on the roster`);
  }
  return { ...run, roster: [...run.roster, entry] };
}

/** Equipment lives on the entry, so dropping it IS "strips equipment". */
export function terminateRosterEntry(run: RunState, rosterId: string): RunState {
  return { ...withDeparted(run, rosterId), roster: run.roster.filter((r) => r.rosterId !== rosterId) };
}

/**
 * Roster-full swap, preserving order and never transiently exceeding the cap.
 * Does NOT strip equipment — the caller (recruitment.ts) copies the outgoing
 * hero's gear onto `newEntry` first.
 */
export function replaceRosterEntry(run: RunState, terminatedRosterId: string, newEntry: RosterEntry): RunState {
  if (!run.roster.some((r) => r.rosterId === terminatedRosterId)) {
    throw new Error(`rosterId ${terminatedRosterId} not found on roster`);
  }
  if (newEntry.rosterId !== terminatedRosterId && run.roster.some((r) => r.rosterId === newEntry.rosterId)) {
    throw new Error(`rosterId ${newEntry.rosterId} already exists on the roster`);
  }
  return { ...withDeparted(run, terminatedRosterId), roster: run.roster.map((r) => (r.rosterId === terminatedRosterId ? newEntry : r)) };
}

function withDeparted(run: RunState, rosterId: string): RunState {
  const heroId = run.roster.find((r) => r.rosterId === rosterId)?.heroId;
  return heroId ? { ...run, departedHeroIds: [...(run.departedHeroIds ?? []), heroId] } : run;
}

/**
 * Rewrites roster ORDER (which seeds squad select and pickSquad); membership is
 * untouched. Tolerant of a partial/stale list: unknown ids are dropped, omitted
 * ids keep their relative position at the back, duplicates ignored after the first.
 */
export function reorderRoster(run: RunState, orderedRosterIds: readonly string[]): RunState {
  const byId = new Map(run.roster.map((r) => [r.rosterId, r]));
  const seen = new Set<string>();
  const front: RosterEntry[] = [];
  for (const id of orderedRosterIds) {
    if (seen.has(id)) continue;
    const entry = byId.get(id);
    if (!entry) continue;
    seen.add(id);
    front.push(entry);
  }
  return { ...run, roster: [...front, ...run.roster.filter((r) => !seen.has(r.rosterId))] };
}
