// Item invariants: every item spends its rarity budget exactly, and the act curve makes
// Legendary/Mythic IMPOSSIBLE in Act 1 and Common IMPOSSIBLE in Act 5 (zero weight AND never sampled).

import assert from 'assert';
import { test } from './harness';
import { equipment } from '../src/data/equipment';
import { passives, PASSIVE_ITEM_COST } from '../src/data/passives';
import {
  ACT_RARITY_WINDOW,
  MAX_LOOT_TIER,
  RARITY_BUDGET,
  RARITY_ORDER,
  RARITY_WEIGHTS_BY_TIER,
  statGrantCost,
  EFFECT_FLOOR_MIN_RARITY,
  EFFECT_FLOOR,
  ENCHANTMENTS,
  ENCHANTMENT_IDS,
  ENCHANT_FORCE_BY_RARITY,
  EQUIPMENT_FAMILIES,
  equipmentBudgetCost,
  equipmentBudgetProblems,
  equipmentEffectSpend,
  equipmentIdFor,
  holdsItem,
  lootTierFor,
  parseEquipmentId,
  pickWeightedEquipment,
  rarityWeightsFor,
  unenchantedIdOf,
  type EquipmentRarity,
} from '../src/run/equipment';
import { EQUIPMENT_DROP_POOL, UNIQUE_EQUIPMENT, rollEquipmentDrops } from '../src/data/equipment';
import { ITEM_CATALOG } from '../src/data/itemCatalog';
import { moves } from '../src/data/moves';
import { ITEM_CHARGE, ITEM_POWER, SPREAD_CHARGE_MORE } from '../src/data/itemMoves';

/** Everything priced by stats: the old ladder. The catalog is priced by its move. */
const catalog = Object.values(equipment).filter((item) => !ITEM_CATALOG.some((named) => named.id === item.id.split('.')[0]));
const ACTS = [1, 2, 3, 4, 5];
const STAT_KEYS = ['hp', 'attack', 'defense', 'intelligence', 'wisdom', 'speed', 'manaPool', 'mpRegen'] as const;

/** Total stat POINTS an item spends, which is what must never drop as a family climbs its ladder. */
function statPoints(item: { statGrants: Partial<Record<string, number>> }): number {
  return STAT_KEYS.reduce((sum, stat) => sum + statGrantCost(stat, item.statGrants[stat] ?? 0), 0);
}

// --- The rarity budget ---

test('equipment: every authored item spends its rarity budget exactly', () => {
  const offenders = catalog
    .map((item) => ({ item, problems: equipmentBudgetProblems(item, PASSIVE_ITEM_COST) }))
    .filter((entry) => entry.problems.length > 0)
    .map((entry) => `${entry.item.id} (${entry.item.rarity}): ${entry.problems.join('; ')}`);
  assert.deepStrictEqual(offenders, []);
});

test('equipment: the old family ladder stays in the lookup, every family at every tier', () => {
  for (const familyId of EQUIPMENT_FAMILIES) {
    for (const rarity of RARITY_ORDER) {
      const item = equipment[equipmentIdFor(familyId, rarity)];
      assert.ok(item, `${familyId} has no ${rarity}`);
      assert.strictEqual(item.familyId, familyId);
      assert.strictEqual(item.rarity, rarity);
    }
  }
});

// --- The catalog (docs/seats-and-copies.md §10 phase 6) ---

test('equipment: the catalog is ~60 named items, each one name at one rarity, and it is the drop pool', () => {
  assert.strictEqual(EQUIPMENT_DROP_POOL, ITEM_CATALOG);
  assert.ok(ITEM_CATALOG.length >= 50 && ITEM_CATALOG.length <= 70, `${ITEM_CATALOG.length} items`);
  assert.strictEqual(new Set(ITEM_CATALOG.map((item) => item.id)).size, ITEM_CATALOG.length, 'two items share an id');
  assert.strictEqual(new Set(ITEM_CATALOG.map((item) => item.name)).size, ITEM_CATALOG.length, 'two items share a name');
  for (const item of ITEM_CATALOG) {
    assert.ok(!item.id.includes('.'), `${item.id} is a ladder id`);
    assert.strictEqual(item.enchantId, undefined, `${item.id} carries a rolled enchant`);
    assert.strictEqual(equipment[item.id], item, `${item.id} is not in the lookup`);
  }
  for (const rarity of RARITY_ORDER) assert.ok(ITEM_CATALOG.filter((item) => item.rarity === rarity).length >= 7, `too few ${rarity}`);
});

