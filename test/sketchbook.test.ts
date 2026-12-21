import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { equipment } from '../src/data/equipment';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { locations } from '../src/data/locations';
import { TYPES } from '../src/data/typechart';
import { CHAMPION_IDS, enemies } from '../src/data/enemies';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { dungeons } from '../src/data/dungeons';
import { sketchbookNotes } from '../src/data/sketchbookNotes';
import { createCombatStateFromEncounters } from './campaignFixtures';
import { buildContentIndex } from '../src/run/save';
import { campaignDungeon, createCampaign, floorEncounter, hire, hirePrice, STARTING_LEVEL, startExpedition, tutorialEncounter, winFloor, winTutorial } from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { claim, claimable, PAGE_PAINT, sketchId, sketchPages } from '../src/run/sketchbook';

const content = { heroes, moves, progression: progressionTable };

test('sketchbook: a fight won sketches its foes by line, every tier on one sketch', () => {
  const state = createCampaign(content, 'cinderKnight', 3);
  const fight = tutorialEncounter(state, content);
  const won = winTutorial(state, content, fight).state;
  const lines = [...new Set(fight.ai.run.roster.map((e) => sketchId(e.heroId)))];
  assert.deepStrictEqual(won.sketched, lines);
  assert.deepStrictEqual(dungeons[state.order[0]].tutorialDoodles.every((id) => won.sketched.includes(sketchId(id))), true);
});

test('sketchbook: a boss clear sketches its Guardian', () => {
  const base = createCampaign(content, 'cinderKnight', 8);
  const withTwo = hire({ ...base, bookmarks: hirePrice(base, 'dread'), met: { ...base.met, dread: STARTING_LEVEL } }, content, 'dread', 1);
  const forest = campaignDungeon(withTwo, 'forbiddenForest');
  let state = startExpedition(withTwo, content, forest, 1);
  state = { ...state, expedition: { ...state.expedition!, floor: forest.floors.length - 1 } };
  const boss = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  const won = winFloor(state, content, forest, boss, createCombatStateFromEncounters(boss, {}), allCombatants).state;
  assert.ok(won.sketched.includes(locations.forbiddenForest.guardianFinalEnemyId!));
});

test('sketchbook: every page holds its own Doodles and Guardian, each sketch on one page only', () => {
  const state = createCampaign(content, 'tidecaller', 1);
  const pages = sketchPages(state);
  assert.ok(pages.length >= 8);
  const all = pages.flatMap((p) => p.sketches);
  assert.strictEqual(new Set(all).size, all.length, 'a Doodle met in two places sits on one page');
  for (const page of pages) {
    assert.ok(page.sketches.length >= 2, `${page.id} has sketches`);
    for (const id of page.sketches) assert.ok(id in allCombatants, `${id} is a combatant`);
  }
  assert.strictEqual(pages[0].dungeonId, state.order[0]);
  assert.strictEqual(pages[0].chapter, 2, 'the camp is Chapter 1');
});

test('sketchbook: a full page and a met note pay once, from the Sketchbook', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  const page = sketchPages(base)[0];
  assert.deepStrictEqual(claimable(base), []);
  const full = { ...base, sketched: [...page.sketches], hires: 1 };
  assert.ok(claimable(full).includes(page.id));
  assert.ok(claimable(full).includes('firstHire'));
  const paid = claim(full, page.id).state;
  assert.strictEqual(paid.paint, base.paint + PAGE_PAINT);
  assert.strictEqual(claim(paid, page.id).state, paid, 'a page pays once');
  const candy = claim(paid, 'firstHire').state;
  assert.strictEqual(candy.candy, base.candy + 1);
  assert.strictEqual(claim(base, 'firstHire').state, base, 'a note not met pays nothing');
});

test('sketchbook: a box note opens on the spot and banks its essence', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), interludes: ['quillsLastChallenge'] };
  const { state, essence } = claim(base, 'lastChallenge');
  assert.ok(essence && Object.keys(essence).length > 0);
  for (const [t, n] of Object.entries(essence!)) assert.strictEqual(state.essence[t], (base.essence[t] ?? 0) + n);
});

test('sketchbook: a Bookmark note pays Bookmarks', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), interludes: ['quillsChallenge'] };
  const { state } = claim(base, 'challenge');
  assert.strictEqual(state.bookmarks, base.bookmarks + 2);
});

test('sketchbook: Bookmarks and the prized are kept by the save, and an old save holds what it was owed less its hires', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const dungeonIds = new Set(Object.keys(dungeons));
  const state = { ...createCampaign(content, 'cinderKnight', 5), bookmarks: 3, prized: ['kettle'] };
  const read = decodeCampaign(encodeCampaign(state), index, dungeonIds);
  assert.ok(read.ok && read.state.bookmarks === 3 && read.state.prized[0] === 'kettle');
  const { bookmarks: _b, prized: _p, ...old } = { ...state, tutorial: false, hires: 1, clears: { 'forbiddenForest:1': 2, 'moltenFoundry:1': 1 } };
  const legacy = decodeCampaign(JSON.stringify(old), index, dungeonIds);
  assert.ok(legacy.ok && legacy.state.bookmarks === 2 && legacy.state.prized.length === 0, 'the opening and two ranks, less one hire');
});

test('sketchbook: every note has a unique id and a reward', () => {
  assert.strictEqual(new Set(sketchbookNotes.map((n) => n.id)).size, sketchbookNotes.length);
  for (const note of sketchbookNotes) assert.ok(note.reward.count >= 1, note.id);
});

test('sketchbook: kept by the save, and an old save has its cleared chapters\' Guardians sketched', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const state = { ...createCampaign(content, 'cinderKnight', 5), sketched: ['kindler'], claimed: ['firstHire'] };
  const read = decodeCampaign(encodeCampaign(state), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok && read.state.sketched[0] === 'kindler' && read.state.claimed[0] === 'firstHire');
  const { sketched: _s, claimed: _c, ...old } = { ...state, cleared: { forbiddenForest: 1 } };
  const legacy = decodeCampaign(JSON.stringify(old), index, new Set(Object.keys(dungeons)));
  assert.ok(legacy.ok);
  if (legacy.ok) {
    assert.deepStrictEqual(legacy.state.sketched, [locations.forbiddenForest.guardianFinalEnemyId]);
    assert.deepStrictEqual(legacy.state.claimed, []);
  }
});
