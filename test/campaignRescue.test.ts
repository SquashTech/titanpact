import * as assert from 'assert';
import { test } from './harness';
import { moves } from '../src/data/moves';
import { locations } from '../src/data/locations';
import { enemies } from '../src/data/enemies';
import { DUNGEON_ORDER, dungeons } from '../src/data/dungeons';
import { equipment } from '../src/data/equipment';
import { maps } from '../src/data/maps';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { TYPES } from '../src/data/typechart';
import { CHAMPION_IDS } from '../src/data/enemies';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { QUILL_HERO_ID } from '../src/data/apprentice';
import { gyms } from '../src/data/gyms';
import { isReaderHero } from '../src/data/readerHeroes';
import { buildContentIndex } from '../src/run/save';
import { levelOf } from '../src/run/growth';
import {
  INTERLUDES,
  STARTER_IDS,
  STARTING_LEVEL,
  TUTORIAL_PAINT,
  campaignDungeon,
  createCampaign,
  fangEncounter,
  floorEncounter,
  floorLevel,
  joinHero,
  loseExpedition,
  openingDue,
  seeded,
  startExpedition,
  winFang,
  winFloor,
  type CampaignState,
} from '../src/run/campaign';
import { CHOICE_LESSON, choiceLesson, drawRescues, FIRST_RESCUE_ID, RESCUE_LESSON, rescueLesson, lostHeroes, openSpots, RESCUE_HP, RESCUE_LEVEL_BONUS, RESCUE_ROSTER_ID, rescueTally, spendSpot } from '../src/run/campaignRescue';
import { sablesHeroes } from '../src/run/sable';
import { CLEAN_CAP, CLEAN_STEP, canClean, cleanHero, cleanPrice } from '../src/run/campaignCleaning';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { createCombatStateFromEncounters } from './campaignFixtures';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const dungeonIds = new Set(Object.keys(dungeons));
const index = () => buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });

/** Past the guided walk: the first chapter cleared with Fang freed, the second open. */
function pastFirst(starter = 'cinderKnight', seed = 5): CampaignState {
  const state = joinHero(joinHero(createCampaign(content, starter, seed), content, 'kappa', STARTING_LEVEL, 1), content, FIRST_RESCUE_ID, STARTING_LEVEL, 2);
  return { ...state, tutorial: false, cleared: { [state.order[0]]: 1 }, interludes: gyms.map((g) => g.bouts[0].id) };
}

const rescueAt = (state: CampaignState) => {
  const floor = state.expedition!.stops.findIndex((stops) => stops.some((s) => s.kind === 'rescue'));
  if (floor < 0) return null;
  const stopIndex = state.expedition!.stops[floor].findIndex((s) => s.kind === 'rescue');
  return { floor, stopIndex, heroId: state.expedition!.stops[floor][stopIndex].heroId! };
};
const standAt = (state: CampaignState, floor: number): CampaignState => ({ ...state, expedition: { ...state.expedition!, floor } });
const roster = (state: CampaignState) => state.roster.map((e) => e.heroId);

function winAt(state: CampaignState, dungeonId: string, floor: number, stopIndex = 0) {
  const dungeon = campaignDungeon(state, dungeonId);
  const at = standAt(state, floor);
  const fight = floorEncounter(at, content, dungeon, locations[dungeon.locationId], enemies, stopIndex);
  return { fight, won: winFloor(at, content, dungeon, fight, createCombatStateFromEncounters(fight, {}), allCombatants) };
}

test('rescue: every element has at least as many spots as lost heroes, each in a dungeon of that element unless the place is a map', () => {
  const spots: Record<string, number> = {};
  for (const id of DUNGEON_ORDER) {
    for (const [rank, types] of Object.entries(dungeons[id].rescues)) {
      assert.ok(Number(rank) >= 1 && Number(rank) <= 3);
      for (const type of types!) {
        assert.ok(maps[id] || dungeons[id].drops.includes(type), `${id} has no ${type}`);
        spots[type] = (spots[type] ?? 0) + 1;
      }
    }
  }
  const fresh = createCampaign(content, 'cinderKnight', 1);
  for (const type of TYPES) {
    const lost = lostHeroes(fresh, rosterHeroes, type).length;
    assert.ok((spots[type] ?? 0) >= lost, `${type}: ${lost} heroes for ${spots[type] ?? 0} spots. Give its dungeon another spot.`);
  }
});

