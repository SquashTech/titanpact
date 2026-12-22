// Essence buys moves (docs/campaign.md §15, 2026-12-21): every hero's pool evened to one size, each move
// bought once in the hero's own element and kept, the Mid tier opened by the first form's count and Late by the second's.

import type { HeroDefinition, MoveDefinition } from '../engine/content';
import type { ProgressionTable } from './progression';
import type { RosterEntry } from './state';
import type { CampaignState } from './campaign';
import { learnsetFor, type LearnsetEntry } from './learnset';
import { MOVE_CAP } from './progression';
import { rosterHeroes, campaignProgression } from '../data/content';
import { moves as allMoves } from '../data/moves';

export type BoardTier = 'early' | 'mid' | 'late';

/** Board slots a tier: 20 in all, the signature taking one of Mid's. */
export const BOARD_SLOTS: Record<BoardTier, number> = { early: 8, mid: 8, late: 4 };
/** Essence a move costs, by tier: first-pass, flagged (a full pool is about 1,700). */
export const MOVE_PRICE: Record<BoardTier, number> = { early: 30, mid: 80, late: 200 };
/** Pool moves known that open the first form and the Mid tier, then the second form and the Late tier. */
export const FORM_MOVES: readonly number[] = [6, 14];

export interface BoardMove {
  moveId: string;
  tier: BoardTier;
  signature: boolean;
}

/** The hero's pool evened to the board's slots: the kit first, then each tier in learnset order. */
export function movePool(hero: HeroDefinition, table: ProgressionTable, moves: Record<string, MoveDefinition>): BoardMove[] {
  const byTier: Record<BoardTier, BoardMove[]> = { early: [], mid: [], late: [] };
  for (const { moveId } of learnsetFor(hero, table, moves)) {
    const signature = moveId === hero.signatureMoveId;
    const tier: BoardTier = signature ? 'mid' : (moves[moveId]?.tier ?? 'mid');
    if (byTier[tier].some((m) => m.moveId === moveId)) continue;
    byTier[tier].push({ moveId, tier, signature });
  }
  const fit = (tier: BoardTier) => {
    const list = byTier[tier];
    const sig = list.find((m) => m.signature);
    const rest = list.filter((m) => !m.signature).slice(0, BOARD_SLOTS[tier] - (sig ? 1 : 0));
    return sig ? [...rest, sig] : rest;
  };
  return [...fit('early'), ...fit('mid'), ...fit('late')];
}

const poolCache = new Map<string, BoardMove[]>();
/** The pool off the game's own data, cached. */
export function boardFor(heroId: string): BoardMove[] {
  let pool = poolCache.get(heroId);
  if (!pool) {
    pool = movePool(rosterHeroes[heroId], campaignProgression, allMoves);
    poolCache.set(heroId, pool);
  }
  return pool;
}

export function knownMoveIds(entry: RosterEntry): string[] {
  return [...entry.unlockedMoveIds, ...entry.spareMoveIds];
}

/** Pool moves the hero knows: what opens the forms and the tiers. */
export function poolMovesKnown(entry: RosterEntry, pool: readonly BoardMove[] = boardFor(entry.heroId)): number {
  const known = new Set(knownMoveIds(entry));
  return pool.filter((m) => known.has(m.moveId)).length;
}

export function tierOpen(tier: BoardTier, known: number): boolean {
  return tier === 'early' || (tier === 'mid' ? known >= FORM_MOVES[0] : known >= FORM_MOVES[1]);
}

/** The element a hero's moves are bought with: its own. */
export function essenceTypeOf(hero: HeroDefinition): string {
  return hero.types[0];
}

export type BuyRefusal = 'known' | 'locked' | 'short' | 'notInPool';

export function buyRefusal(state: CampaignState, entry: RosterEntry, moveId: string, pool: readonly BoardMove[] = boardFor(entry.heroId)): BuyRefusal | null {
  const move = pool.find((m) => m.moveId === moveId);
  if (!move) return 'notInPool';
  if (knownMoveIds(entry).includes(moveId)) return 'known';
  if (!tierOpen(move.tier, poolMovesKnown(entry, pool))) return 'locked';
  if ((state.essence[essenceTypeOf(rosterHeroes[entry.heroId])] ?? 0) < MOVE_PRICE[move.tier]) return 'short';
  return null;
}

/** A move known: into the kit while it has room, otherwise spare. */
export function learnMoves(entry: RosterEntry, moveIds: readonly string[]): RosterEntry {
  let unlocked = [...entry.unlockedMoveIds];
  let spare = [...entry.spareMoveIds];
  for (const id of moveIds) {
    if (unlocked.includes(id) || spare.includes(id)) continue;
    if (unlocked.length < MOVE_CAP) unlocked = [...unlocked, id];
    else spare = [...spare, id];
  }
  return { ...entry, unlockedMoveIds: unlocked, spareMoveIds: spare };
}

/** Buys one pool move for the hero, paid in its own element; the state unchanged when it can't be. */
export function buyMove(state: CampaignState, rosterId: string, moveId: string): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  if (!entry) return state;
  const pool = boardFor(entry.heroId);
  if (buyRefusal(state, entry, moveId, pool)) return state;
  const type = essenceTypeOf(rosterHeroes[entry.heroId]);
  const price = MOVE_PRICE[pool.find((m) => m.moveId === moveId)!.tier];
  return {
    ...state,
    essence: { ...state.essence, [type]: state.essence[type] - price },
    roster: state.roster.map((e) => (e === entry ? learnMoves(e, [moveId]) : e)),
  };
}

/** A hero with a move it can buy now. */
export function canBuyAny(state: CampaignState, entry: RosterEntry): boolean {
  const pool = boardFor(entry.heroId);
  return pool.some((m) => buyRefusal(state, entry, m.moveId, pool) === null);
}

/** The pool moves a hero joining at `level` arrives knowing: what its learnset had reached, trained on the way. */
export function movesOnJoining(learnset: readonly LearnsetEntry[], pool: readonly BoardMove[], level: number): string[] {
  const inPool = new Set(pool.map((m) => m.moveId));
  return learnset.filter((e) => e.level <= level && inPool.has(e.moveId)).map((e) => e.moveId);
}

/** Essence the old stat pours cost a hero, by step count: what a save refunds. */
export function legacyPourRefund(steps: number): number {
  return 10 * steps + (5 * steps * (steps - 1)) / 2;
}
