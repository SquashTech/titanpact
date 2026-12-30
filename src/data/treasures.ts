// Treasures (docs/exploration.md §3): permanent bonuses to every hero owned, or to every hero of one element.
// Every figure is first-pass.

import type { StatKey, TypeId } from '../engine/content';

export interface TreasureBonus {
  stats?: Partial<Record<StatKey, number>>;
  /** Flat on every heal's power, as Grace is. */
  healPower?: number;
  /** Added to the XP a fight pays, as a share of it. */
  xpShare?: number;
}

/** Found whole, once, on a map. */
export interface FoundTreasure {
  id: string;
  name: string;
  /** Whose heroes it strengthens. */
  element: TypeId;
  bonus: TreasureBonus;
}

/** One a place, off its fights. */
export interface Material {
  id: string;
  name: string;
  dungeonId: string;
}

/** Made at camp in three steps, each paying `step` again. */
export interface CraftedTreasure {
  id: string;
  name: string;
  /** What one step gives every hero. */
  step: TreasureBonus;
  /** Its own place's material, and the second step's. */
  lead: string;
  second: string;
}

export const GOLD_LEAF_ID = 'goldLeaf';

const element = (id: string, name: string, type: TypeId, bonus: TreasureBonus['stats']): FoundTreasure => ({ id, name, element: type, bonus: { stats: bonus } });

export const FOUND_TREASURES: readonly FoundTreasure[] = [
  element('oldAcorn', 'The First Acorn', 'Nature', { attack: 10, intelligence: 10, hp: 20 }),
  element('dragonEmber', 'Dragon Ember', 'Fire', { attack: 10, intelligence: 10, hp: 20 }),
  element('lighthouseLens', 'Lighthouse Lens', 'Water', { attack: 10, intelligence: 10, hp: 20 }),
  element('lionsTorc', "Lion's Torc", 'Basic', { attack: 10, intelligence: 10, hp: 20 }),
  element('lastLantern', 'The Last Lantern', 'Spirit', { attack: 10, intelligence: 10, hp: 20 }),
  element('masterKey', 'The Master Key', 'Steel', { attack: 10, intelligence: 10, hp: 20 }),
  element('dawnGlass', 'Dawn Glass', 'Light', { attack: 10, intelligence: 10, hp: 20 }),
  element('fallenStar', 'Fallen Star', 'Arcane', { attack: 10, intelligence: 10, hp: 20 }),
  element('blackCandle', 'The Black Candle', 'Shadow', { attack: 10, intelligence: 10, hp: 20 }),
];

export const MATERIALS: readonly Material[] = [
  { id: 'bramblewood', name: 'Bramblewood', dungeonId: 'forbiddenForest' },
  { id: 'forgeIron', name: 'Forge Iron', dungeonId: 'moltenFoundry' },
  { id: 'amber', name: 'Amber', dungeonId: 'emberSavanna' },
  { id: 'seaGlass', name: 'Sea Glass', dungeonId: 'stormCoast' },
  { id: 'runestone', name: 'Runestone', dungeonId: 'thunderAerie' },
  { id: 'candleWax', name: 'Candle Wax', dungeonId: 'necropolis' },
  { id: 'silverBell', name: 'Silver Bell', dungeonId: 'holySanctum' },
  { id: 'brassGear', name: 'Brass Gear', dungeonId: 'clockworkVault' },
  { id: 'blackFeather', name: 'Black Feather', dungeonId: 'blightedShrine' },
];

export function materialName(id: string): string {
  return id === GOLD_LEAF_ID ? 'Gold Leaf' : MATERIALS.find((m) => m.id === id)?.name ?? id;
}

export const CRAFTED_TREASURES: readonly CraftedTreasure[] = [
  { id: 'brambleShield', name: 'Bramble Shield', step: { stats: { defense: 5 } }, lead: 'bramblewood', second: 'forgeIron' },
  { id: 'whetstone', name: 'Whetstone', step: { stats: { attack: 5 } }, lead: 'forgeIron', second: 'amber' },
  { id: 'amberHeart', name: 'Amber Heart', step: { stats: { hp: 15 } }, lead: 'amber', second: 'bramblewood' },
  { id: 'tideBottle', name: 'Tide Bottle', step: { stats: { manaPool: 5 } }, lead: 'seaGlass', second: 'runestone' },
  { id: 'runeTablet', name: 'Rune Tablet', step: { stats: { intelligence: 5 } }, lead: 'runestone', second: 'seaGlass' },
  { id: 'vigilCandle', name: 'Vigil Candle', step: { stats: { wisdom: 5 } }, lead: 'candleWax', second: 'silverBell' },
  { id: 'morningChime', name: 'Morning Chime', step: { healPower: 5 }, lead: 'silverBell', second: 'candleWax' },
  { id: 'pocketWatch', name: 'Pocket Watch', step: { stats: { speed: 5 } }, lead: 'brassGear', second: 'blackFeather' },
  { id: 'featherQuill', name: 'Feather Quill', step: { xpShare: 0.05 }, lead: 'blackFeather', second: 'brassGear' },
];
