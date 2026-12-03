// Ranks (docs/ranks.md): copies fill a hero's bar, and a full bar is a rank. Ten ranks, every one
// paying something — a move, a stat rank, the Evolution, the signature, the mastered innate.

import type { HeroDefinition } from '../engine/content';
import type { StatModifiers } from '../engine/state';

/** Copies held to stand at each rank, rank 1 first: 2, 3, 4, 6, 8, 10, 12, 15 and 20 more a rank. */
export const RANK_COPIES: readonly number[] = [1, 3, 6, 10, 16, 24, 34, 46, 61, 81];

export const MAX_RANK = RANK_COPIES.length;
export const EVOLUTION_RANK = 4;
export const MASTERY_RANK = MAX_RANK;

/** What a stat rank adds, on top of the hero's line. */
export const RANK_STAT_GRANT: StatModifiers = { hp: 20, manaPool: 10 };

const STAT_RANKS: readonly number[] = [3, 6, 8];
const MOVE_RANKS: readonly number[] = [2, 5, 7, 9];

export type RankPay = 'join' | 'move' | 'signature' | 'stats' | 'evolution' | 'mastery';

export function rankOf(copies: number): number {
  let rank = 1;
  while (rank < MAX_RANK && copies >= RANK_COPIES[rank]) rank++;
  return rank;
}

/** The rank a signature teaches at, by how hard it hits: its old level band, lighter first. */
export function signatureRankFor(hero: HeroDefinition | undefined): number | null {
  const level = hero?.signatureMoveId ? hero.schedule?.signatureLevel : undefined;
  if (level === undefined) return null;
  return level <= 16 ? 5 : level <= 20 ? 7 : 9;
}

export function rankPay(hero: HeroDefinition | undefined, rank: number): RankPay {
  if (rank <= 1) return 'join';
  if (rank === EVOLUTION_RANK) return 'evolution';
  if (rank === MASTERY_RANK) return 'mastery';
  if (STAT_RANKS.includes(rank)) return 'stats';
  if (MOVE_RANKS.includes(rank) && hero?.signatureMoveId && signatureRankFor(hero) === rank) return 'signature';
  return 'move';
}

/** The ranks a hero crosses going from `from` copies to `to`, lowest first. */
export function ranksCrossed(from: number, to: number): number[] {
  const out: number[] = [];
  for (let rank = rankOf(from) + 1; rank <= rankOf(to); rank++) out.push(rank);
  return out;
}

/** Where a hero stands on its bar: the copies past this rank's floor, and how many the next rank costs. */
export function rankProgress(copies: number): { rank: number; into: number; need: number } {
  const rank = rankOf(copies);
  if (rank >= MAX_RANK) return { rank, into: 1, need: 1 };
  return { rank, into: copies - RANK_COPIES[rank - 1], need: RANK_COPIES[rank] - RANK_COPIES[rank - 1] };
}

/** The flat HP and Mana a hero's stat ranks have added. */
export function rankStatModifiers(entry: { copies?: number }): StatModifiers {
  const ranks = STAT_RANKS.filter((r) => rankOf(entry.copies ?? 1) >= r).length;
  if (ranks === 0) return {};
  const out: StatModifiers = {};
  for (const [stat, amount] of Object.entries(RANK_STAT_GRANT)) out[stat as keyof StatModifiers] = (amount ?? 0) * ranks;
  return out;
}