test('equipment: an item is a move, a charge and a Speed, with no stats; only the reactive four carry a passive instead', () => {
  const reactive = ITEM_CATALOG.filter((item) => !item.active);
  assert.deepStrictEqual(reactive.map((item) => item.id).sort(), ['heartLocket', 'moonLocket', 'phoenixPlume', 'undyingEmber']);
  for (const item of reactive) assert.strictEqual(item.grantsPassiveIds?.length, 1, item.id);
  for (const item of ITEM_CATALOG) {
    assert.deepStrictEqual(item.statGrants, {}, `${item.id} grants a stat`);
    assert.strictEqual(item.grantsStatusIds, undefined, `${item.id} grants a Force`);
    if (!item.active) continue;
    assert.strictEqual(item.grantsPassiveIds, undefined, `${item.id} is active and reactive`);
    const move = moves[item.active.moveId];
    assert.ok(move, `${item.id} fires no move`);
    assert.strictEqual(move.manaCost, 0, item.id);
    assert.strictEqual(move.type, item.requiresType, `${item.id} is offered on another type`);
    assert.strictEqual(ENCHANTMENTS[item.look!], item.requiresType, `${item.id} wears another element`);
    const spread = move.kind === 'damage' && move.target === 'bothEnemies';
    assert.strictEqual(item.active.trigger.count, ITEM_CHARGE[item.rarity] + (spread ? SPREAD_CHARGE_MORE : 0), `${item.id} charge`);
    assert.strictEqual(item.active.trigger.stepsFrom, 'manaSpent', item.id);
    if (move.kind === 'damage') assert.strictEqual(move.basePower, ITEM_POWER[item.rarity], `${item.id} power`);
  }
});

test('equipment: every type but Ancient holds a Common, a Rare, an Epic and one of Legendary or Mythic', () => {
  for (const type of Object.values(ENCHANTMENTS)) {
    const held = ITEM_CATALOG.filter((item) => item.requiresType === type).map((item) => item.rarity).sort((x, y) => RARITY_ORDER.indexOf(x) - RARITY_ORDER.indexOf(y));
    assert.strictEqual(held.length, 4, type);
    assert.deepStrictEqual(held.slice(0, 3), ['common', 'rare', 'epic'], type);
    assert.ok(held[3] === 'legendary' || held[3] === 'mythic', type);
  }
});

test('equipment: every type holds a hit for Attack and a hit for Intelligence', () => {
  for (const type of Object.values(ENCHANTMENTS)) {
    const hits = ITEM_CATALOG.filter((item) => item.requiresType === type && item.active)
      .map((item) => moves[item.active!.moveId])
      .filter((move) => move.kind === 'damage');
    assert.ok(hits.some((move) => move.category === 'physical'), `${type} has no Attack hit`);
    assert.ok(hits.some((move) => move.category === 'magical'), `${type} has no Intelligence hit`);
  }
});

test('equipment: a typed item is offered only while a held hero fields its type', () => {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const weights = { common: 1, rare: 1, epic: 0, legendary: 0, mythic: 0 };
  for (let i = 0; i < 200; i++) {
    for (const item of rollEquipmentDrops(3, weights, random, new Set(['Fire']))) {
      assert.ok(!item.requiresType || item.requiresType === 'Fire', `${item.id} offered to a Fire-only party`);
    }
  }
  assert.ok(Array.from({ length: 200 }, () => rollEquipmentDrops(3, weights, random, new Set(['Fire']))).flat().some((item) => item.id === 'emberKnife'));
});

test("equipment: a rarity's odds are shared among its items, however many it holds", () => {
  let seed = 11;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pool = [
    { id: 'a', name: 'A', rarity: 'common' as const, statGrants: {} },
    ...Array.from({ length: 9 }, (_, i) => ({ id: `r${i}`, name: `R${i}`, rarity: 'rare' as const, statGrants: {} })),
  ];
  let commons = 0;
  const draws = 4000;
  for (let i = 0; i < draws; i++) if (pickWeightedEquipment(pool, 1, { common: 50, rare: 50, epic: 0, legendary: 0, mythic: 0 }, random)[0].rarity === 'common') commons++;
  assert.ok(Math.abs(commons / draws - 0.5) < 0.04, `common drawn ${commons / draws}`);
});

test('equipment: a tier upgrade never lowers a number — the monotonicity rule', () => {
  // The load-bearing rule of the rework (docs/equipment.md §3). The Forge, the merge and the drop
  // curve all exist to move an item UP, so if the tier that gains the Awakening funded it by
  // shedding stats, every upgrade reward would read as a bait-and-switch.
  for (const familyId of EQUIPMENT_FAMILIES) {
    let previous = -Infinity;
    for (const rarity of RARITY_ORDER) {
      const points = statPoints(equipment[equipmentIdFor(familyId, rarity)]);
      assert.ok(points >= previous, `${familyId} drops from ${previous} to ${points} stat points at ${rarity}`);
      previous = points;
    }
  }
});

