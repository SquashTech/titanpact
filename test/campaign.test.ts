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
import { TYPES, typeChart } from '../src/data/typechart';
import { CHAMPION_IDS, LIBRARY_HAND_IDS } from '../src/data/enemies';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { buildContentIndex } from '../src/run/save';
import { levelOf } from '../src/run/growth';
import { MOVE_CAP } from '../src/run/progression';
import { apprenticeId, PVP_BANNED_HERO_IDS, QUILL_HERO_ID, QUILL_POOL } from '../src/data/apprentice';
import { counterTypeOf } from '../src/run/rival';
import {
  BOOKMARK_PRICE,
  FIRST_CLEAR_BOOKMARKS,
  PRIZED_BOOKMARK_PRICE,
  TUTORIAL_BOOKMARKS,
  STARTER_IDS,
  STARTING_LEVEL,
  BOARD_REGULARS,
  TUTORIAL_COINS,
  TUTORIAL_LEVEL,
  tutorialEncounter,
  winTutorial,
  campaignDungeon,
  gauntletFloor,
  gauntletPool,
  finaleLast,
  WANDERER_ROSTER_ID,
  floorLevel,
  hire,
  hirePrice,
  isGuided,
  wandererPool,
  type CampaignState,
  awardXp,
  createCampaign,
  INTERLUDES,
  campaignHero,
  interludeEncounter,
  interludeOpen,
  interludeWon,
  winInterlude,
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
  FIRST_CLEAR_PAINT,
  FIRST_CLEAR_ESSENCE,
  bountyChoices,
  takeBounty,
  FIRST_ITEM_ID,
  holdItem,
  ELITE_LEVEL_BONUS,
  ELITE_REWARD,
  BOX_JACKPOT,
  BOX_PILE_COUNTS,
  BOX_PILE_FOES,
  FIRST_WANDERER_ID,
  boxPiles,
  openBox,
  itemPool,
  takeItem,
  type Expedition,
  type Stop,
  quillGone,
  TRUE_ENDING_RANK,
} from '../src/run/campaign';
import { welcomeHome } from '../src/run/campaignCamp';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { createCombatStateFromEncounters } from './campaignFixtures';
import { APPRENTICE_ROSTER_ID } from '../src/data/apprentice';
import { doodles } from '../src/data/doodles';
import { resolveTypeMult } from '../src/engine/damage/typeMult';

const [CHALLENGE, REMATCH, LAST] = INTERLUDES;
const content = { heroes, moves, progression: progressionTable };
const forest = campaignDungeon(createCampaign(content, 'cinderKnight', 0), 'forbiddenForest');

/** A second hero of the player's own, hired off the board: the guide steps aside. */
function withSecond(state: CampaignState, heroId = 'dread'): CampaignState {
  return hire({ ...state, bookmarks: state.bookmarks + hirePrice(state, heroId), met: { ...state.met, [heroId]: STARTING_LEVEL } }, content, heroId, 1);
}

test('campaign: a new campaign is the starter alone at the starting level, guided by the Rival', () => {
  const state = createCampaign(content, 'rime', 3);
  assert.deepStrictEqual(state.roster.map((e) => e.heroId), ['rime']);
  assert.strictEqual(levelOf(state.roster[0]), STARTING_LEVEL);
  assert.ok(state.roster[0].unlockedMoveIds.length <= MOVE_CAP);
  assert.deepStrictEqual(state.party, ['rime']);
  assert.deepStrictEqual(setParty(state, ['rime', 'nobody', 'rime']).party, ['rime']);
  assert.ok(isGuided(state));
  assert.ok(isGuided(withSecond(state)), 'a recruit walks beside the guide');
  assert.ok(!isGuided({ ...state, cleared: { [state.order[0]]: 1 } }), 'the guide leaves once the first dungeon falls');
  assert.ok(state.tutorial);
  for (const id of BOARD_REGULARS) assert.strictEqual(state.met[id], STARTING_LEVEL, `${id} waits on the board`);
});

test('campaign: the opening fight sets the starter and the guide against two Doodles its starter beats, and pays the first hire', () => {
  for (const starter of STARTER_IDS) {
    const state = createCampaign(content, starter, 21);
    const fight = tutorialEncounter(state, content);
    assert.deepStrictEqual(fight.player.run.roster.map((e) => e.heroId)[0], starter);
    assert.ok(fight.player.run.roster.some((e) => e.rosterId === APPRENTICE_ROSTER_ID));
    assert.strictEqual(fight.ai.run.roster.length, 2);
    for (const e of fight.ai.run.roster) {
      assert.strictEqual(levelOf(e), TUTORIAL_LEVEL);
      const types = doodles[e.heroId].types;
      assert.ok(resolveTypeMult(typeChart, heroes[starter].types[0], types) >= 2, `${starter} beats ${e.heroId}`);
    }
    const won = winTutorial(state, content, fight);
    assert.ok(!won.state.tutorial);
    assert.strictEqual(won.state.coins, TUTORIAL_COINS);
    assert.strictEqual(won.state.bookmarks, TUTORIAL_BOOKMARKS, 'the first hire\'s Bookmark');
    assert.deepStrictEqual(won.report.map((r) => r.heroId), [starter], 'the guide earns nothing');
  }
});

