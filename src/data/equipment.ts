// The item lookup. What drops is the named catalog (data/itemCatalog.ts). The older family ladder
// (16 families × 5 tiers × 14 enchants, docs/equipment.md) stays in the lookup only: an old save's
// seats and the Trials teambuilder still name its ids.

import type { MoveDefinition, StatKey, StatLine, TypeId } from '../engine/content';
import { activeItemFits } from '../run/itemFit';
import { GUARDIAN_ITEMS, ITEM_CATALOG } from './itemCatalog';
import { itemMoves } from './itemMoves';
import type { EquipmentDefinition, EquipmentFamilyId, EnchantmentId } from '../run/equipment';
import {
  ENCHANTMENTS,
  ENCHANTMENT_IDS,
  ENCHANT_DROP_CHANCE,
  ENCHANT_FORCE_BY_RARITY,
  EQUIPMENT_FAMILIES,
  HP_PER_POINT,
  RARITY_ORDER,
  STAT_POINT_VALUE,
  enchantLabel,
  equipmentIdFor,
  maybeEnchantDrop,
  pickWeightedEquipment,
  type DropWeights,
  type EquipmentRarity,
} from '../run/equipment';

// --- 1. The families ---

/**
 * Stat points a tier spends: the whole budget below Mythic, and room for the flat 20-point
 * Awakening at Mythic (docs/equipment.md §3). Monotone, so a lift never lowers a number.
 */
const STAT_POINTS_BY_RARITY: Record<EquipmentRarity, number> = {
  common: 30,
  rare: 50,
  epic: 70,
  legendary: 90,
  mythic: 90,
};

/** The one tier a family grants its Awakening — the moment the item becomes what it is named for. */
const AWAKENING_RARITY: EquipmentRarity = 'mythic';

interface FamilyDefinition {
  /** The item's whole name. An enchanted variant prefixes the enchant; nothing names the tier. */
  noun: string;
  /** Stats the family grants, splitting STAT_POINTS_BY_RARITY evenly. Overridden below where an even split cannot land on multiples of 5. */
  stats: readonly StatKey[];
  /** Granted at AWAKENING_RARITY. */
  awakening: string;
}

const FAMILIES: Record<EquipmentFamilyId, FamilyDefinition> = {
  sword: { noun: 'Sword', stats: ['attack'], awakening: 'sunder' },
  dagger: { noun: 'Dagger', stats: ['attack', 'speed'], awakening: 'bloodthirst' },
  greataxe: { noun: 'Greataxe', stats: ['attack', 'hp'], awakening: 'vengefulEmblem' },
  spear: { noun: 'Spear', stats: ['attack', 'defense'], awakening: 'impale' },
  bow: { noun: 'Bow', stats: ['attack', 'wisdom'], awakening: 'marksman' },
  staff: { noun: 'Staff', stats: ['intelligence'], awakening: 'overchannel' },
  wand: { noun: 'Wand', stats: ['intelligence', 'speed'], awakening: 'quickening' },
  tome: { noun: 'Tome', stats: ['intelligence', 'wisdom'], awakening: 'purifyingWard' },
  orb: { noun: 'Orb', stats: ['intelligence', 'manaPool'], awakening: 'arcaneReservoir' },
  plate: { noun: 'Plate', stats: ['defense', 'hp'], awakening: 'wardensVigil' },
  shield: { noun: 'Shield', stats: ['defense'], awakening: 'secondSkin' },
  leathers: { noun: 'Leathers', stats: ['defense', 'speed'], awakening: 'barbs' },
  robe: { noun: 'Robe', stats: ['wisdom', 'manaPool'], awakening: 'manaWard' },
  boots: { noun: 'Boots', stats: ['speed'], awakening: 'quickening' },
  ring: { noun: 'Ring', stats: ['manaPool', 'mpRegen'], awakening: 'attunement' },
  crest: { noun: 'Crest', stats: ['attack', 'defense', 'intelligence', 'wisdom', 'speed'], awakening: 'rallyingStandard' },
};

/**
 * The two families an even split cannot serve, hand-tabled instead.
 *
 * Ring holds MP Regen, which costs 3 points a unit — only point totals divisible by 15 land on a
 * multiple of 5, which an even split never does. Crest holds five stats, and a fifth of 30 is 6.
 * Both spend their tier exactly; test/equipment.test.ts checks that rather than trusting it.
 */
const STAT_OVERRIDES: Partial<Record<EquipmentFamilyId, Record<EquipmentRarity, Partial<Record<StatKey, number>>>>> = {
  ring: {
    common: { manaPool: 15, mpRegen: 5 },
    rare: { manaPool: 35, mpRegen: 5 },
    epic: { manaPool: 55, mpRegen: 5 },
    legendary: { manaPool: 60, mpRegen: 10 },
    mythic: { manaPool: 60, mpRegen: 10 },
  },
  crest: {
    common: { attack: 5, defense: 5, intelligence: 5, wisdom: 5, speed: 5, hp: 15 },
    rare: { attack: 10, defense: 10, intelligence: 10, wisdom: 10, speed: 10 },
    epic: { attack: 10, defense: 10, intelligence: 10, wisdom: 10, speed: 10, hp: 60 },
    legendary: { attack: 15, defense: 15, intelligence: 15, wisdom: 15, speed: 15, hp: 45 },
    mythic: { attack: 15, defense: 15, intelligence: 15, wisdom: 15, speed: 15, hp: 45 },
  },
};