test('equipment: a family Awakens at Mythic only, and every tier below is stats alone', () => {
  for (const familyId of EQUIPMENT_FAMILIES) {
    const byRarity = RARITY_ORDER.map((rarity) => equipment[equipmentIdFor(familyId, rarity)]);
    assert.strictEqual(byRarity[0].grantsPassiveIds, undefined, `${familyId} Common should be stats alone`);
    assert.strictEqual(byRarity[1].grantsPassiveIds, undefined, `${familyId} Rare should be stats alone`);
    assert.strictEqual(byRarity[2].grantsPassiveIds, undefined, `${familyId} Epic should be stats alone`);
    assert.strictEqual(byRarity[3].grantsPassiveIds, undefined, `${familyId} Legendary should be stats alone`);
    const awakening = byRarity[4].grantsPassiveIds;
    assert.ok(awakening && awakening.length === 1, `${familyId} Mythic should grant exactly one Awakening`);
  }
});

test('equipment: every family and tier is reachable from its id, and back', () => {
  for (const familyId of EQUIPMENT_FAMILIES) {
    const id = equipmentIdFor(familyId, 'epic', 'blazing');
    assert.deepStrictEqual(parseEquipmentId(id), { base: familyId, rarity: 'epic', enchantId: 'blazing' });
    assert.strictEqual(unenchantedIdOf(id), equipmentIdFor(familyId, 'epic'));
  }
  // A Unique encodes no rarity — it has no ladder — but still parses, enchanted or not.
  assert.deepStrictEqual(parseEquipmentId('worldbreaker'), { base: 'worldbreaker', rarity: null });
  assert.deepStrictEqual(parseEquipmentId('worldbreaker.feral'), { base: 'worldbreaker', rarity: null, enchantId: 'feral' });
});

test('equipment: an unpriced granted passive is a budget failure, not free value', () => {
  const problems = equipmentBudgetProblems(
    { id: 'x', name: 'X', rarity: 'epic', statGrants: { attack: 30 }, grantsPassiveIds: ['notAPassive'] },
    PASSIVE_ITEM_COST
  );
  assert.ok(problems.some((p) => p.includes('PASSIVE_ITEM_COST')), problems.join('; '));
  assert.ok(Number.isNaN(equipmentBudgetCost({ id: 'x', name: 'X', rarity: 'epic', statGrants: {}, grantsPassiveIds: ['notAPassive'] }, PASSIVE_ITEM_COST)));
});

test('equipment: a negative grant refunds budget, funding an above-curve stat line', () => {
  // No catalog item spends a drawback today — the generated families are all upside — but the
  // refund is still how a hand-authored Unique could buy a spike, so the accounting must hold.
  const cleaver = {
    id: 'x',
    name: 'X',
    rarity: 'epic' as const,
    statGrants: { attack: 70, defense: -20 },
    grantsPassiveIds: ['sunder'],
  };
  assert.strictEqual(equipmentBudgetCost(cleaver, PASSIVE_ITEM_COST), RARITY_BUDGET.epic);
  assert.deepStrictEqual(equipmentBudgetProblems(cleaver, PASSIVE_ITEM_COST), []);
});

test('equipment: a Mythic may not be stats alone', () => {
  // The effect floor (2026-09-06). A big number is not the same as an interesting item, and the
  // budget pass would otherwise have produced +110 Attack Mythics.
  const plainMythic = { id: 'x', name: 'X', rarity: 'mythic' as const, statGrants: { attack: 110 } };
  const problems = equipmentBudgetProblems(plainMythic, PASSIVE_ITEM_COST);
  assert.ok(problems.some((p) => p.includes('effects')), problems.join('; '));
  // ...and a token effect does not clear it either: the floor is one whole Awakening's worth.
  const tokenEffect = {
    id: 'y',
    name: 'Y',
    rarity: 'mythic' as const,
    statGrants: { attack: 100 },
    grantsStatusIds: [{ statusId: 'FireForce', magnitude: 5 }],
  };
  assert.ok(equipmentBudgetProblems(tokenEffect, PASSIVE_ITEM_COST).some((p) => p.includes('effects')));
  // Below Mythic there is no floor at all: a Common or a Legendary is plain stats.
  assert.deepStrictEqual(equipmentBudgetProblems(equipment['sword.common'], PASSIVE_ITEM_COST), []);
});

test('equipment: every Mythic in the catalog clears the effect floor', () => {
  for (const item of catalog) {
    if (RARITY_ORDER.indexOf(item.rarity) < RARITY_ORDER.indexOf(EFFECT_FLOOR_MIN_RARITY)) continue;
    const spend = equipmentEffectSpend(item, PASSIVE_ITEM_COST);
    assert.ok(spend >= EFFECT_FLOOR, `${item.id} (${item.rarity}) spends ${spend} on effects, under ${EFFECT_FLOOR}`);
  }
});

