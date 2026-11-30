// The movepool and the Evolution tree — mechanism only; pool/path content is in
// src/data/progression.ts. Spec: docs/xp-overhaul.md §4, docs/leveling-and-ranks.md.
//
// Levels themselves are NOT here: they are automatic and roster-wide (run/growth.ts). What lives
// here is what a level PAYS: the per-hero schedule that says which levels roll a move offer and
// which band they roll from. The Evolution is not a level's to pay — it sits behind Mastery pips
// (run/mastery.ts, docs/mastery.md) — but the tree and the choice live here.

import type { HeroDefinition, LevelSchedule, MoveDefinition, MoveTier, PassiveId, StatKey, TypeId } from '../engine/content';
import type { HeroLookup } from '../engine/state';
import { BASE_ITEM_SLOTS } from './equipment';
import { COPIES_FOR_EVOLUTION } from './mastery';
import { turnedCurse } from './curse';
import type { RosterEntry, RunState } from './state';
import { mergeStatMods } from './statMods';
import { levelOf } from './growth';
import { moves as moveCatalog } from '../data/moves';
import { rewiredSignatureId } from '../data/signatures';

/** Past the cap, growth is substitution, never expansion. */
export const MOVE_CAP = 4;

// --- The schedule: what a level pays (docs/xp-overhaul.md §4) ---
//
// One model for everybody. A roster hero, an enemy, a contract hero and a Guild hire all read the
// same per-hero schedule off the same number, their level: which levels roll a move offer and
// which band the offer rolls from. Nothing is held and nothing is spent, so there is no purse, no
// price and no gate to sit behind a spend — the ceiling sits behind the level, and the level is
// paid by what the roster won.
//
// Keep the roll, lose the currency: a level on `offerLevels` rolls ONE move from the band that
// level has opened, take it or decline, burned either way (the Scroll rung minus the Scroll). The
// schedule says WHEN, the band says FROM WHAT, the roll says WHICH — Charmander learns Ember at
// 12 every game, and in a roguelike that makes every Cinder the same Cinder.

/**
 * The default an unauthored definition reads — the Titanspawn: Mid at 10,
 * Late at 21, and a hero's shape of five offers (two Early, two Mid from the opening, one Late).
 * It was an offer every three levels, nine a run, which was too many prompts on
 * the roster (2026-09-30, per user direction). Every hero authors its own (src/data/heroes.ts).
 */
export const DEFAULT_SCHEDULE: LevelSchedule = {
  offerLevels: [4, 7, 10, 16, 22],
  midLevel: 10,
  lateLevel: 21,
};

export function scheduleFor(hero: HeroDefinition | undefined): LevelSchedule {
  return hero?.schedule ?? DEFAULT_SCHEDULE;
}

/** What a schedule level pays: an offer, rolled from the open band. The one kind there is. */
export type ScheduleEntryKind = 'offer';

export interface ScheduleEntry {
  level: number;
  kind: ScheduleEntryKind;
}

/**
 * The schedule as the ordered list of things it pays. A hero walks it one entry at a time
 * (`RosterEntry.scheduleTaken`), which is what lets a raw hire arrive with its levels UN-crossed:
 * the entries below its level are still owed, and it takes one per level-up until it has caught
 * up.
 */
export function scheduleEntries(schedule: LevelSchedule): ScheduleEntry[] {
  return [...new Set(schedule.offerLevels)].sort((a, b) => a - b).map((level) => ({ level, kind: 'offer' }));
}

/** Rank at which each move tier becomes offerable. Maps 1:1 onto the authored 6 Early / 6 Mid / 4 Late. */
export const MOVE_TIER_RANK: Record<MoveTier, number> = {
  early: 1,
  mid: 2,
  late: 3,
};

export const MAX_BAND_RANK = MOVE_TIER_RANK.late;

/** The band a level has opened, as the rank the tier gate reads: 1 below midLevel, 2 below lateLevel, 3 past it. */
export function bandRank(schedule: LevelSchedule, level: number): number {
  if (level >= schedule.lateLevel) return MOVE_TIER_RANK.late;
  if (level >= schedule.midLevel) return MOVE_TIER_RANK.mid;
  return MOVE_TIER_RANK.early;
}

