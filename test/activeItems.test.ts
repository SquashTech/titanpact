// Active items (docs/active-items.md, docs/spark.md): fired free as a bonus action at the item's own
// Speed, for Spark — one pool a side, earned by Mana any of its heroes spends, gone when the fight ends.

import * as assert from 'assert';
import { test } from './harness';
import { createFightState, withFullPools } from './fixtures';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { equipment } from '../src/data/equipment';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { previewOrder } from '../src/engine/combat/priority';
import type { Action } from '../src/engine/combat/actions';
import type { CombatState, CombatItem } from '../src/engine/state';
import { itemReady } from '../src/engine/state';
import type { CombatEvent } from '../src/engine/events';
import type { EquipmentDefinition } from '../src/run/equipment';
import { buildCombatState } from '../src/run/buildCombatState';
import { MANA_PER_SPARK, SPARK_CAP, sparkOf } from '../src/engine/combat/spark';
import { pickSquad } from '../src/run/squad';
import { addRosterEntry, createRosterEntry, createRunState, type RunState } from '../src/run/state';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

const strike = Object.values(moves).find(
  (m) => m.kind === 'damage' && m.target === 'singleEnemy' && m.manaCost > 0 && !m.switchesUserOut && !m.requiresTargetStatus && !m.chargesPerFight && !m.firstTurnOnly
)!;

function withItem(state: CombatState, id: string, item: Partial<CombatItem>): CombatState {
  const full: CombatItem = { itemId: 'testBlade', moveId: strike.id, sparkCost: 2, speed: 50, ...item };
  return { ...state, combatants: { ...state.combatants, [id]: { ...state.combatants[id], item: full } } };
}

function withSpark(state: CombatState, side: 'A' | 'B', count: number, mana = 0): CombatState {
  return { ...state, spark: { ...state.spark, [side]: { count, mana } } };
}

function fixture(seed: number): CombatState {
  const state = createFightState(
    seed,
    [
      { combatantId: 'a1', heroId: 'cinderKnight', side: 'A' },
      { combatantId: 'a2', heroId: 'tidecaller', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'packAlpha', side: 'B' },
    ]
  );
  const combatants = Object.fromEntries(
    Object.entries(state.combatants).map(([id, c]) => [id, withFullPools({ ...c, statModifiers: { ...c.statModifiers, manaPool: 999, hp: 2000 } })])
  );
  return { ...state, combatants };
}

const cast = (combatantId: string, target = 'b1'): Action => ({ kind: 'move', combatantId, moveId: strike.id, declaredTarget: target });
const fire = (combatantId: string, target = 'b1'): Action => ({ kind: 'item', combatantId, declaredTarget: target });
const ofType = <T extends CombatEvent['type']>(events: CombatEvent[], type: T) => events.filter((e) => e.type === type) as Extract<CombatEvent, { type: T }>[];

test('spark: Mana any hero spends earns Spark at the rate, the remainder carried toward the next', () => {
  const state = fixture(1);
  const after = resolveRound(state, [cast('a1'), cast('a2')], config);
  const spent = 2 * strike.manaCost;
  assert.deepStrictEqual(sparkOf(after.state, 'A'), { count: Math.floor(spent / MANA_PER_SPARK), mana: spent % MANA_PER_SPARK });
  assert.ok(ofType(after.events, 'SparkChanged').every((e) => e.side === 'A'));
  assert.deepStrictEqual(sparkOf(after.state, 'B'), { count: 0, mana: 0 }, 'each side earns its own');
});

test('spark: a side holds at most the cap, and Mana spent while full earns nothing', () => {
  const state = withSpark(fixture(2), 'A', SPARK_CAP);
  const after = resolveRound(state, [cast('a1')], config);
  assert.deepStrictEqual(sparkOf(after.state, 'A'), { count: SPARK_CAP, mana: 0 });
  assert.strictEqual(ofType(after.events, 'SparkChanged').length, 0);
});

test('spark: a Rest earns nothing', () => {
  const after = resolveRound(fixture(2), [{ kind: 'rest', combatantId: 'a1' }], config);
  assert.deepStrictEqual(sparkOf(after.state, 'A'), { count: 0, mana: 0 });
});