test('campaign: the board regulars never wander, and the first dungeon\'s boss clear sends the guide away', () => {
  for (const id of DUNGEON_ORDER) for (const regular of BOARD_REGULARS) assert.ok(!wandererPool({ ...createCampaign(content, 'rime', 1), met: {} }, dungeons[id], heroes).includes(regular));
  let state = startExpedition(withSecond(createCampaign(content, 'cinderKnight', 8)), content, forest, 1);
  state = { ...state, expedition: { ...state.expedition!, floor: forest.floors.length - 1 } };
  const boss = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  assert.ok(boss.player.run.roster.some((e) => e.rosterId === APPRENTICE_ROSTER_ID), 'the guide fights the first boss');
  const won = winFloor(state, content, forest, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.ok(won.guideLeft);
  assert.ok(!isGuided(won.state));
  assert.strictEqual(won.paint, FIRST_CLEAR_PAINT, 'a rank\'s first clear pays Paint Drops');
  assert.strictEqual(won.state.paint, FIRST_CLEAR_PAINT);
  assert.strictEqual(won.bookmarks, FIRST_CLEAR_BOOKMARKS, 'and a Bookmark');
  assert.strictEqual(won.state.bookmarks, state.bookmarks + FIRST_CLEAR_BOOKMARKS);
  const again = { ...won.state, expedition: { ...startExpedition(won.state, content, forest, 1).expedition!, floor: forest.floors.length - 1 } };
  const twice = winFloor(again, content, forest, floorEncounter(again, content, forest, locations.forbiddenForest, enemies), createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.strictEqual(twice.paint, 0, 'and a second clear pays none');
  assert.strictEqual(twice.bookmarks, 0);
  assert.strictEqual(won.state.bounty, 0, 'the book\'s first clear pays no essence: Quill brings it');
  const second = { ...won.state, expedition: { ...startExpedition(won.state, content, forest, 2).expedition!, floor: forest.floors.length - 1 } };
  const paid = winFloor(second, content, forest, floorEncounter(second, content, forest, locations.forbiddenForest, enemies), createCombatStateFromEncounters(boss, {}), allCombatants).state;
  assert.strictEqual(paid.bounty, FIRST_CLEAR_ESSENCE);
  const { type } = bountyChoices(paid, rosterHeroes)[0];
  const taken = takeBounty(paid, type);
  assert.strictEqual(taken.essence[type], (paid.essence[type] ?? 0) + FIRST_CLEAR_ESSENCE);
  assert.strictEqual(takeBounty(taken, type), taken, 'taken once');
});

test('campaign: each starter opens on the dungeon it beats, which takes the first place\'s levels', () => {
  const expected: Record<string, string> = { cinderKnight: 'forbiddenForest', tidecaller: 'moltenFoundry', sprig: 'stormCoast' };
  for (const starter of STARTER_IDS) {
    const state = createCampaign(content, starter, 1);
    assert.strictEqual(state.order[0], expected[starter]);
    assert.ok(dungeons[state.order[1]].drops.includes(rosterHeroes[starter].types[0]), `${starter}'s own element comes second`);
    assert.deepStrictEqual([...state.order].sort(), [...DUNGEON_ORDER].sort());
    assert.strictEqual(campaignDungeon(state, state.order[0]).ranks[0].recommendedLevel, STARTING_LEVEL);
    assert.ok(dungeonOpen(state, state.order[0]));
    for (let i = 1; i < state.order.length; i++) {
      const id = state.order[i];
      assert.ok(!dungeonOpen(state, id), `${starter}: ${id} starts shut`);
      assert.strictEqual(startExpedition(state, content, campaignDungeon(state, id), 1).expedition, null);
      const before = { ...state, cleared: { [state.order[i - 1]]: 1 } };
      const gate = INTERLUDES.find((interlude) => interlude.place === i);
      if (gate) {
        const reached = { ...before, interludes: INTERLUDES.filter((x) => x.place < i).map((x) => x.id), cleared: { [state.order[i - 1]]: gate.opensOnRank } };
        assert.ok(!dungeonOpen(reached, id), `${starter}: ${id} waits on Quill`);
        assert.ok(gate !== CHALLENGE || interludeOpen(reached, gate));
      }
      assert.ok(dungeonOpen({ ...before, interludes: INTERLUDES.filter((x) => x.place <= i).map((x) => x.id) }, id), `${starter}: ${id} opens`);
      assert.ok(campaignDungeon(state, id).ranks[0].recommendedLevel > campaignDungeon(state, state.order[i - 1]).ranks[0].recommendedLevel);
    }
  }
});

test('campaign: the guide fights beside the starter in the element that beats it, and the boss waits for the Rival', () => {
  for (const [starter, guide] of [['cinderKnight', 'apprenticeWater'], ['tidecaller', 'apprenticeNature'], ['sprig', 'apprenticeFire']]) {
    const fresh = createCampaign(content, starter, 4);
    const first = campaignDungeon(fresh, fresh.order[0]);
    const place = locations[first.locationId];
    const state = startExpedition(fresh, content, first, 1);
    const fight = floorEncounter(state, content, first, place, enemies);
    const ally = fight.player.run.roster.find((e) => e.rosterId === APPRENTICE_ROSTER_ID)!;
    assert.strictEqual(ally.heroId, guide);
    assert.strictEqual(levelOf(ally), STARTING_LEVEL);
    const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: first.floors.length - 1 } }, content, first, place, enemies);
    assert.ok(!boss.ai.run.roster.some((e) => e.heroId.startsWith('apprentice')), 'no Rival across the field while it walks beside you');
    const won = winFloor(state, content, first, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
    assert.deepStrictEqual(won.report.map((r) => r.heroId), [starter], 'the guide earns nothing');
  }
});

