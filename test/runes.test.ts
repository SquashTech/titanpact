// The Rune: stacks to three, does nothing alone, and what sets it off decides what it does (docs/element-verbs.md §3d).

import * as assert from 'assert';
import { test } from './harness';
import { createFightState } from './fixtures';
import { allCombatants as heroes } from '../src/data/content';
import { moves } from '../src/data/moves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { applyStatus, clearOnSwitch, stacksHeld } from '../src/engine/combat/statusEngine';
import { getMaxHp } from '../src/engine/state';
import type { CombatState } from '../src/engine/state';
import type { Action } from '../src/engine/combat/actions';
import type { StatusDetonatedEvent } from '../src/engine/events';
import { pickAiAction, restSetOffWorth, type AiContext } from '../src/run/ai';
import { forecastDamage, forecastSetOff, restSetOffMove } from '../src/view/combat/forecast';
import { buildBeats } from '../src/view/combat/buildBeats';
import { setOffLines } from '../src/view/shared/statusFacts';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 0 };

function fight(foe = 'ironWarden', caster = 'tempest'): CombatState {
  const state = createFightState(
    7,
    [
      { combatantId: 'a1', heroId: caster, side: 'A' },
      { combatantId: 'a2', heroId: 'cinderKnight', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: foe, side: 'B' },
      { combatantId: 'b2', heroId: 'wildOracle', side: 'B' },
    ]
  );
  // A deep pool on the caster only, so any finisher is payable and a steal is read off the foe.
  const a1 = state.combatants.a1;
  return { ...state, combatants: { ...state.combatants, a1: { ...a1, currentMana: 300, statModifiers: { ...a1.statModifiers, manaPool: 300 } } } };
}

function runed(state: CombatState, id: string, n: number): CombatState {
  let next = state;
  for (let i = 0; i < n; i++) next = applyStatus(next, 1, id, statuses.Rune, { sourceCombatantId: 'a1' }).state;
  return next;
}

const held = (state: CombatState, id: string) => stacksHeld(state.combatants[id], 'Rune');
const cast = (moveId: string, target: string | null = 'b1'): Action => ({ kind: 'move', combatantId: 'a1', moveId, declaredTarget: target });
const rest = (combatantId: string): Action => ({ kind: 'rest', combatantId });
const maxHp = (state: CombatState, id: string) => getMaxHp(heroes[state.combatants[id].heroId], state.combatants[id]);
const setOffs = (events: readonly { type: string }[]) => events.filter((e) => e.type === 'StatusDetonated') as StatusDetonatedEvent[];
const percentOf = (hp: number, percent: number) => Math.ceil((hp * percent) / 100);

test('runes: they stack to three and no further, do nothing alone, never fade, and a switch clears them', () => {
  let state = runed(fight(), 'b1', 5);
  assert.strictEqual(held(state, 'b1'), 3);
  for (let round = 0; round < 3; round++) {
    const next = resolveRound(state, [{ kind: 'move', combatantId: 'b1', moveId: 'fortify', declaredTarget: 'b1' }], config);
    assert.strictEqual(setOffs(next.events).length, 0, 'the holder spending Mana sets nothing off');
    state = next.state;
  }
  assert.strictEqual(held(state, 'b1'), 3);
  assert.strictEqual(state.combatants.b1.currentHp, maxHp(state, 'b1'));
  assert.strictEqual(held(clearOnSwitch(state, 1, 'b1', statuses).state, 'b1'), 0);
});

test('runes: an Arcane hero resting sets off every Rune on both foes, 10 / 25 / 45% by count', () => {
  for (const [n, percent] of [[1, 10], [2, 25], [3, 45]]) {
    const state = runed(runed(fight(), 'b1', n), 'b2', 1);
    const { state: next, events } = resolveRound(state, [rest('a1')], config);
    assert.deepStrictEqual(setOffs(events).map((e) => [e.combatantId, e.stacks, e.sourceCombatantId]), [['b1', n, 'a1'], ['b2', 1, 'a1']]);
    assert.strictEqual(setOffs(events)[0].amount, percentOf(maxHp(state, 'b1'), percent));
    assert.strictEqual(held(next, 'b1') + held(next, 'b2'), 0, 'spent');
  }
});

