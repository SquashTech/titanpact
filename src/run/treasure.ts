// The map's item faucets (docs/seats-and-copies.md §4, docs/item-triggers.md §4): Treasure is a
// pick of three on the chapter's tiers, the Hoard after a Guardian one of three at its best tier.

import type { HeroDefinition } from '../engine/content';
import { rollEquipmentDrops } from '../data/equipment';
import { rosterTypes } from './boons';
import type { RunState } from './state';
import { bestTierFor, tierWeightsFor, type DropWeights } from './equipment';

export const TREASURE_CHOICES = 3;
export const HOARD_CHOICES = 3;
export const HOARD_TAKE = 1;

/** Every type a held hero fields, seated or in reserve: what a typed item asks for. */
export function heldTypes(run: Pick<RunState, 'roster' | 'reserve'>, heroLookup: Record<string, HeroDefinition>): Set<string> {
  return rosterTypes([...run.roster, ...(run.reserve ?? [])], heroLookup);
}

export function rollTreasure(actNumber: number, random: () => number = Math.random, fields?: ReadonlySet<string>): string[] {
  return rollEquipmentDrops(TREASURE_CHOICES, tierWeightsFor(actNumber), random, fields).map((item) => item.id);
}

/** The chapter's best tier only: no Late from a Guardian before Late drops at all. */
export function hoardWeights(actNumber: number): DropWeights {
  return { [bestTierFor(actNumber)]: 1 };
}

export function rollHoard(actNumber: number, random: () => number = Math.random, fields?: ReadonlySet<string>): string[] {
  return rollEquipmentDrops(HOARD_CHOICES, hoardWeights(actNumber), random, fields).map((item) => item.id);
}
