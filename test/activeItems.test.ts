// Items fire on their own (docs/item-triggers.md): each action's events fill every held item's
// trigger, and a full one's payoff resolves right after, free, aimed at what the trigger touched.

import * as assert from 'assert';
import * as fs from 'fs';
import { test } from './harness';
import { GUARDIAN_ITEMS, ITEM_CATALOG } from '../src/data/itemCatalog';
import { createFightState, withFullPools } from './fixtures';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { equipment } from '../src/data/equipment';
import { finishingBlow, hitsBothFoes, inflicts, landsHit, spendsMana, switchesIn, takesHit } from '../src/data/itemTriggers';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { activeItemFits, kitFillsTrigger } from '../src/run/itemFit';
import { triggerPhrase } from '../src/view/shared/itemTriggerText';
import type { Action } from '../src/engine/combat/actions';
import type { ItemTrigger, MoveDefinition } from '../src/engine/content';
import type { CombatState } from '../src/engine/state';
import type { CombatEvent } from '../src/engine/events';
import type { EquipmentDefinition } from '../src/run/equipment';
import { buildCombatState } from '../src/run/buildCombatState';
import { pickSquad } from '../src/run/squad';
import { addRosterEntry, createRosterEntry, createRunState, type RunState } from '../src/run/state';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

const plain = (m: MoveDefinition) => m.manaCost > 0 && !m.switchesUserOut && !m.requiresTargetStatus && !m.chargesPerFight && !m.firstTurnOnly && !m.typeFollowsUser && !m.hitCount && !m.priority;
const riders = (m: MoveDefinition) => (Array.isArray(m.statusApplication) ? m.statusApplication : m.statusApplication ? [m.statusApplication] : []);
const strike = Object.values(moves).find((m) => plain(m) && m.kind === 'damage' && m.target === 'singleEnemy' && m.category === 'physical' && riders(m).length === 0 && !m.statDeltas)!;
const burner = Object.values(moves).find((m) => plain(m) && m.kind === 'damage' && m.target === 'singleEnemy' && riders(m).some((r) => r.statusId === 'Burn' && r.chance === undefined && r.target === 'moveTarget'))!;
const spread = Object.values(moves).find((m) => plain(m) && m.kind === 'damage' && m.target === 'bothEnemies' && riders(m).length === 0)!;