test('active items: an item its side cannot pay for is refused and spends nothing', () => {
  const state = withSpark(withItem(fixture(3), 'a1', { sparkCost: 3 }), 'A', 2);
  assert.ok(!itemReady(state, state.combatants.a1));
  const after = resolveRound(state, [fire('a1')], config);
  assert.ok(ofType(after.events, 'ActionBlocked').some((e) => e.reason === 'itemNotReady'));
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 0);
  assert.strictEqual(sparkOf(after.state, 'A').count, 2);
  assert.strictEqual(after.state.combatants.b1.currentHp, state.combatants.b1.currentHp);
});

test('active items: a paid item fires as a bonus action beside the hero\'s own, costs no Mana and spends its Spark', () => {
  const state = withSpark(withItem(fixture(4), 'a1', { sparkCost: 2 }), 'A', 3);
  const after = resolveRound(state, [cast('a1'), fire('a1')], config);
  const ordered = ofType(after.events, 'RoundOrdered')[0];
  assert.deepStrictEqual(ordered.order.filter((o) => o.combatantId === 'a1').map((o) => o.kind).sort(), ['item', 'move']);
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 1);
  assert.strictEqual(ofType(after.events, 'MoveUsed').filter((e) => e.combatantId === 'a1').length, 1, 'the item is not a MoveUsed');
  assert.strictEqual(ofType(after.events, 'DamageDealt').filter((e) => e.sourceCombatantId === 'a1').length, 2);
  const paid = ofType(after.events, 'ManaChanged').filter((e) => e.combatantId === 'a1' && e.newMana < e.previousMana);
  assert.deepStrictEqual(paid.map((e) => e.previousMana - e.newMana), [strike.manaCost], 'only the move paid');
  assert.ok(ofType(after.events, 'SparkChanged').some((e) => e.previousCount - e.newCount === 2));
});

test('active items: two items a round draw on the one pool', () => {
  let state = withItem(withItem(fixture(5), 'a1', { sparkCost: 2 }), 'a2', { sparkCost: 2 });
  state = withSpark(state, 'A', 3);
  const after = resolveRound(state, [fire('a1'), fire('a2')], config);
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 1, 'the second is refused');
  assert.strictEqual(sparkOf(after.state, 'A').count, 1);
});

test('active items: the item takes its own place in the order, by its own Speed', () => {
  const fast = withSpark(withItem(fixture(5), 'a2', { speed: 9999 }), 'A', 2);
  const first = ofType(resolveRound(fast, [cast('b1', 'a1'), cast('b2', 'a1'), fire('a2')], config).events, 'RoundOrdered')[0].order;
  assert.deepStrictEqual([first[0].combatantId, first[0].kind], ['a2', 'item']);
  const slow = withSpark(withItem(fixture(5), 'a2', { speed: 0 }), 'A', 2);
  const last = ofType(resolveRound(slow, [cast('b1', 'a1'), cast('b2', 'a1'), fire('a2')], config).events, 'RoundOrdered')[0].order;
  assert.deepStrictEqual([last[last.length - 1].combatantId, last[last.length - 1].kind], ['a2', 'item']);
});

test('active items: the order preview shows a declared item as an entry of its own', () => {
  const state = withSpark(withItem(fixture(6), 'a1', { speed: 9999 }), 'A', 2);
  const preview = previewOrder(state, heroes, ['a1', 'a2', 'b1', 'b2'], [cast('a1'), fire('a1')], moves, fieldEffects, passives, statuses);
  assert.strictEqual(preview.entries.length, 5);
  assert.deepStrictEqual([preview.entries[0].combatantId, preview.entries[0].item], ['a1', true]);
});

test('active items: Daze stops the hero\'s move, not its item', () => {
  let state = withSpark(withItem(fixture(7), 'a1', {}), 'A', 2);
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, statuses: { ...state.combatants.a1.statuses, Daze: { statusId: 'Daze', magnitude: 1 } as never } } } };
  const after = resolveRound(state, [cast('a1'), fire('a1')], config);
  assert.ok(ofType(after.events, 'ActionBlocked').some((e) => e.reason === 'dazed'));
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 1);
});

test('active items: one item a hero a round', () => {
  const state = withSpark(withItem(fixture(8), 'a1', {}), 'A', SPARK_CAP);
  const after = resolveRound(state, [fire('a1'), fire('a1')], config);
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 1);
  assert.ok(ofType(after.events, 'ActionBlocked').some((e) => e.reason === 'itemNotReady'));
});

