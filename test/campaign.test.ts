import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { locations } from '../src/data/locations';
import { enemies } from '../src/data/enemies';
import { DUNGEON_ORDER, dungeons } from '../src/data/dungeons';
import { equipment } from '../src/data/equipment';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { TYPES } from '../src/data/typechart';
import { CHAMPION_IDS } from '../src/data/enemies';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { buildContentIndex } from '../src/run/save';
import { levelOf } from '../src/run/growth';
import { MOVE_CAP } from '../src/run/progression';
import {
  HIRE_PRICE,
  HIRE_PRICE_STEP,
  STARTER_IDS,
  STARTING_LEVEL,
  WANDERER_ROSTER_ID,
  floorLevel,
  hire,
  hirePrice,
  isGuided,
  wandererPool,
  type CampaignState,
  awardXp,
  createCampaign,
  currentFloor,
  dungeonOpen,
  floorEncounter,
  loseExpedition,
  rankOpen,
  restFloor,
  setParty,
  startExpedition,
  swapMove,
  winFloor,
} from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { createCombatStateFromEncounters } from './campaignFixtures';
import { APPRENTICE_ROSTER_ID } from '../src/data/apprentice';

const content = { heroes, moves, progression: progressionTable };
const forest = dungeons.forbiddenForest;

/** A second hero of the player's own, hired off the board: the guide steps aside. */
function withSecond(state: CampaignState, heroId = 'dread'): CampaignState {
  return hire({ ...state, coins: state.coins + hirePrice(state), met: { ...state.met, [heroId]: STARTING_LEVEL } }, content, heroId, 1);
}

test('campaign: a new campaign is the starter alone at the starting level, guided by the Rival', () => {
  const state = createCampaign(content, 'rime', 3);
  assert.deepStrictEqual(state.roster.map((e) => e.heroId), ['rime']);
  assert.strictEqual(levelOf(state.roster[0]), STARTING_LEVEL);
  assert.ok(state.roster[0].unlockedMoveIds.length <= MOVE_CAP);
  assert.deepStrictEqual(state.party, ['rime']);
  assert.deepStrictEqual(setParty(state, ['rime', 'nobody', 'rime']).party, ['rime']);
  assert.ok(isGuided(state));
  assert.ok(!isGuided(withSecond(state)));
});

test('campaign: the guide fights beside the starter in the element that beats it, and the boss waits for the Rival', () => {
  for (const [starter, guide] of [['cinderKnight', 'apprenticeWater'], ['rime', 'apprenticeNature'], ['crag', 'apprenticeFire']]) {
    const state = startExpedition(createCampaign(content, starter, 4), content, forest, 1);
    const fight = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
    const ally = fight.player.run.roster.find((e) => e.rosterId === APPRENTICE_ROSTER_ID)!;
    assert.strictEqual(ally.heroId, guide);
    assert.strictEqual(levelOf(ally), STARTING_LEVEL);
    const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: forest.floors.length - 1 } }, content, forest, locations.forbiddenForest, enemies);
    assert.ok(!boss.ai.run.roster.some((e) => e.heroId.startsWith('apprentice')), 'no Rival across the field while it walks beside you');
    const won = winFloor(state, content, forest, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
    assert.deepStrictEqual(won.report.map((r) => r.heroId), [starter], 'the guide earns nothing');
  }
});