/** An even split of the tier's stat points, converted to amounts through each stat's own price. */
function evenSplit(stats: readonly StatKey[], points: number): Partial<Record<StatKey, number>> {
  const each = points / stats.length;
  const grants: Partial<Record<StatKey, number>> = {};
  for (const stat of stats) grants[stat] = stat === 'hp' ? each * HP_PER_POINT : each / STAT_POINT_VALUE[stat];
  return grants;
}

function awakeningFor(family: FamilyDefinition, rarity: EquipmentRarity): readonly string[] | undefined {
  if (RARITY_ORDER.indexOf(rarity) < RARITY_ORDER.indexOf(AWAKENING_RARITY)) return undefined;
  return [family.awakening];
}

const baseEquipment: Record<string, EquipmentDefinition> = {};
for (const familyId of EQUIPMENT_FAMILIES) {
  const family = FAMILIES[familyId];
  for (const rarity of RARITY_ORDER) {
    const id = equipmentIdFor(familyId, rarity);
    const grantsPassiveIds = awakeningFor(family, rarity);
    baseEquipment[id] = {
      id,
      name: family.noun,
      rarity,
      statGrants: STAT_OVERRIDES[familyId]?.[rarity] ?? evenSplit(family.stats, STAT_POINTS_BY_RARITY[rarity]),
      familyId,
      ...(grantsPassiveIds ? { grantsPassiveIds } : {}),
    };
  }
}

/** The catalog's Mythics outside any family: once Guardian drops, enchantable in an old save. */
const uniqueEquipment: Record<string, EquipmentDefinition> = Object.fromEntries(
  ITEM_CATALOG.filter((item) => !item.familyId).map((item) => [item.id, item])
);

// --- 4. Enchanted variants ---

/** Every base item crossed with every enchant. Lookup only — drops roll a base and enchant it (rollEnchantment). */
function enchantedVariants(item: EquipmentDefinition): Record<string, EquipmentDefinition> {
  const out: Record<string, EquipmentDefinition> = {};
  for (const enchantId of ENCHANTMENT_IDS) {
    const parsed = item.familyId ? item.familyId : item.id;
    const id = equipmentIdFor(parsed, item.familyId ? item.rarity : null, enchantId);
    out[id] = {
      ...item,
      id,
      name: `${enchantLabel(enchantId)} ${item.name}`,
      enchantId,
      grantsStatusIds: [
        ...(item.grantsStatusIds ?? []),
        { statusId: `${ENCHANTMENTS[enchantId]}Force`, magnitude: ENCHANT_FORCE_BY_RARITY[item.rarity] },
      ],
    };
  }
  return out;
}

const enchanted: Record<string, EquipmentDefinition> = {};
for (const item of [...Object.values(baseEquipment), ...Object.values(uniqueEquipment)]) {
  Object.assign(enchanted, enchantedVariants(item));
}

// --- Exports ---

/** Every item that exists, keyed by id — the lookup, not the drop table. */
export const equipment: Record<string, EquipmentDefinition> = {
  ...baseEquipment,
  ...Object.fromEntries([...ITEM_CATALOG, ...GUARDIAN_ITEMS].map((item) => [item.id, item])),
  ...enchanted,
};

/** What every map faucet rolls: the named catalog. */
export const EQUIPMENT_DROP_POOL: readonly EquipmentDefinition[] = ITEM_CATALOG;

/** The Mythics outside any family. */
export const UNIQUE_EQUIPMENT: readonly EquipmentDefinition[] = Object.values(uniqueEquipment);

export const EQUIPMENT_FAMILY_NOUNS: Readonly<Record<EquipmentFamilyId, string>> = Object.fromEntries(
  EQUIPMENT_FAMILIES.map((id) => [id, FAMILIES[id].noun])
) as Record<EquipmentFamilyId, string>;

/**
 * What every faucet rolls: `count` distinct catalog items on the curve. `fields` is every type a
 * held hero fields; a typed item outside it is never offered. Omitted, nothing is filtered.
 */
export function rollEquipmentDrops(
  count: number,
  weights: DropWeights,
  random: () => number = Math.random,
  fields?: ReadonlySet<string>
): EquipmentDefinition[] {
  const pool = fields ? EQUIPMENT_DROP_POOL.filter((item) => !item.requiresType || fields.has(item.requiresType)) : EQUIPMENT_DROP_POOL;
  return pickWeightedEquipment(pool, count, weights, random);
}

/**
 * Whether an item suits a hero: its hit swings with the stat the hero does, so a staff never goes on
 * a brawler. Anything that is not a hit suits anyone. Read off base stats: the hero's identity.
 */
export function itemFitsHero(item: EquipmentDefinition, baseStats: StatLine): boolean {
  const move = item.active ? itemMoves[item.active.moveId] : undefined;
  if (!move || move.kind !== 'damage') return true;
  return move.category === (baseStats.attack >= baseStats.intelligence ? 'physical' : 'magical');
}

/** An item rolled to fit a hero: on the curve, a typed item only of a type it fields; `activeOnly` for an enemy, which holds no reactive piece. */
export function rollFittingGear(
  baseStats: StatLine,
  types: readonly TypeId[],
  weights: DropWeights,
  random: () => number = Math.random,
  activeOnly = false,
  kit?: readonly MoveDefinition[]
): EquipmentDefinition | undefined {
  const pool = EQUIPMENT_DROP_POOL.filter(
    (item) =>
      (!activeOnly || !!item.active) &&
      itemFitsHero(item, baseStats) &&
      (!item.requiresType || types.includes(item.requiresType)) &&
      (!kit || activeItemFits(item, kit, itemMoves))
  );
  return pickWeightedEquipment(pool, 1, weights, random)[0];
}