test('runes: another element resting sets nothing off, and neither does the foe', () => {
  const state = runed(fight(), 'b1', 3);
  for (const id of ['a2', 'b1', 'b2']) {
    const { state: next, events } = resolveRound(state, [rest(id)], config);
    assert.strictEqual(setOffs(events).length, 0, id);
    assert.strictEqual(held(next, 'b1'), 3, id);
  }
});

test('runes: a Rest comes last, so a Rune the partner writes the same round goes off with the rest', () => {
  const state = runed(fight('ironWarden', 'tempest'), 'b1', 1);
  const { events } = resolveRound(state, [rest('a1'), { kind: 'move', combatantId: 'a2', moveId: 'stormLash', declaredTarget: 'b1' }], config);
  assert.strictEqual(setOffs(events)[0]?.stacks, 2);
});

test('runes: a boss loses half as much', () => {
  const bossId = Object.values(heroes).find((h) => h.boss)!.id;
  const state = runed(fight(bossId), 'b1', 3);
  const { events } = resolveRound(state, [rest('a1')], config);
  assert.strictEqual(setOffs(events)[0].amount, Math.ceil(maxHp(state, 'b1') * 0.225));
});

test('runes: Spellburst sets off only its target, for the same as a Rest', () => {
  const state = runed(runed(fight(), 'b1', 2), 'b2', 2);
  const { state: next, events } = resolveRound(state, [cast('electricBurst')], config);
  assert.deepStrictEqual(setOffs(events).map((e) => [e.combatantId, e.amount]), [['b1', percentOf(maxHp(state, 'b1'), 25)]]);
  assert.strictEqual(held(next, 'b2'), 2);
});

test('runes: Rune Cascade sets off both foes for less', () => {
  const state = runed(runed(fight(), 'b1', 3), 'b2', 2);
  const { events } = resolveRound(state, [cast('ionCascade', null)], config);
  assert.deepStrictEqual(setOffs(events).map((e) => e.amount), [percentOf(maxHp(state, 'b1'), 30), percentOf(maxHp(state, 'b2'), 15)]);
});

test('runes: Overwrite takes a step of ATK and INT for each Rune and no extra HP', () => {
  const { state: next, events } = resolveRound(runed(fight(), 'b1', 2), [cast('overcharge')], config);
  assert.strictEqual(setOffs(events)[0].amount, 0);
  assert.strictEqual(next.combatants.b1.statStages?.attack, -2);
  assert.strictEqual(next.combatants.b1.statStages?.intelligence, -2);
});

test('runes: Rune Heist takes 20 Mana a Rune, never more than the foe has', () => {
  const steal = (mana: number) => {
    const state = runed(fight(), 'b1', 3);
    const poor = { ...state, combatants: { ...state.combatants, b1: { ...state.combatants.b1, currentMana: mana } } };
    return setOffs(resolveRound(poor, [cast('runeHeist')], config).events)[0].manaStolen ?? 0;
  };
  assert.strictEqual(steal(90), 60);
  assert.strictEqual(steal(25), 25);
  assert.strictEqual(steal(0), 0);
});

test('runes: a finisher against a bare foe is only its hit', () => {
  for (const id of ['electricBurst', 'overcharge', 'runeHeist', 'ionCascade']) {
    const { events } = resolveRound(fight(), [cast(id, moves[id].target === 'bothEnemies' ? null : 'b1')], config);
    assert.strictEqual(setOffs(events).length, 0, id);
    assert.ok(events.some((e) => e.type === 'DamageDealt'), id);
  }
});

test('runes: under Magical Surge a move writes two at a time', () => {
  const state: CombatState = { ...fight(), activeFieldEffect: { fieldEffectId: 'surgingMagic', roundsRemaining: 5, rules: { addsStacks: fieldEffects.surgingMagic.addsStacks } } as never };
  const once = resolveRound(state, [cast('stormLash')], config).state;
  assert.strictEqual(held(once, 'b1'), 2);
  assert.strictEqual(held(resolveRound(once, [cast('stormLash')], config).state, 'b1'), 3);
});

// --- What the player is shown ---