export function entryBandRank(hero: HeroDefinition | undefined, entry: RosterEntry): number {
  return bandRank(scheduleFor(hero), levelOf(entry));
}

/**
 * Rank at which a tier stops being offerable. **Each band offers its own tier and nothing else**
 * (2026-09-13, XP Overhaul phase 6): Early EXPIRES the moment Mid opens, and Mid the moment Late
 * does. A hero past midLevel handed a starter-tier move is the schedule paying out backwards, and
 * a Late-band offer rolled from Mid+Late was Late only ~40% of the time — with 4 Late a slate
 * against 6 Mid, the band that exists to teach the expensive half of the catalog mostly did not.
 * Mid used to accumulate because the Late slates were too thin to carry an open-ended band;
 * under a schedule the Late band makes two offers a hero, and four moves carry two.
 */
export const MOVE_TIER_RANK_EXPIRY: Record<MoveTier, number> = {
  early: MOVE_TIER_RANK.mid,
  mid: MOVE_TIER_RANK.late,
  late: Infinity,
};

/** Whether `rank` has REACHED a tier at all. A move with no authored `tier` is ungated — Ancient has no slate yet. */
export function isMoveTierReached(move: MoveDefinition | undefined, rank: number): boolean {
  return rank >= MOVE_TIER_RANK[move?.tier ?? 'early'];
}

/**
 * Reached AND not expired — the gate on the base pool. A graft's line is gated on
 * isMoveTierReached instead: an Evolution can land on a hero already past lateLevel, and applying
 * the expiry to it would make the Mid half of the line unreachable the day it opened.
 */
export function isMoveTierOfferable(move: MoveDefinition | undefined, rank: number): boolean {
  const tier = move?.tier;
  if (!tier) return true;
  return isMoveTierReached(move, rank) && rank < MOVE_TIER_RANK_EXPIRY[tier];
}

/**
 * Floor on a hero's move pool, by band: each band offers its own tier, so what a band has to
 * survive is exactly the offers the schedule makes from it — Early is every offer below midLevel,
 * Mid every offer from midLevel to below lateLevel, Late every offer from lateLevel. Nothing adds
 * an offer, so the schedule bounds the drain exactly. In practice every pool is authored well
 * past these (6 Early / 6 Mid / 4 Late against 2 / 2 / 2). Enforced by test/moveTiers.test.ts.
 */
export interface MovePoolFloor {
  /** Below midLevel. */
  early: number;
  /** From midLevel, where Mid has opened and Early has expired. */
  mid: number;
  /** From lateLevel, where Late has opened and Mid has expired. */
  late: number;
}

export function movePoolFloor(schedule: LevelSchedule = DEFAULT_SCHEDULE): MovePoolFloor {
  const offers = scheduleEntries(schedule);
  return {
    early: offers.filter((e) => e.level < schedule.midLevel).length,
    mid: offers.filter((e) => e.level >= schedule.midLevel && e.level < schedule.lateLevel).length,
    late: offers.filter((e) => e.level >= schedule.lateLevel).length,
  };
}

/** Exactly two of a graft, one granted move and one passive; never a stat line (docs/evolution-simplification.md). */
export interface EvolutionPath {
  id: string;
  heroId: string;
  name: string;
  /** Granted outright the moment the path is chosen, up to MOVE_CAP — see applyEvolutionMoves for the overflow. */
  unlocksMoveIds: string[];
  /** Join the hero's level-up pool (still tier-gated) rather than being granted. Derived, never authored: data/progression.ts evolutionLine. */
  learnableMoveIds?: readonly string[];
  /** The secondary type. A graft owns the slot: a mono hero gains a type, a dual one trades the one it was born with. */
  typeGraft?: TypeId;
  grantsPassiveIds?: readonly PassiveId[];
  /**
   * The rewire: Attack and Intelligence trade places — base and growth as a derived grant
   * (`offenseSwapDelta`), and the two grades for every later level. Gear is the player's and is
   * not traded. docs/evolution-simplification.md §4.
   */
  swapsOffense?: boolean;
}