test('rescue: any file, walked in any order, ends holding every hero but the three with Sable, one taken and two met by chance', () => {
  const withSable = sablesHeroes(createCampaign(content, STARTER_IDS[0], 0));
  const everyone = Object.keys(rosterHeroes).filter((id) => !withSable.includes(id) && id !== QUILL_HERO_ID && !isReaderHero(id) && !STARTER_IDS.includes(id)).sort();
  const firsts = new Set<string>();
  for (let file = 0; file < 60; file++) {
    const random = seeded(file * 97 + 3);
    const starter = STARTER_IDS[file % 3];
    let state = createCampaign(content, starter, file);
    const hold = (id: string) => (state = { ...state, roster: [...state.roster, { ...state.roster[0], rosterId: id, heroId: id }] });
    hold(FIRST_RESCUE_ID);
    const ranks = DUNGEON_ORDER.flatMap((id) => [1, 2, 3].map((rank) => ({ id, rank })));
    const order: string[] = [];
    while (ranks.length > 0) {
      const at = Math.floor(random() * ranks.length);
      const { id, rank } = ranks[at];
      const held = drawRescues(state, rosterHeroes, id, rank, random);
      const heroId = held[Math.floor(random() * held.length)];
      if (!heroId) {
        ranks.splice(at, 1);
        continue;
      }
      assert.ok(!roster(state).includes(heroId), `${heroId} is already held`);
      if (random() < 0.4) continue;
      hold(heroId);
      state = spendSpot(state, rosterHeroes, id, rank, heroId);
      order.push(heroId);
    }
    firsts.add(order.slice(0, 5).join());
    assert.deepStrictEqual(roster(state).filter((id) => !STARTER_IDS.includes(id)).sort(), everyone, `file ${file}`);
  }
  assert.ok(firsts.size > 50, 'files meet heroes in their own order');
});

test("rescue: Fang is beaten first, then the opening fight's Paint washes him clean and he joins beside the starter", () => {
  for (const starter of STARTER_IDS) {
    const state = { ...createCampaign(content, starter, 2), tutorial: false, paint: TUTORIAL_PAINT };
    assert.ok(openingDue(state));
    assert.strictEqual(cleanHero(state, content, FIRST_RESCUE_ID), state, 'not before he is beaten');
    const beaten = winFang(state, content, fangEncounter(state, content)).state;
    assert.ok(openingDue(beaten) && beaten.party.length === 1, 'he waits on the wash');
    const next = cleanHero(beaten, content, FIRST_RESCUE_ID);
    assert.ok(!openingDue(next));
    assert.deepStrictEqual([next.party, next.inked, next.rescued, next.paint], [[starter, FIRST_RESCUE_ID], [], 1, TUTORIAL_PAINT - CLEAN_STEP]);
  }
});

test('rescue: a save from when Fang waited in the first chapter gets him, once, unless its old trail still holds him', () => {
  const read = (state: CampaignState) => {
    const out = decodeCampaign(encodeCampaign(state), index(), dungeonIds);
    assert.ok(out.ok);
    return (out as { state: CampaignState }).state;
  };
  const before: CampaignState = { ...joinHero(createCampaign(content, 'sprig', 6), content, 'crimson', STARTING_LEVEL, 1), tutorial: false };
  const after = read(before);
  assert.deepStrictEqual([after.party, after.rescued], [['sprig', 'crimson', FIRST_RESCUE_ID], 1]);
  assert.deepStrictEqual(read(after), after);
  const trail = startExpedition(before, content, campaignDungeon(before, before.order[0]), 1);
  const stops = trail.expedition!.stops.map((at, i): typeof at => (i === 2 ? [{ kind: 'rescue', heroId: FIRST_RESCUE_ID }] : at));
  assert.ok(!roster(read({ ...trail, expedition: { ...trail.expedition!, stops } })).includes(FIRST_RESCUE_ID));
  const alone = { ...createCampaign(content, 'sprig', 6), tutorial: false };
  assert.ok(openingDue(read(alone)), 'one still at the opening meets him there');
});

