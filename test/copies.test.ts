// Copies (docs/seats-and-copies.md §2.3): three are the Evolution, six master the innate.

import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { progressionTable } from '../src/data/progression';
import { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY, MAX_COPIES, copiesForMastery, copyNodeHeroId, takeCopies } from '../src/run/copies';
import { isInnateMastered, MASTERY_CAP, MASTERY_EVOLUTION } from '../src/run/mastery';
import { availableEvolution, knownMoveIds } from '../src/run/progression';
import { levelAfterEncounters, levelOf } from '../src/run/growth';
import { ROSTER_CAP, createRosterEntry, createRunState, heldEntries, joinRun, type RunState } from '../src/run/state';

function party(ids: string[]): RunState {
  let run = { ...createRunState(), encountersWon: 6 };
  for (const id of ids) run = joinRun(run, createRosterEntry(id, id, heroes[id].moveIds));
  return run;
}

const half = () => 0.5;

test('copies: a copy of a hero not held joins at par, with the moves it fought with, one copy deep', () => {
  const run = takeCopies(party(['valor']), heroes.crimson, ['ember', 'weaken', 'firebrand'], 1, 'crimson', half).run;
  const crimson = run.roster.find((r) => r.heroId === 'crimson')!;
  assert.strictEqual(crimson.copies, 1);
  assert.strictEqual(levelOf(crimson), levelAfterEncounters(6));
  assert.deepStrictEqual(crimson.unlockedMoveIds, ['ember', 'weaken', 'firebrand']);
  assert.strictEqual(availableEvolution(progressionTable, crimson), null);
});

test('copies: a copy of a held hero merges — counted, its moves learned — and the third opens the Evolution', () => {
  let run = party(['crimson']);
  run = takeCopies(run, heroes.crimson, ['firebrand'], 1, 'crimson-2', half).run;
  assert.strictEqual(heldEntries(run).length, 1, 'no second Crimson');
  assert.strictEqual(run.roster[0].copies, 2);
  assert.ok(knownMoveIds(run.roster[0]).includes('firebrand'), 'the middle copy pays');
  assert.strictEqual(availableEvolution(progressionTable, run.roster[0]), null);
  run = takeCopies(run, heroes.crimson, [], 1, 'crimson-2', half).run;
  assert.strictEqual(run.roster[0].copies, COPIES_FOR_EVOLUTION);
  assert.ok(availableEvolution(progressionTable, run.roster[0]), 'the triple evolves');
});

test('copies: the sixth copy masters the innate, and copies stop counting there', () => {
  let run = party(['crimson']);
  run = takeCopies(run, heroes.crimson, [], COPIES_FOR_MASTERY - 2, 'x', half).run;
  assert.ok(!isInnateMastered(run.roster[0]), 'five is not six');
  run = takeCopies(run, heroes.crimson, [], 4, 'x', half).run;
  assert.strictEqual(run.roster[0].copies, MAX_COPIES);
  assert.ok(isInnateMastered(run.roster[0]));
});

test('copies: a full party sends a new copy to the reserve, and a reserve hero merges as a seated one does', () => {
  const six = ['valor', 'rime', 'tidecaller', 'ursa', 'skyshear', 'motley'];
  let run = party(six);
  assert.strictEqual(run.roster.length, ROSTER_CAP);
  run = takeCopies(run, heroes.crimson, [], 1, 'crimson', half).run;
  assert.deepStrictEqual(run.reserve.map((r) => r.heroId), ['crimson']);
  run = takeCopies(run, heroes.crimson, [], 2, 'crimson-2', half).run;
  assert.strictEqual(run.reserve[0].copies, COPIES_FOR_EVOLUTION);
});

test('copies: the copy node holds a hero already held', () => {
  const run = party(['valor', 'crimson']);
  for (let i = 0; i < 40; i++) {
    let s = i + 1;
    const id = copyNodeHeroId(run, heroes, () => ((s = (s * 9301 + 49297) % 233280) / 233280))!;
    assert.ok(['valor', 'crimson'].includes(id), `${id} is not held`);
  }
});

test('copies: the copy node skips a hero at the cap, and with none held below it draws a fielded type', () => {
  let run = party(['valor', 'crimson']);
  const capped = (r: RunState['roster'][number]) => ({ ...r, copies: MAX_COPIES });
  run = { ...run, roster: run.roster.map((r) => (r.heroId === 'valor' ? capped(r) : r)) };
  assert.strictEqual(copyNodeHeroId(run, heroes, half), 'crimson');
  run = { ...run, roster: run.roster.map(capped) };
  const fielded = new Set([...heroes.valor.types, ...heroes.crimson.types]);
  const id = copyNodeHeroId(run, heroes, half)!;
  assert.ok(heroes[id].types.some((t) => fielded.has(t)), `${id} shares no type`);
});

test('copies: a hero the player does not build reads its copies off its pips', () => {
  assert.strictEqual(copiesForMastery(0), 1);
  assert.strictEqual(copiesForMastery(MASTERY_EVOLUTION), COPIES_FOR_EVOLUTION);
  assert.strictEqual(copiesForMastery(MASTERY_CAP), COPIES_FOR_MASTERY);
});
