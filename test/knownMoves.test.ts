// The known list and the loadout (docs/seats-and-copies.md §2.5): a learned move is never refused.

import * as assert from 'assert';
import { test } from './harness';
import { progressionTable } from '../src/data/progression';
import { heroes } from '../src/data/heroes';
import {
  MOVE_CAP,
  atEvolution,
  carryMove,
  chooseEvolutionPath,
  grantMove,
  knownMoveIds,
  markMovesSeen,
  ProgressionError,
  swapMove,
} from '../src/run/progression';
import { addRosterEntry, createRosterEntry, createRunState, type RunState } from '../src/run/state';

const FULL = ['heavyBlow', 'firebrand', 'moltenLash', 'ember'];

function withKit(kit: readonly string[]): RunState {
  return addRosterEntry(createRunState(), createRosterEntry('c', 'cinderKnight', kit));
}

test('known moves: a move learned with room is carried; at the cap it is spare and marked new', () => {
  let run = withKit(FULL.slice(0, 3));
  run = grantMove(run, 'c', 'ember');
  assert.deepStrictEqual(run.roster[0].unlockedMoveIds, FULL);
  assert.deepStrictEqual(run.roster[0].spareMoveIds, []);

  run = grantMove(run, 'c', 'flareUp');
  assert.strictEqual(run.roster[0].unlockedMoveIds.length, MOVE_CAP);
  assert.deepStrictEqual(run.roster[0].spareMoveIds, ['flareUp']);
  assert.deepStrictEqual(run.roster[0].newMoveIds, ['flareUp']);
  assert.deepStrictEqual(knownMoveIds(run.roster[0]), [...FULL, 'flareUp']);

  // Learning it twice changes nothing.
  assert.deepStrictEqual(grantMove(run, 'c', 'flareUp'), run);
});

test('known moves: a swap trades a carried move for a spare, both ways, and the mark comes off', () => {
  let run = grantMove(withKit(FULL), 'c', 'flareUp');
  run = swapMove(run, 'c', 'ember', 'flareUp');
  assert.deepStrictEqual(run.roster[0].unlockedMoveIds, ['heavyBlow', 'firebrand', 'moltenLash', 'flareUp']);
  assert.deepStrictEqual(run.roster[0].spareMoveIds, ['ember']);
  assert.deepStrictEqual(run.roster[0].newMoveIds, []);
  run = swapMove(run, 'c', 'flareUp', 'ember');
  assert.deepStrictEqual(run.roster[0].unlockedMoveIds, FULL);
  assert.throws(() => swapMove(run, 'c', 'ember', 'nothing'), ProgressionError);
  assert.throws(() => swapMove(run, 'c', 'nothing', 'flareUp'), ProgressionError);
});

test('known moves: a spare is carried into an open slot; the seen mark clears without moving anything', () => {
  let run = grantMove(withKit(FULL), 'c', 'flareUp');
  run = markMovesSeen(run, 'c');
  assert.deepStrictEqual(run.roster[0].newMoveIds, []);
  assert.deepStrictEqual(run.roster[0].spareMoveIds, ['flareUp']);
  assert.throws(() => carryMove(run, 'c', 'flareUp'), ProgressionError, 'no open slot');
  run = { ...run, roster: [{ ...run.roster[0], unlockedMoveIds: FULL.slice(0, 3) }] };
  run = carryMove(run, 'c', 'flareUp');
  assert.deepStrictEqual(run.roster[0].unlockedMoveIds, [...FULL.slice(0, 3), 'flareUp']);
  assert.deepStrictEqual(run.roster[0].spareMoveIds, []);
});

test('known moves: an Evolution grant the loadout has no room for is learned spare', () => {
  let run = withKit(FULL);
  run = { ...run, roster: [atEvolution(run.roster[0])] };
  const path = progressionTable.evolutions.cinderKnight[0].paths.find((p) => p.unlocksMoveIds.some((id) => !FULL.includes(id)))!;
  run = chooseEvolutionPath(run, progressionTable, heroes, 'c', path.id);
  const granted = path.unlocksMoveIds.filter((id) => !FULL.includes(id));
  assert.deepStrictEqual(run.roster[0].unlockedMoveIds, FULL);
  assert.deepStrictEqual(run.roster[0].spareMoveIds, granted);
  assert.deepStrictEqual(run.roster[0].newMoveIds, granted);
});