test('rescue: the first dungeon holds nobody, and its Rest is the last stop before the Guardian', () => {
  const state = joinHero(createCampaign(content, 'sprig', 9), content, FIRST_RESCUE_ID, STARTING_LEVEL, 1);
  const first = campaignDungeon(state, state.order[0]);
  assert.strictEqual(rescueAt(startExpedition(state, content, first, 1)), null);
  assert.strictEqual(first.floors.indexOf('rest'), first.floors.indexOf('boss') - 1);
  assert.deepStrictEqual(rescueTally(state, rosterHeroes, first.id, 1), { freed: 0, lost: 0 });
});

test('rescue: past the first chapter two wait right after the Rest, of two elements, a treat between them, and a new walk rolls anew', () => {
  const base = pastFirst();
  const id = base.order[1];
  const dungeon = campaignDungeon(base, id);
  const seen = new Set<string>();
  for (let walk = 0; walk < 30; walk++) {
    const state = startExpedition({ ...base, expeditions: walk }, content, dungeon, 1);
    const rescue = rescueAt(state)!;
    assert.strictEqual(rescue.floor, dungeon.floors.indexOf('rest') + 1);
    const [one, treat, other] = state.expedition!.stops[rescue.floor];
    assert.ok(one.kind === 'rescue' && other.kind === 'rescue');
    assert.ok(treat.kind === 'box' || treat.kind === 'item');
    assert.notStrictEqual(rosterHeroes[one.heroId!].types[0], rosterHeroes[other.heroId!].types[0]);
    assert.ok(dungeon.rescues[1]!.includes(rosterHeroes[rescue.heroId].types[0]));
    seen.add(rescue.heroId);
  }
  assert.ok(seen.size > 4, `${seen.size} different of 30`);
});

test('rescue: two of one element wait when a rank has only that left, and one alone forks against the treat', () => {
  const base = pastFirst();
  const id = base.order[1];
  const dungeon = campaignDungeon(base, id);
  const [last, ...spent] = [...dungeon.rescues[1]!].reverse();
  const state = { ...base, rescues: { [`${id}:1`]: spent } };
  const random = seeded(4);
  const two = drawRescues(state, rosterHeroes, id, 1, random);
  assert.strictEqual(new Set(two).size, 2);
  assert.ok(two.every((h) => rosterHeroes[h].types[0] === last));
  const others = lostHeroes(state, rosterHeroes, last).slice(1);
  const thin = { ...state, roster: [...state.roster, ...others.map((heroId) => ({ ...state.roster[0], rosterId: heroId, heroId }))] };
  const walk = startExpedition(thin, content, dungeon, 1);
  const floor = walk.expedition!.stops[rescueAt(walk)!.floor];
  assert.deepStrictEqual([floor.length, floor.filter((s) => s.kind === 'rescue').length], [2, 1]);
});

test('rescue: Quill explains the first fork with two, once', () => {
  const base = pastFirst();
  const walk = startExpedition(base, content, campaignDungeon(base, base.order[1]), 1);
  const at = rescueAt(walk)!.floor;
  assert.strictEqual(choiceLesson(standAt(walk, at - 1)), null);
  assert.strictEqual(choiceLesson(standAt(walk, at))!.length, 2);
  assert.strictEqual(choiceLesson({ ...standAt(walk, at), lessons: [CHOICE_LESSON] }), null);
});

