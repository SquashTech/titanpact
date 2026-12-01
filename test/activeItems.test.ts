// Active items (docs/active-items.md): a meter filled by Mana the holder spends, fired free as a
// bonus action at the item's own Speed, carried across an act's fights and emptied at its end.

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
import { recordWounds } from '../src/run/wounds';
import { advanceToNextAct } from '../src/run/runProgress';
import { pickSquad } from '../src/run/squad';
import { addRosterEntry, createRosterEntry, createRunState, seatFromReserve, type RunState } from '../src/run/state';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

const strike = Object.values(moves).find(
  (m) => m.kind === 'damage' && m.target === 'singleEnemy' && m.manaCost > 0 && !m.switchesUserOut && !m.requiresTargetStatus && !m.chargesPerFight && !m.firstTurnOnly
)!;

function withItem(state: CombatState, id: string, item: Partial<CombatItem>): CombatState {
  const full: CombatItem = { itemId: 'testBlade', moveId: strike.id, chargeCost: 60, speed: 50, charge: 0, ...item };
  return { ...state, combatants: { ...state.combatants, [id]: { ...state.combatants[id], item: full } } };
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

test('active items: the meter fills by the Mana a cast spends, and never past full', () => {
  let state = withItem(fixture(1), 'a1', { chargeCost: strike.manaCost + 5 });
  const first = resolveRound(state, [cast('a1')], config);
  state = first.state;
  assert.strictEqual(state.combatants.a1.item!.charge, strike.manaCost);
  const charged = ofType(first.events, 'ItemChargeChanged');
  assert.strictEqual(charged.length, 1);
  assert.strictEqual(charged[0].newCharge, strike.manaCost);
  state = resolveRound(state, [cast('a1')], config).state;
  assert.strictEqual(state.combatants.a1.item!.charge, strike.manaCost + 5);
  assert.ok(itemReady(state.combatants.a1));
});

test('active items: a Rest charges nothing', () => {
  const state = withItem(fixture(2), 'a1', {});
  const after = resolveRound(state, [{ kind: 'rest', combatantId: 'a1' }], config);
  assert.strictEqual(after.state.combatants.a1.item!.charge, 0);
  assert.strictEqual(ofType(after.events, 'ItemChargeChanged').length, 0);
});

test('active items: an item short of full is refused and spends nothing', () => {
  const state = withItem(fixture(3), 'a1', { charge: 59 });
  const after = resolveRound(state, [fire('a1')], config);
  assert.ok(ofType(after.events, 'ActionBlocked').some((e) => e.reason === 'itemNotReady'));
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 0);
  assert.strictEqual(after.state.combatants.a1.item!.charge, 59);
  assert.strictEqual(after.state.combatants.b1.currentHp, state.combatants.b1.currentHp);
});

test('active items: a full item fires as a bonus action beside the hero\'s own, costs no Mana and empties the meter', () => {
  const state = withItem(fixture(4), 'a1', { charge: 60 });
  const after = resolveRound(state, [cast('a1'), fire('a1')], config);
  const ordered = ofType(after.events, 'RoundOrdered')[0];
  assert.deepStrictEqual(ordered.order.filter((o) => o.combatantId === 'a1').map((o) => o.kind).sort(), ['item', 'move']);
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 1);
  assert.strictEqual(ofType(after.events, 'MoveUsed').filter((e) => e.combatantId === 'a1').length, 1, 'the item is not a MoveUsed');
  assert.strictEqual(ofType(after.events, 'DamageDealt').filter((e) => e.sourceCombatantId === 'a1').length, 2);
  const paid = ofType(after.events, 'ManaChanged').filter((e) => e.combatantId === 'a1' && e.newMana < e.previousMana);
  assert.deepStrictEqual(paid.map((e) => e.previousMana - e.newMana), [strike.manaCost], 'only the move paid');
  // Emptied by the firing, then refilled by the hero's own cast if that resolved after it.
  const charges = ofType(after.events, 'ItemChargeChanged');
  assert.ok(charges.some((e) => e.previousCharge === 60 && e.newCharge === 0));
  assert.ok(after.state.combatants.a1.item!.charge < 60);
});

test('active items: the item takes its own place in the order, by its own Speed', () => {
  const fast = withItem(fixture(5), 'a2', { charge: 60, speed: 9999 });
  const first = ofType(resolveRound(fast, [cast('b1', 'a1'), cast('b2', 'a1'), fire('a2')], config).events, 'RoundOrdered')[0].order;
  assert.deepStrictEqual([first[0].combatantId, first[0].kind], ['a2', 'item']);
  const slow = withItem(fixture(5), 'a2', { charge: 60, speed: 0 });
  const last = ofType(resolveRound(slow, [cast('b1', 'a1'), cast('b2', 'a1'), fire('a2')], config).events, 'RoundOrdered')[0].order;
  assert.deepStrictEqual([last[last.length - 1].combatantId, last[last.length - 1].kind], ['a2', 'item']);
});