/** What a rewire moves: the difference between the hero's own Intelligence and Attack, base and growth and any earlier Evolution. Derived, so it lands unrounded. */
export function offenseSwapDelta(hero: HeroDefinition, entry: RosterEntry): Partial<Record<StatKey, number>> {
  const own = (stat: 'attack' | 'intelligence') =>
    hero.baseStats[stat] + (entry.growthStatGrants[stat] ?? 0) + (entry.evolutionStatGrants[stat] ?? 0);
  const diff = own('intelligence') - own('attack');
  return diff === 0 ? {} : { attack: diff, intelligence: -diff };
}

export interface EvolutionNode {
  /** Exactly three. Opens at COPIES_FOR_EVOLUTION copies, the same for every hero. */
  paths: EvolutionPath[];
}

export interface ProgressionTable {
  /** heroId -> moves offerable on level-up beyond the starting kit. */
  moveTiers: Record<string, string[]>;
  /** heroId -> ordered Evolution nodes (currently one per hero). */
  evolutions: Record<string, EvolutionNode[]>;
}

/**
 * A path's granted moves fill open slots in order; the rest are refused by MOVE_CAP and
 * returned as `overflow` for the caller to offer as a replace-or-decline, exactly like a
 * level-up move offered to a hero already at the cap. By the Evolution level a hero is
 * normally at the cap, so the overflow branch is the usual one, not the edge case.
 */
export function applyEvolutionMoves(
  unlockedMoveIds: readonly string[],
  unlocksMoveIds: readonly string[]
): { unlockedMoveIds: string[]; overflow: string[] } {
  const kept = [...unlockedMoveIds];
  const overflow: string[] = [];
  for (const id of unlocksMoveIds) {
    if (kept.includes(id)) continue;
    if (kept.length >= MOVE_CAP) overflow.push(id);
    else kept.push(id);
  }
  return { unlockedMoveIds: kept, overflow };
}

export class ProgressionError extends Error {}

// Seated or in the reserve: a hero's moves are its own wherever it sits.
function requireEntry(run: RunState, rosterId: string): RosterEntry {
  const entry = run.roster.find((r) => r.rosterId === rosterId) ?? run.reserve.find((r) => r.rosterId === rosterId);
  if (!entry) throw new ProgressionError(`${rosterId} is not on the roster`);
  return entry;
}

function replaceEntry(run: RunState, rosterId: string, next: RosterEntry): RunState {
  const swap = (list: RosterEntry[]) => list.map((r) => (r.rosterId === rosterId ? next : r));
  return { ...run, roster: swap(run.roster), reserve: swap(run.reserve) };
}

function withOffers(entry: RosterEntry, moveIds: readonly string[]): readonly string[] {
  return [...new Set([...entry.offeredMoveIds, ...moveIds])];
}

/** Starting kit plus everything the table can ever offer, deduped and NOT tier-gated — Quick Battle's random-loadout surface. */
export function fullMovepool(table: ProgressionTable, hero: HeroDefinition): string[] {
  return [...new Set([...hero.moveIds, ...(table.moveTiers[hero.id] ?? [])])];
}

/**
 * Table pool plus chosen paths' learnableMoveIds, minus unlocked, minus already offered, minus
 * tiers above the band the hero's LEVEL has opened. Pass the post-level entry: the level that
 * reaches midLevel is the one whose offer rolls from Mid.
 */
export function levelMovePool(
  table: ProgressionTable,
  moves: Record<string, MoveDefinition>,
  hero: HeroDefinition | undefined,
  entry: RosterEntry
): string[] {
  const rank = entryBandRank(hero, entry);
  const grafted = new Set(chosenEvolutionPaths(table, entry).flatMap((path) => path.learnableMoveIds ?? []));
  const pool = [...new Set([...(table.moveTiers[entry.heroId] ?? []), ...grafted])];
  const open = pool.filter(
    (id) =>
      !entry.unlockedMoveIds.includes(id) &&
      !entry.offeredMoveIds.includes(id) &&
      (grafted.has(id) ? isMoveTierReached(moves[id], rank) : isMoveTierOfferable(moves[id], rank))
  );
  const schedule = scheduleFor(hero);
  const owedLevel = scheduleEntries(schedule)[entry.scheduleTaken]?.level;
  const fixed = owedLevel !== undefined ? schedule.guaranteedOffers?.[owedLevel] : undefined;
  return fixed && open.includes(fixed) ? [fixed] : open;
}