test('rescue: a taken hero is a mini-boss, walks along once freed without fighting, and is kept, still inked, on the clear', () => {
  const base = pastFirst();
  const id = base.order[1];
  const dungeon = campaignDungeon(base, id);
  const state = startExpedition(base, content, dungeon, 1);
  const rescue = rescueAt(state)!;
  const { fight, won } = winAt(state, id, rescue.floor, rescue.stopIndex);
  const taken = fight.ai.run.roster[0];
  const level = floorLevel(dungeon, dungeon.ranks[0], rescue.floor);
  assert.strictEqual(taken.rosterId, RESCUE_ROSTER_ID);
  assert.strictEqual(levelOf(taken), level + RESCUE_LEVEL_BONUS);
  assert.ok(taken.bonusPassiveGrants.length > 0, 'it wears an affix');
  const bare = rosterHeroes[rescue.heroId].baseStats.hp + (taken.growthStatGrants.hp ?? 0);
  assert.strictEqual(taken.bonusStatGrants.hp, Math.round(bare * (RESCUE_HP - 1)));
  assert.strictEqual(won.freed, rescue.heroId);
  assert.deepStrictEqual(won.state.expedition!.freed, { heroId: rescue.heroId, level });
  assert.ok(!roster(won.state).includes(rescue.heroId), 'freed is not yet home');

  const { fight: boss, won: clear } = winAt(won.state, id, dungeon.floors.length - 1);
  assert.ok(!boss.player.run.roster.some((e) => e.heroId === rescue.heroId), 'it never fights beside the party');
  assert.strictEqual(clear.saved, rescue.heroId);
  assert.deepStrictEqual(clear.state.inked, [{ heroId: rescue.heroId, level }]);
  assert.ok(!lostHeroes(clear.state, rosterHeroes, rosterHeroes[rescue.heroId].types[0]).includes(rescue.heroId), 'and is never met in the ink again');
  const clean = cleanHero(clear.state, content, rescue.heroId);
  assert.strictEqual(levelOf(clean.roster.find((e) => e.heroId === rescue.heroId)!), level);
  assert.ok(clean.party.includes(rescue.heroId), 'into an open seat');
  assert.strictEqual(clear.state.rescued, 1);
  assert.strictEqual(openSpots(clear.state, rosterHeroes, id, 1).length, dungeon.rescues[1]!.length - 1);
  assert.deepStrictEqual(rescueTally(clear.state, rosterHeroes, id, 1), { freed: 1, lost: dungeon.rescues[1]!.length - 1 });
});

test('rescue: a walk lost after the rescue loses the hero, and spends no spot', () => {
  const base = pastFirst();
  const id = base.order[1];
  const dungeon = campaignDungeon(base, id);
  const state = startExpedition(base, content, dungeon, 1);
  const rescue = rescueAt(state)!;
  const { won } = winAt(state, id, rescue.floor, rescue.stopIndex);
  const lost = loseExpedition(won.state, dungeon).state;
  assert.ok(!roster(lost).includes(rescue.heroId));
  assert.deepStrictEqual(lost.rescues, {});
  assert.strictEqual(lost.expedition, null);
  assert.ok(lostHeroes(lost, rosterHeroes, rosterHeroes[rescue.heroId].types[0]).includes(rescue.heroId), 'and can be met again');
});

test('rescue: a rank with nobody left forks its treat against a plain fight', () => {
  const base = pastFirst();
  const id = base.order[1];
  const dungeon = campaignDungeon(base, id);
  const spent = { ...base, rescues: { [`${id}:1`]: [...dungeon.rescues[1]!] } };
  for (let walk = 0; walk < 10; walk++) assert.strictEqual(rescueAt(startExpedition({ ...spent, expeditions: walk }, content, dungeon, 1)), null);
});

test('rescue: the save keeps a freed hero and the spots spent', () => {
  const base = pastFirst();
  const dungeon = campaignDungeon(base, base.order[1]);
  const walk = startExpedition(base, content, dungeon, 1);
  const state: CampaignState = { ...walk, rescued: 2, rescues: { 'forbiddenForest:1': ['Light'] }, expedition: { ...walk.expedition!, freed: { heroId: 'dread', level: 9 } } };
  const read = decodeCampaign(encodeCampaign(state), index(), dungeonIds);
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, state);
});

test('rescue: a save from before it brings home everyone beaten, but not the board regulars, nor a starter still with Quill', () => {
  const { rescued: _r, rescues: _s, ...rest } = pastFirst();
  const old = { ...rest, hires: 1, bookmarks: 3, prized: [], interludes: ['quillsChallenge'], met: { crimson: 5, dread: 9, sprig: 14 } };
  const read = decodeCampaign(JSON.stringify(old), index(), dungeonIds);
  assert.ok(read.ok, read.ok ? '' : read.reason);
  if (!read.ok) return;
  assert.strictEqual(levelOf(read.state.roster.find((e) => e.heroId === 'dread')!), 9);
  assert.ok(!roster(read.state).includes('crimson') && !roster(read.state).includes('sprig'));
  assert.strictEqual(read.state.rescued, 1);
  const after = decodeCampaign(JSON.stringify({ ...old, interludes: INTERLUDES.map((i) => i.id) }), index(), dungeonIds);
  assert.ok(after.ok && roster(after.state).includes('sprig'));
});

