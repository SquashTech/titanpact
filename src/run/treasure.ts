// The map's item faucets (docs/seats-and-copies.md §4): Treasure is a pick of three on the act's
// cache curve, the Hoard after a Guardian two of four at the act's top rarities.

import { rollEquipmentDrops } from '../data/equipment';
import { RARITY_ORDER, actAllowsRarity, maxRarityForAct, rarityWeightsFor, type EquipmentRarity } from './equipment';

export const TREASURE_CHOICES = 3;
export const HOARD_CHOICES = 4;
export const HOARD_TAKE = 2;

/** Legendary or Mythic where the act allows them; Act 1's window stops at Epic, so its Hoard is Epic. */
const HOARD_RARITIES: readonly EquipmentRarity[] = ['legendary', 'mythic'];

export function rollTreasure(actNumber: number, random: () => number = Math.random): string[] {
  return rollEquipmentDrops(TREASURE_CHOICES, rarityWeightsFor(actNumber, 'cache'), undefined, random).map((item) => item.id);
}

export function hoardWeights(actNumber: number): Record<EquipmentRarity, number> {
  const allowed = HOARD_RARITIES.filter((rarity) => actAllowsRarity(actNumber, rarity));
  const top = allowed.length > 0 ? allowed : [maxRarityForAct(actNumber)];
  return Object.fromEntries(RARITY_ORDER.map((rarity) => [rarity, top.includes(rarity) ? 1 : 0])) as Record<EquipmentRarity, number>;
}

export function rollHoard(actNumber: number, random: () => number = Math.random): string[] {
  return rollEquipmentDrops(HOARD_CHOICES, hoardWeights(actNumber), undefined, random).map((item) => item.id);
}
