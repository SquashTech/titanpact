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
import { CHAMPION_IDS } from '../src/data/enemies';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { dungeons } from '../src/data/dungeons';
import { CAMP_VISITORS } from '../src/data/campVisitors';
import { doodles } from '../src/data/doodles';
import { buildContentIndex } from '../src/run/save';
import { STARTER_IDS, campaignDungeon, campaignHero, candyCap, createCampaign, feedCandy, loseExpedition, startExpedition } from '../src/run/campaign';
import { ESSENCE_GIFT_LESSON, essenceGiftWaiting, GIFT_ESSENCE, GIFT_PAINT, residents, takeGift, welcomeHome } from '../src/run/campaignCamp';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { canClimb } from '../src/run/moveBoard';
import { levelOf } from '../src/run/growth';

const content = { heroes, moves, progression: progressionTable };

test('camp: every visitor brings a known gift, and every resident lives in a real dungeon', () => {
  for (const v of CAMP_VISITORS) {
    assert.ok(['box', 'candy', 'paint', 'eraser'].includes(v.gift), v.id);
    assert.ok(v.home === null || dungeons[v.home], `${v.id} lives nowhere`);
    assert.ok(v.lines.length > 0 && v.idle.length > 0, `${v.id} has nothing to say`);
    if (v.home) assert.ok(doodles[v.id] && v.hello, `${v.id} is a Doodle that says hello when it moves in`);
  }
});

test('camp: nobody visits until the party comes home, then one visitor with one gift', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  assert.strictEqual(welcomeHome(base), base, 'no homecoming, no visit');
  const dungeon = campaignDungeon(base, base.order[0]);
  const home = loseExpedition(startExpedition(base, content, dungeon, 1), dungeon).state;
  assert.ok(home.camp.homecoming);
  const met = welcomeHome(home);
  assert.strictEqual(met.camp.visitor, 'quill', 'with nobody living at camp, Quill comes');
  assert.deepStrictEqual(met.camp.gift, { kind: 'paint', count: GIFT_PAINT });
  assert.strictEqual(welcomeHome(met), met, 'one visit a homecoming');
  const taken = takeGift(met);
  assert.strictEqual(taken.paint, GIFT_PAINT);
  assert.strictEqual(taken.camp.gift, null);
  assert.strictEqual(taken.camp.visitor, 'quill', 'the visitor stays to hang about');
});

test('camp: a resident moves in on its chapter\'s first clear and comes first, then nobody visits twice running', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), cleared: { forbiddenForest: 1 } };
  assert.deepStrictEqual(residents(base), ['burrfox']);
  const first = welcomeHome({ ...base, camp: { ...base.camp, homecoming: true } });
  assert.strictEqual(first.camp.visitor, 'burrfox');
  assert.strictEqual(first.camp.gift?.kind, 'box');
  if (first.camp.gift?.kind === 'box') assert.ok(Object.keys(first.camp.gift.essence).every((t) => dungeons.forbiddenForest.drops.includes(t as never)), 'a box weighted to its chapter');
  let state = first;
  for (let i = 0; i < 12; i++) {
    const last = state.camp.visitor;
    state = welcomeHome({ ...takeGift(state), camp: { ...state.camp, gift: null, homecoming: true } });
    assert.notStrictEqual(state.camp.visitor, last, 'never the same visitor twice running');
  }
});

test('camp: Quill brings the starter its own essence once, on the first visit home, and it buys a step', () => {
  for (const starterId of STARTER_IDS) {
    const base = createCampaign(content, starterId, 5);
    const cleared = { ...base, tutorial: false, essence: {}, cleared: { [base.order[0]]: 1 } };
    const home = (s: typeof base) => welcomeHome({ ...s, camp: { ...s.camp, gift: null, homecoming: true } });
    const first = home(cleared);
    assert.strictEqual(first.camp.visitor, 'quill');
    assert.strictEqual(essenceGiftWaiting(first), rosterHeroes[starterId].types[0]);
    assert.deepStrictEqual(first.camp.gift, { kind: 'box', essence: { [rosterHeroes[starterId].types[0]]: GIFT_ESSENCE } });
    const taken = takeGift(first);
    assert.ok(canClimb(taken, taken.roster[0]), `${starterId} can buy its way to a new move`);
    assert.ok(taken.lessons.includes(ESSENCE_GIFT_LESSON));
    let state = home(taken);
    assert.strictEqual(state.camp.visitor, 'gnubble', 'the first resident moves in next');
    for (let i = 0; i < 8; i++) {
      state = home(state);
      assert.ok(state.camp.visitor !== 'quill' || state.camp.gift?.kind === 'paint', 'given once');
    }
  }
});

test('camp: a gift left untapped is pocketed at the next homecoming', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  const met = welcomeHome({ ...base, camp: { ...base.camp, homecoming: true } });
  const next = welcomeHome({ ...met, camp: { ...met.camp, homecoming: true } });
  assert.strictEqual(next.paint, GIFT_PAINT);
  assert.ok(next.camp.gift, 'and another is waiting');
});

test('camp: a candy lifts a hero one level, never past the highest hero', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  const low = campaignHero(content, 'kappa', 'kappa', 3, () => 0.5);
  const state = { ...base, roster: [...base.roster, low], candy: 5 };
  const cap = candyCap(state);
  const fed = feedCandy(state, content, 'kappa');
  assert.strictEqual(levelOf(fed.state.roster[1]), 4);
  assert.strictEqual(fed.state.candy, 4);
  let s = fed.state;
  for (let i = 0; i < 4; i++) s = feedCandy(s, content, 'kappa').state;
  assert.strictEqual(levelOf(s.roster[1]), cap, 'stops at the highest hero');
  assert.strictEqual(feedCandy(s, content, 'cinderKnight').growth, null, 'the highest hero cannot be fed');
});

test('camp: paint, candy and the visit are kept by the save, and an old save reads as none', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const base = { ...createCampaign(content, 'cinderKnight', 5), cleared: { forbiddenForest: 1 }, paint: 7, candy: 2 };
  const visited = welcomeHome({ ...base, camp: { ...base.camp, homecoming: true } });
  const read = decodeCampaign(encodeCampaign(visited), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok);
  if (read.ok) assert.deepStrictEqual([read.state.paint, read.state.candy, read.state.camp], [7, 2, visited.camp]);
  const { paint: _p, candy: _c, camp: _k, ...old } = visited;
  const legacy = decodeCampaign(JSON.stringify(old), index, new Set(Object.keys(dungeons)));
  assert.ok(legacy.ok && legacy.state.paint === 0 && legacy.state.camp.visitor === null);
});