test('campaign: an uncleared dungeon always holds a wanderer of its elements; beating it puts it on the board', () => {
  let state = startExpedition(createCampaign(content, 'cinderKnight', 11), content, forest, 1);
  const wanderer = wandererOf(state.expedition!)!;
  assert.ok(wanderer && wanderer.floor > 0 && forest.floors[wanderer.floor] === 'fight');
  assert.ok(forest.drops.includes(heroes[wanderer.heroId].types[0]) || heroes[wanderer.heroId].types[0] === 'Basic');
  assert.ok(!STARTER_IDS.includes(wanderer.heroId));
  state = { ...state, expedition: { ...state.expedition!, floor: wanderer.floor } };
  const fight = floorEncounter(state, content, forest, locations.forbiddenForest, enemies, wanderer.stopIndex);
  assert.strictEqual(fight.ai.run.roster[0].heroId, wanderer.heroId);
  assert.strictEqual(fight.ai.squad.activeIds[0], WANDERER_ROSTER_ID);
  const won = winFloor(state, content, forest, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
  assert.strictEqual(won.met, wanderer.heroId);
  assert.strictEqual(won.state.met[wanderer.heroId], floorLevel(forest, forest.ranks[0], wanderer.floor));
  assert.ok(!wandererPool(won.state, forest, heroes).includes(wanderer.heroId), 'a met hero never wanders again');
});

test('campaign: every foe beaten leaves essence of its own element, banked at once, and a boss leaves more', () => {
  let state = startExpedition(withSecond(createCampaign(content, 'cinderKnight', 12)), content, forest, 1);
  const rank = forest.ranks[0];
  const fight = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  const won = winFloor(state, content, forest, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
  const foes = fight.ai.run.roster.map((e) => heroes[e.heroId]?.types[0] ?? allCombatants[e.heroId].types[0]).filter((t) => t !== 'Ink');
  assert.strictEqual(Object.values(won.essence).reduce((a, b) => a + b, 0), foes.length * rank.essencePerFoe);
  assert.deepStrictEqual(won.state.essence, won.essence);
  assert.ok(!('Ink' in won.essence));
  state = { ...won.state, expedition: { ...won.state.expedition!, floor: forest.floors.length - 1 } };
  const boss = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  const cleared = winFloor(state, content, forest, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.ok(Object.values(cleared.essence).every((n) => n % rank.bossEssencePerFoe === 0) && Object.keys(cleared.essence).length > 0);
  for (const [type, n] of Object.entries(cleared.essence)) assert.strictEqual(cleared.state.essence[type], (won.state.essence[type] ?? 0) + n);
});

test('campaign: once Fang is met, two campaigns meet different wanderers', () => {
  const metFang = (seed: number) => {
    const state = createCampaign(content, 'cinderKnight', seed);
    return { ...state, met: { ...state.met, [FIRST_WANDERER_ID]: 5 } };
  };
  const first = new Set(Array.from({ length: 20 }, (_, i) => wandererOf(startExpedition(metFang(100 + i), content, forest, 1).expedition!)!.heroId));
  assert.ok(first.size > 5, `${first.size} different of 20`);
});

test('campaign: a cleared dungeon holds a wanderer on some walks, never a hero already held', () => {
  let held = withSecond(createCampaign(content, 'cinderKnight', 12));
  held = { ...held, cleared: { forbiddenForest: 1 } };
  let found = 0;
  for (let walk = 0; walk < 40; walk++) {
    const state = startExpedition({ ...held, expeditions: walk }, content, forest, 1);
    const w = wandererOf(state.expedition!);
    if (!w) continue;
    found++;
    assert.ok(!state.roster.some((e) => e.heroId === w.heroId));
  }
  assert.ok(found > 5 && found < 35, `${found} of 40`);
});

/** Where the walk's wanderer stands, if one does. */
function wandererOf(expedition: Expedition): { floor: number; stopIndex: number; heroId: string } | null {
  for (const [floor, stops] of expedition.stops.entries()) {
    const stopIndex = stops.findIndex((s) => s.kind === 'wanderer');
    if (stopIndex >= 0) return { floor, stopIndex, heroId: stops[stopIndex].heroId! };
  }
  return null;
}

/** The Forest second in the book behind a cleared first chapter, so its walk is not the tutorial's, which has no forks. */
const pastTutorial = (state: CampaignState): CampaignState => ({ ...state, order: [state.order[1], ...state.order.filter((id) => id !== state.order[1])], cleared: { ...state.cleared, [state.order[1]]: 1 } });

test('campaign: a walk forks, keeps three fights whatever is picked, and never makes the wanderer the only way on', () => {
  for (let seed = 0; seed < 40; seed++) {
    const cleared: Record<string, number> = seed % 2 === 0 ? {} : { forbiddenForest: 1 };
    const state = startExpedition(pastTutorial({ ...withSecond(createCampaign(content, 'cinderKnight', 300 + seed)), cleared }), content, forest, 1);
    const stops = state.expedition!.stops;
    assert.strictEqual(stops.length, forest.floors.length);
    stops.forEach((floor, i) => assert.strictEqual(floor.length === 1 ? floor[0].kind : 'fork', i === 0 || forest.floors[i] !== 'fight' ? forest.floors[i] : floor.length === 1 ? 'fight' : 'fork'));
    const fights = (floor: Stop[]) => floor.every((s) => s.kind === 'fight' || s.kind === 'elite' || s.kind === 'wanderer');
    assert.ok(stops.filter((floor) => fights(floor)).length >= 3, 'three fights before the boss on any path');
    for (const floor of stops) if (floor.some((s) => s.kind === 'wanderer')) assert.strictEqual(floor.length, 2, 'the wanderer is one side of a fork');
    assert.ok(stops.flat().some((s) => s.kind === 'elite'));
    assert.ok(stops.flat().some((s) => s.kind === 'box' || s.kind === 'item'));
  }
});

test('campaign: an Elite stands two levels up with an affix and pays double', () => {
  let state = startExpedition(pastTutorial(withSecond(createCampaign(content, 'cinderKnight', 22))), content, forest, 1);
  const floor = state.expedition!.stops.findIndex((f) => f.some((s) => s.kind === 'elite'));
  const stopIndex = state.expedition!.stops[floor].findIndex((s) => s.kind === 'elite');
  state = { ...state, expedition: { ...state.expedition!, floor } };
  const plain = floorEncounter(state, content, forest, locations.forbiddenForest, enemies, 1 - stopIndex);
  const elite = floorEncounter(state, content, forest, locations.forbiddenForest, enemies, stopIndex);
  assert.strictEqual(levelOf(elite.ai.run.roster[0]), floorLevel(forest, forest.ranks[0], floor) + ELITE_LEVEL_BONUS);
  assert.ok(elite.ai.run.roster.every((e) => e.bonusPassiveGrants.length > 0), 'every foe wears the affix');
  const won = winFloor(state, content, forest, elite, createCombatStateFromEncounters(elite, {}), allCombatants);
  assert.strictEqual(won.coins, forest.ranks[0].coinsPerFight * ELITE_REWARD);
  assert.deepStrictEqual(won.state.expedition!.taken[won.state.expedition!.taken.length - 1], stopIndex);
  assert.strictEqual(won.state.expedition!.floor, floor + 1);
  assert.ok(plain.ai.run.roster.every((e) => e.bonusPassiveGrants.length === 0));
});

test('campaign: an Essence Box opens to a random draw, the same on a reload, and the walk goes on', () => {
  const kinds = new Set<string>();
  for (let seed = 0; seed < 20; seed++) {
    let state = startExpedition(pastTutorial(withSecond(createCampaign(content, 'cinderKnight', 500 + seed))), content, forest, 1);
    const floor = state.expedition!.stops.findIndex((f) => f.some((s) => s.kind === 'box'));
    if (floor < 0) continue;
    const stopIndex = state.expedition!.stops[floor].findIndex((s) => s.kind === 'box');
    state = { ...state, expedition: { ...state.expedition!, floor } };
    const drawn = boxPiles(state, forest, stopIndex);
    const opened = openBox(state, forest, stopIndex);
    assert.deepStrictEqual(opened.essence, drawn, 'a reload opens the same box');
    const total = Object.values(opened.essence).reduce((a, b) => a + b, 0);
    const perFoe = forest.ranks[0].essencePerFoe;
    const most = Math.max(...BOX_PILE_COUNTS) * Math.max(...BOX_PILE_FOES) * BOX_JACKPOT * perFoe;
    assert.ok(total >= Math.min(...BOX_PILE_COUNTS) * perFoe && total <= most, `a box holds ${total}`);
    Object.keys(opened.essence).forEach((t) => kinds.add(t));
    assert.strictEqual(opened.state.expedition!.floor, floor + 1);
    for (const [t, n] of Object.entries(opened.essence)) assert.strictEqual(opened.state.essence[t], n);
  }
  assert.ok(kinds.size >= 4, 'boxes draw from across the wheel');
});

test('campaign: every account meets Fang in its first dungeon, whichever starter it picked', () => {
  for (const starter of STARTER_IDS) {
    for (let seed = 0; seed < 6; seed++) {
      const state = withSecond(createCampaign(content, starter, 900 + seed));
      const first = campaignDungeon(state, state.order[0]);
      const stops = startExpedition(state, content, first, 1).expedition!.stops.flat();
      assert.ok(stops.some((s) => s.kind === 'wanderer' && s.heroId === FIRST_WANDERER_ID), `${starter} meets Fang`);
    }
  }
});

test('campaign: items lie on the road only once a boss has fallen, never one already owned, and go to the stash', () => {
  const fresh = withSecond(createCampaign(content, 'cinderKnight', 40));
  for (let walk = 0; walk < 30; walk++) assert.ok(!startExpedition({ ...fresh, expeditions: walk }, content, forest, 1).expedition!.stops.flat().some((s) => s.kind === 'item'));
  const later = { ...fresh, cleared: { forbiddenForest: 1 }, items: [FIRST_ITEM_ID] };
  let found = 0;
  for (let walk = 0; walk < 60; walk++) {
    let state = startExpedition({ ...later, expeditions: walk }, content, forest, 1);
    const floor = state.expedition!.stops.findIndex((f) => f.some((s) => s.kind === 'item'));
    if (floor < 0) continue;
    found++;
    const stopIndex = state.expedition!.stops[floor].findIndex((s) => s.kind === 'item');
    const itemId = state.expedition!.stops[floor][stopIndex].itemId!;
    assert.ok(itemPool(later, forest).includes(itemId));
    state = { ...state, expedition: { ...state.expedition!, floor } };
    const taken = takeItem(state, stopIndex);
    assert.strictEqual(taken.itemId, itemId);
    assert.deepStrictEqual(taken.state.items, [FIRST_ITEM_ID, itemId]);
    assert.ok(!itemPool(taken.state, forest).includes(itemId));
  }
  assert.ok(found > 5 && found < 50, `${found} of 60`);
});

test('campaign: a hire costs a Bookmark, never coins, a prized hero two, and joins at the level met', () => {
  const base = { ...createCampaign(content, 'rime', 13), coins: 500, bookmarks: 3, met: { dread: 9, kettle: 4, tidecaller: 30 } };
  assert.strictEqual(hirePrice(base, 'dread'), BOOKMARK_PRICE);
  assert.strictEqual(hirePrice(base, 'tidecaller'), PRIZED_BOOKMARK_PRICE, 'a starter is prized');
  assert.strictEqual(hirePrice({ ...base, prized: ['kettle'] }, 'kettle'), PRIZED_BOOKMARK_PRICE, 'so is a hero met at a Rival beat');
  const one = hire(base, content, 'dread', 1);
  assert.strictEqual(one.coins, 500, 'coins untouched');
  assert.strictEqual(one.bookmarks, 3 - BOOKMARK_PRICE);
  assert.strictEqual(levelOf(one.roster.find((e) => e.heroId === 'dread')!), 9);
  assert.deepStrictEqual(one.party, ['rime', 'dread']);
  assert.ok(!('dread' in one.met));
  assert.strictEqual(hirePrice(one, 'kettle'), BOOKMARK_PRICE, 'the price never climbs');
  assert.strictEqual(hire({ ...one, bookmarks: 1 }, content, 'tidecaller', 1).roster.length, 2, 'a prized hero needs two');
  assert.strictEqual(hire({ ...one, bookmarks: 0 }, content, 'kettle', 1).roster.length, 2, 'no Bookmark, no hire');
  assert.strictEqual(hire(one, content, 'cinderKnight', 1), one, 'never met');
});

test('campaign: a Guardian fields its gentle kit at Rank I and its own from Rank II', () => {
  const placing = createCampaign(content, 'cinderKnight', 2);
  for (const id of DUNGEON_ORDER.filter((d) => !dungeons[d].finale)) {
    const dungeon = campaignDungeon(placing, id);
    const location = locations[dungeon.locationId];
    const guardian = enemies[location.guardianFinalEnemyId!];
    for (const kit of Object.values(dungeon.bossKits)) for (const move of kit!) assert.ok(moves[move], `${id}: ${move}`);
    const kitAt = (rank: number) => {
      const state = startExpedition({ ...withSecond(placing), cleared: Object.fromEntries(DUNGEON_ORDER.map((d) => [d, d === id ? rank - 1 : 1])), interludes: INTERLUDES.map((x) => x.id) }, content, dungeon, rank);
      const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: dungeon.floors.length - 1 } }, content, dungeon, location, enemies);
      return boss.ai.run.roster.find((e) => e.heroId === guardian.id)!.unlockedMoveIds;
    };
    assert.deepStrictEqual(kitAt(1), dungeon.bossKits[1], `${id} Rank I`);
    assert.deepStrictEqual(kitAt(2), guardian.moveIds, `${id} Rank II`);
  }
});