function withItem(state: CombatState, id: string, trigger: ItemTrigger, filled = 0, moveId = strike.id): CombatState {
  return { ...state, combatants: { ...state.combatants, [id]: { ...state.combatants[id], item: { itemId: 'testBlade', moveId, trigger, filled } } } };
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

const cast = (combatantId: string, target = 'b1', move = strike): Action => ({ kind: 'move', combatantId, moveId: move.id, declaredTarget: target });
const ofType = <T extends CombatEvent['type']>(events: CombatEvent[], type: T) => events.filter((e) => e.type === type) as Extract<CombatEvent, { type: T }>[];
const firedBy = (events: CombatEvent[], id: string) => ofType(events, 'ItemFired').filter((e) => e.combatantId === id);

test('item triggers: the Mana its holder pays fills it; a partner\'s fills nothing', () => {
  const state = withItem(fixture(2), 'a1', spendsMana(500));
  const after = resolveRound(state, [cast('a1'), cast('a2')], config);
  assert.strictEqual(after.state.combatants.a1.item?.filled, strike.manaCost);
  assert.deepStrictEqual(ofType(after.events, 'ItemChargeChanged').map((e) => [e.combatantId, e.previous, e.next]), [['a1', 0, strike.manaCost]]);
});

test('item triggers: a full meter fires on its own right after the action that filled it, free, and empties', () => {
  const state = withItem(fixture(4), 'a1', spendsMana(strike.manaCost));
  const after = resolveRound(state, [cast('a1', 'b2')], config);
  const types = after.events.map((e) => e.type);
  const used = types.indexOf('MoveUsed');
  const fired = types.indexOf('ItemFired');
  assert.ok(used >= 0 && fired > used, 'the payoff follows the move');
  assert.strictEqual(firedBy(after.events, 'a1').length, 1);
  assert.strictEqual(ofType(after.events, 'MoveUsed').length, 1, 'the payoff is not a MoveUsed');
  const paid = ofType(after.events, 'ManaChanged').filter((e) => e.combatantId === 'a1' && e.newMana < e.previousMana);
  assert.deepStrictEqual(paid.map((e) => e.previousMana - e.newMana), [strike.manaCost], 'only the move paid');
  assert.deepStrictEqual(ofType(after.events, 'DamageDealt').map((e) => e.targetCombatantId), ['b2', 'b2'], 'aimed at the foe the move struck');
  assert.strictEqual(after.state.combatants.a1.item?.filled, 0);
});

test('item triggers: nothing is declared and nothing takes a place in the order', () => {
  const state = withItem(fixture(5), 'a1', spendsMana(1));
  const after = resolveRound(state, [cast('a1'), cast('b1', 'a2')], config);
  assert.deepStrictEqual(ofType(after.events, 'RoundOrdered')[0].order.map((o) => o.kind), ['move', 'move']);
  assert.strictEqual(firedBy(after.events, 'a1').length, 1);
});

test('item triggers: a payoff never fills a meter, its own or another\'s', () => {
  let state = withItem(fixture(6), 'a1', landsHit('physical', 1));
  state = withItem(state, 'a2', takesHit(5));
  const after = resolveRound(state, [cast('a1')], config);
  assert.strictEqual(firedBy(after.events, 'a1').length, 1);
  assert.strictEqual(after.state.combatants.a1.item?.filled, 0, 'its own hit did not refill it');
});

test('item triggers: an item fires once a round, holding full until the next', () => {
  const state = withItem(fixture(7), 'a1', takesHit(1));
  const first = resolveRound(state, [cast('b1', 'a1'), cast('b2', 'a1')], config);
  assert.strictEqual(firedBy(first.events, 'a1').length, 1);
  assert.strictEqual(first.state.combatants.a1.item?.filled, 1, 'the second hit filled it again');
  const second = resolveRound(first.state, [cast('a2')], config);
  assert.strictEqual(firedBy(second.events, 'a1').length, 1, 'it fires after the next round\'s first action');
});

test('item triggers: a hit taken aims the payoff at the striker, and Daze does not stop it', () => {
  let state = withItem(fixture(8), 'a1', takesHit(1));
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, statuses: { ...state.combatants.a1.statuses, Daze: { statusId: 'Daze', magnitude: 1 } as never } } } };
  const after = resolveRound(state, [cast('a1'), cast('b2', 'a1')], config);
  assert.ok(ofType(after.events, 'ActionBlocked').some((e) => e.reason === 'dazed'));
  const payoffHits = ofType(after.events, 'DamageDealt').filter((e) => e.sourceCombatantId === 'a1');
  assert.deepStrictEqual(payoffHits.map((e) => e.targetCombatantId), ['b2']);
});

test('item triggers: a status counts only when the holder lands it on a foe, once a target', () => {
  const state = withItem(fixture(9), 'a1', inflicts('Burn', 2));
  const once = resolveRound(state, [cast('a1', 'b1', burner)], config);
  assert.strictEqual(once.state.combatants.a1.item?.filled, 1);
  assert.strictEqual(firedBy(once.events, 'a1').length, 0);
  const partner = resolveRound(state, [cast('a2', 'b1', burner)], config);
  assert.strictEqual(partner.state.combatants.a1.item?.filled, 0, 'a partner\'s Burn is not the holder\'s');
});

test('item triggers: hitting both foes with one move fills a spread trigger; a single hit does not', () => {
  const state = withItem(fixture(10), 'a1', hitsBothFoes(1));
  assert.strictEqual(firedBy(resolveRound(state, [cast('a1', 'b1', spread)], config).events, 'a1').length, 1);
  assert.strictEqual(firedBy(resolveRound(state, [cast('a1')], config).events, 'a1').length, 0);
});

test('item triggers: a finishing blow fills its trigger and the payoff turns on the foe still standing', () => {
  let state = withItem(fixture(11), 'a1', finishingBlow(1));
  state = { ...state, combatants: { ...state.combatants, b1: { ...state.combatants.b1, currentHp: 1 } } };
  const after = resolveRound(state, [cast('a1')], config);
  assert.ok(after.state.combatants.b1.fainted);
  const payoffHits = ofType(after.events, 'DamageDealt').filter((e) => e.sourceCombatantId === 'a1').slice(1);
  assert.deepStrictEqual(payoffHits.map((e) => e.targetCombatantId), ['b2']);
});

