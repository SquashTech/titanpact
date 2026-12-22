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
import { campaignDungeon, createCampaign, startExpedition, type CampaignState } from '../src/run/campaign';
import { canEvolve, formStatus, switchForm, unlockForm } from '../src/run/campaignForms';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { FORM_MOVES, boardFor, learnMoves } from '../src/run/moveBoard';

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

test('forms: the first form opens at its count of moves known, either one picked, the second at the next', () => {
  let state = knowing(createCampaign(content, 'crag', 4), 2);
  const crag = state.roster[0].rosterId;
  const [first, second] = forms.crag;
  assert.deepStrictEqual(formStatus(state, state.roster[0], first.id), { kind: 'locked', moves: FORM_MOVES[0] });
  assert.strictEqual(canEvolve(state, state.roster[0]), false);
  assert.strictEqual(unlockForm(knowing(state, FORM_MOVES[0] - 1), crag, first.id).roster[0].formId, undefined, 'refused a move short');
  state = knowing(state, FORM_MOVES[0]);
  assert.strictEqual(canEvolve(state, state.roster[0]), true);
  assert.deepStrictEqual(formStatus(state, state.roster[0], second.id), { kind: 'ready' }, 'either form may come first');

  state = unlockForm(state, crag, first.id);
  const worn = state.roster[0];
  assert.strictEqual(worn.formId, first.id);
  assert.deepStrictEqual(worn.evolutionStatGrants, first.statGrants);
  assert.deepStrictEqual(rosterEntryTypes(heroes.crag, worn), first.types);
  assert.deepStrictEqual(formStatus(state, worn, second.id), { kind: 'locked', moves: FORM_MOVES[1] });

  state = unlockForm(knowing(state, FORM_MOVES[1]), crag, second.id);
  assert.strictEqual(state.roster[0].formId, second.id);
  assert.deepStrictEqual(rosterEntryTypes(heroes.crag, state.roster[0]), second.types);
  assert.strictEqual(canEvolve(state, state.roster[0]), false);

  state = switchForm(state, crag, first.id);
  assert.strictEqual(state.roster[0].formId, first.id, 'an open form switches back free');
  assert.deepStrictEqual(state.roster[0].evolutionStatGrants, first.statGrants);
  const first1 = campaignDungeon(state, state.order[0]);
  assert.strictEqual(switchForm(startExpedition(state, content, first1, 1), crag, second.id).roster[0].formId, first.id, 'switching waits for camp');
});

test('forms: a mono form on a dual hero drops the born secondary', () => {
  const pair = Object.entries(forms).find(([id, p]) => heroes[id]?.types.length === 2 && p.some((f) => f.types.length === 1));
  if (!pair) return;
  const [heroId, [a, b]] = pair;
  const mono = a.types.length === 1 ? a : b;
  const entry = { ...createCampaign(content, 'crag', 1).roster[0], heroId, formId: mono.id, evolutionTypeGraft: mono.types[0] };
  assert.deepStrictEqual(rosterEntryTypes(heroes[heroId], entry), mono.types);
});

test('forms: opened forms and the worn one survive the save', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const opened = knowing(createCampaign(content, 'rime', 2), FORM_MOVES[0]);
  const state = unlockForm(opened, opened.roster[0].rosterId, forms.rime[1].id);
  const read = decodeCampaign(encodeCampaign(state), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, state);
});