test('campaign: Quill\'s challenge fields Quill in the starter\'s counter and the two starters passed over, and opens the fourth dungeon', () => {
  for (const starter of STARTER_IDS) {
    let state = createCampaign(content, starter, 4);
    assert.ok(!interludeOpen(state, CHALLENGE));
    state = { ...state, cleared: Object.fromEntries(state.order.slice(0, CHALLENGE.place).map((id) => [id, 1])) };
    assert.ok(interludeOpen(state, CHALLENGE) && !interludeWon(state, CHALLENGE));
    const fourth = state.order[CHALLENGE.place];
    assert.ok(!dungeonOpen(state, fourth));
    const fight = interludeEncounter(state, content, CHALLENGE);
    const ids = fight.ai.run.roster.map((e) => e.heroId);
    assert.strictEqual(ids[0], apprenticeId(counterTypeOf(heroes[starter].types[0])), `${starter}: Quill in its counter`);
    assert.deepStrictEqual(ids.slice(1).sort(), STARTER_IDS.filter((id) => id !== starter).sort());
    assert.ok(fight.boss);
    for (const e of fight.ai.run.roster.slice(1)) assert.strictEqual(levelOf(e), CHALLENGE.level);
    const won = winInterlude(state, content, CHALLENGE, fight);
    assert.ok(interludeWon(won.state, CHALLENGE) && dungeonOpen(won.state, fourth));
    assert.deepStrictEqual(won.met, [], 'the starters stay with Quill until his last challenge');
    for (const id of ids.slice(1)) assert.ok(!(id in won.state.met));
    assert.ok(won.report.every((line) => line.xp > 0));
  }
});