/**
 * The schedule entry this hero is owed right now — the next one it has not taken, once its level
 * has reached it — or null. One entry a level-up: a hero at par crosses at most one (offers sit
 * three levels apart and par moves one or two a fight), and a raw hire with several owed works
 * them off one fight at a time, which is what its runway is.
 */
export function pendingScheduleEntry(hero: HeroDefinition | undefined, entry: RosterEntry): ScheduleEntry | null {
  const next = scheduleEntries(scheduleFor(hero))[entry.scheduleTaken];
  return next && next.level <= levelOf(entry) ? next : null;
}

/** How many entries a hero arriving at `level` with everything already taken has behind it — a contract hero, an enemy. */
export function scheduleEntriesBelow(hero: HeroDefinition | undefined, level: number): number {
  return scheduleEntries(scheduleFor(hero)).filter((e) => e.level <= level).length;
}

/** The entry is taken — whatever it paid. Declining an offer takes it exactly as learning does. */
export function takeScheduleEntry(run: RunState, rosterId: string): RunState {
  const entry = requireEntry(run, rosterId);
  return replaceEntry(run, rosterId, { ...entry, scheduleTaken: entry.scheduleTaken + 1 });
}

/**
 * Whether anything on the schedule is still ahead of this hero: an offer it has not reached, or
 * one it has reached and not taken. False only past the last entry — the hero is finished
 * learning from levels, and only the Tutor can teach it more.
 */
export function scheduleRemaining(hero: HeroDefinition | undefined, entry: RosterEntry): boolean {
  return entry.scheduleTaken < scheduleEntries(scheduleFor(hero)).length;
}

// --- The signature: a level's guaranteed learn (docs/mastery.md §5) ---
//
// Every hero has ONE authored move nobody else can learn (data/signatures.ts), and since
// 2026-09-24 (per user direction) it arrives on the level-up report at the hero's own
// `schedule.signatureLevel` — guaranteed, never rolled, in no band — where it used to sit behind
// the tenth Mastery pip and most heroes never saw it. The level is set by how hard the move hits:
// the lighter signatures teach at 14-16 (Act 2's Guardian into Act 3), the standard ones at 18-20
// (late Act 3), the heaviest at 22-24 (Act 4). Moved a level later on 2026-09-25, per user direction. It is not a schedule ENTRY — `scheduleTaken` never
// counts it — but a move offer spent by being made (`offeredMoveIds`), so a hero that declines it
// at MOVE_CAP has declined it for the run, as with any offer.

/** The level this hero's signature teaches at, or null for a hero with none (a Titanspawn). */
export function signatureLevelFor(hero: HeroDefinition | undefined): number | null {
  if (!hero?.signatureMoveId) return null;
  return scheduleFor(hero).signatureLevel ?? null;
}

/**
 * The signature this hero is owed: its authored move, once its level has reached
 * `signatureLevel` and the offer has not yet been made. Below MOVE_CAP it simply lands; at it,
 * replace-or-decline. `level` defaults to the entry's own — a generated hero passes the level it
 * is being built to.
 */
export function pendingSignature(hero: HeroDefinition | undefined, entry: RosterEntry, level: number = levelOf(entry)): string | null {
  const at = signatureLevelFor(hero);
  const moveId = signatureIdFor(hero, entry);
  if (!moveId || at === null || level < at) return null;
  return entry.unlockedMoveIds.includes(moveId) || entry.offeredMoveIds.includes(moveId) ? null : moveId;
}

/** The signature as this entry swings it: the authored move, or its rewired twin once the hero has traded Attack and Intelligence. */
export function signatureIdFor(hero: HeroDefinition | undefined, entry: Pick<RosterEntry, 'offenseSwapped'>): string | null {
  const id = hero?.signatureMoveId;
  if (!id) return null;
  return entry.offenseSwapped ? rewiredSignatureId(id) : id;
}

/** A fixture helper: the entry stood at its Evolution — copies raised to the triple that opens it. What the sandbox and the tests use to evolve a hero without walking it there. */
export function atEvolution(entry: RosterEntry): RosterEntry {
  return { ...entry, copies: Math.max(entry.copies ?? 1, COPIES_FOR_EVOLUTION) };
}

