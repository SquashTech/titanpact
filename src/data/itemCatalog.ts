// The item catalog (docs/active-items.md phase 4): an item is a move, a charge cost and a Speed
// (data/itemMoves.ts), typed, and offered only while a held hero fields its type. The reactive
// exceptions fire on their own and carry a passive instead. No item grants a stat. `kind` is the
// sprite it draws with; `look` tints it to its element.

import type { EquipmentDefinition, EnchantmentId, EquipmentRarity } from '../run/equipment';
import { ENCHANTMENTS } from '../run/equipment';
import { ACTIVE_ITEM_ROWS, chargeCostFor, itemMoveIdFor, speedFor } from './itemMoves';

const LOOK_FOR_TYPE = Object.fromEntries(Object.entries(ENCHANTMENTS).map(([look, type]) => [type, look])) as Record<string, EnchantmentId>;

const actives: EquipmentDefinition[] = ACTIVE_ITEM_ROWS.map((row) => ({
  id: row.itemId,
  name: row.name,
  rarity: row.rarity,
  familyId: row.kind,
  statGrants: {},
  look: LOOK_FOR_TYPE[row.type],
  requiresType: row.type,
  active: {
    moveId: itemMoveIdFor(row.itemId),
    chargeCost: chargeCostFor(row),
    speed: speedFor(row),
    ...(row.extra?.priority ? { priority: row.extra.priority } : {}),
  },
}));

const reactive = (id: string, name: string, rarity: EquipmentRarity, kind: EquipmentDefinition['familyId'], passiveId: string): EquipmentDefinition =>
  ({ id, name, rarity, familyId: kind, statGrants: {}, grantsPassiveIds: [passiveId] });

/** The reactive exceptions: a trigger in a seat, no meter and no button. */
const reactives: EquipmentDefinition[] = [
  reactive('heartLocket', 'Heart Locket', 'rare', 'ring', 'rally'),
  reactive('moonLocket', 'Moon Locket', 'rare', 'ring', 'moonrise'),
  reactive('undyingEmber', 'Undying Ember', 'epic', 'ring', 'lastLight'),
  reactive('phoenixPlume', 'Phoenix Plume', 'epic', 'robe', 'phoenixFeather'),
];

const RANK: Record<EquipmentRarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };

/** The catalog in rarity order: what every map faucet and every enemy seat draws from. */
export const ITEM_CATALOG: readonly EquipmentDefinition[] = [...actives, ...reactives].sort((a, b) => RANK[a.rarity] - RANK[b.rarity]);
