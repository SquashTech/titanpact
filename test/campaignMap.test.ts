import * as assert from 'assert';
import { readFileSync } from 'fs';
import { test } from './harness';
import { moves } from '../src/data/moves';
import { locations } from '../src/data/locations';
import { CHAMPION_IDS, enemies } from '../src/data/enemies';
import { dungeons, DUNGEON_SLOTS } from '../src/data/dungeons';
import { equipment } from '../src/data/equipment';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { TYPES } from '../src/data/typechart';
import { INTERLUDES } from '../src/run/campaign';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { gyms } from '../src/data/gyms';
import { maps } from '../src/data/maps';
import type { LocationMap } from '../src/data/maps/types';
import { buildContentIndex } from '../src/run/save';
import { MAX_LEVEL, levelOf, xpForLevel } from '../src/run/growth';
import { campaignDungeon, createCampaign, floorEncounter, guideEntry, joinHero, loseExpedition, fangEncounter, rankOf, rankOpen, startExpedition, stopEncounter, STARTER_IDS, STARTING_LEVEL, tutorialEncounter, winFloor, winFang, winTutorial, type CampaignState } from '../src/run/campaign';
import { guidedFirstFloor, switchLesson } from '../src/run/campaignTutorial';
import { FIRST_RESCUE_ID, rescueLesson, rescueTally } from '../src/run/campaignRescue';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { readerAtFire } from '../src/run/gyms';
import { canClean, cleanHero } from '../src/run/campaignCleaning';
import { CLEAR, holesFor, scraps, type Hole } from '../src/view/campaign/explore/sight';
import { waysOut } from '../src/view/campaign/explore/arrows';
import { fightWinner, type CombatState } from '../src/engine/state';
import { FOUND_TREASURES } from '../src/data/treasures';
import { fellBack, goalTriggers, WARD_ROSTER_ID } from '../src/run/fightGoals';
import { arrive, fallBack, facing, gateLevel, gateShut, hiddenSpots, isClear, isFirstFight, keeperAhead, leaveWalk, mapOf, LATER_LEVELS, memoryOf, nestAwake, newlyOpenable, openerFor, openGate, pathsOf, planWalk, restAt, spotEncounter, standing, startWalk, stopAhead, takeFind } from '../src/run/campaignMap';
import { createCombatStateFromEncounters } from './campaignFixtures';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const dungeonIds = new Set(Object.keys(dungeons));
const index = () => buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
const drawn = Object.values(maps) as LocationMap[];
const forest = mapOf('forbiddenForest')!;
const ELEMENT_HEROES = { Fire: 'cinderKnight', Water: 'tidecaller', Nature: 'sprig' };

/** At the Forest's camp with a hero of every element its gates ask for, at `level`. */
function atForest(level = 12, area = 1, cleared: Record<string, number> = {}): CampaignState {
  let state = createCampaign(content, 'cinderKnight', 5);
  for (const id of [...Object.values(ELEMENT_HEROES), FIRST_RESCUE_ID]) state = joinHero(state, content, id, level, 3);
  for (const type of ['Light', 'Arcane'] as const) state = joinHero(state, content, Object.keys(rosterHeroes).find((id) => rosterHeroes[id].types[0] === type)!, level, 4);
  state = { ...state, roster: state.roster.map((e) => ({ ...e, xp: xpForLevel(level) })), tutorial: false, order: ['wildsEdge', 'forbiddenForest', ...state.order.filter((id) => id !== 'wildsEdge' && id !== 'forbiddenForest')], cleared: { wildsEdge: 1, ...cleared }, interludes: [...gyms.map((g) => g.bouts[0].id), 'quillsRematch'] };
  return startWalk(state, campaignDungeon(state, 'forbiddenForest'), forest, area);
}
const place = (state: CampaignState) => campaignDungeon(state, 'forbiddenForest');
const go = (state: CampaignState, target: { spot: string } | { gate: string }) => {
  const plan = planWalk(state, rosterHeroes, place(state), forest, target);
  return plan ? arrive(state, place(state), forest, plan) : state;
};
function win(state: CampaignState, spotId: string) {
  const fight = spotEncounter(state, content, place(state), locations.forbiddenForest, enemies, forest, spotId)!;
  return { fight, won: winFloor(state, content, place(state), fight, createCombatStateFromEncounters(fight, {}), allCombatants) };
}
/** Walks to `spot` over ground already seen, dealing with everything on the way as a player would. */
function reach(state: CampaignState, spot: string): CampaignState {
  state = { ...state, maps: { forbiddenForest: { ...memoryOf(state, forest), seen: Object.keys(forest.spots) } } };
  for (let n = 0; n < 40; n++) {
    if (state.expedition!.walk!.at === spot && !state.expedition!.walk!.toward) return state;
    state = go(state, { spot });
    const ahead = facing(state, place(state), forest);
    if (!ahead) continue;
    if (ahead.gate) {
      assert.ok(openerFor(state, rosterHeroes, place(state), forest, ahead.path), `nobody opens ${ahead.gate.id}`);
      state = openGate(state, forest, ahead.gate.id);
    } else if (forest.spots[ahead.spotId].kind === 'find') state = takeFind(state, rosterHeroes, place(state), forest, ahead.spotId).state;
    else {
      const { won } = win(state, ahead.spotId);
      state = won.state;
      if (won.cleared) return state;
    }
  }
  throw new Error(`never reached ${spot}`);
}