test('item triggers: a payoff with no foe left standing holds full and fires next round', () => {
  let state = withItem(fixture(21), 'a1', landsHit('physical', 1));
  state = {
    ...state,
    combatants: {
      ...state.combatants,
      b1: { ...state.combatants.b1, currentHp: 1 },
      b2: { ...state.combatants.b2, currentHp: 0, fainted: true },
    },
  };
  const cleared = resolveRound(state, [cast('a1')], config);
  assert.ok(cleared.state.combatants.b1.fainted);
  assert.strictEqual(firedBy(cleared.events, 'a1').length, 0, 'nothing to hit, so it does not fire');
  assert.ok(!ofType(cleared.events, 'ActionBlocked').some((e) => e.combatantId === 'a1'), 'holding is silent');
  assert.strictEqual(cleared.state.combatants.a1.item?.filled, 1, 'the fill is kept');
  const refilled = { ...cleared.state, active: state.active, combatants: { ...cleared.state.combatants, b1: { ...cleared.state.combatants.b1, currentHp: 500, fainted: false } } };
  const next = resolveRound(refilled, [cast('a2')], config);
  assert.strictEqual(firedBy(next.events, 'a1').length, 1, 'it fires once a foe stands');
  assert.strictEqual(next.state.combatants.a1.item?.filled, 0);
});

test('item triggers: a holder that is knocked out or benched keeps the item full and fires nothing', () => {
  let state = withItem(fixture(12), 'a1', takesHit(1));
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, currentHp: 1 } } };
  const after = resolveRound(state, [cast('b1', 'a1')], config);
  assert.ok(after.state.combatants.a1.fainted);
  assert.strictEqual(firedBy(after.events, 'a1').length, 0);
});

test('item triggers: a switch-in fills its trigger and a payoff with nothing touched still fires', () => {
  const base = createFightState(
    13,
    [
      { combatantId: 'a1', heroId: 'cinderKnight', side: 'A' },
      { combatantId: 'a2', heroId: 'tidecaller', side: 'A' },
      { combatantId: 'a3', heroId: 'packAlpha', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'packAlpha', side: 'B' },
    ]
  );
  const state = withItem(base, 'a3', switchesIn(1));
  const after = resolveRound(state, [{ kind: 'switch', combatantId: 'a1', benchedCombatantId: 'a3' }], config);
  assert.strictEqual(firedBy(after.events, 'a3').length, 1);
  assert.ok(ofType(after.events, 'DamageDealt').some((e) => e.sourceCombatantId === 'a3'));
});

// --- The run ---