/** Every move this hero has learned: the four it carries, then the spares (docs/seats-and-copies.md §2.5). */
export function knownMoveIds(entry: Pick<RosterEntry, 'unlockedMoveIds' | 'spareMoveIds'>): string[] {
  return [...new Set([...entry.unlockedMoveIds, ...entry.spareMoveIds])];
}

/** A learned move lands in the loadout while there is room, else it joins the spares, marked new. */
function learnInto(entry: RosterEntry, moveId: string): RosterEntry {
  if (entry.unlockedMoveIds.includes(moveId) || entry.spareMoveIds.includes(moveId)) return entry;
  if (entry.unlockedMoveIds.length < MOVE_CAP) return { ...entry, unlockedMoveIds: [...entry.unlockedMoveIds, moveId] };
  return { ...entry, spareMoveIds: [...entry.spareMoveIds, moveId], newMoveIds: [...entry.newMoveIds, moveId] };
}

/**
 * Free, and never refused: the move is learned. It lands in the loadout while there is room and
 * among the spares when there is not — or, given `replaceMoveId`, swaps in for that one, which
 * goes to the spares. Does NOT spend a level-up offer: this is the faucet for moves from outside
 * the pool — an event's gift, a Class, a scripted grant.
 */
export function grantMove(run: RunState, rosterId: string, moveId: string, replaceMoveId?: string): RunState {
  const entry = requireEntry(run, rosterId);
  if (!replaceMoveId || entry.unlockedMoveIds.includes(moveId)) return replaceEntry(run, rosterId, learnInto(entry, moveId));
  const spare = entry.spareMoveIds.includes(moveId) ? entry : { ...entry, spareMoveIds: [...entry.spareMoveIds, moveId] };
  return swapMove(replaceEntry(run, rosterId, spare), rosterId, replaceMoveId, moveId);
}

/** Carry `spareId` in place of `carriedId`, which goes to the spares. Free, as often as the player likes. */
export function swapMove(run: RunState, rosterId: string, carriedId: string, spareId: string): RunState {
  const entry = requireEntry(run, rosterId);
  if (!entry.unlockedMoveIds.includes(carriedId)) throw new ProgressionError(`${carriedId} is not carried by ${rosterId}`);
  if (!entry.spareMoveIds.includes(spareId)) throw new ProgressionError(`${spareId} is not a spare move of ${rosterId}`);
  if (isLockedMove(carriedId)) throw new ProgressionError(`${carriedId} is permanent on ${rosterId} and cannot be replaced`);
  return replaceEntry(run, rosterId, {
    ...entry,
    unlockedMoveIds: entry.unlockedMoveIds.map((id) => (id === carriedId ? spareId : id)),
    spareMoveIds: entry.spareMoveIds.map((id) => (id === spareId ? carriedId : id)),
    newMoveIds: entry.newMoveIds.filter((id) => id !== spareId),
  });
}

/** Carry a spare in an open slot (a loadout under four). */
export function carryMove(run: RunState, rosterId: string, spareId: string): RunState {
  const entry = requireEntry(run, rosterId);
  if (!entry.spareMoveIds.includes(spareId)) throw new ProgressionError(`${spareId} is not a spare move of ${rosterId}`);
  if (entry.unlockedMoveIds.length >= MOVE_CAP) throw new ProgressionError(`${rosterId} already carries ${MOVE_CAP} moves`);
  return replaceEntry(run, rosterId, {
    ...entry,
    unlockedMoveIds: [...entry.unlockedMoveIds, spareId],
    spareMoveIds: entry.spareMoveIds.filter((id) => id !== spareId),
    newMoveIds: entry.newMoveIds.filter((id) => id !== spareId),
  });
}

/** The player has seen this hero's spares: the new mark comes off. */
export function markMovesSeen(run: RunState, rosterId: string): RunState {
  const entry = requireEntry(run, rosterId);
  return entry.newMoveIds.length === 0 ? run : replaceEntry(run, rosterId, { ...entry, newMoveIds: [] });
}

/** A `permanent` move (Motley's Trick): every replace path refuses it. */
export function isLockedMove(moveId: string): boolean {
  return !!moveCatalog[moveId]?.permanent;
}