test('map: a tap never sends the party to a gate it cannot open while there is another way, however many fights are on it', () => {
  for (const [map, area] of drawn.flatMap((m) => m.areas.map((_, i) => [m, i + 1] as const))) {
    const base = atForest();
    const dungeon = campaignDungeon(base, map.dungeonId);
    const all = Object.keys(map.spots);
    const opened = { ...base, cleared: { ...base.cleared, [map.dungeonId]: area - 1 }, maps: { [map.dungeonId]: { seen: all, walked: [], open: [], found: [], freed: [], tried: [] } } };
    const start = startWalk(opened, dungeon, map, area);
    const shut = (state: CampaignState, path: (typeof ways)[number]) => !!path.gate && gateShut(state, dungeon, map, path.gate) && !openerFor(state, rosterHeroes, dungeon, map, path);
    const ways = pathsOf(map);
    for (const at of all.filter((id) => map.spots[id].area === area)) {
      const state = { ...start, expedition: { ...start.expedition!, walk: { ...start.expedition!.walk!, at, toward: null } } };
      const free = new Set([at]);
      for (const id of free) for (const p of ways) if ((p.from === id || p.to === id) && !shut(state, p)) free.add(p.from === id ? p.to : p.from);
      for (const spot of all.filter((id) => free.has(id) && id !== at && map.spots[id].area === area)) {
        const plan = planWalk(state, rosterHeroes, dungeon, map, { spot });
        const facingPath = plan?.toward && ways.find((p) => p.key === plan.toward!.path);
        assert.ok(!facingPath || !shut(state, facingPath), `${map.dungeonId}: ${at} to ${spot} stops at ${facingPath && facingPath.gate?.id}`);
      }
    }
  }
});

test('map: every area has a camp, a Rest, a nest and a Guardian, and holds exactly the heroes its rank could free', () => {
  for (const map of drawn) {
    assert.strictEqual(map.areas.length, DUNGEON_SLOTS[dungeons[map.dungeonId].opening ? 0 : 1].length);
    map.areas.forEach((_, i) => {
      const here = Object.values(map.spots).filter((s) => s.area === i + 1);
      for (const kind of ['camp', 'rest', 'nest', 'boss']) assert.strictEqual(here.filter((s) => s.kind === kind).length, 1, `${map.dungeonId} area ${i + 1}: ${kind}`);
      assert.deepStrictEqual(here.flatMap((s) => (s.kind === 'rescue' ? [s.element] : [])).sort(), [...(dungeons[map.dungeonId].rescues[i + 1] ?? [])].sort());
      for (const s of here) if (s.step !== undefined) assert.ok(s.step >= 0 && s.step < 4);
    });
  }
});

test('map: spots stand apart and inside the land, and gates stand clear of both ends of their path', () => {
  for (const map of drawn) {
    const spots = Object.entries(map.spots);
    spots.forEach(([id, a], i) => {
      const { top } = map.areas[a.area - 1];
      assert.ok(a.x > 60 && a.x < map.width - 60 && a.y > top + 60 && a.y < map.bottom - 60, `${id} is off the land`);
      for (const [other, b] of spots.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 95, `${id} crowds ${other}`);
    });
    for (const p of pathsOf(map)) {
      assert.ok(map.spots[p.from] && map.spots[p.to], p.key);
      if (!p.gate) continue;
      for (const end of [p.from, p.to]) assert.ok(Math.hypot(map.spots[end].x - p.barAt!.x, map.spots[end].y - p.barAt!.y) > (p.gate.stop ?? 58), `${p.gate.id} is on top of ${end}`);
      if (p.gate.step !== undefined || map.spots[p.to].later) assert.ok(p.gate.weak?.includes('NAME'), p.gate.id);
    }
    assert.strictEqual(new Set(map.paths.flatMap((p) => p.gate?.id ?? [])).size, map.paths.filter((p) => p.gate).length);
  }
});

test('map: no gate ever stands on the only way to a Guardian, and the keeper cannot be missed', () => {
  for (const map of drawn) {
    const reaches = (area: number, without?: string) => {
      const start = Object.keys(map.spots).find((id) => map.spots[id].kind === 'camp' && map.spots[id].area === area)!;
      const seen = new Set([start]);
      for (const id of seen) for (const p of map.paths) if (!p.gate && (p.from === id || p.to === id)) for (const next of [p.from, p.to]) if (next !== without) seen.add(next);
      return [...seen].some((id) => map.spots[id].kind === 'boss' && map.spots[id].area === area);
    };
    map.areas.forEach((_, i) => assert.ok(reaches(i + 1), `${map.dungeonId} area ${i + 1}`));
    if (dungeons[map.dungeonId].opening) continue;
    const keepers = Object.keys(map.spots).filter((id) => map.spots[id].keeper);
    assert.strictEqual(keepers.length, 1);
    assert.ok(map.spots[keepers[0]].area === 1 && !reaches(1, keepers[0]));
  }
});

