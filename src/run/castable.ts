// A hero is never taught a move it could not cast from a full pool (docs/ranks.md "Castable", 2026-12-09, per user direction).

import { equipment } from '../data/equipment';
import { moves } from '../data/moves';
import { passives } from '../data/passives';
import type { HeroDefinition } from '../engine/content';
import { entryPassiveCounts, entryStatModifiers } from './entryStats';
import { innatePassiveIdsFor } from './innate';
import type { RosterEntry } from './state';

/** The hero's full pool out of combat: its line plus every flat grant it holds (ranks, items, innate). */
export function entryMaxMana(hero: HeroDefinition, entry: RosterEntry): number {
  const counts = entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(hero, entry));
  return hero.baseStats.manaPool + (entryStatModifiers(entry, equipment, passives, counts).manaPool ?? 0);
}

export function castableWith(maxMana: number): (moveId: string) => boolean {
  return (moveId) => (moves[moveId]?.manaCost ?? 0) <= maxMana;
}
