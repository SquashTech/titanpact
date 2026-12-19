import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { equipment } from '../src/data/equipment';
import { passives } from '../src/data/passives';
import { createCampaign, type CampaignState } from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { entryPassiveCounts, entryStatModifiers } from '../src/run/entryStats';
import { innatePassiveIdsFor } from '../src/run/innate';
import { xpForLevel } from '../src/run/growth';
import { buildContentIndex } from '../src/run/save';
import { locations } from '../src/data/locations';
import { relics } from '../src/data/relics';
import { TYPES } from '../src/data/typechart';
import { CHAMPION_IDS } from '../src/data/enemies';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { dungeons } from '../src/data/dungeons';
import { canPourAny, nextStepCost, pour, pourRefusal, STAT_STEP_CAP, stepsOpen, STEP_BASE_COST, STEP_COST_RISE } from '../src/run/essence';

const content = { heroes, moves, progression: progressionTable };
const cinder = heroes.cinderKnight;

function atLevel(level: number, fire: number): CampaignState {
  const state = createCampaign(content, 'cinderKnight', 0);
  return { ...state, essence: { Fire: fire }, roster: state.roster.map((e) => ({ ...e, xp: xpForLevel(level) })) };
}
const grants = (state: CampaignState) => {
  const entry = state.roster[0];
  return entryStatModifiers(entry, equipment, passives, entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(cinder, entry)));
};

test('essence: a step pours +5 into a stat (+15 HP), paid in the hero\'s own element, each step dearer than the last', () => {
  const state = atLevel(40, 1000);
  const id = state.roster[0].rosterId;
  const once = pour(state, id, cinder, 'attack');
  assert.strictEqual(once.essence.Fire, 1000 - STEP_BASE_COST);
  assert.strictEqual((grants(once).attack ?? 0) - (grants(state).attack ?? 0), 5);
  const twice = pour(once, id, cinder, 'hp');
  assert.strictEqual(twice.essence.Fire, 1000 - STEP_BASE_COST - (STEP_BASE_COST + STEP_COST_RISE));
  assert.strictEqual((grants(twice).hp ?? 0) - (grants(once).hp ?? 0), 15);
  assert.strictEqual(nextStepCost(twice.roster[0]), STEP_BASE_COST + 2 * STEP_COST_RISE);
});

test('essence: the level opens the steps, a stat takes twelve, and a pour it can\'t afford changes nothing', () => {
  let state = atLevel(10, 100000);
  const id = state.roster[0].rosterId;
  assert.strictEqual(stepsOpen(state.roster[0]), 3);
  for (let i = 0; i < 3; i++) state = pour(state, id, cinder, 'speed');
  assert.strictEqual(pourRefusal(state, state.roster[0], cinder, 'attack'), 'levelFull');
  assert.ok(!canPourAny(state, state.roster[0], cinder));
  assert.strictEqual(pour(state, id, cinder, 'attack'), state);

  let high = atLevel(100, 100000);
  for (let i = 0; i < STAT_STEP_CAP; i++) high = pour(high, id, cinder, 'attack');
  assert.strictEqual(pourRefusal(high, high.roster[0], cinder, 'attack'), 'statFull');
  assert.strictEqual(pourRefusal(high, high.roster[0], cinder, 'speed'), null);

  const poor = atLevel(40, STEP_BASE_COST - 1);
  assert.strictEqual(pourRefusal(poor, poor.roster[0], cinder, 'attack'), 'short');
  assert.strictEqual(pour(poor, id, cinder, 'attack'), poor);
  assert.strictEqual(pourRefusal({ ...poor, essence: { Nature: 999 } }, poor.roster[0], cinder, 'attack'), 'short', 'another element never pays');
});

test('essence: poured steps survive a save', () => {
  const state = pour(atLevel(40, 1000), atLevel(40, 1000).roster[0].rosterId, cinder, 'defense');
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const read = decodeCampaign(encodeCampaign(state), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state.roster[0].essenceSteps, { defense: 1 });
});