test('campaign: Quill\'s rematch opens on the last dungeon\'s Rank II and fields the starters passed over, then counters to the party, none held or met', () => {
  for (const starter of STARTER_IDS) {
    const base = createCampaign(content, starter, 6);
    const last = base.order[REMATCH.place - 1];
    const roster = [base.roster[0], ...['kappa', 'crimson'].map((id) => campaignHero(content, id, id, 30, () => 0.5))];
    let state = { ...base, roster, party: roster.map((e) => e.rosterId), interludes: ['quillsChallenge'], cleared: Object.fromEntries(base.order.slice(0, REMATCH.place).map((id) => [id, 1])) };
    assert.ok(!interludeOpen(state, REMATCH));
    state = { ...state, cleared: { ...state.cleared, [last]: REMATCH.opensOnRank } };
    assert.ok(interludeOpen(state, REMATCH));
    const fight = interludeEncounter(state, content, REMATCH);
    assert.deepStrictEqual(interludeEncounter(state, content, REMATCH).ai.run.roster.map((e) => e.heroId), fight.ai.run.roster.map((e) => e.heroId), 'a retry meets the same team');
    const team = fight.ai.run.roster.slice(1);
    assert.strictEqual(team.length, REMATCH.size);
    assert.deepStrictEqual(team.slice(0, 2).map((e) => e.heroId).sort(), STARTER_IDS.filter((id) => id !== starter).sort(), 'the starters passed over still stand with him');
    const counters = new Set(roster.map((e) => counterTypeOf(heroes[e.heroId].types[0])));
    for (const e of team.slice(2)) {
      assert.ok(counters.has(heroes[e.heroId].types[0]), `${starter}: ${e.heroId} counters the party`);
      assert.ok(!(e.heroId in state.met) && !STARTER_IDS.includes(e.heroId) && !roster.some((r) => r.heroId === e.heroId));
      assert.strictEqual(levelOf(e), REMATCH.level);
    }
    const next = state.order[REMATCH.place];
    assert.strictEqual(next, 'holySanctum');
    assert.ok(!dungeonOpen(state, next), 'the Sanctum waits on the rematch');
    const before = new Set(state.order.slice(0, REMATCH.place).flatMap((id) => dungeons[id].drops));
    for (const element of ['Fire', 'Water', 'Nature', 'Arcane', 'Spirit', 'Steel', 'Light', 'Shadow']) assert.ok(before.has(element), `${element} is met before the rematch`);
    const won = winInterlude(state, content, REMATCH, fight);
    assert.ok(interludeWon(won.state, REMATCH) && interludeWon(won.state, CHALLENGE));
    assert.ok(dungeonOpen(won.state, next), 'the rematch opens the Sanctum');
    assert.deepStrictEqual(won.met.sort(), team.slice(2).map((e) => e.heroId).sort(), 'only the counters join the board');
  }
});

test('campaign: Rank II opens once Rank I is cleared', () => {
  const state = createCampaign(content, 'cinderKnight', 1);
  assert.ok(rankOpen(state, forest, 1));
  assert.ok(!rankOpen(state, forest, 2));
  assert.strictEqual(startExpedition(state, content, forest, 2).expedition, null);
  assert.ok(rankOpen({ ...state, cleared: { forbiddenForest: 1 } }, forest, 2));
});

test('campaign: every floor of every rank fields a fight, the boss the Guardian and, where the rank says, the Rival', () => {
  const allCleared = Object.fromEntries(DUNGEON_ORDER.map((id) => [id, 2]));
  const placing = createCampaign(content, 'cinderKnight', 2);
  for (const id of DUNGEON_ORDER) {
    const dungeon = campaignDungeon(placing, id);
    const location = locations[dungeon.locationId];
    for (const { rank, rival } of dungeon.ranks) {
      let state = startExpedition({ ...withSecond(createCampaign(content, 'cinderKnight', 2)), cleared: allCleared, clears: { 'inkmastersLibrary:1': 1 }, interludes: INTERLUDES.map((x) => x.id) }, content, dungeon, rank);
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
  assert.ok(fightsAt('forbiddenForest', 2, 'apprenticeLight'));
});

function fightsAt(dungeonId: string, rank: number, heroId: string): boolean {
  const base = withSecond(createCampaign(content, 'cinderKnight', 2));
  const dungeon = campaignDungeon(base, dungeonId);
  const state = startExpedition({ ...base, cleared: { [dungeonId]: rank - 1 } }, content, dungeon, rank);
  const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: dungeon.floors.length - 1 } }, content, dungeon, locations[dungeon.locationId], enemies);
  return boss.ai.run.roster.some((e) => e.heroId === heroId);
}