const testBlade: EquipmentDefinition = {
  id: 'testBlade',
  name: 'Test Blade',
  rarity: 'common',
  statGrants: {},
  active: { moveId: strike.id, trigger: spendsMana(30) },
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

test('item triggers: every fight places the seat\'s item empty, a full one left last fight included', () => {
  const { recordWounds } = require('../src/run/wounds') as typeof import('../src/run/wounds');
  const run = seedRun(['cinderKnight', 'tidecaller']);
  const armed = { ...run, roster: run.roster.map((e, i) => (i === 0 ? { ...e, equipment: ['testBlade'] } : e)) };
  let state = fight(armed);
  assert.deepStrictEqual(state.combatants['A:cinderKnight'].item, { moveId: strike.id, trigger: spendsMana(30), itemId: 'testBlade', filled: 0 });
  assert.strictEqual(state.combatants['A:tidecaller'].item, undefined);
  state = { ...state, combatants: { ...state.combatants, 'A:cinderKnight': { ...state.combatants['A:cinderKnight'], item: { ...state.combatants['A:cinderKnight'].item!, filled: 30 } } } };
  assert.strictEqual(fight(recordWounds(armed, state, 'A', heroes)).combatants['A:cinderKnight'].item?.filled, 0);
});

test('item triggers: no catalog item is dead — some hero of its type can fill it and swing its payoff', () => {
  const { learnableMoves } = require('../src/run/warbands') as typeof import('../src/run/warbands');
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  const { moveForHero } = require('../src/engine/state') as typeof import('../src/engine/state');
  const { ITEM_CATALOG } = require('../src/data/itemCatalog') as typeof import('../src/data/itemCatalog');
  for (const item of ITEM_CATALOG) {
    if (!item.active) continue;
    const holders = Object.values(heroes).filter((hero) => hero.types.includes(item.requiresType!));
    const fits = holders.filter((hero) => {
      const kit = [...learnableMoves(hero.id, hero, progressionTable)].filter((id) => moves[id]).map((id) => moveForHero(moves[id], hero));
      return activeItemFits(item, kit, moves);
    });
    assert.ok(fits.length > 0, `${item.id}: no ${item.requiresType} hero can use it`);
  }
});

test('item triggers: an item hits with the stat its sprite does, whoever holds it', () => {
  const { moveForHero } = require('../src/engine/state') as typeof import('../src/engine/state');
  const sword = moves[equipment.emberKnife.active!.moveId];
  const staff = moves[equipment.tidecallerStaff.active!.moveId];
  const caster = Object.values(heroes).find((h) => h.baseStats.intelligence > h.baseStats.attack)!;
  const brawler = Object.values(heroes).find((h) => h.baseStats.attack > h.baseStats.intelligence)!;
  assert.strictEqual(moveForHero(sword, caster).category, 'physical');
  assert.strictEqual(moveForHero(staff, brawler).category, 'magical');
});

const fitMove = (over: Partial<MoveDefinition>): MoveDefinition =>
  ({ id: 'fit', name: 'Fit', type: 'fire', kind: 'damage', category: 'physical', target: 'singleEnemy', manaCost: 10, basePower: 40, ...over }) as MoveDefinition;

test('item fit: a kit that can never fill the trigger does not fit', () => {
  const magicOnly = [fitMove({ category: 'magical' })];
  assert.strictEqual(kitFillsTrigger(landsHit('physical', 3), magicOnly), false);
  assert.strictEqual(kitFillsTrigger(landsHit('magical', 3), magicOnly), true);
  assert.strictEqual(kitFillsTrigger(spendsMana(60), magicOnly), true);
  assert.strictEqual(kitFillsTrigger(takesHit(3), magicOnly), true, 'being hit needs nothing of the kit');
  assert.strictEqual(kitFillsTrigger(hitsBothFoes(2), magicOnly), false);
  assert.strictEqual(kitFillsTrigger(hitsBothFoes(2), [fitMove({ target: 'bothEnemies' })]), true);
  const burns = fitMove({ statusApplication: { statusId: 'Burn', target: 'moveTarget' } } as Partial<MoveDefinition>);
  const selfBurn = fitMove({ statusApplication: { statusId: 'Burn', target: 'self' } } as Partial<MoveDefinition>);
  assert.strictEqual(kitFillsTrigger(inflicts('Burn', 3), [burns]), true);
  assert.strictEqual(kitFillsTrigger(inflicts('Burn', 3), [selfBurn]), false, 'a Burn on yourself is not one landed on a foe');
});

test('item fit: a hitting payoff needs a hand the kit swings', () => {
  const payoff = fitMove({ id: 'fitPayoff', category: 'physical' });
  const item = { id: 'fitItem', active: { moveId: 'fitPayoff', trigger: spendsMana(60) } } as unknown as EquipmentDefinition;
  const pool = { fitPayoff: payoff } as Record<string, MoveDefinition>;
  assert.strictEqual(activeItemFits(item, [fitMove({ category: 'physical' })], pool), true);
  assert.strictEqual(activeItemFits(item, [fitMove({ category: 'magical' })], pool), false);
});

test('item triggers: each trigger reads as what the holder does', () => {
  assert.strictEqual(triggerPhrase(spendsMana(60)), 'spends 60 Mana');
  assert.strictEqual(triggerPhrase(landsHit('physical', 3)), 'lands 3 physical hits');
  assert.strictEqual(triggerPhrase(takesHit(2)), 'is hit twice');
  assert.strictEqual(triggerPhrase(hitsBothFoes(2)), 'hits both foes twice');
  assert.strictEqual(triggerPhrase(inflicts('Burn', 3)), 'inflicts Burn 3 times');
  assert.strictEqual(triggerPhrase(finishingBlow(1)), 'knocks out 1 foe');
  assert.strictEqual(triggerPhrase(switchesIn(1)), 'switches in once');
});

test('item triggers: a status that cannot land twice on one foe fills in one', () => {
  const { ITEM_CATALOG } = require('../src/data/itemCatalog') as typeof import('../src/data/itemCatalog');
  for (const item of ITEM_CATALOG) {
    const trigger = item.active?.trigger;
    const statusId = trigger?.hook === 'StatusApplied' ? trigger.condition.eventFieldEquals?.statusId : undefined;
    const def = statusId ? statuses[statusId] : undefined;
    if (def && def.stacking === 'none' && !def.timed) assert.strictEqual(trigger!.count, 1, `${item.id} waits for a second ${statusId} that never lands`);
  }
});

test('every item has its own drawing', () => {
  for (const item of [...ITEM_CATALOG, ...GUARDIAN_ITEMS]) {
    assert.ok(fs.existsSync(`art/equipment/${item.id}.svg`), `${item.id} has a drawing`);
  }
});