test('map: every arrow beside the party is one step along its own path, and none crowd each other', () => {
  for (const map of drawn) {
    const areas = map.areas.length;
    const all = Object.keys(map.spots);
    const unstarted = { ...atForest(), expedition: null, order: ['wildsEdge', map.dungeonId].filter((id, i, all) => all.indexOf(id) === i), cleared: { wildsEdge: 1, [map.dungeonId]: areas } };
    const dungeon = campaignDungeon(unstarted, map.dungeonId);
    const base = startWalk(unstarted, dungeon, map, 1);
    for (const at of all) {
      const walk = { ...base.expedition!.walk!, at, toward: null, beaten: all };
      const state = arrive({ ...base, expedition: { ...base.expedition!, walk } }, dungeon, map, { at, toward: null, walked: [] });
      const ways = waysOut(state, dungeon, map, areas);
      const out = pathsOf(map).filter((p) => p.from === at || p.to === at);
      assert.ok(ways.length > 0 && ways.length === out.length, `${map.dungeonId} ${at}: ${ways.length} arrows for ${out.length} paths`);
      for (const way of ways) {
        const path = out.find((p) => p.key === way.key)!;
        const plan = planWalk(state, rosterHeroes, dungeon, map, way.target)!;
        assert.ok(plan, `${map.dungeonId} ${way.key} goes somewhere`);
        assert.ok(plan.walked.length <= 1 && (plan.walked[0] ?? plan.toward?.path) === path.key, `${map.dungeonId} ${way.key} stays on its path`);
        if (plan.toward) {
          const stopped = arrive(state, dungeon, map, plan);
          const back = waysOut(stopped, dungeon, map, areas);
          assert.strictEqual(back.length, 1);
          const home = planWalk(stopped, rosterHeroes, dungeon, map, back[0].target)!;
          assert.ok(home.at === at && !home.toward, 'the arrow back returns to where it set out from');
        }
      }
      for (const a of ways) for (const b of ways) if (a !== b) assert.ok(Math.cos(a.angle - b.angle) < Math.cos((34 * Math.PI) / 180), `${map.dungeonId} ${at}: arrows crowd`);
    }
  }
});

test('map: a walk stops short of a fight, goes on once it is won, and dashes over ground it knows', () => {
  let state = atForest();
  assert.strictEqual(state.expedition!.walk!.at, 'camp');
  state = go(state, { spot: 'fork' });
  state = go(state, { spot: 'ford' });
  assert.strictEqual(facing(state, place(state), forest)?.spotId, 'ford');
  assert.strictEqual(planWalk(state, rosterHeroes, place(state), forest, { spot: 'ford' }), null, 'already there');
  const foot = standing(state, forest);
  assert.ok(Math.hypot(foot.x - 380, foot.y - 1200) < 80);
  const { fight, won } = win(state, 'ford');
  assert.strictEqual(levelOf(fight.ai.run.roster[0]), 7);
  assert.strictEqual(won.state.expedition!.unsecuredPaint, 10);
  assert.ok(isClear(won.state, rosterHeroes, forest, 'ford'));
  state = go(won.state, { spot: 'ford' });
  assert.deepStrictEqual([state.expedition!.walk!.at, state.expedition!.walk!.toward], ['ford', null]);
  const back = planWalk(state, rosterHeroes, place(state), forest, { spot: 'camp' })!;
  assert.ok(back.points.every((p) => p.known));
});

test('map: home keeps every gate, find and path, brings the Doodles back, and banks the Paint', () => {
  let state = reach(atForest(), 'ford');
  state = reach(state, 'pocket');
  const paint = state.paint;
  const carried = state.expedition!.unsecuredPaint;
  assert.ok(carried > 0);
  const home = leaveWalk(state);
  assert.strictEqual(home.expedition, null);
  assert.strictEqual(home.paint, paint + carried);
  const again = startWalk(home, place(home), forest, 1);
  assert.ok(!isClear(again, rosterHeroes, forest, 'ford') && isClear(again, rosterHeroes, forest, 'pocket'));
  assert.ok(memoryOf(again, forest).open.includes('brambles'));
  const lost = loseExpedition(state, place(state));
  assert.ok(lost.state.maps.forbiddenForest.found.includes('pocket'), 'a defeat takes nothing found');
});

test('map: a hero freed is kept at once, and the spot is spent for good', () => {
  const state = reach(reach(atForest(), 'fire'), 'crag');
  assert.deepStrictEqual(state.inked.map((h) => rosterHeroes[h.heroId].types[0]), ['Nature']);
  assert.deepStrictEqual(state.rescues['forbiddenForest:1'], ['Nature']);
  assert.deepStrictEqual(rescueTally(state, rosterHeroes, 'forbiddenForest', 1), { freed: 1, lost: 2 });
  assert.ok(isClear(startWalk(leaveWalk(state), place(state), forest, 1), rosterHeroes, forest, 'crag'));
});

test('map: a gate asks for the strongest hero owned, party or not, at the level printed on it', () => {
  const low = atForest(8, 2, { forbiddenForest: 1 });
  const path = pathsOf(forest).find((p) => p.gate?.id === 'thorns')!;
  assert.strictEqual(gateLevel(place(low), forest, path), 16);
  assert.strictEqual(openerFor(low, rosterHeroes, place(low), forest, path), null);
  const high = atForest(16, 2, { forbiddenForest: 1 });
  const benched = { ...high, party: high.party.filter((id) => rosterHeroes[id].types[0] !== 'Fire') };
  assert.strictEqual(openerFor(benched, rosterHeroes, place(benched), forest, path)?.heroId, 'cinderKnight');
  const tried = { ...low, maps: { forbiddenForest: { ...memoryOf(low, forest), tried: ['thorns'] } } };
  const grown = { ...high, maps: tried.maps };
  assert.deepStrictEqual(newlyOpenable(tried, grown, rosterHeroes, place(low), forest).map((g) => g.path.gate!.id), ['thorns']);
});