test('campaign: an uncleared dungeon always holds a wanderer of its elements; beating it puts it on the board', () => {
  let state = startExpedition(createCampaign(content, 'cinderKnight', 11), content, forest, 1);
  const wanderer = state.expedition!.wanderer!;
  assert.ok(wanderer && wanderer.floor > 0 && forest.floors[wanderer.floor] === 'fight');
  assert.ok(forest.drops.includes(heroes[wanderer.heroId].types[0]));
  assert.ok(!STARTER_IDS.includes(wanderer.heroId));
  state = { ...state, expedition: { ...state.expedition!, floor: wanderer.floor } };
  const fight = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  assert.strictEqual(fight.ai.run.roster[0].heroId, wanderer.heroId);
  assert.strictEqual(fight.ai.squad.activeIds[0], WANDERER_ROSTER_ID);
  const won = winFloor(state, content, forest, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
  assert.strictEqual(won.met, wanderer.heroId);
  assert.strictEqual(won.state.met[wanderer.heroId], floorLevel(forest, forest.ranks[0], wanderer.floor));
  assert.ok(!wandererPool(won.state, forest, heroes).includes(wanderer.heroId), 'a met hero never wanders again');
});

test('campaign: a cleared dungeon holds a wanderer on some walks, never a hero already held', () => {
  let held = withSecond(createCampaign(content, 'crag', 12));
  held = { ...held, cleared: { forbiddenForest: 1 } };
  let found = 0;
  for (let walk = 0; walk < 40; walk++) {
    const state = startExpedition({ ...held, expeditions: walk }, content, forest, 1);
    const w = state.expedition!.wanderer;
    if (!w) continue;
    found++;
    assert.ok(!state.roster.some((e) => e.heroId === w.heroId));
  }
  assert.ok(found > 5 && found < 35, `${found} of 40`);
});

test('campaign: a hire costs the board price, which climbs, and joins at the level met', () => {
  const base = { ...createCampaign(content, 'rime', 13), coins: 500, met: { dread: 9, kettle: 4 } };
  assert.strictEqual(hirePrice(base), HIRE_PRICE);
  const one = hire(base, content, 'dread', 1);
  assert.strictEqual(one.coins, 500 - HIRE_PRICE);
  assert.strictEqual(levelOf(one.roster.find((e) => e.heroId === 'dread')!), 9);
  assert.deepStrictEqual(one.party, ['rime', 'dread']);
  assert.ok(!('dread' in one.met));
  assert.strictEqual(hirePrice(one), HIRE_PRICE + HIRE_PRICE_STEP);
  assert.strictEqual(hire({ ...one, coins: 10 }, content, 'kettle', 1).roster.length, 2, 'too poor');
  assert.strictEqual(hire(one, content, 'cinderKnight', 1), one, 'never met');
});

test('campaign: Rank II opens once Rank I is cleared', () => {
  const state = createCampaign(content, 'crag', 1);
  assert.ok(rankOpen(state, forest, 1));
  assert.ok(!rankOpen(state, forest, 2));
  assert.strictEqual(startExpedition(state, content, forest, 2).expedition, null);
  assert.ok(rankOpen({ ...state, cleared: { forbiddenForest: 1 } }, forest, 2));
});

test('campaign: every floor of every rank fields a fight, the boss the Guardian and, where the rank says, the Rival', () => {
  const allCleared = Object.fromEntries(DUNGEON_ORDER.map((id) => [id, 1]));
  for (const id of DUNGEON_ORDER) {
    const dungeon = dungeons[id];
    const location = locations[dungeon.locationId];
    for (const { rank, rival } of dungeon.ranks) {
      let state = startExpedition({ ...withSecond(createCampaign(content, 'cinderKnight', 2)), cleared: allCleared }, content, dungeon, rank);
      assert.ok(state.expedition, `${id} rank ${rank} opens`);
      dungeon.floors.forEach((floor, i) => {
        state = { ...state, expedition: { ...state.expedition!, floor: i } };
        assert.strictEqual(currentFloor(state, dungeon), floor);
        if (floor === 'rest') return;
        const fight = floorEncounter(state, content, dungeon, location, enemies);
        assert.ok(fight.ai.run.roster.length >= (fight.boss && !rival ? 1 : 2), `${id} rank ${rank} floor ${i}`);
        assert.strictEqual(fight.boss, floor === 'boss');
        if (fight.boss) assert.ok(fight.ai.run.roster.some((e) => e.heroId === location.guardianFinalEnemyId), `${id}: its Guardian`);
        if (fight.boss) assert.strictEqual(fight.ai.run.roster.some((e) => e.heroId.startsWith('apprentice')), rival, `${id} rank ${rank}: its Rival`);
      });
    }
  }
  assert.ok(fightsAt(dungeons.forbiddenForest, 2, 'apprenticeLight'));
});

function fightsAt(dungeon: typeof forest, rank: number, heroId: string): boolean {
  const state = startExpedition({ ...withSecond(createCampaign(content, 'crag', 2)), cleared: { [dungeon.id]: rank - 1 } }, content, dungeon, rank);
  const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: dungeon.floors.length - 1 } }, content, dungeon, locations[dungeon.locationId], enemies);
  return boss.ai.run.roster.some((e) => e.heroId === heroId);
}

test('campaign: each dungeon opens on a Rank I clear of the one before it, and its ranks climb past the last', () => {
  const state = createCampaign(content, 'rime', 1);
  assert.ok(dungeonOpen(state, DUNGEON_ORDER[0]));
  for (let i = 1; i < DUNGEON_ORDER.length; i++) {
    const id = DUNGEON_ORDER[i];
    assert.ok(!dungeonOpen(state, id), `${id} starts shut`);
    assert.strictEqual(startExpedition(state, content, dungeons[id], 1).expedition, null);
    assert.ok(dungeonOpen({ ...state, cleared: { [DUNGEON_ORDER[i - 1]]: 1 } }, id), `${id} opens`);
    assert.ok(dungeons[id].ranks[0].recommendedLevel > dungeons[DUNGEON_ORDER[i - 1]].ranks[0].recommendedLevel);
  }
});