/** The moves a replace-or-decline offer may swap out — the kit less its permanent moves. */
export function replaceableMoveIds(moveIds: readonly string[]): string[] {
  return moveIds.filter((id) => !isLockedMove(id));
}

/** A schedule offer, taken. Grants, and spends the offer — swapping the move away later does not put it back in the pool. */
export function grantOfferedMove(run: RunState, rosterId: string, moveId: string, replaceMoveId?: string): RunState {
  return recordMoveOffer(grantMove(run, rosterId, moveId, replaceMoveId), rosterId, [moveId]);
}

/**
 * Burns a move out of the hero's offer pool without granting it — the decline half of a
 * replace-or-decline. An offer is spent by being MADE, so the screen calls this the moment
 * it puts a move in front of the player, not when the player answers.
 */
export function recordMoveOffer(run: RunState, rosterId: string, moveIds: readonly string[]): RunState {
  const entry = requireEntry(run, rosterId);
  return replaceEntry(run, rosterId, { ...entry, offeredMoveIds: withOffers(entry, moveIds) });
}

/** The next unresolved Evolution node regardless of level ("where is this hero headed"); null once all are resolved. */
export function pendingEvolution(table: ProgressionTable, entry: RosterEntry): EvolutionNode | null {
  const nodes = table.evolutions[entry.heroId] ?? [];
  return nodes[entry.chosenPathIds.length] ?? null;
}

/**
 * The node this hero can take NOW, or null: the next unresolved one, once its Mastery has reached
 * the pip that opens it (docs/mastery.md §2). Gated on the pips, not on a beat — the Scroll that
 * lands the fifth raises the Evolution screen for that one hero on the node that paid it, and a
 * hire that arrives past the pip unevolved takes it on its next level-up report. A generated hero
 * reads the same pips (enemyGen.ts) and passes the same gate.
 */
export function availableEvolution(table: ProgressionTable, entry: RosterEntry): EvolutionNode | null {
  return (entry.copies ?? 1) >= COPIES_FOR_EVOLUTION ? pendingEvolution(table, entry) : null;
}

/** The primary plus the current graft — the out-of-combat mirror of engine/state.ts effectiveTypes, and it must stay identical to it. UI must read this, not `hero.types`. */
export function rosterEntryTypes(hero: HeroDefinition, entry: Pick<RosterEntry, 'evolutionTypeGraft'> & Partial<Pick<RosterEntry, 'curseId' | 'curseTurned'>>): readonly TypeId[] {
  const curse = turnedCurse(entry);
  if (curse) return curse.types;
  return entry.evolutionTypeGraft ? [hero.types[0], entry.evolutionTypeGraft] : hero.types;
}

/**
 * Three sockets for everyone (docs/gear-absorption.md §4). Still the ONE place capacity is
 * decided — UI, save and runProgress all read this — and `hero` and `entry` stay in the
 * signature because capacity is a per-hero question even when every hero answers it the same way.
 */
export function itemSlotsFor(hero: HeroDefinition, entry: RosterEntry): number {
  void hero;
  void entry;
  return BASE_ITEM_SLOTS;
}

/** The types a hero ends up with down a path — a graft replaces the secondary, never the innate primary. */
export function pathTypes(hero: HeroDefinition, path: EvolutionPath): TypeId[] {
  return path.typeGraft ? [hero.types[0], path.typeGraft] : [...hero.types];
}

/**
 * The type a path is ABOUT, for its colour everywhere a path is drawn (2026-09-16, per user
 * direction, replacing the offensive / defensive / utility tint): the type it grafts, or the
 * type of the move it grants — and `null` for a path that does neither, a stat-and-passive path,
 * which is drawn NEUTRAL. The neutral case is what keeps a hero's three paths three colours: with
 * it, no hero's node has two paths on one tint (`test/moveTiers` pins that), and without it the
 * untyped path fell back to the hero's own type and matched its sibling on four heroes.
 */
export function pathLeadType(hero: HeroDefinition, path: EvolutionPath, moves: Record<string, MoveDefinition>): TypeId | null {
  const types = pathTypes(hero, path);
  const granted = path.unlocksMoveIds.map((id) => moves[id]?.type).find((t): t is TypeId => !!t) ?? path.typeGraft ?? null;
  return granted && types.includes(granted) ? granted : null;
}