test('map: past the opening an area has one hero in the open, others behind roadblocks of its own level and one left for later, each of another element', () => {
  const base = atForest();
  for (const map of drawn.filter((m) => !dungeons[m.dungeonId].opening)) {
    const dungeon = campaignDungeon(base, map.dungeonId);
    map.areas.forEach((_, i) => {
      const { fightLevels } = dungeon.ranks[i];
      const lost = Object.entries(map.spots).filter(([, s]) => s.kind === 'rescue' && s.area === i + 1);
      const asks = lost.map(([id]) => {
        const ways = pathsOf(map).filter((p) => p.to === id);
        assert.strictEqual(ways.length, 1, `${id} has one way in`);
        return ways[0].gate ? (gateLevel(dungeon, map, ways[0]) ?? 0) : -1;
      });
      const [open, ...barred] = asks.sort((a, b) => a - b);
      const later = barred.pop();
      assert.ok(open === -1 && barred.length > 0 && barred.every((now) => now >= 0 && now <= fightLevels[3]) && later === Math.min(MAX_LEVEL, fightLevels[3] + LATER_LEVELS), `${map.dungeonId} area ${i + 1}: ${asks}`);
      assert.strictEqual(new Set(lost.map(([, s]) => s.element)).size, lost.length);
    });
  }
});

test('map: every roadblock has a hero or a find behind it, and no other way in', () => {
  for (const map of drawn)
    for (const p of map.paths) {
      if (!p.gate || p.gate.area) continue;
      assert.ok(['rescue', 'find'].includes(map.spots[p.to].kind), p.gate.id);
      assert.strictEqual(map.paths.filter((q) => q !== p && !(q.from === p.to && q.gate) && (q.from === p.to || q.to === p.to)).length, 0, `${p.to} is reached another way`);
    }
});

test('map: a hero left for later fights and joins at the level their roadblock asks', () => {
  const low = atForest(15);
  const path = pathsOf(forest).find((p) => p.to === 'snare')!;
  assert.strictEqual(gateLevel(place(low), forest, path), 16);
  assert.ok(!openerFor(low, rosterHeroes, place(low), forest, path));
  const state = atForest(16);
  assert.ok(openerFor(state, rosterHeroes, place(state), forest, path));
  const { fight, won } = win(state, 'snare');
  assert.strictEqual(fight.spot!.level, 16);
  const [freed] = won.state.inked;
  assert.deepStrictEqual([rosterHeroes[freed.heroId].types[0], freed.level], ['Steel', 16]);
});

test('map: the Guardian beaten clears its area, wakes the nest and opens the next gate', () => {
  let state = reach(atForest(20), 'thicket');
  state = go(state, { spot: 'bough' });
  const { fight, won } = win(state, 'bough');
  assert.ok(fight.boss && won.cleared && won.item);
  assert.strictEqual(won.state.cleared.forbiddenForest, 1);
  assert.strictEqual(won.state.expedition, null);
  const next = startWalk(won.state, place(won.state), forest, 1);
  assert.ok(isClear(next, rosterHeroes, forest, 'ford') && nestAwake(next, forest, 'den') && !nestAwake(next, forest, 'den2'));
  assert.ok(rankOpen(next, place(next), 2) && !gateShut(next, place(next), forest, forest.paths.find((p) => p.gate?.id === 'oldWood')!.gate!));
  const nest = win(go(next, { spot: 'den' }), 'den');
  assert.ok(nest.won.state.expedition!.walk!.beaten.length === 0, 'a nest never runs out');
  const across = reach(next, 'camp2');
  assert.strictEqual(across.expedition!.rank, 2, 'the pay is the area the party stands in');
});

test('map: every area can be emptied, and nobody lost there is ever out of reach', () => {
  let state = atForest(60);
  for (const area of [1, 2, 3]) {
    for (const [id, spot] of Object.entries(forest.spots)) if (spot.area === area && spot.kind !== 'boss' && spot.kind !== 'nest') state = reach(state, id);
    state = reach(state, ['bough', 'bough2', 'bough3'][area - 1]);
    assert.deepStrictEqual(rescueTally(state, rosterHeroes, 'forbiddenForest', area).lost, 0);
    if (area < 3) state = startWalk(state, place(state), forest, area + 1);
  }
  const memory = memoryOf(state, forest);
  assert.strictEqual(memory.found.length, Object.values(forest.spots).filter((s) => s.kind === 'find').length);
  assert.strictEqual(new Set(state.roster.map((e) => e.heroId)).size, state.roster.length);
});

test('map: the Storm Coast can be emptied by a party with a hero of every element, and asks for no level in its first area but from a later visit', () => {
  const coast = mapOf('stormCoast')!;
  let state = atForest(75);
  for (const type of ['Steel', 'Spirit'] as const) state = joinHero(state, content, Object.keys(rosterHeroes).find((id) => rosterHeroes[id].types[0] === type)!, 75, 4);
  state = { ...leaveWalk(state), order: ['wildsEdge', 'stormCoast', ...state.order.filter((id) => id !== 'wildsEdge' && id !== 'stormCoast')] };
  const shore = campaignDungeon(state, 'stormCoast');
  for (const p of pathsOf(coast)) if (p.gate?.needs) assert.strictEqual(gateLevel(shore, coast, p) === null, coast.spots[p.to].area === 1 && !coast.spots[p.to].later, p.gate.id);
  for (const area of [1, 2, 3]) {
    state = startWalk(state, shore, coast, area);
    const all = Object.keys(coast.spots).filter((id) => coast.spots[id].area === area && coast.spots[id].kind !== 'boss');
    for (const id of [...all, Object.keys(coast.spots).find((b) => coast.spots[b].area === area && coast.spots[b].kind === 'boss')!]) {
      state = { ...state, maps: { ...state.maps, stormCoast: { ...memoryOf(state, coast), seen: Object.keys(coast.spots) } } };
      for (let n = 0; n < 40 && state.expedition && state.expedition.walk!.at !== id; n++) {
        const plan = planWalk(state, rosterHeroes, shore, coast, { spot: id });
        if (plan) state = arrive(state, shore, coast, plan);
        const ahead = facing(state, shore, coast);
        if (!ahead) continue;
        if (nestAwake(state, coast, ahead.spotId) || (ahead.spotId === id && coast.spots[id].kind === 'nest')) break;
        if (ahead.gate) {
          assert.ok(openerFor(state, rosterHeroes, shore, coast, ahead.path), `nobody opens ${ahead.gate.id}`);
          state = openGate(state, coast, ahead.gate.id);
        } else if (coast.spots[ahead.spotId].kind === 'find') state = takeFind(state, rosterHeroes, shore, coast, ahead.spotId).state;
        else {
          const fight = spotEncounter(state, content, shore, locations.stormCoast, enemies, coast, ahead.spotId)!;
          state = winFloor(state, content, shore, fight, createCombatStateFromEncounters(fight, {}), allCombatants).state;
        }
      }
      assert.ok(isClear(state, rosterHeroes, coast, id), `${id} is out of reach`);
    }
    assert.strictEqual(state.cleared.stormCoast, area);
    assert.strictEqual(rescueTally(state, rosterHeroes, 'stormCoast', area).lost, 0);
    if (area === 2) state = { ...state, interludes: [...state.interludes, 'quillsRematch'] };
  }
  const gates = coast.paths.flatMap((p) => (p.gate && !p.gate.area ? [p.gate.id] : []));
  assert.deepStrictEqual(gates.filter((id) => !memoryOf(state, coast).open.includes(id)), [], 'every roadblock has something behind it');
});

