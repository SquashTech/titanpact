// The Last Page (docs/the-last-page.md): the Inkmaster's two Hands write the run's chapters back at it,
// each line inking their attacks in its type and setting its field.

import * as assert from 'assert';
import { test } from './harness';
import { allCombatants } from '../src/data/content';
import { moves } from '../src/data/moves';
import { passives, INK_LINE_CADENCE } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { enemies, EYE_IDS, LEFT_EYE_ID, RIGHT_EYE_ID, titanEyes } from '../src/data/enemies';
import { locations } from '../src/data/locations';
import { equipment } from '../src/data/equipment';
import { inkLinesFor, LINE_FIELDS } from '../src/run/lastPage';
import { generateFinaleEncounter } from '../src/run/enemyGen';
import { buildCombatState } from '../src/run/buildCombatState';
import { createRunState, createRosterEntry, addRosterEntry, type BrokenSeal } from '../src/run/state';
import { resolvePassiveReactions } from '../src/engine/combat/passiveEngine';
import { kitForRound } from '../src/run/metamorphic';
import { effectiveTypes, type CombatState } from '../src/engine/state';

const seal = (actNumber: number, locationId: string, championId: string): BrokenSeal => ({ actNumber, locationId, championId, level: 20, statGrants: {}, growthStatGrants: {} });

const SEALS = [seal(2, 'moltenFoundry', 'dragon'), seal(1, 'forbiddenForest', 'elderBough'), seal(3, 'necropolis', 'skeletonKing')];

function finaleState(): CombatState {
  const lines = inkLinesFor(SEALS, enemies, (id) => locations[id]?.name);
  const encounter = generateFinaleEncounter(lines, titanEyes, EYE_IDS, 7, { level: 26, mastery: 10 });
  let player = createRunState();
  player = addRosterEntry(player, createRosterEntry('valor', 'valor', allCombatants.valor.moveIds));
  player = addRosterEntry(player, createRosterEntry('crag', 'crag', allCombatants.crag.moveIds));
  return buildCombatState(
    3,
    allCombatants,
    equipment,
    [
      { side: 'A', squad: { activeIds: ['valor', 'crag'], benchIds: [] }, roster: player.roster },
      { side: 'B', squad: encounter.squad, roster: encounter.run.roster },
    ],
    passives
  );
}

test('lastPage: a line a broken seal, in chapter order, typed by the Guardian beaten there', () => {
  const lines = inkLinesFor(SEALS, enemies, (id) => locations[id]?.name);
  assert.deepStrictEqual(lines.map((l) => l.type), ['Nature', 'Fire', 'Spirit']);
  assert.deepStrictEqual(lines.map((l) => l.label), [locations.forbiddenForest.name, locations.moltenFoundry.name, locations.necropolis.name]);
  assert.strictEqual(lines[0].fieldEffectId, 'verdantEarth');
  assert.strictEqual(lines[2].fieldEffectId, 'stasisBubble');
  for (const id of Object.values(LINE_FIELDS)) assert.ok(fieldEffects[id!], `${id} is not a field`);
});

test('lastPage: a run with no seals still gets lines rather than an unarmed Hand', () => {
  assert.ok(inkLinesFor([], enemies, () => undefined).length > 0);
});

test('lastPage: the finale is the two Hands alone, side by side, each carrying the lines', () => {
  const lines = inkLinesFor(SEALS, enemies, (id) => locations[id]?.name);
  const encounter = generateFinaleEncounter(lines, titanEyes, EYE_IDS, 7, { level: 26, mastery: 10 });
  assert.deepStrictEqual(encounter.run.roster.map((e) => e.heroId), [LEFT_EYE_ID, RIGHT_EYE_ID]);
  assert.deepStrictEqual(encounter.squad.activeIds, [LEFT_EYE_ID, RIGHT_EYE_ID]);
  for (const entry of encounter.run.roster) assert.deepStrictEqual(entry.inkLines, lines);
});

test('lastPage: rising, each Hand writes the first line — its type inks Inkwork and its field is set', () => {
  const state = finaleState();
  const left = state.active.B[0]!;
  assert.deepStrictEqual(kitForRound(state, left, titanEyes[LEFT_EYE_ID].moveIds, moves, passives), ['gaze', 'regard'], 'no line yet, no face');
  const entered = resolvePassiveReactions(state, 1, [{ type: 'SwitchedIn', round: 1, side: 'B', slot: 0, outCombatantId: null, inCombatantId: left }], allCombatants, {}, passives, fieldEffects, moves);
  const written = entered.events.filter((e) => e.type === 'LineWritten');
  assert.strictEqual(written.length, 1);
  assert.strictEqual(entered.state.combatants[left].inkType, 'Nature');
  assert.deepStrictEqual(effectiveTypes(titanEyes[LEFT_EYE_ID], entered.state.combatants[left]), ['Ink', 'Nature'], 'the line is his second type, so its weaknesses are his');
  assert.strictEqual(entered.state.activeFieldEffect?.fieldEffectId, 'verdantEarth');
  const kit = kitForRound(entered.state, left, titanEyes[LEFT_EYE_ID].moveIds, moves, passives);
  const faces = kit.filter((id) => !titanEyes[LEFT_EYE_ID].moveIds.includes(id));
  assert.strictEqual(faces.length, 2, 'two faces of the ink a round');
  for (const id of faces) {
    assert.strictEqual(moves[id].type, 'Nature');
    assert.strictEqual(moves[id].kind, 'damage');
    assert.ok(moves[id].tier === 'mid' || moves[id].tier === 'late', `${id} is ${moves[id].tier}`);
  }
});

test('lastPage: the next line comes every third round, round and round the chapters', () => {
  assert.strictEqual(passives.writesAgain.reactive?.condition.everyNRounds, INK_LINE_CADENCE);
  let state = finaleState();
  const right = state.active.B[1]!;
  const write = (s: CombatState, round: number) =>
    resolvePassiveReactions(s, round, [{ type: 'SwitchedIn', round, side: 'B', slot: 1, outCombatantId: null, inCombatantId: right }], allCombatants, {}, passives, fieldEffects, moves).state;
  for (const [round, type] of [[1, 'Nature'], [2, 'Fire'], [3, 'Spirit'], [4, 'Nature']] as const) {
    state = write(state, round);
    assert.strictEqual(state.combatants[right].inkType, type);
    assert.deepStrictEqual(state.combatants[right].grantedTypes, [type], "each line replaces the last, never stacks");
  }
  assert.ok(titanEyes[RIGHT_EYE_ID].passiveIds?.includes('writesAgain'));
});
