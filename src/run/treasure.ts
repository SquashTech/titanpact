// The map's item faucets (docs/seats-and-copies.md §4): Treasure is a pick of three on the act's
// cache curve, the Hoard after a Guardian one of three at the act's top rarities.

import type { HeroDefinition } from '../engine/content';
import { rollEquipmentDrops } from '../data/equipment';
import { rosterTypes } from './boons';
import type { RunState } from './state';
import { RARITY_ORDER, actAllowsRarity, maxRarityForAct, rarityWeightsFor, type EquipmentRarity } from './equipment';

export const TREASURE_CHOICES = 3;
export const HOARD_CHOICES = 3;
export const HOARD_TAKE = 1;

/** Legendary or Mythic where the act allows them; Act 1's window stops at Epic, so its Hoard is Epic. */
const HOARD_RARITIES: readonly EquipmentRarity[] = ['legendary', 'mythic'];

/** Every type a held hero fields, seated or in reserve: what a typed item asks for. */
export function heldTypes(run: Pick<RunState, 'roster' | 'reserve'>, heroLookup: Record<string, HeroDefinition>): Set<string> {
  return rosterTypes([...run.roster, ...(run.reserve ?? [])], heroLookup);
}

export function rollTreasure(actNumber: number, random: () => number = Math.random, fields?: ReadonlySet<string>): string[] {
  return rollEquipmentDrops(TREASURE_CHOICES, rarityWeightsFor(actNumber, 'cache'), random, fields).map((item) => item.id);
}

export function hoardWeights(actNumber: number): Record<EquipmentRarity, number> {
  const allowed = HOARD_RARITIES.filter((rarity) => actAllowsRarity(actNumber, rarity));
  const top = allowed.length > 0 ? allowed : [maxRarityForAct(actNumber)];
  return Object.fromEntries(RARITY_ORDER.map((rarity) => [rarity, top.includes(rarity) ? 1 : 0])) as Record<EquipmentRarity, number>;
}

export function rollHoard(actNumber: number, random: () => number = Math.random, fields?: ReadonlySet<string>): string[] {
  return rollEquipmentDrops(HOARD_CHOICES, hoardWeights(actNumber), random, fields).map((item) => item.id);
}
