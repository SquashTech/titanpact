// Learnsets to level 100 (docs/campaign.md §6, 2026-12-17, per user direction): each hero's move pool
// laid out by tier across a level window, derived rather than authored, with the kit at level 1 and
// the signature at its own level. Per-hero overrides come later, from play.

import type { HeroDefinition, MoveDefinition, MoveTier } from '../engine/content';
import type { ProgressionTable } from './progression';

/** The levels a tier's moves are spread across, first to last. */
export const LEARN_WINDOWS: Record<MoveTier, readonly [number, number]> = {
  early: [3, 20],
  mid: [22, 45],
  late: [48, 70],
};

/** The cap-30 signature levels (14–24) stretched onto the campaign's curve. */
export const SIGNATURE_LEVEL_SCALE = 7 / 3;

export interface LearnsetEntry {
  level: number;
  moveId: string;
}

export function campaignSignatureLevel(hero: HeroDefinition): number | null {
  const level = hero.signatureMoveId ? hero.schedule?.signatureLevel : undefined;
  return level === undefined ? null : Math.round(level * SIGNATURE_LEVEL_SCALE);
}

/** Every move the hero learns by levelling, lowest level first; pool order breaks ties. */
export function learnsetFor(hero: HeroDefinition, table: ProgressionTable, moves: Record<string, MoveDefinition>): LearnsetEntry[] {
  const out: LearnsetEntry[] = hero.moveIds.map((moveId) => ({ level: 1, moveId }));
  const known = new Set<string>(hero.moveIds);
  if (hero.signatureMoveId) known.add(hero.signatureMoveId);
  const byTier: Record<MoveTier, string[]> = { early: [], mid: [], late: [] };
  for (const moveId of table.moveTiers[hero.id] ?? []) {
    if (known.has(moveId)) continue;
    known.add(moveId);
    byTier[moves[moveId]?.tier ?? 'mid'].push(moveId);
  }
  for (const tier of ['early', 'mid', 'late'] as const) {
    const [first, last] = LEARN_WINDOWS[tier];
    const ids = byTier[tier];
    ids.forEach((moveId, i) => {
      const level = ids.length === 1 ? first : Math.round(first + ((last - first) * i) / (ids.length - 1));
      out.push({ level, moveId });
    });
  }
  const signature = campaignSignatureLevel(hero);
  if (signature !== null) out.push({ level: signature, moveId: hero.signatureMoveId! });
  return out.sort((a, b) => a.level - b.level);
}

/** The moves a hero learns climbing from level `from` to `to`, in the order it learns them. */
export function movesLearnedBetween(learnset: readonly LearnsetEntry[], from: number, to: number): string[] {
  return learnset.filter((entry) => entry.level > from && entry.level <= to).map((entry) => entry.moveId);
}
