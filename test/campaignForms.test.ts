import * as assert from 'assert';
import * as fs from 'fs';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { locations } from '../src/data/locations';
import { CHAMPION_IDS } from '../src/data/enemies';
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
import { campaignDungeon, createCampaign, joinHero, startExpedition, type CampaignState } from '../src/run/campaign';
import { canEvolve, formStatus, switchForm, unlockForm } from '../src/run/campaignForms';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { isReaderHero } from '../src/data/readerHeroes';
import { boardFor, learnMoves, treeFor } from '../src/run/moveBoard';

const content = { heroes, moves, progression: progressionTable };
const PRIMARIES = new Set(['Fire', 'Water', 'Nature', 'Arcane', 'Spirit', 'Steel', 'Light', 'Shadow', 'Basic']);

test('forms: every hero holds two, each a path look, the primary first, two types at most, and FORM_POINTS', () => {
  const pathIds = new Set(Object.values(progressionTable.evolutions).flatMap((nodes) => nodes.flatMap((n) => n.paths.map((p) => p.id))));
  for (const hero of Object.values(rosterHeroes)) {
    if (!PRIMARIES.has(hero.types[0])) continue;
    const pair = forms[hero.id];
    assert.ok(pair, `${hero.id} has no forms`);
    assert.notStrictEqual(pair[0].id, pair[1].id, `${hero.id}'s forms share a look`);
    for (const form of pair) {
      assert.ok(pathIds.has(form.id) || isReaderHero(hero.id), `${form.id} is no Evolution path`);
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

/** The first hero knowing the first `n` moves of its pool, the kit always among them. */
function knowing(state: CampaignState, n: number): CampaignState {
  return {
    ...state,
    roster: state.roster.map((e, i) => {
      if (i !== 0) return e;
      const kit = { ...e, xp: xpForLevel(40), unlockedMoveIds: [...rosterHeroes[e.heroId].moveIds], spareMoveIds: [] };
      const rest = boardFor(e.heroId).map((m) => m.moveId).filter((id) => !kit.unlockedMoveIds.includes(id));
      return learnMoves(kit, rest.slice(0, Math.max(0, n - kit.unlockedMoveIds.length)));
    }),
  };
}

test('forms: a form opens when its road is walked, either first, the other road still open after', () => {
  let state = knowing(createCampaign(content, 'crag', 4), 2);
  const crag = state.roster[0].rosterId;
  const [first, second] = forms.crag;
  const roads = treeFor('crag').roads;
  const walk = (s: CampaignState, ids: readonly string[]) => ({
    ...s,
    roster: s.roster.map((e, i) => (i === 0 ? learnMoves({ ...e, treeSpheres: [...(e.treeSpheres ?? []), ...ids.map((m) => `s:${m}`)] }, ids) : e)),
  });
  assert.deepStrictEqual(formStatus(state, state.roster[0], first.id).kind, 'locked');
  assert.strictEqual(canEvolve(state, state.roster[0]), false);
  const short = walk(state, roads[0].slice(0, -1));
  assert.deepStrictEqual(formStatus(short, short.roster[0], first.id), { kind: 'locked', moves: 2 });
  assert.strictEqual(unlockForm(short, crag, first.id).roster[0].formId, undefined, 'refused a move short');
  state = walk(state, roads[1]);
  assert.deepStrictEqual(formStatus(state, state.roster[0], second.id), { kind: 'ready' }, 'either road may come first');
  assert.strictEqual(formStatus(state, state.roster[0], first.id).kind, 'locked');

  state = unlockForm(state, crag, second.id);
  const worn = state.roster[0];
  assert.strictEqual(worn.formId, second.id);
  assert.deepStrictEqual(worn.evolutionStatGrants, second.statGrants);
  assert.deepStrictEqual(rosterEntryTypes(heroes.crag, worn), second.types);

  state = unlockForm(walk(state, roads[0]), crag, first.id);
  assert.strictEqual(state.roster[0].formId, first.id, 'the other road is a first choice, not a lost one');
  assert.deepStrictEqual(rosterEntryTypes(heroes.crag, state.roster[0]), first.types);
  assert.strictEqual(canEvolve(state, state.roster[0]), false);

  state = switchForm(state, crag, second.id);
  assert.strictEqual(state.roster[0].formId, second.id, 'an open form switches back free');
  assert.deepStrictEqual(state.roster[0].evolutionStatGrants, second.statGrants);
  const first1 = campaignDungeon(state, state.order[0]);
  assert.strictEqual(switchForm(startExpedition(state, content, first1, 1), crag, first.id).roster[0].formId, second.id, 'switching waits for camp');
});

test('forms: a mono form on a dual hero drops the born secondary', () => {
  const pair = Object.entries(forms).find(([id, p]) => heroes[id]?.types.length === 2 && p.some((f) => f.types.length === 1));
  if (!pair) return;
  const [heroId, [a, b]] = pair;
  const mono = a.types.length === 1 ? a : b;
  const entry = { ...createCampaign(content, 'crag', 1).roster[0], heroId, formId: mono.id, evolutionTypeGraft: mono.types[0] };
  assert.deepStrictEqual(rosterEntryTypes(heroes[heroId], entry), mono.types);
});

test('forms: a save wearing a replaced form reads back in the one that took its road', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const base = joinHero(createCampaign(content, 'crag', 1), { ...content, heroes: rosterHeroes }, 'crimson', 40, 3);
  const id = base.roster[1].rosterId;
  const old = { ...base, forms: { [id]: ['crimson-cinderveil'] }, roster: base.roster.map((e) => (e.rosterId === id ? { ...e, formId: 'crimson-cinderveil', evolutionTypeGraft: 'Spirit' as const } : e)) };
  const read = decodeCampaign(encodeCampaign(old), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  if (!read.ok) return;
  assert.deepStrictEqual(read.state.forms[id], ['crimson-emberweave']);
  assert.strictEqual(read.state.roster[1].formId, 'crimson-emberweave');
  assert.deepStrictEqual(rosterEntryTypes(heroes.crimson, read.state.roster[1]), ['Fire', 'Arcane']);
});

test('forms: opened forms and the worn one survive the save', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const opened = knowing(createCampaign(content, 'rime', 2), boardFor('rime').length);
  const state = unlockForm(opened, opened.roster[0].rosterId, forms.rime[1].id);
  const read = decodeCampaign(encodeCampaign(state), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, state);
});