test('rescue: Quill explains the first one as it is reached, once, and never while he is gone', () => {
  for (const starter of STARTER_IDS) {
    const state = pastFirst(starter);
    const dungeon = campaignDungeon(state, state.order[1]);
    const walk = startExpedition(state, content, dungeon, 1);
    const at = rescueAt(walk)!;
    assert.equal(rescueLesson(standAt(walk, at.floor - 1)), null);
    const there = standAt(walk, at.floor);
    assert.equal(rescueLesson(there), at.heroId);
    assert.equal(rescueLesson({ ...there, lessons: [...there.lessons, RESCUE_LESSON] }), null);
    const finale = DUNGEON_ORDER.find((id) => dungeons[id].finale)!;
    assert.equal(rescueLesson({ ...there, clears: { [`${finale}:1`]: 1 } }), null);
  }
});

test('cleaning: each hero costs a step more than the last, up to a cap, and one waiting raises no price', () => {
  const lost = Object.keys(rosterHeroes).filter((id) => id !== QUILL_HERO_ID && !isReaderHero(id) && !STARTER_IDS.includes(id)).slice(0, 14);
  const inked = lost.map((heroId) => ({ heroId, level: 9 }));
  let state: CampaignState = { ...createCampaign(content, 'sprig', 4), inked, rescued: inked.length, paint: 5000 };
  const paid: number[] = [];
  for (const heroId of [...lost].reverse()) {
    const before = state.paint;
    state = cleanHero(state, content, heroId);
    paid.push(before - state.paint);
    assert.strictEqual(levelOf(state.roster.find((e) => e.heroId === heroId)!), 9);
  }
  assert.deepStrictEqual(paid, lost.map((_, i) => Math.min(CLEAN_CAP, CLEAN_STEP * (i + 1))));
  assert.deepStrictEqual(state.inked, []);
});

test('cleaning: too little Paint cleans nobody, and on a walk what was found is spent before the bank', () => {
  const base: CampaignState = { ...pastFirst(), inked: [{ heroId: 'dread', level: 9 }], rescued: 2 };
  const price = cleanPrice(base);
  const poor = { ...base, paint: price - 1 };
  assert.ok(!canClean(poor));
  assert.strictEqual(cleanHero(poor, content, 'dread'), poor);
  assert.strictEqual(cleanHero({ ...base, paint: 500 }, content, 'crimson').paint, 500, 'nor anyone who is not waiting');
  const walk = startExpedition({ ...base, paint: 100 }, content, campaignDungeon(base, base.order[1]), 1);
  const found = { ...walk, expedition: { ...walk.expedition!, unsecuredPaint: price - 5 } };
  const clean = cleanHero(found, content, 'dread');
  assert.deepStrictEqual([clean.paint, clean.expedition!.unsecuredPaint], [95, 0]);
  assert.ok(roster(clean).includes('dread'));
});

test('cleaning: the save keeps who is waiting, a fall takes nobody, and a file from before it owes nothing', () => {
  const state: CampaignState = { ...pastFirst(), inked: [{ heroId: 'dread', level: 9 }], rescued: 2 };
  const read = decodeCampaign(encodeCampaign(state), index(), dungeonIds);
  assert.deepStrictEqual(read.ok && read.state, state);
  const dungeon = campaignDungeon(state, state.order[1]);
  assert.deepStrictEqual(loseExpedition(startExpedition(state, content, dungeon, 1), dungeon).state.inked, state.inked);
  const { inked: _i, ...rest } = state;
  const old = decodeCampaign(JSON.stringify(rest), index(), dungeonIds);
  assert.deepStrictEqual(old.ok && old.state.inked, []);
});
