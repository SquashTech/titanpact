// The Inkmaster (engine/combat/inkmaster.ts, docs/spark.md §3): the end of a stall, in place of the
// Pact Clock. Reinforcements once the watched side stands alone, and the ink from round 20.

import * as assert from 'assert';
import { test } from './harness';
import { createFightState, withFullPools } from './fixtures';
import { CLOSE_ROUND, INK_FROM_ROUND, REINFORCE_EVERY, tickInkmaster } from '../src/engine/combat/inkmaster';
import { fightWinner } from '../src/engine/state';
import type { CombatState } from '../src/engine/state';
import type { CombatEvent } from '../src/engine/events';

function fixture(): CombatState {
  const state = createFightState(
    1,
    [
      { combatantId: 'a1', heroId: 'cinderKnight', side: 'A' },
      { combatantId: 'a2', heroId: 'tidecaller', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'packAlpha', side: 'B' },
    ]
  );
  return { ...state, combatants: Object.fromEntries(Object.entries(state.combatants).map(([id, c]) => [id, withFullPools(c)])) };
}

/** b2 down, and two reinforcements waiting for side B. */
function aloneWithHelp(): CombatState {
  const state = fixture();
  const reserve = (n: number) => ({ ...state.combatants.b2, combatantId: `B:ink${n}`, fainted: false });
  return {
    ...state,
    combatants: { ...state.combatants, b2: { ...state.combatants.b2, fainted: true, currentHp: 0 } },
    reinforcements: { B: [reserve(1), reserve(2)] },
  };
}

const ofType = <T extends CombatEvent['type']>(events: CombatEvent[], type: T) => events.filter((e) => e.type === type) as Extract<CombatEvent, { type: T }>[];
const config = { sides: ['B'] as const };
const maxHp = () => 300;

test('inkmaster: nothing happens while the side has two standing and the round is early', () => {
  const ticked = tickInkmaster({ ...fixture(), reinforcements: { B: [] } }, 5, config, maxHp);
  assert.deepStrictEqual(ticked.events, []);
});

test('inkmaster: the countdown starts the round the side stands alone, and a reinforcement enters every few rounds', () => {
  let state = aloneWithHelp();
  let ticked = tickInkmaster(state, 4, config, maxHp);
  assert.strictEqual(ofType(ticked.events, 'InkCountdown').length, 1);
  assert.strictEqual(ticked.state.lastStand?.B, 4);
  state = ticked.state;
  for (let round = 5; round < 4 + REINFORCE_EVERY; round++) {
    ticked = tickInkmaster(state, round, config, maxHp);
    assert.strictEqual(ofType(ticked.events, 'InkSummoned').length, 0, `round ${round}`);
    state = ticked.state;
  }
  ticked = tickInkmaster(state, 4 + REINFORCE_EVERY, config, maxHp);
  const summoned = ofType(ticked.events, 'InkSummoned');
  assert.deepStrictEqual(summoned.map((e) => e.combatantId), ['B:ink1']);
  assert.ok(ticked.state.active.B.includes('B:ink1'), 'it takes the fallen slot');
  assert.ok(ofType(ticked.events, 'SwitchedIn').some((e) => e.inCombatantId === 'B:ink1'));
  assert.strictEqual(ticked.state.reinforcements?.B?.length, 1);
  // The countdown does not reset for the fight: the next comes on schedule, whoever stands.
  ticked = tickInkmaster(ticked.state, 4 + 2 * REINFORCE_EVERY, config, maxHp);
  assert.deepStrictEqual(ofType(ticked.events, 'InkSummoned').map((e) => e.combatantId), ['B:ink2']);
  assert.ok(ticked.state.bench.B.includes('B:ink2'), 'with both slots filled it waits on the bench');
});

test('inkmaster: a reinforcement is off the side until drawn, so the last hero falling still wins the fight', () => {
  const { sideDefeated } = require('../src/engine/state') as typeof import('../src/engine/state');
  const state = aloneWithHelp();
  const beaten = { ...state, combatants: { ...state.combatants, b1: { ...state.combatants.b1, fainted: true, currentHp: 0 } } };
  assert.ok(sideDefeated(beaten, 'B'));
});

test('inkmaster: from its round, the side on the field is inked a stage of Attack and Intelligence a round', () => {
  const early = tickInkmaster(fixture(), INK_FROM_ROUND - 1, config, maxHp);
  assert.strictEqual(ofType(early.events, 'Inked').length, 0);
  const ticked = tickInkmaster(fixture(), INK_FROM_ROUND, config, maxHp);
  assert.deepStrictEqual(ofType(ticked.events, 'Inked')[0].combatantIds.sort(), ['b1', 'b2']);
  assert.strictEqual(ticked.state.combatants.b1.statStages?.attack, 1);
  assert.strictEqual(ticked.state.combatants.b1.statStages?.intelligence, 1);
  assert.strictEqual(ticked.state.combatants.a1.statStages?.attack ?? 0, 0, 'the other side is untouched');
});

test('inkmaster: the ink counts from the phase, so a later phase starts its own count', () => {
  const state = { ...fixture(), phaseStartedRound: 10 };
  assert.strictEqual(ofType(tickInkmaster(state, INK_FROM_ROUND, config, maxHp).events, 'Inked').length, 0);
  assert.strictEqual(ofType(tickInkmaster(state, INK_FROM_ROUND + 9, config, maxHp).events, 'Inked').length, 1);
});

test('inkmaster: a fight nobody can end is closed at its round, to the side with more standing, then more HP', () => {
  const state = fixture();
  assert.strictEqual(tickInkmaster(state, CLOSE_ROUND - 1, config, maxHp).state.closedWinner, undefined);
  const lostOne = { ...state, combatants: { ...state.combatants, a2: { ...state.combatants.a2, fainted: true, currentHp: 0 } } };
  const closed = tickInkmaster(lostOne, CLOSE_ROUND, config, maxHp);
  assert.deepStrictEqual(ofType(closed.events, 'FightClosed').map((e) => e.winner), ['B']);
  assert.strictEqual(fightWinner(closed.state), 'B');
  const hurtB = { ...state, combatants: { ...state.combatants, b1: { ...state.combatants.b1, currentHp: 10 } } };
  assert.strictEqual(tickInkmaster(hurtB, CLOSE_ROUND, config, maxHp).state.closedWinner, 'A', 'level on bodies, the healthier side wins');
});
