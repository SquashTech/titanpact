// The item catalog (docs/item-catalog.md): an item is a trigger and a payoff move (data/itemMoves.ts),
// typed, tiered, and offered only while a held hero fields its type. The three lockets fire once a
// fight off a passive instead. No item grants a stat. `kind` is the sprite it draws with; `look`
// tints it to its element.

import type { EquipmentDefinition, EnchantmentId, EquipmentRarity, ItemTier } from '../run/equipment';
import { ENCHANTMENTS, ITEM_TIERS } from '../run/equipment';
import type { TypeId } from '../engine/content';
import { ACTIVE_ITEM_ROWS, GUARDIAN_ITEM_ROWS, itemMoveIdFor, type ActiveItemRow } from './itemMoves';

const LOOK_FOR_TYPE = Object.fromEntries(Object.entries(ENCHANTMENTS).map(([look, type]) => [type, look])) as Record<string, EnchantmentId>;

/** The old ladder's colour a tier still draws with, until the plates are redrawn. */
export const RARITY_FOR_TIER: Record<ItemTier, EquipmentRarity> = { early: 'common', mid: 'epic', late: 'legendary' };

const activeItem = (row: ActiveItemRow): EquipmentDefinition => ({
  id: row.itemId,
  name: row.name,
  tier: row.tier,
  rarity: RARITY_FOR_TIER[row.tier],
  familyId: row.kind,
  statGrants: {},
  look: LOOK_FOR_TYPE[row.type],
  requiresType: row.type,
  active: { moveId: itemMoveIdFor(row.itemId), trigger: row.trigger },
});

const actives: EquipmentDefinition[] = ACTIVE_ITEM_ROWS.map(activeItem);

/** The Guardians' own items: outside the catalog, so no faucet or shelf ever rolls one. */
export const GUARDIAN_ITEMS: readonly EquipmentDefinition[] = GUARDIAN_ITEM_ROWS.map(activeItem);

const locket = (type: TypeId, tier: ItemTier, id: string, name: string, kind: EquipmentDefinition['familyId'], passiveId: string): EquipmentDefinition =>
  ({ id, name, tier, rarity: RARITY_FOR_TIER[tier], familyId: kind, statGrants: {}, look: LOOK_FOR_TYPE[type], requiresType: type, grantsPassiveIds: [passiveId] });

/** The lockets: a trigger in a seat that fires once a fight, no meter. */
const lockets: EquipmentDefinition[] = [
  locket('Light', 'early', 'heartLocket', 'Heart Locket', 'ring', 'rally'),
  locket('Arcane', 'early', 'moonLocket', 'Moon Locket', 'ring', 'moonrise'),
  locket('Fire', 'late', 'phoenixPlume', 'Phoenix Plume', 'robe', 'phoenixFeather'),
];

const RANK = (item: EquipmentDefinition) => ITEM_TIERS.indexOf(item.tier ?? 'early');

/** The catalog in tier order: what every map faucet and every enemy seat draws from. */
export const ITEM_CATALOG: readonly EquipmentDefinition[] = [...actives, ...lockets].sort((a, b) => RANK(a) - RANK(b));