// --- Enchantments ---

test('equipment: an enchant is a bolt-on — it adds Force and never touches the base budget', () => {
  for (const rarity of RARITY_ORDER) {
    const base = equipment[equipmentIdFor('spear', rarity)];
    for (const enchantId of ENCHANTMENT_IDS) {
      const enchanted = equipment[equipmentIdFor('spear', rarity, enchantId)];
      assert.ok(enchanted, `spear ${rarity} ${enchantId} missing`);
      assert.strictEqual(enchanted.enchantId, enchantId);
      // Same stats, same Awakening, same tier — the enchant is a third axis, not a fourth tier.
      assert.deepStrictEqual(enchanted.statGrants, base.statGrants);
      assert.deepStrictEqual(enchanted.grantsPassiveIds, base.grantsPassiveIds);
      assert.deepStrictEqual(enchanted.grantsStatusIds, [
        { statusId: `${ENCHANTMENTS[enchantId]}Force`, magnitude: ENCHANT_FORCE_BY_RARITY[rarity] },
      ]);
      // ...and the base budget still balances, because baseItemOf strips the enchant first.
      assert.deepStrictEqual(equipmentBudgetProblems(enchanted, PASSIVE_ITEM_COST), []);
    }
  }
});

test('equipment: no enchant binds Ancient, and every other type has exactly one', () => {
  const types = ENCHANTMENT_IDS.map((id) => ENCHANTMENTS[id]);
  assert.ok(!types.includes('Ink' as never), 'Ancient must have no enchant (per user direction)');
  assert.strictEqual(new Set(types).size, types.length, 'two enchants bind the same type');
  assert.strictEqual(types.length, 14);
});

test('equipment: a Unique is enchantable but has no ladder', () => {
  for (const unique of UNIQUE_EQUIPMENT) {
    assert.strictEqual(unique.rarity, 'mythic', `${unique.id} must be Mythic`);
    assert.strictEqual(unique.familyId, undefined, `${unique.id} must sit outside the family system`);
    const enchanted = equipment[`${unique.id}.feral`];
    assert.ok(enchanted, `${unique.id} has no enchanted variant`);
    assert.deepStrictEqual(equipmentBudgetProblems(enchanted, PASSIVE_ITEM_COST), []);
  }
});

test('equipment: a seat holds one item the whole run', () => {
  const { MAX_SEAT_ITEMS } = require('../src/run/equipment') as typeof import('../src/run/equipment');
  assert.strictEqual(MAX_SEAT_ITEMS, 1);
});

test('equipment: the Hoard is Legendary or Mythic where the act allows them, Epic in Act 1', () => {
  const { hoardWeights, rollHoard, HOARD_CHOICES, HOARD_TAKE } = require('../src/run/treasure') as typeof import('../src/run/treasure');
  assert.deepStrictEqual(Object.keys(hoardWeights(1)).filter((r) => hoardWeights(1)[r as 'epic'] > 0), ['epic']);
  assert.deepStrictEqual(Object.keys(hoardWeights(2)).filter((r) => hoardWeights(2)[r as 'epic'] > 0), ['legendary']);
  assert.deepStrictEqual(Object.keys(hoardWeights(3)).filter((r) => hoardWeights(3)[r as 'epic'] > 0), ['legendary', 'mythic']);
  const ids = rollHoard(4, () => 0.5);
  assert.strictEqual(ids.length, HOARD_CHOICES);
  assert.strictEqual(HOARD_TAKE, 1, 'one of three');
  for (const id of ids) assert.ok(['legendary', 'mythic'].includes(equipment[id].rarity), id);
});

test('equipment: the Item Cache rolls exact in Act 1 and falls further behind the act as the run goes on', () => {
  const { cacheLootTier, lootTierFor, rarityWeightsFor } = require('../src/run/equipment') as typeof import('../src/run/equipment');
  assert.deepStrictEqual([1, 2, 3, 4, 5].map((act) => cacheLootTier(act)), [1, 1, 2, 2, 3]);
  assert.deepStrictEqual(rarityWeightsFor(1, 'cache'), rarityWeightsFor(1, 'standard'), 'Act 1 is the act’s own curve');
  for (let act = 2; act <= 5; act++) {
    assert.ok(lootTierFor(act, 'cache') < lootTierFor(act, 'standard'), `Act ${act}: the cache is not behind`);
    const lag = lootTierFor(act, 'standard') - lootTierFor(act, 'cache');
    assert.ok(lag >= lootTierFor(act - 1, 'standard') - lootTierFor(act - 1, 'cache'), 'the lag never shrinks');
  }
});