test('campaign: a loss never counts as a boss clear', () => {
  const placing = createCampaign(content, 'cinderKnight', 9);
  const foundry = campaignDungeon(placing, 'moltenFoundry');
  let state = startExpedition({ ...placing, cleared: { forbiddenForest: 1 } }, content, foundry, 1);
  for (let walk = 0; walk < 3; walk++) {
    state = loseExpedition(startExpedition(state, content, foundry, 1), foundry).state;
    state = startExpedition(state, content, foundry, 1);
    state = { ...state, expedition: { ...state.expedition!, floor: foundry.floors.length - 1 } };
    const boss = floorEncounter(state, content, foundry, locations.moltenFoundry, enemies);
    const won = winFloor(state, content, foundry, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
    state = won.state;
  }
  assert.strictEqual(state.clears['moltenFoundry:1'], 3);
});

test('campaign: XP is scaled by the gap', () => {
  const state = createCampaign(content, 'rime', 4);
  const even = awardXp(state, content, [STARTING_LEVEL], false, 1).report[0].xp;
  const above = awardXp(state, content, [STARTING_LEVEL + 5], false, 1).report[0].xp;
  assert.ok(above > even * 1.5);
  const { report } = awardXp(state, content, [40, 40, 40], true, 1);
  const line = report.find((r) => r.heroId === 'rime')!;
  assert.ok(line.toLevel > line.fromLevel);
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
  let state = startExpedition({ ...createCampaign(content, 'cinderKnight', 6), coins: 200 }, content, forest, 1);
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
  const { order: _order, ...old } = state;
  const legacy = decodeCampaign(JSON.stringify(old), index, new Set(Object.keys(dungeons)));
  assert.deepStrictEqual(legacy.ok && legacy.state.order, [...DUNGEON_ORDER], 'a save from before the starter chose keeps the Forest first');
  const walking = startExpedition(createCampaign(content, 'cinderKnight', 7), content, forest, 1);
  const { stops: _stops, taken: _taken, ...unforked } = walking.expedition!;
  const line = decodeCampaign(JSON.stringify({ ...walking, expedition: { ...unforked, floor: 2, wanderer: { floor: 3, heroId: 'kettle' } } }), index, new Set(Object.keys(dungeons)));
  assert.ok(line.ok, line.ok ? '' : line.reason);
  const walk = line.ok ? line.state.expedition! : null;
  assert.deepStrictEqual(walk?.stops.map((f) => f.map((s) => s.kind)), forest.floors.map((kind, i) => [i === 3 ? 'wanderer' : kind]), 'a walk from before forks resumes on its old line');
  assert.deepStrictEqual(walk?.taken, [0, 0]);
});

test('campaign: the first boss clear drops the first item, and no clear after it does', () => {
  const clearForest = (from: CampaignState) => {
    let state = startExpedition(from, content, forest, 1);
    state = { ...state, expedition: { ...state.expedition!, floor: forest.floors.length - 1 } };
    const boss = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
    return winFloor(state, content, forest, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  };
  const first = clearForest(createCampaign(content, 'cinderKnight', 5));
  assert.strictEqual(first.item, FIRST_ITEM_ID);
  assert.deepStrictEqual(first.state.items, [FIRST_ITEM_ID]);
  const again = clearForest(first.state);
  assert.strictEqual(again.item, null);
  assert.deepStrictEqual(again.state.items, [FIRST_ITEM_ID]);
});

test('campaign: a hero holds one item, the one it held going back to the stash', () => {
  const base = createCampaign(content, 'rime', 8);
  const id = base.roster[0].rosterId;
  const state = { ...base, items: [FIRST_ITEM_ID, 'moonLocket'] };
  const held = holdItem(state, id, FIRST_ITEM_ID);
  assert.deepStrictEqual(held.roster[0].equipment, [FIRST_ITEM_ID]);
  assert.deepStrictEqual(held.items, ['moonLocket']);
  const swapped = holdItem(held, id, 'moonLocket');
  assert.deepStrictEqual(swapped.roster[0].equipment, ['moonLocket']);
  assert.deepStrictEqual(swapped.items, [FIRST_ITEM_ID]);
  const off = holdItem(swapped, id, null);
  assert.deepStrictEqual(off.roster[0].equipment, []);
  assert.deepStrictEqual([...off.items].sort(), [FIRST_ITEM_ID, 'moonLocket'].sort());
  assert.strictEqual(holdItem(held, id, 'moonLockett'), held, 'an item not in the stash is refused');
});

test('campaign: an item another hero holds moves over, leaving that hero with nothing', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  const kappa = campaignHero(content, 'kappa', 'kappa', 5, () => 0.5);
  const state = { ...base, roster: [base.roster[0], { ...kappa, equipment: [FIRST_ITEM_ID] }], items: ['moonLocket'] };
  const cinder = base.roster[0].rosterId;
  const held = holdItem(holdItem(state, cinder, 'moonLocket'), cinder, FIRST_ITEM_ID);
  assert.deepStrictEqual(held.roster[0].equipment, [FIRST_ITEM_ID]);
  assert.deepStrictEqual(held.roster[1].equipment, []);
  assert.deepStrictEqual(held.items, ['moonLocket'], 'the item Cinder held goes back to the stash');
  assert.strictEqual(holdItem(held, cinder, FIRST_ITEM_ID), held, 'an item already held is a no-op');
});

test('campaign: a held item goes into the fight with its hero', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  const held = holdItem({ ...base, items: [FIRST_ITEM_ID] }, base.roster[0].rosterId, FIRST_ITEM_ID);
  const state = startExpedition(held, content, forest, 1);
  const fight = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  const combat = createCombatStateFromEncounters(fight, {});
  const cinder = Object.values(combat.combatants).find((c) => c.side === 'A' && c.heroId === 'cinderKnight')!;
  assert.ok(Object.values(cinder.passives).some((p) => p.passiveId === 'rally'), 'the Heart Locket brings Rally');
});