test('campaign: a boss drops its elements in turn by that rank\'s clears, so a loss never shifts it', () => {
  const foundry = dungeons.moltenFoundry;
  let state = startExpedition({ ...createCampaign(content, 'cinderKnight', 9), cleared: { forbiddenForest: 1 } }, content, foundry, 1);
  const drops: string[] = [];
  for (let walk = 0; walk < 3; walk++) {
    state = loseExpedition(startExpedition(state, content, foundry, 1), foundry).state;
    state = startExpedition(state, content, foundry, 1);
    state = { ...state, expedition: { ...state.expedition!, floor: foundry.floors.length - 1 } };
    const boss = floorEncounter(state, content, foundry, locations.moltenFoundry, enemies);
    const won = winFloor(state, content, foundry, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
    drops.push(won.sigil!.type);
    state = won.state;
  }
  assert.deepStrictEqual(drops, [foundry.drops[0], foundry.drops[1], foundry.drops[0]]);
  assert.strictEqual(state.clears['moltenFoundry:1'], 3);
});

test('campaign: XP is scaled by the gap, and a level reached teaches its learnset moves', () => {
  const state = createCampaign(content, 'rime', 4);
  const even = awardXp(state, content, [STARTING_LEVEL], false, 1).report[0].xp;
  const above = awardXp(state, content, [STARTING_LEVEL + 5], false, 1).report[0].xp;
  assert.ok(above > even * 1.5);
  const { state: grown, report } = awardXp(state, content, [40, 40, 40], true, 1);
  const line = report.find((r) => r.heroId === 'rime')!;
  assert.ok(line.toLevel > line.fromLevel);
  const entry = grown.roster.find((e) => e.heroId === 'rime')!;
  for (const id of line.learned) assert.ok(entry.unlockedMoveIds.includes(id) || entry.spareMoveIds.includes(id));
});

test('campaign: a win carries wounds and coins forward, a Rest heals and banks, the boss clears and banks all', () => {
  let state = startExpedition(createCampaign(content, 'cinderKnight', 5), content, forest, 1);
  const fight = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  const combat = createCombatStateFromEncounters(fight, { [state.party[0]]: 5 });
  let won = winFloor(state, content, forest, fight, combat, allCombatants);
  state = won.state;
  assert.strictEqual(state.expedition!.floor, 1);
  assert.strictEqual(state.expedition!.unsecuredCoins, forest.ranks[0].coinsPerFight);
  assert.ok(state.roster[0].wounds > 0);
  state = { ...state, expedition: { ...state.expedition!, floor: 2 } };
  const rest = restFloor(state);
  assert.strictEqual(rest.banked, forest.ranks[0].coinsPerFight);
  assert.strictEqual(rest.state.coins, forest.ranks[0].coinsPerFight);
  assert.strictEqual(rest.state.roster[0].wounds, 0);

  state = { ...rest.state, expedition: { ...rest.state.expedition!, floor: 5, unsecuredCoins: 20 } };
  const boss = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  won = winFloor(state, content, forest, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.ok(won.cleared);
  assert.strictEqual(won.state.expedition, null);
  assert.strictEqual(won.state.cleared.forbiddenForest, 1);
  assert.strictEqual(won.state.coins, forest.ranks[0].coinsPerFight + 20 + forest.ranks[0].bossCoins);
});

test('campaign: a loss keeps XP, drops the unbanked coins and pays the rank\'s share of the bank', () => {
  let state = startExpedition({ ...createCampaign(content, 'crag', 6), coins: 200 }, content, forest, 1);
  state = { ...state, expedition: { ...state.expedition!, unsecuredCoins: 30 } };
  const xpBefore = state.roster.map((e) => e.xp);
  const defeat = loseExpedition(state, forest);
  assert.strictEqual(defeat.unsecuredLost, 30);
  assert.strictEqual(defeat.bankLost, 20);
  assert.strictEqual(defeat.state.coins, 180);
  assert.strictEqual(defeat.state.expedition, null);
  assert.deepStrictEqual(defeat.state.roster.map((e) => e.xp), xpBefore);
});

test('campaign: the save round-trips, mid-expedition included', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const state = startExpedition(createCampaign(content, 'rime', 7), content, forest, 1);
  const read = decodeCampaign(encodeCampaign(state), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, state);
  assert.ok(!decodeCampaign('{"version":1}', index, new Set()).ok);
});

test('campaign: a known move swaps into the kit in place of the one tapped, or joins a kit with room', () => {
  const base = createCampaign(content, 'rime', 8);
  const entry = { ...base.roster[0], unlockedMoveIds: ['a', 'b', 'c', 'd'], spareMoveIds: ['e'] };
  const state = { ...base, roster: [entry, ...base.roster.slice(1)] };
  const swapped = swapMove(state, entry.rosterId, 'b', 'e').roster[0];
  assert.deepStrictEqual(swapped.unlockedMoveIds, ['a', 'e', 'c', 'd']);
  assert.deepStrictEqual(swapped.spareMoveIds, ['b']);
  assert.strictEqual(swapMove(state, entry.rosterId, null, 'e').roster[0], entry, 'a full kit takes nothing without a move out');
  const roomy = { ...state, roster: [{ ...entry, unlockedMoveIds: ['a'] }, ...state.roster.slice(1)] };
  assert.deepStrictEqual(swapMove(roomy, entry.rosterId, null, 'e').roster[0].unlockedMoveIds, ['a', 'e']);
});