test('runes: the forecast is what the cast does, foe by foe, for every way to set them off', () => {
  const state = runed(runed(fight(), 'b1', 3), 'b2', 1);
  const restMove = restSetOffMove(state, 'a1', ['b1', 'b2'])!;
  for (const { move, action } of [
    { move: restMove, action: rest('a1') },
    ...['electricBurst', 'ionCascade', 'overcharge', 'runeHeist'].map((id) => ({ move: moves[id], action: cast(id, moves[id].target === 'bothEnemies' ? null : 'b1') })),
  ]) {
    for (const e of setOffs(resolveRound(state, [action], config).events)) {
      const shown = forecastSetOff(move.setsOff!, state, e.combatantId)!;
      assert.strictEqual(shown.amount, e.amount, move.name);
      assert.strictEqual(shown.stacks, e.stacks, move.name);
      assert.strictEqual(shown.mana, e.manaStolen ?? 0, move.name);
      assert.strictEqual(shown.stages.length, e.stages?.length ?? 0, move.name);
    }
    assert.ok(setOffLines(move.setsOff!).length > 0, `${move.name} says what it does`);
  }
});

test('runes: Rest is only aimed when it would set something off, and only by an Arcane hero', () => {
  assert.strictEqual(restSetOffMove(fight(), 'a1', ['b1', 'b2']), null);
  assert.strictEqual(restSetOffMove(runed(fight(), 'b1', 1), 'a2', ['b1', 'b2']), null);
});

test('runes: the KO chance counts the burst behind the hit, and a lethal Rest reads as a sure KO', () => {
  const state = runed(fight(), 'b1', 3);
  const burst = percentOf(maxHp(state, 'b1'), 45);
  const low = { ...state, combatants: { ...state.combatants, b1: { ...state.combatants.b1, currentHp: burst } } };
  assert.strictEqual(forecastDamage(moves.electricBurst, low, 'a1', 'b1')!.koChance, 1);
  assert.strictEqual(forecastDamage(restSetOffMove(low, 'a1', ['b1'])!, low, 'a1', 'b1')!.koChance, 1);
  assert.strictEqual(forecastDamage(restSetOffMove(state, 'a1', ['b1'])!, state, 'a1', 'b1')!.koChance, 0);
});

test('runes: each way of going off is one beat that says what it did', () => {
  const state = runed(fight(), 'b1', 2);
  const focus = (action: Action) => {
    const { events } = resolveRound(state, [action], config);
    return buildBeats(events, heroes, moves, state.combatants, 'A').filter((b) => b.bannerFocusKind === 'detonate').map((b) => `${b.bannerLead} | ${b.bannerFocus}`);
  };
  const name = heroes.ironWarden.name;
  assert.deepStrictEqual(focus(rest('a1')), [`${name}'s 2 Runes go off | ${percentOf(maxHp(state, 'b1'), 25)} damage`]);
  assert.deepStrictEqual(focus(cast('overcharge')), [`${name}'s 2 Runes go off | ATK INT ▼▼`]);
  assert.deepStrictEqual(focus(cast('runeHeist')), [`${name}'s 2 Runes go off | 40 Mana taken`]);
});

// --- The AI ---

const ai = (moveIds: readonly string[], roll: number): AiContext => ({ heroes, moves, statuses, typeChart, moveIdsFor: () => moveIds, random: () => roll });

test('runes: the AI Rests for a knockout every time, and never to set off nothing', () => {
  const state = runed(fight(), 'b1', 3);
  const low = { ...state, combatants: { ...state.combatants, b1: { ...state.combatants.b1, currentHp: 5 } } };
  assert.deepStrictEqual(restSetOffWorth(low, 'a1', ai([], 0)).lethalIds, ['b1']);
  for (const roll of [0.01, 0.5, 0.99]) {
    assert.strictEqual(pickAiAction(low, 'a1', ai(['stormLash'], roll)).kind, 'rest');
    assert.strictEqual(pickAiAction(fight(), 'a1', ai(['stormLash'], roll)).kind, 'move');
  }
});

test('runes: the AI aims a finisher at the foe holding the most', () => {
  const state = runed(runed(fight(), 'b1', 1), 'b2', 2);
  for (const roll of [0.7, 0.8, 0.95]) {
    const action = pickAiAction(state, 'a1', ai(['electricBurst'], roll));
    assert.ok(action.kind === 'move' && action.declaredTarget === 'b2');
  }
});