test('map: every map past the opening can be emptied by a party of every element, its Treasure with it', () => {
  for (const map of drawn.filter((m) => !dungeons[m.dungeonId].opening)) {
    const id = map.dungeonId;
    let state = createCampaign(content, 'cinderKnight', 5);
    for (const type of TYPES) for (const hero of Object.keys(rosterHeroes).filter((h) => rosterHeroes[h].types[0] === type).slice(0, 1)) state = joinHero(state, content, hero, MAX_LEVEL, 4);
    state = { ...state, roster: state.roster.map((e) => ({ ...e, xp: xpForLevel(MAX_LEVEL) })), tutorial: false, clears: { 'inkmastersLibrary:1': 1 }, cleared: Object.fromEntries(state.order.filter((d) => d !== id).map((d) => [d, 3])), interludes: [...gyms.map((g) => g.bouts[0].id), ...INTERLUDES.map((i) => i.id)] };
    const dungeon = campaignDungeon(state, id);
    map.areas.forEach((_, i) => {
      const area = i + 1;
      const here = Object.keys(map.spots).filter((s) => map.spots[s].area === area && map.spots[s].kind !== 'nest');
      state = startWalk(state, dungeon, map, area);
      for (const target of [...here.filter((s) => map.spots[s].kind !== 'boss'), here.find((s) => map.spots[s].kind === 'boss')!]) {
        state = { ...state, maps: { ...state.maps, [id]: { ...memoryOf(state, map), seen: Object.keys(map.spots) } } };
        for (let n = 0; n < 60 && state.expedition && state.expedition.walk!.at !== target; n++) {
          const plan = planWalk(state, rosterHeroes, dungeon, map, { spot: target });
          if (plan) state = arrive(state, dungeon, map, plan);
          const ahead = facing(state, dungeon, map);
          if (!ahead) continue;
          if (ahead.gate) {
            assert.ok(openerFor(state, rosterHeroes, dungeon, map, ahead.path), `${id}: nobody opens ${ahead.gate.id}`);
            state = openGate(state, map, ahead.gate.id);
          } else if (map.spots[ahead.spotId].kind === 'find') state = takeFind(state, rosterHeroes, dungeon, map, ahead.spotId).state;
          else {
            const fight = spotEncounter(state, content, dungeon, locations[dungeon.locationId], enemies, map, ahead.spotId)!;
            state = winFloor(state, content, dungeon, fight, createCombatStateFromEncounters(fight, {}), allCombatants).state;
          }
        }
        assert.ok(isClear(state, rosterHeroes, map, target), `${id}: ${target} is out of reach`);
      }
      assert.strictEqual(state.cleared[id], area);
      assert.strictEqual(rescueTally(state, rosterHeroes, id, area).lost, 0, `${id} area ${area}`);
    });
    const shut = map.paths.flatMap((p) => (p.gate && !p.gate.area ? [p.gate.id] : [])).filter((g) => !memoryOf(state, map).open.includes(g));
    assert.deepStrictEqual(shut, [], `${id}: every roadblock has something behind it`);
    assert.strictEqual(state.hoard.found.length, 1, `${id} holds one Treasure`);
  }
});

test('map: every map past the opening holds its own Treasure behind a roadblock in its last area, and a fight with a goal in every area but the first', () => {
  const lying = drawn.flatMap((m) => Object.entries(m.spots).filter(([, s]) => s.find === 'treasure').map(([id, s]) => ({ m, id, s })));
  assert.strictEqual(new Set(lying.map(({ s }) => s.treasure)).size, lying.length);
  for (const { m, id, s } of lying) {
    assert.ok(FOUND_TREASURES.some((t) => t.id === s.treasure), id);
    assert.ok(s.area === m.areas.length && m.paths.find((p) => p.to === id)?.gate, id);
  }
  for (const map of drawn.filter((m) => !dungeons[m.dungeonId].opening)) map.areas.forEach((_, i) => {
    const goals = Object.values(map.spots).filter((s) => s.area === i + 1 && s.goal);
    assert.strictEqual(goals.length, i === 0 ? 0 : 1, `${map.dungeonId} area ${i + 1}`);
    assert.ok(goals.every((s) => s.kind === 'fight' && !s.tough && !s.keeper));
  });
});