test('active items: the order preview shows a declared item as an entry of its own', () => {
  const state = withItem(fixture(6), 'a1', { charge: 60, speed: 9999 });
  const preview = previewOrder(state, heroes, ['a1', 'a2', 'b1', 'b2'], [cast('a1'), fire('a1')], moves, fieldEffects, passives, statuses);
  assert.strictEqual(preview.entries.length, 5);
  assert.deepStrictEqual([preview.entries[0].combatantId, preview.entries[0].item], ['a1', true]);
});

test('active items: Daze stops the hero\'s move, not its item', () => {
  let state = withItem(fixture(7), 'a1', { charge: 60 });
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, statuses: { ...state.combatants.a1.statuses, Daze: { statusId: 'Daze', magnitude: 1 } as never } } } };
  const after = resolveRound(state, [cast('a1'), fire('a1')], config);
  assert.ok(ofType(after.events, 'ActionBlocked').some((e) => e.reason === 'dazed'));
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 1);
});

test('active items: one item a hero a round', () => {
  const state = withItem(fixture(8), 'a1', { charge: 60 });
  const after = resolveRound(state, [fire('a1'), fire('a1')], config);
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 1);
  assert.ok(ofType(after.events, 'ActionBlocked').some((e) => e.reason === 'itemNotReady'));
});

test('active items: a holder knocked out before its item resolves keeps the charge', () => {
  let state = withItem(fixture(9), 'a1', { charge: 60, speed: 0 });
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, currentHp: 1 } } };
  const after = resolveRound(state, [cast('b1', 'a1'), fire('a1')], config);
  assert.ok(after.state.combatants.a1.fainted);
  assert.strictEqual(ofType(after.events, 'ItemUsed').length, 0);
  assert.strictEqual(after.state.combatants.a1.item!.charge, 60);
});

// --- The run: the meter on the roster entry ---

const testBlade: EquipmentDefinition = {
  id: 'testBlade',
  name: 'Test Blade',
  rarity: 'common',
  statGrants: {},
  active: { moveId: strike.id, chargeCost: 60, speed: 50 },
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

test('active items: a fight places the seat\'s item with the charge it carried, and writes the meter back', () => {
  const run = seedRun(['cinderKnight', 'tidecaller']);
  const armed = { ...run, roster: run.roster.map((e, i) => (i === 0 ? { ...e, equipment: ['testBlade'], itemCharge: 40 } : e)) };
  const state = fight(armed);
  assert.deepStrictEqual(state.combatants['A:cinderKnight'].item, { moveId: strike.id, chargeCost: 60, speed: 50, itemId: 'testBlade', charge: 40 });
  assert.strictEqual(state.combatants['A:tidecaller'].item, undefined);
  const later = withItem(state, 'A:cinderKnight', { charge: 55 });
  assert.strictEqual(recordWounds(armed, later, 'A', heroes).roster[0].itemCharge, 55);
});

test('active items: the act\'s end empties every meter', () => {
  const run = seedRun(['cinderKnight', 'tidecaller']);
  const charged = { ...run, roster: run.roster.map((e) => ({ ...e, itemCharge: 50 })) };
  assert.ok(advanceToNextAct(charged, 3).roster.every((e) => !e.itemCharge));
});

test('active items: a swap leaves the meter with the seat', () => {
  const run = seedRun(['cinderKnight', 'tidecaller']);
  const withReserve = {
    ...run,
    roster: run.roster.map((e, i) => (i === 0 ? { ...e, equipment: ['testBlade'], itemCharge: 30 } : e)),
    reserve: [createRosterEntry('ironWarden', 'ironWarden', heroes.ironWarden.moveIds)],
  };
  const swapped = seatFromReserve(withReserve, 'ironWarden', 'cinderKnight');
  const seated = swapped.roster.find((e) => e.rosterId === 'ironWarden')!;
  assert.deepStrictEqual([seated.equipment, seated.itemCharge], [['testBlade'], 30]);
  assert.strictEqual(swapped.reserve.find((e) => e.rosterId === 'cinderKnight')!.itemCharge, 0);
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

test('active items: the enemy fires a full item, holds an empty one, and holds a heal until an ally is under half', () => {
  const { pickAiItemAction } = require('../src/run/ai') as typeof import('../src/run/ai');
  const ctx = { heroes, moves, statuses, typeChart, moveIdsFor: () => [strike.id], random: () => 0 };
  const base = fixture(3);
  assert.strictEqual(pickAiItemAction(withItem(base, 'b1', { charge: 10 }), 'b1', ctx), null);
  const fired = pickAiItemAction(withItem(base, 'b1', { charge: 60 }), 'b1', ctx);
  assert.strictEqual(fired?.kind, 'item');
  assert.ok(['a1', 'a2'].includes(fired!.declaredTarget!));

  const healItem = { itemId: 'rainChime', moveId: equipment.rainChime.active!.moveId, chargeCost: 120, charge: 120 };
  const healthy = withItem(base, 'b1', healItem);
  assert.strictEqual(pickAiItemAction(healthy, 'b1', ctx), null, 'everyone is above half');
  const hurt = { ...healthy, combatants: { ...healthy.combatants, b2: { ...healthy.combatants.b2, currentHp: 10 } } };
  assert.strictEqual(pickAiItemAction(hurt, 'b1', ctx)?.kind, 'item');
});