test('active items: a holder knocked out before its item resolves spends no Spark', () => {
  let state = withSpark(withItem(fixture(9), 'a1', { speed: 0 }), 'A', 2);
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, currentHp: 1 } } };
  const after = resolveRound(state, [cast('b1', 'a1'), fire('a1')], config);
  assert.ok(after.state.combatants.a1.fainted);
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 0);
  assert.strictEqual(sparkOf(after.state, 'A').count, 2);
});

// --- The run ---

const testBlade: EquipmentDefinition = {
  id: 'testBlade',
  name: 'Test Blade',
  rarity: 'common',
  statGrants: {},
  active: { moveId: strike.id, sparkCost: 1, speed: 50 },
};
const lookup = { ...equipment, testBlade };

function seedRun(ids: string[]): RunState {
  let run = createRunState();
  for (const id of ids) run = addRosterEntry(run, createRosterEntry(id, id, heroes[id].moveIds));
  return run;
}

function fight(run: RunState): CombatState {
  const ai = seedRun(['ironWarden']);
  return buildCombatState(1, heroes, lookup, [
    { side: 'A', squad: pickSquad(run.roster, run.roster.map((r) => r.rosterId), run.roster.length), roster: run.roster },
    { side: 'B', squad: pickSquad(ai.roster, ['ironWarden']), roster: ai.roster },
  ]);
}

test('active items: a fight places the seat\'s item, and every fight opens with no Spark', () => {
  const run = seedRun(['cinderKnight', 'tidecaller']);
  const armed = { ...run, roster: run.roster.map((e, i) => (i === 0 ? { ...e, equipment: ['testBlade'] } : e)) };
  const state = fight(armed);
  assert.deepStrictEqual(state.combatants['A:cinderKnight'].item, { moveId: strike.id, sparkCost: 1, speed: 50, itemId: 'testBlade' });
  assert.strictEqual(state.combatants['A:tidecaller'].item, undefined);
  assert.deepStrictEqual(sparkOf(state, 'A'), { count: 0, mana: 0 });
});

test('active items: every item costs at least one Spark, a rarer one no less than a commoner', () => {
  const { ITEM_SPARK } = require('../src/data/itemMoves') as typeof import('../src/data/itemMoves');
  const order = ['common', 'rare', 'epic', 'legendary', 'mythic'] as const;
  for (let i = 1; i < order.length; i++) assert.ok(ITEM_SPARK[order[i]] >= ITEM_SPARK[order[i - 1]]);
  for (const item of Object.values(equipment)) if (item.active) assert.ok(item.active.sparkCost >= 1 && item.active.sparkCost <= SPARK_CAP, item.id);
});

test('active items: an item hits with the stat its sprite does, whoever holds it', () => {
  const { moveForHero } = require('../src/engine/state') as typeof import('../src/engine/state');
  const sword = moves[equipment.ironSword.active!.moveId];
  const staff = moves[equipment.lightningRod.active!.moveId];
  const caster = Object.values(heroes).find((h) => h.baseStats.intelligence > h.baseStats.attack)!;
  const brawler = Object.values(heroes).find((h) => h.baseStats.attack > h.baseStats.intelligence)!;
  assert.strictEqual(moveForHero(sword, caster).category, 'physical');
  assert.strictEqual(moveForHero(staff, brawler).category, 'magical');
});

test('active items: the enemy fires an item its side can pay for, holds one it cannot, and holds a heal until an ally is under half', () => {
  const { pickAiItemAction } = require('../src/run/ai') as typeof import('../src/run/ai');
  const ctx = { heroes, moves, statuses, typeChart, moveIdsFor: () => [strike.id], random: () => 0 };
  const base = fixture(3);
  assert.strictEqual(pickAiItemAction(withItem(base, 'b1', {}), 'b1', ctx), null, 'no Spark');
  const fired = pickAiItemAction(withSpark(withItem(base, 'b1', {}), 'B', 2), 'b1', ctx);
  assert.strictEqual(fired?.kind, 'item');
  assert.ok(['a1', 'a2'].includes(fired!.declaredTarget!));

  const healItem = { itemId: 'rainChime', moveId: equipment.rainChime.active!.moveId, sparkCost: 3 };
  const healthy = withSpark(withItem(base, 'b1', healItem), 'B', 3);
  assert.strictEqual(pickAiItemAction(healthy, 'b1', ctx), null, 'everyone is above half');
  const hurt = { ...healthy, combatants: { ...healthy.combatants, b2: { ...healthy.combatants.b2, currentHp: 10 } } };
  assert.strictEqual(pickAiItemAction(hurt, 'b1', ctx)?.kind, 'item');
});