test('map: every gate has a drawing', () => {
  for (const map of drawn) {
    const land = readFileSync(`src/view/campaign/explore/lands/${map.dungeonId}.ts`, 'utf8');
    for (const { gate } of map.paths) if (gate) assert.ok(new RegExp(`\\b${gate.id}\\b`).test(land), `${map.dungeonId} has no drawing of ${gate.id}`);
  }
});

test('map: a campfire mends once a walk, and the Reader is met at the first', () => {
  const state = reach(atForest(), 'fire');
  assert.strictEqual(readerAtFire(state)?.id, 'light');
  const hurt = { ...state, roster: state.roster.map((e) => ({ ...e, wounds: 9 })) };
  const rested = restAt(hurt, 'fire');
  assert.ok(rested.roster.every((e) => !e.wounds) && rested.expedition!.walk!.rested.includes('fire'));
});

test('map: the keeper is cornered where nobody can miss them, in Chapter 4 alone', () => {
  const state = atForest();
  assert.ok(!keeperAhead(go(go(state, { spot: 'fork' }), { spot: 'ford' }), place(state)));
  const others = state.order.filter((id) => !['wildsEdge', 'forbiddenForest'].includes(id));
  const fourth = { ...state, order: ['wildsEdge', ...others.slice(0, 2), 'forbiddenForest', ...others.slice(2)] };
  const met = go(go(fourth, { spot: 'fork' }), { spot: 'ford' });
  assert.ok(keeperAhead(met, place(met)));
  assert.ok(win(met, 'ford').won.state.shopkeeper);
});

test('map: a save keeps the walk and the place, and one from before the maps keeps what it freed', () => {
  const state = go(reach(atForest(), 'ford'), { spot: 'fire' });
  const read = decodeCampaign(encodeCampaign(state), index(), dungeonIds);
  assert.ok(read.ok);
  assert.deepStrictEqual(read.ok && read.state.expedition, state.expedition);
  assert.deepStrictEqual(read.ok && read.state.maps, state.maps);
  const { maps: _, ...old } = { ...state, expedition: null, rescues: { 'forbiddenForest:1': ['Nature'] } };
  const before = decodeCampaign(JSON.stringify(old), index(), dungeonIds);
  assert.ok(before.ok);
  assert.deepStrictEqual(before.ok && memoryOf(before.state, forest).freed, ['crag']);
  const redrawn = decodeCampaign(JSON.stringify({ ...state, expedition: { ...state.expedition, walk: { ...state.expedition!.walk, at: 'gone', toward: null } } }), index(), dungeonIds);
  assert.strictEqual(redrawn.ok && redrawn.state.expedition!.walk!.at, 'camp');
});

// --- Wild's Edge: the guided first walk, on a map.

const edge = mapOf('wildsEdge')!;
const EDGE_GATES: Record<string, string> = { Fire: 'brambles', Water: 'pond', Nature: 'vine' };
const wild = (state: CampaignState) => campaignDungeon(state, 'wildsEdge');

/** Out of camp with the starter and Fang, his fight behind them. */
function firstWalk(starter: string): CampaignState {
  let state = createCampaign(content, starter, 5);
  state = winTutorial(state, content, tutorialEncounter(state, content)).state;
  state = cleanHero(winFang(state, content, fangEncounter(state, content)).state, content, FIRST_RESCUE_ID);
  return startWalk(state, wild(state), edge, 1);
}
const walkTo = (state: CampaignState, target: { spot: string } | { gate: string }) => {
  const plan = planWalk(state, rosterHeroes, wild(state), edge, target);
  assert.ok(plan, `no way to ${JSON.stringify(target)}`);
  return arrive(state, wild(state), edge, plan!);
};
test('map: a fight with a goal is won and lost by it, and a miss leaves the party in front of it, hurt', () => {
  const state = atForest(20, 2, { forbiddenForest: 1 });
  const at = (goal: 'keep' | 'catch' | 'hold') => {
    const fight = stopEncounter(state, content, place(state), locations.forbiddenForest, enemies, { stop: { kind: 'fight', goal }, rank: rankOf(place(state), 2), level: 20, seed: 4 });
    const board: CombatState = { ...createCombatStateFromEncounters(fight, {}), endsWhen: goalTriggers(fight.goal!) };
    return { fight, board };
  };
  const fall = (board: CombatState, id: string): CombatState => ({ ...board, combatants: { ...board.combatants, [id]: { ...board.combatants[id], currentHp: 0, fainted: true } } });

  const keep = at('keep');
  assert.ok(keep.board.active.A.includes(`A:${WARD_ROSTER_ID}`));
  assert.strictEqual(fightWinner(keep.board), null);
  const lost = fall(keep.board, `A:${WARD_ROSTER_ID}`);
  assert.strictEqual(fightWinner(lost), 'B');
  assert.ok(fellBack(keep.fight.goal, lost));

  const caught = at('catch');
  assert.strictEqual(fightWinner(fall(caught.board, `B:${caught.fight.goal!.rosterId}`)), 'A');
  assert.strictEqual(fightWinner({ ...caught.board, round: caught.fight.goal!.rounds! + 1 }), 'B');

  const held = at('hold');
  assert.strictEqual(fightWinner({ ...held.board, round: held.fight.goal!.rounds! + 1 }), 'A');

  const lead = state.party[0];
  const hurt = { ...lost, combatants: { ...lost.combatants, [`A:${lead}`]: { ...lost.combatants[`A:${lead}`], currentHp: 1 } } };
  const back = fallBack(state, hurt, allCombatants);
  assert.deepStrictEqual(back.expedition, state.expedition);
  assert.ok(back.roster.find((e) => e.rosterId === lead)!.wounds! > 0);
  assert.ok(!back.roster.some((e) => e.rosterId === WARD_ROSTER_ID));
});