/** The form a hero is in now: the last path taken, or null while unevolved. What a clear's star is keyed by (profile.ts). */
/** The form a hero's art wears: a Turned curse's (the Werewolf, run/curse.ts), else its current Evolution path. */
export function formIdFor(entry: RosterEntry): string | null {
  const curse = turnedCurse(entry);
  if (curse) return curse.formId;
  return currentEvolutionPathId(entry);
}

export function currentEvolutionPathId(entry: RosterEntry): string | null {
  return entry.chosenPathIds[entry.chosenPathIds.length - 1] ?? null;
}

export function chosenEvolutionPaths(table: ProgressionTable, entry: RosterEntry): EvolutionPath[] {
  const allPaths = (table.evolutions[entry.heroId] ?? []).flatMap((node) => node.paths);
  return entry.chosenPathIds
    .map((id) => allPaths.find((p) => p.id === id))
    .filter((p): p is EvolutionPath => p !== undefined);
}

/** Free — the pips paid for it. `heroes` also validates a type-graft against innate types. */
export function chooseEvolutionPath(
  run: RunState,
  table: ProgressionTable,
  heroes: HeroLookup,
  rosterId: string,
  pathId: string
): RunState {
  const entry = requireEntry(run, rosterId);
  const node = availableEvolution(table, entry);
  if (!node) throw new ProgressionError(`No Evolution is currently available for ${rosterId}`);
  const path = node.paths.find((p) => p.id === pathId);
  if (!path) throw new ProgressionError(`${pathId} is not one of the offered paths`);

  let swapGrant: Partial<Record<StatKey, number>> = {};
  // A signature already learned (or offered) changes hands with the stats.
  let rewire = (id: string) => id;
  if (path.swapsOffense) {
    const hero = heroes[entry.heroId];
    if (!hero) throw new ProgressionError(`Unknown hero ${entry.heroId}`);
    if (entry.offenseSwapped) throw new ProgressionError(`${rosterId} has already traded Attack and Intelligence`);
    swapGrant = offenseSwapDelta(hero, entry);
    const signature = hero.signatureMoveId;
    if (signature) rewire = (id) => (id === signature ? rewiredSignatureId(signature) : id);
  }

  let evolutionTypeGraft = entry.evolutionTypeGraft;
  if (path.typeGraft) {
    const hero = heroes[entry.heroId];
    if (!hero) throw new ProgressionError(`Unknown hero ${entry.heroId}`);
    if (hero.types.includes(path.typeGraft)) {
      throw new ProgressionError(`Type-graft ${path.typeGraft} duplicates ${entry.heroId}'s innate type`);
    }
    // The graft OWNS the secondary slot (rosterEntryTypes): a mono hero gains a second type, an
    // innately dual one TRADES the one it was born with, and a later graft shifts whatever is
    // there. The primary is untouched in every case, and nothing ever reaches three types.
    evolutionTypeGraft = path.typeGraft;
  }

  const placed = applyEvolutionMoves(entry.unlockedMoveIds.map(rewire), path.unlocksMoveIds);
  const spares = entry.spareMoveIds.map(rewire);
  const overflow = placed.overflow.filter((id) => !spares.includes(id));
  const nextEntry: RosterEntry = {
    ...entry,
    chosenPathIds: [...entry.chosenPathIds, path.id],
    unlockedMoveIds: placed.unlockedMoveIds,
    // What the cap refused is learned all the same, and the caller offers to swap it in.
    spareMoveIds: [...spares.filter((id) => !placed.unlockedMoveIds.includes(id)), ...overflow],
    newMoveIds: [...entry.newMoveIds, ...overflow],
    offeredMoveIds: withOffers(entry, path.unlocksMoveIds).map(rewire),
    evolutionStatGrants: mergeStatMods(entry.evolutionStatGrants, swapGrant),
    evolutionPassiveGrants: [...new Set([...entry.evolutionPassiveGrants, ...(path.grantsPassiveIds ?? [])])],
    offenseSwapped: entry.offenseSwapped || !!path.swapsOffense,
    evolutionTypeGraft,
  };
  return replaceEntry(run, rosterId, nextEntry);
}