test('campaign: a save from before items hands the first item to a player who has cleared a boss', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const ids = new Set(Object.keys(dungeons));
  const { items: _items, ...fresh } = createCampaign(content, 'rime', 7);
  const read = (value: object) => {
    const r = decodeCampaign(JSON.stringify(value), index, ids);
    assert.ok(r.ok, r.ok ? '' : r.reason);
    return r.ok ? r.state.items : [];
  };
  assert.deepStrictEqual(read(fresh), []);
  assert.deepStrictEqual(read({ ...fresh, cleared: { forbiddenForest: 1 } }), [FIRST_ITEM_ID]);
  assert.ok(!decodeCampaign(JSON.stringify({ ...fresh, items: ['nothingAtAll'] }), index, ids).ok);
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

test("campaign: the Inkmaster's Library is always the last chapter, for every starter and an old save's order", () => {
  for (const starter of STARTER_IDS) assert.strictEqual(createCampaign(content, starter, 1).order.slice(-1)[0], 'inkmastersLibrary', starter);
  assert.deepStrictEqual(finaleLast(['inkmastersLibrary', 'necropolis', 'emberSavanna']), ['necropolis', 'emberSavanna', 'inkmastersLibrary']);
});

test('campaign: the Library offers two pairs a floor and never the same Guardian twice on a walk', () => {
  const state = createCampaign(content, 'cinderKnight', 4);
  const pool = gauntletPool(state);
  assert.strictEqual(pool.length, state.order.length - 1);
  for (let seed = 1; seed <= 20; seed++) {
    const fought: string[] = [];
    for (let floor = 0; floor < 4; floor++) {
      const stops = gauntletFloor(pool, fought, seed * 7 + floor);
      assert.strictEqual(stops.length, 2);
      for (const stop of stops) assert.ok(stop.guardianIds!.every((id) => !fought.includes(id)), 'a Guardian fought twice');
      fought.push(...stops[seed % 2].guardianIds!);
    }
    assert.strictEqual(new Set(fought).size, 8);
  }
});

test("campaign: the Library's last fight is both Hands writing every chapter, with Quill behind them", () => {
  const placing = createCampaign(content, 'sprig', 5);
  const dungeon = campaignDungeon(placing, 'inkmastersLibrary');
  const allCleared = Object.fromEntries(placing.order.map((id) => [id, 2]));
  const state = startExpedition({ ...withSecond(placing), cleared: allCleared, interludes: INTERLUDES.map((x) => x.id) }, content, dungeon, 1);
  const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: dungeon.floors.length - 1 } }, content, dungeon, locations[dungeon.locationId], enemies);
  const roster = boss.ai.run.roster;
  assert.deepStrictEqual(roster.slice(0, 2).map((e) => e.heroId), [...LIBRARY_HAND_IDS]);
  assert.deepStrictEqual(boss.ai.squad.activeIds, LIBRARY_HAND_IDS.map((id) => roster.find((e) => e.heroId === id)!.rosterId));
  assert.strictEqual(roster[0].inkLines?.length, placing.order.length - 1);
  assert.strictEqual(roster[2].heroId, apprenticeId(counterTypeOf('Nature')));
});

test('campaign: between the endings Quill is gone, and the level 100 Library writes him back as an Ink hero', () => {
  const campaign = { heroes: rosterHeroes, moves, progression: campaignProgression };
  const placing = createCampaign(campaign, 'sprig', 5);
  const dungeon = campaignDungeon(placing, 'inkmastersLibrary');
  assert.deepStrictEqual(dungeon.ranks.map((r) => [r.rank, r.bossLevel]), [[1, 65], [2, 83], [TRUE_ENDING_RANK, 100]]);
  const allCleared = Object.fromEntries(placing.order.filter((id) => id !== dungeon.id).map((id) => [id, 2]));
  const ready = { ...withSecond(placing), cleared: allCleared, interludes: INTERLUDES.map((x) => x.id) };
  const walk = (state: CampaignState, rank: number) => {
    const at = startExpedition(state, campaign, dungeon, rank);
    const boss = { ...at, expedition: { ...at.expedition!, floor: dungeon.floors.length - 1 } };
    const fight = floorEncounter(boss, campaign, dungeon, locations[dungeon.locationId], enemies);
    return { fight, won: winFloor(boss, campaign, dungeon, fight, createCombatStateFromEncounters(fight, {}), allCombatants).state };
  };

  const ended = walk(ready, 1).won;
  assert.ok(quillGone(ended));
  assert.ok(rankOpen(ended, dungeon, 2) && !rankOpen(ended, dungeon, TRUE_ENDING_RANK), 'the Library climbs a rank at a time after the first ending');
  let camp = ended;
  for (let i = 0; i < 12; i++) {
    camp = welcomeHome({ ...camp, camp: { ...camp.camp, homecoming: true } });
    assert.notStrictEqual(camp.camp.visitor, 'quill', 'he never visits camp');
  }

  const between = walk(ended, 2).won;
  assert.ok(quillGone(between), 'still gone at Rank II');
  assert.ok(rankOpen(between, dungeon, TRUE_ENDING_RANK), 'the level 100 Library opens on Rank II');
  const { fight, won: freed } = walk(between, TRUE_ENDING_RANK);
  assert.ok(fight.ai.run.roster.some((e) => e.rosterId === APPRENTICE_ROSTER_ID), 'the book writes him back in');
  assert.ok(!quillGone(freed));
  const quill = freed.roster.find((e) => e.heroId === QUILL_HERO_ID)!;
  assert.ok(quill, 'he joins');
  assert.strictEqual(levelOf(quill), 100);
  assert.deepStrictEqual(rosterHeroes[QUILL_HERO_ID].types, ['Ink']);
  for (const id of QUILL_POOL) assert.ok([...quill.unlockedMoveIds, ...quill.spareMoveIds].includes(id), `${id} learned`);
  assert.strictEqual(walk(freed, TRUE_ENDING_RANK).fight.ai.run.roster.length, 2, 'and the book has no part left for him');

  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
  const read = decodeCampaign(encodeCampaign(freed), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok && read.state.roster.some((e) => e.heroId === QUILL_HERO_ID), read.ok ? '' : read.reason);
});

test('campaign: Quill the hero is in no roguelike pool and no PvP mode', () => {
  assert.ok(!(QUILL_HERO_ID in heroes));
  assert.ok(!(QUILL_HERO_ID in progressionTable.moveTiers));
  assert.ok(PVP_BANNED_HERO_IDS.includes(QUILL_HERO_ID));
});

test('campaign: Quill\'s last challenge guards Chapter 10, opens on the Vault\'s Rank II, and fields his best: evolved, armed, starters first', () => {
  assert.strictEqual(LAST.place, 8, 'Chapter 10');
  for (const starter of STARTER_IDS) {
    const base = createCampaign(content, starter, 9);
    const hired = STARTER_IDS.find((id) => id !== starter)!;
    const roster = [base.roster[0], ...[hired, 'kappa', 'crimson'].filter((id) => id !== starter).slice(0, 2).map((id) => campaignHero(content, id, id, 54, () => 0.5))];
    const walked = Object.fromEntries(base.order.slice(0, LAST.place).map((id) => [id, 1]));
    let state = { ...base, roster, party: roster.map((e) => e.rosterId), interludes: ['quillsChallenge', 'quillsRematch'], cleared: walked };
    const tenth = state.order[LAST.place];
    assert.ok(!interludeOpen(state, LAST) && !dungeonOpen(state, tenth));
    state = { ...state, cleared: { ...walked, [state.order[LAST.place - 1]]: LAST.opensOnRank } };
    assert.ok(interludeOpen(state, LAST) && !dungeonOpen(state, tenth), 'Chapter 10 waits on it');
    const fight = interludeEncounter(state, content, LAST);
    const [quill, ...team] = fight.ai.run.roster;
    assert.strictEqual(team.length, LAST.size);
    const passedOver = STARTER_IDS.filter((id) => id !== starter && !roster.some((e) => e.heroId === id));
    assert.deepStrictEqual(team.slice(0, passedOver.length).map((e) => e.heroId).sort(), [...passedOver].sort(), 'a starter hired is no longer his');
    for (const e of team) {
      assert.ok(e.formId && e.formId.startsWith(e.heroId), `${e.heroId} is evolved`);
      assert.strictEqual(levelOf(e), LAST.level);
    }
    for (const e of [quill, ...team]) assert.strictEqual(e.equipment.length, 1, `${e.heroId} holds an item`);
    const won = winInterlude(state, content, LAST, fight);
    assert.ok(dungeonOpen(won.state, tenth));
    for (const id of passedOver) assert.strictEqual(won.state.met[id], LAST.level, 'the last challenge frees the starters to be hired');
    for (const id of won.met) assert.strictEqual(hirePrice(won.state, id), PRIZED_BOOKMARK_PRICE, `${id} is prized`);
  }
});