const fightAt = (state: CampaignState, spotId: string) => spotEncounter(state, content, wild(state), locations.wildsEdge, enemies, edge, spotId)!;
/** Stops in front of `spot`, beats what is there and steps onto it. */
function past(state: CampaignState, spot: string) {
  state = walkTo(state, { spot });
  assert.strictEqual(facing(state, wild(state), edge)?.spotId, spot);
  const fight = fightAt(state, spot);
  const won = winFloor(state, content, wild(state), fight, createCombatStateFromEncounters(fight, {}), allCombatants);
  return { fight, won, state: won.cleared ? won.state : walkTo(won.state, { spot }) };
}

test("map: at Wild's Edge every starter opens its own way and the other two wait", () => {
  for (const starter of STARTER_IDS) {
    const state = walkTo(past(firstWalk(starter), 'meadow').state, { spot: 'crossing' });
    const able = pathsOf(edge).filter((p) => p.gate && openerFor(state, rosterHeroes, wild(state), edge, p));
    assert.deepStrictEqual(able.map((p) => p.gate!.id), [EDGE_GATES[rosterHeroes[starter].types[0]]]);
    for (const p of pathsOf(edge)) if (p.gate) assert.ok(memoryOf(state, edge).seen.includes('crossing') && gateShut(state, wild(state), edge, p.gate));
  }
});

test("map: the guided walk of Wild's Edge plays every lesson and ends at the Guardian", () => {
  for (const starter of STARTER_IDS) {
    let state = firstWalk(starter);
    assert.ok(isFirstFight(state, edge, 'meadow') && !isFirstFight(state, edge, 'bridge'));
    const plain = fightAt(state, 'meadow');
    const guided = guidedFirstFloor(state, wild(state), plain);
    assert.ok(guided.ai.run.roster.every((e) => levelOf(e) === plain.spot!.level));
    assert.ok(switchLesson(guided, state.party[0], allCombatants, moves, state.expedition!.seed + 17), `${starter}: no switch lesson`);
    let step = past(state, 'meadow');
    assert.ok(step.fight.player.run.roster.some((e) => e.rosterId === guideEntry(state, content, 0).rosterId), 'Quill fights beside them');
    assert.ok(!isFirstFight(step.state, edge, 'meadow'));

    state = walkTo(walkTo(step.state, { spot: 'crossing' }), { gate: EDGE_GATES[rosterHeroes[starter].types[0]] });
    state = openGate(state, edge, facing(state, wild(state), edge)!.gate!.id);
    const find = facing(state, wild(state), edge)!.spotId;
    const got = takeFind(state, rosterHeroes, wild(state), edge, find);
    assert.ok(got.essence && !got.itemId, 'no item before a Guardian falls');
    state = past(walkTo(got.state, { spot: 'crossing' }), 'bridge').state;

    state = past(state, 'clearing').state;
    state = past(state, 'ridge').state;
    state = restAt(walkTo(state, { spot: 'fire' }), 'fire');
    const read = decodeCampaign(encodeCampaign(state), index(), dungeonIds);
    assert.deepStrictEqual(read.ok && read.state.expedition, state.expedition);
    step = past(state, 'lair');
    assert.ok(step.won.cleared && step.state.cleared.wildsEdge === 1 && !step.state.expedition);

    const again = startWalk(step.state, wild(step.state), edge, 1);
    assert.ok(isClear(again, rosterHeroes, edge, find));
    for (const [id, spot] of Object.entries(edge.spots)) {
      if (spot.find !== 'item' || id === find) continue;
      assert.strictEqual(equipment[takeFind(again, rosterHeroes, wild(again), edge, id).itemId!].requiresType, spot.element, 'what waited is an item of the element that opens it');
    }
  }
});

test("map: a save halfway along the old trail of Wild's Edge plays on as a trail", () => {
  const { expedition: _, ...home } = firstWalk('cinderKnight');
  const old = startExpedition({ ...home, expedition: null } as CampaignState, content, wild(home as CampaignState), 1);
  const fight = floorEncounter(old, content, wild(old), locations.wildsEdge, enemies);
  const mid = winFloor(old, content, wild(old), fight, createCombatStateFromEncounters(fight, {}), allCombatants).state;
  const { maps: __, ...saved } = JSON.parse(encodeCampaign(mid));
  const read = decodeCampaign(JSON.stringify(saved), index(), dungeonIds);
  assert.ok(read.ok);
  if (!read.ok) return;
  assert.ok(!read.state.expedition!.walk && read.state.expedition!.floor === 1);
  assert.ok(floorEncounter(read.state, content, wild(read.state), locations.wildsEdge, enemies).ai.run.roster.length > 0);
});

