import * as assert from 'assert';
import * as fs from 'fs';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { locations } from '../src/data/locations';
import { enemies, CHAMPION_IDS } from '../src/data/enemies';
import { dungeons } from '../src/data/dungeons';
import { equipment } from '../src/data/equipment';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { TYPES } from '../src/data/typechart';
import { FORM_POINTS, forms } from '../src/data/forms';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { buildContentIndex } from '../src/run/save';
import { xpForLevel } from '../src/run/growth';
import { rosterEntryTypes } from '../src/run/progression';
import { campaignDungeon, createCampaign, floorEncounter, startExpedition, winFloor, type CampaignState } from '../src/run/campaign';
import { FORM_LEVELS, addSigil, bossSigil, formStatus, sigilCount, switchForm, unlockForm } from '../src/run/campaignForms';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { createCombatStateFromEncounters } from './campaignFixtures';

const content = { heroes, moves, progression: progressionTable };
const forest = campaignDungeon(createCampaign(content, 'cinderKnight', 0), 'forbiddenForest');
const PRIMARIES = new Set(['Fire', 'Water', 'Nature', 'Arcane', 'Spirit', 'Steel', 'Light', 'Shadow', 'Basic']);

test('forms: every hero holds two, each a path look, the primary first, two types at most, and FORM_POINTS', () => {
  const pathIds = new Set(Object.values(progressionTable.evolutions).flatMap((nodes) => nodes.flatMap((n) => n.paths.map((p) => p.id))));
  for (const hero of Object.values(rosterHeroes)) {
    if (!PRIMARIES.has(hero.types[0])) continue;
    const pair = forms[hero.id];
    assert.ok(pair, `${hero.id} has no forms`);
    assert.notStrictEqual(pair[0].id, pair[1].id, `${hero.id}'s forms share a look`);
    for (const form of pair) {
      assert.ok(pathIds.has(form.id), `${form.id} is no Evolution path`);
      assert.strictEqual(form.types[0], hero.types[0], `${form.id} moves the primary`);
      assert.ok(form.types.length <= 2 && form.types.every((t) => PRIMARIES.has(t)), `${form.id} types`);
      const points = Object.values(form.statGrants).reduce((a, b) => a + (b ?? 0), 0);
      assert.strictEqual(points, FORM_POINTS, `${form.id} spends ${points}`);
    }
  }
});

test('forms: every form has its sprite and both fight frames', () => {
  for (const pair of Object.values(forms)) {
    for (const form of pair) {
      for (const frame of ['', 'attack', 'damaged']) assert.ok(fs.existsSync(`art/evolutions/${form.id}${frame}.png`), `${form.id}${frame} art`);
    }
  }
});

function atLevel(state: CampaignState, level: number): CampaignState {
  return { ...state, roster: state.roster.map((e, i) => (i === 0 ? { ...e, xp: xpForLevel(level) } : e)) };
}

test('forms: the first form needs its level and a Rank I sigil of the hero\'s element, the second the next of both', () => {
  let state = createCampaign(content, 'crag', 4);
  const crag = state.roster[0].rosterId;
  const [first, second] = forms.crag;
  const sigil1 = { type: 'Nature', tier: 1 };
  assert.deepStrictEqual(formStatus(state, state.roster[0], first.id), { kind: 'locked', level: FORM_LEVELS[0], sigil: sigil1, haveLevel: false, haveSigil: false });
  state = addSigil(state, sigil1);
  assert.strictEqual(unlockForm(state, crag, first.id), state, 'refused below the level');
  state = atLevel(state, FORM_LEVELS[0]);
  const first1 = campaignDungeon(state, state.order[0]);
  assert.strictEqual(startExpedition(state, content, first1, 1).expedition !== null, true);
  assert.strictEqual(unlockForm(startExpedition(state, content, first1, 1), crag, first.id).roster[0].formId, undefined, 'refused on an expedition');

  state = unlockForm(state, crag, first.id);
  const worn = state.roster[0];
  assert.strictEqual(worn.formId, first.id);
  assert.strictEqual(sigilCount(state, sigil1), 0);
  assert.deepStrictEqual(worn.evolutionStatGrants, first.statGrants);
  assert.deepStrictEqual(rosterEntryTypes(heroes.crag, worn), first.types);

  const status = formStatus(state, worn, second.id);
  assert.ok(status.kind === 'locked' && status.level === FORM_LEVELS[1] && status.sigil.tier === 2);
  state = addSigil(atLevel(state, FORM_LEVELS[1]), { type: 'Nature', tier: 2 });
  state = unlockForm(state, crag, second.id);
  assert.strictEqual(state.roster[0].formId, second.id);
  assert.deepStrictEqual(rosterEntryTypes(heroes.crag, state.roster[0]), second.types);

  state = switchForm(state, crag, first.id);
  assert.strictEqual(state.roster[0].formId, first.id, 'an open form switches back free');
  assert.deepStrictEqual(state.roster[0].evolutionStatGrants, first.statGrants);
});

test('forms: a mono form on a dual hero drops the born secondary', () => {
  const pair = Object.entries(forms).find(([id, p]) => heroes[id]?.types.length === 2 && p.some((f) => f.types.length === 1));
  if (!pair) return;
  const [heroId, [a, b]] = pair;
  const mono = a.types.length === 1 ? a : b;
  const entry = { ...createCampaign(content, 'crag', 1).roster[0], heroId, formId: mono.id, evolutionTypeGraft: mono.types[0] };
  assert.deepStrictEqual(rosterEntryTypes(heroes[heroId], entry), mono.types);
});

test('forms: a boss clear drops a sigil of the dungeon\'s elements in turn, at the rank\'s tier', () => {
  assert.deepStrictEqual(bossSigil(forest.drops, 1, 0), { type: forest.drops[0], tier: 1 });
  assert.deepStrictEqual(bossSigil(forest.drops, 2, 1), { type: forest.drops[1], tier: 2 });
  let state = startExpedition(createCampaign(content, 'cinderKnight', 5), content, forest, 1);
  state = { ...state, expedition: { ...state.expedition!, floor: forest.floors.length - 1 } };
  const boss = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  const won = winFloor(state, content, forest, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.ok(won.sigil);
  assert.strictEqual(sigilCount(won.state, won.sigil!), 1);
});

test('forms: opened forms, the worn one and the sigils survive the save', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  let state = addSigil(atLevel(createCampaign(content, 'rime', 2), FORM_LEVELS[0]), { type: 'Water', tier: 1 });
  state = addSigil(unlockForm(state, state.roster[0].rosterId, forms.rime[1].id), { type: 'Light', tier: 2 });
  const read = decodeCampaign(encodeCampaign(state), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, state);
});