test('campaign: a chapter already walked stays open when a challenge is added in front of it', () => {
  const base = createCampaign(content, 'sprig', 9);
  const state = { ...base, interludes: ['quillsChallenge', 'quillsRematch'], cleared: Object.fromEntries(base.order.slice(0, LAST.place + 1).map((id) => [id, 1])) };
  assert.ok(dungeonOpen(state, state.order[LAST.place]));
});

test('campaign: a save holding a starter on the board before the last challenge loses it there, and keeps it after', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const base = { ...createCampaign(content, 'sprig', 3), interludes: ['quillsChallenge'] };
  const early = { ...base, met: { ...base.met, cinderKnight: 14 } };
  const read = decodeCampaign(encodeCampaign(early), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok && !('cinderKnight' in read.state.met));
  const freed = { ...early, interludes: INTERLUDES.map((i) => i.id) };
  const kept = decodeCampaign(encodeCampaign(freed), index, new Set(Object.keys(dungeons)));
  assert.ok(kept.ok && kept.state.met.cinderKnight === 14);
});

test("campaign: the first three chapters' Rank III opens on Quill's rematch, the rest on the book's first ending", () => {
  const placing = createCampaign(content, 'sprig', 5);
  const first = campaignDungeon(placing, placing.order[0]);
  assert.ok(first.ranks.length >= 3, 'every chapter has three ranks');
  const cleared = Object.fromEntries(placing.order.map((id) => [id, 2]));
  const before = { ...placing, cleared, interludes: ['quillsChallenge'] };
  const beaten = { ...before, interludes: ['quillsChallenge', 'quillsRematch'] };
  const ended = { ...beaten, interludes: INTERLUDES.map((x) => x.id), clears: { 'inkmastersLibrary:1': 1 } };
  placing.order.filter((id) => !dungeons[id].finale).forEach((id, place) => {
    const dungeon = campaignDungeon(placing, id);
    assert.ok(!rankOpen(before, dungeon, 3), `${id} is shut before the rematch`);
    assert.strictEqual(rankOpen(beaten, dungeon, 3), place < 3, `${id} after the rematch`);
    assert.ok(rankOpen(ended, dungeon, 3), `${id} after the ending`);
  });
  assert.ok(!rankOpen({ ...beaten, cleared: { ...cleared, [first.id]: 1 } }, first, 3), 'and still after its Rank II');
  const climb = placing.order.flatMap((id, place) => campaignDungeon(placing, id).ranks.filter((r) => r.rank < 3 || place < 3).map((r) => r.bossLevel)).filter((l) => l > REMATCH.level && l < LAST.level).sort((a, b) => a - b);
  [REMATCH.level, ...climb, LAST.level].reduce((from, to) => (assert.ok(to - from <= 5, `no gap over five levels between ${from} and ${to}`), to));
  for (const id of placing.order) for (const rank of campaignDungeon(placing, id).ranks) assert.ok(rank.bossLevel <= 100 && Math.max(...rank.fightLevels) <= 100, `${id} ${rank.rank} past the cap`);
});

test('campaign: a Rank III Guardian fields its own kit and item, two Doodles behind it in the postgame, and its item is paid once', () => {
  const placing = createCampaign(content, 'cinderKnight', 2);
  const ready = { ...withSecond(placing), cleared: Object.fromEntries(DUNGEON_ORDER.map((id) => [id, 2])), clears: { 'inkmastersLibrary:1': 1 }, interludes: INTERLUDES.map((x) => x.id) };
  for (const id of placing.order) {
    const dungeon = campaignDungeon(placing, id);
    if (dungeon.finale) continue;
    const location = locations[dungeon.locationId];
    const kit = dungeon.bossKits[3]!;
    const prize = dungeon.bossItems?.[3];
    assert.ok(kit && prize && equipment[prize], `${id} has a Rank III kit and item`);
    for (const move of kit) assert.ok(moves[move], `${id}: ${move}`);
    assert.ok(moves[equipment[prize].active!.moveId], `${prize} fires a move`);
    const at = startExpedition(ready, content, dungeon, 3);
    const boss = { ...at, expedition: { ...at.expedition!, floor: dungeon.floors.length - 1 } };
    const fight = floorEncounter(boss, content, dungeon, location, enemies);
    const guardian = fight.ai.run.roster.find((e) => e.heroId === location.guardianFinalEnemyId)!;
    assert.deepStrictEqual(guardian.unlockedMoveIds, kit);
    assert.deepStrictEqual(guardian.equipment, [prize]);
    const escorts = placing.order.indexOf(id) < 3 ? 0 : 2;
    assert.strictEqual(fight.ai.run.roster.length, 2 + escorts, `${id}: Guardian, Rival and ${escorts} Doodles`);
    assert.strictEqual(fight.ai.squad.benchIds.length, escorts);
    const won = winFloor(boss, content, dungeon, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
    assert.strictEqual(won.item, prize, `${id} pays its item`);
    assert.ok(won.state.items.includes(prize));
    const again = startExpedition(won.state, content, dungeon, 3);
    const bossAgain = { ...again, expedition: { ...again.expedition!, floor: dungeon.floors.length - 1 } };
    const fightAgain = floorEncounter(bossAgain, content, dungeon, location, enemies);
    assert.strictEqual(winFloor(bossAgain, content, dungeon, fightAgain, createCombatStateFromEncounters(fightAgain, {}), allCombatants).item, null, `${id} pays it once`);
  }
});