// --- The Molten Foundry.
const foundry = mapOf('moltenFoundry')!;
const foundryPlace = (state: CampaignState) => campaignDungeon(state, 'moltenFoundry');
/** At a Foundry camp, with everything seen and the strongest hero of every element at `level`. */
function atFoundry(level: number, area = 1, cleared: Record<string, number> = {}): CampaignState {
  const state = { ...atForest(level), expedition: null, cleared: { wildsEdge: 1, forbiddenForest: 1, ...cleared } };
  const steel = Object.keys(rosterHeroes).find((id) => rosterHeroes[id].types[0] === 'Steel')!;
  const joined = joinHero(state, content, steel, level, 4);
  const owned = { ...joined, roster: joined.roster.map((e) => ({ ...e, xp: xpForLevel(level) })) };
  return startWalk({ ...owned, maps: { moltenFoundry: { ...memoryOf(owned, foundry), seen: Object.keys(foundry.spots) } } }, foundryPlace(owned), foundry, area);
}
const goFoundry = (state: CampaignState, target: { spot: string } | { gate: string }) => {
  const plan = planWalk(state, rosterHeroes, foundryPlace(state), foundry, target);
  return plan ? arrive(state, foundryPlace(state), foundry, plan) : state;
};
function reachFoundry(state: CampaignState, spot: string): CampaignState {
  for (let n = 0; n < 60; n++) {
    if (state.expedition!.walk!.at === spot && !state.expedition!.walk!.toward) return state;
    state = goFoundry(state, { spot });
    const ahead = facing(state, foundryPlace(state), foundry);
    if (!ahead) continue;
    if (ahead.gate) {
      assert.ok(openerFor(state, rosterHeroes, foundryPlace(state), foundry, ahead.path), `nobody opens ${ahead.gate.id}`);
      state = openGate(state, foundry, ahead.gate.id);
    } else if (foundry.spots[ahead.spotId].kind === 'find') state = takeFind(state, rosterHeroes, foundryPlace(state), foundry, ahead.spotId).state;
    else {
      const fight = spotEncounter(state, content, foundryPlace(state), locations.moltenFoundry, enemies, foundry, ahead.spotId)!;
      const won = winFloor(state, content, foundryPlace(state), fight, createCombatStateFromEncounters(fight, {}), allCombatants);
      state = won.state;
      if (won.cleared) return state;
    }
  }
  throw new Error(`never reached ${spot}`);
}

test('map: every spot in the Foundry can be reached, and all of it emptied', () => {
  let state = atFoundry(60);
  for (const area of [1, 2, 3]) {
    const here = Object.keys(foundry.spots).filter((id) => foundry.spots[id].area === area);
    for (const id of here) if (!['boss', 'nest'].includes(foundry.spots[id].kind)) state = reachFoundry(state, id);
    state = reachFoundry(state, here.find((id) => foundry.spots[id].kind === 'boss')!);
    assert.strictEqual(state.cleared.moltenFoundry, area);
    assert.strictEqual(rescueTally(state, rosterHeroes, 'moltenFoundry', area).lost, 0);
    if (area < 3) state = startWalk(state, foundryPlace(state), foundry, area + 1);
  }
  assert.strictEqual(memoryOf(state, foundry).found.length, Object.values(foundry.spots).filter((s) => s.kind === 'find').length);
});

test('map: the Foundry asks no level in its first area but from a later visit, and one in every area after', () => {
  const levels = (area: number) => pathsOf(foundry).filter((p) => p.gate?.needs && foundry.spots[p.from].area === area).map((p) => gateLevel(foundryPlace(atFoundry(12)), foundry, p));
  assert.deepStrictEqual(levels(1), [null, null, null, null, 18]);
  for (const area of [2, 3]) {
    assert.strictEqual(levels(area).length, 4);
    assert.ok(levels(area).every((l) => l !== null && l >= foundryPlace(atFoundry(12)).ranks[area - 1].fightLevels[0]));
  }
});

test('map: the Foundry keeper cannot be missed, even with every roadblock open', () => {
  const seen = new Set(['camp']);
  for (const id of seen) for (const p of foundry.paths) if (p.from === id || p.to === id) for (const next of [p.from, p.to]) if (!foundry.spots[next].keeper) seen.add(next);
  assert.ok(seen.has('fire') && !seen.has('lair'));
});

test('map: the paper leaves no scraps behind the party, and stays over land it has not come near', () => {
  const start = atForest();
  const { top } = forest.areas[forest.areas.length - 1];
  const bare = (holes: readonly Hole[], x: number, y: number) => holes.some((h) => Math.hypot(h.x - x, h.y - y) <= h.r * CLEAR);
  const pair: Hole[] = [{ x: 200, y: 1000, r: 200 }, { x: 560, y: 1000, r: 200 }];
  assert.ok(!bare(pair, 380, 1000) && bare([...pair, ...scraps(pair, [], forest.width, top, forest.bottom)], 380, 1000), 'a gap between two clearings');
  for (const state of [start, go(start, { spot: 'fork' })]) {
    const holes = holesFor(state, forest);
    const left = new Set<string>();
    for (let x = 10; x < forest.width; x += 20) for (let y = top + 10; y < forest.bottom; y += 20) if (!bare(holes, x, y)) left.add(`${x},${y}`);
    while (left.size > 0) {
      const patch = [[...left][0]];
      left.delete(patch[0]);
      for (const at of patch) {
        const [x, y] = at.split(',').map(Number);
        for (const next of [`${x - 20},${y}`, `${x + 20},${y}`, `${x},${y - 20}`, `${x},${y + 20}`]) if (left.delete(next)) patch.push(next);
      }
      assert.ok(patch.length >= 200 || Object.values(forest.spots).some((s) => patch.includes(`${Math.floor(s.x / 20) * 20 + 10},${top + Math.floor((s.y - top) / 20) * 20 + 10}`)), `a scrap of ${patch.length} squares left at ${patch[0]}`);
    }
    for (const [x, y] of [[380, 400], [10, top + 10], [forest.width - 10, top + 10]]) assert.ok(!bare(holes, x, y), `${x}, ${y} is not seen yet`);
  }
});

test('map: what hides a spot keeps it out of sight until it is open', () => {
  const state = atForest();
  assert.ok(hiddenSpots(state, place(state), forest).has('hollow'));
  const lit = { ...state, maps: { ...state.maps, forbiddenForest: { ...memoryOf(state, forest), open: ['dark'] } } };
  assert.ok(!hiddenSpots(lit, place(lit), forest).has('hollow'));
});
