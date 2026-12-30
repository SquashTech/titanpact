import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { gyms } from '../src/data/gyms';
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
import { levelOf, xpForLevel } from '../src/run/growth';
import { MOVE_CAP } from '../src/run/progression';
import { apprenticeId, PVP_BANNED_HERO_IDS, QUILL_HERO_ID, QUILL_POOL } from '../src/data/apprentice';
import { counterTypeOf } from '../src/run/rival';
import {
  STARTER_IDS,
  STARTING_LEVEL,
  TUTORIAL_PAINT,
  TUTORIAL_LEVEL,
  tutorialEncounter,
  winTutorial,
  campaignDungeon,
  chapterChoice,
  pickChapter,
  gauntletFloor,
  gauntletPool,
  finaleLast,
  floorLevel,
  foeXp,
  essenceFoes,
  stopEncounter,
  rankOf,
  joinHero,
  isGuided,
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
  boxPiles,
  openBox,
  BOX_TIERS,
  boxTier,
  rollBox,
  itemPool,
  takeItem,
  type Expedition,
  type Stop,
  quillGone,
  TRUE_ENDING_RANK,
  prizeFor,
  seeded,
} from '../src/run/campaign';
import { gymAt } from '../src/run/gyms';
import { learnsetFor } from '../src/run/learnset';
import { signatureEntry } from '../src/run/signature';
import { welcomeHome } from '../src/run/campaignCamp';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { createCombatStateFromEncounters } from './campaignFixtures';
import { APPRENTICE_ROSTER_ID } from '../src/data/apprentice';
import { doodles } from '../src/data/doodles';
import { resolveTypeMult } from '../src/engine/damage/typeMult';

const [CHALLENGE, REMATCH, LAST] = INTERLUDES;
/** Every Reader's first fight: the next chapter waits on each. */
const FIRST_BOUTS = gyms.map((g) => g.bouts[0].id);
const content = { heroes, moves, progression: progressionTable };
/** With the Readers' own heroes, as the game itself reads it: who stands beside a Guardian. */
const book = { heroes: rosterHeroes, moves, progression: campaignProgression };
const forest = campaignDungeon(createCampaign(content, 'cinderKnight', 0), 'forbiddenForest');

/** Behind the opening map, the starter's first chapter open. */
const pastOpening = (state: CampaignState): CampaignState => ({ ...state, cleared: { ...state.cleared, wildsEdge: 1 } });

/** A second hero of the player's own. */
function withSecond(state: CampaignState, heroId = 'dread'): CampaignState {
  return joinHero(state, content, heroId, STARTING_LEVEL, 1);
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
});

test('campaign: the opening fight sets the starter and the guide against two Doodles its starter beats', () => {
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
    assert.strictEqual(won.state.paint, TUTORIAL_PAINT);
    assert.deepStrictEqual(won.report.map((r) => r.heroId), [starter], 'the guide earns nothing');
  }
});

test('campaign: the first dungeon\'s boss clear sends the guide away', () => {
  const base = withSecond(createCampaign(content, 'cinderKnight', 8));
  const edge = campaignDungeon(base, 'wildsEdge');
  let state = startExpedition(base, content, edge, 1);
  state = { ...state, expedition: { ...state.expedition!, floor: edge.floors.length - 1 } };
  const boss = floorEncounter(state, content, edge, locations.wildsEdge, enemies);
  assert.ok(boss.player.run.roster.some((e) => e.rosterId === APPRENTICE_ROSTER_ID), 'the guide fights the first boss');
  const won = winFloor(state, content, edge, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.ok(won.guideLeft);
  assert.ok(!isGuided(won.state));
  assert.strictEqual(won.paint, won.state.paint, 'all of it is banked');
  assert.strictEqual(won.paint, edge.ranks[0].bossPaint + FIRST_CLEAR_PAINT, 'a rank\'s first clear pays more');
  const again = { ...won.state, expedition: { ...startExpedition(won.state, content, edge, 1).expedition!, floor: edge.floors.length - 1 } };
  const twice = winFloor(again, content, edge, floorEncounter(again, content, edge, locations.wildsEdge, enemies), createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.strictEqual(twice.paint, edge.ranks[0].bossPaint, 'and a second clear only the boss\'s');
  assert.strictEqual(won.state.bounty, 0, 'the book\'s first clear asks for no pick');
  assert.deepStrictEqual(won.essence, { Basic: edge.ranks[0].bossEssencePerFoe + FIRST_CLEAR_ESSENCE });
  assert.deepStrictEqual(twice.essence, { Basic: edge.ranks[0].bossEssencePerFoe }, 'and pays its bonus once');
  const second = { ...won.state, expedition: { ...startExpedition(won.state, content, forest, 1).expedition!, floor: forest.floors.length - 1 } };
  const paid = winFloor(second, content, forest, floorEncounter(second, content, forest, locations.forbiddenForest, enemies), createCombatStateFromEncounters(boss, {}), allCombatants).state;
  assert.strictEqual(paid.bounty, FIRST_CLEAR_ESSENCE);
  const { type } = bountyChoices(paid, rosterHeroes)[0];
  const taken = takeBounty(paid, type);
  assert.strictEqual(taken.essence[type], (paid.essence[type] ?? 0) + FIRST_CLEAR_ESSENCE);
  assert.strictEqual(takeBounty(taken, type), taken, 'taken once');
});

test('campaign: every starter opens on Wild\'s Edge, then the dungeon it beats, then its own element\'s', () => {
  const expected: Record<string, string> = { cinderKnight: 'forbiddenForest', tidecaller: 'moltenFoundry', sprig: 'stormCoast' };
  for (const starter of STARTER_IDS) {
    const state = createCampaign(content, starter, 1);
    assert.deepStrictEqual(state.order.slice(0, 2), ['wildsEdge', expected[starter]]);
    assert.ok(dungeons[state.order[2]].drops.includes(rosterHeroes[starter].types[0]), `${starter}'s own element comes next`);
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
      assert.ok(dungeonOpen({ ...before, interludes: [...INTERLUDES.filter((x) => x.place <= i).map((x) => x.id), ...FIRST_BOUTS] }, id), `${starter}: ${id} opens`);
      assert.ok(campaignDungeon(state, id).ranks[0].recommendedLevel > campaignDungeon(state, state.order[i - 1]).ranks[0].recommendedLevel);
    }
  }
});

test('campaign: past the opening the player picks which of two chapters comes next, and the other follows', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  for (const starter of STARTER_IDS) {
    const fresh = createCampaign(content, starter, 1);
    assert.strictEqual(chapterChoice(fresh), null, 'the opening is everyone\'s');
    const state = { ...fresh, tutorial: false, cleared: { wildsEdge: 1 } };
    const [one, other] = chapterChoice(state)!;
    assert.deepStrictEqual([one, other], fresh.order.slice(1, 3));
    assert.deepStrictEqual(pickChapter(state, one).order, state.order);
    assert.strictEqual(pickChapter(state, state.order[4]), state, 'only one of the two');
    const swapped = pickChapter(state, other);
    assert.deepStrictEqual(swapped.order, ['wildsEdge', other, one, ...state.order.slice(3)]);
    assert.deepStrictEqual(campaignDungeon(swapped, other).ranks, campaignDungeon(state, one).ranks, 'at the same levels either way');
    assert.ok(dungeonOpen(swapped, other) && !dungeonOpen(swapped, one));
    assert.deepStrictEqual(campaignDungeon(swapped, 'wildsEdge').tutorialDoodles, campaignDungeon(state, 'wildsEdge').tutorialDoodles, 'the opening still faces what the starter beats');
    assert.strictEqual(chapterChoice(swapped), null, 'picked once');
    const read = decodeCampaign(encodeCampaign(swapped), index, new Set(DUNGEON_ORDER));
    assert.deepStrictEqual(read.ok && read.state.order, swapped.order);
    assert.ok(read.ok && chapterChoice(read.state) === null);
    assert.strictEqual(chapterChoice({ ...state, cleared: { wildsEdge: 1, [one]: 1 } }), null, 'a campaign already past it is never asked');
  }
});

test('campaign: the guide fights beside the starter as Basic, and the boss waits for the Rival', () => {
  for (const starter of STARTER_IDS) {
    const fresh = createCampaign(content, starter, 4);
    const first = campaignDungeon(fresh, fresh.order[0]);
    const place = locations[first.locationId];
    const state = startExpedition(fresh, content, first, 1);
    const fight = floorEncounter(state, content, first, place, enemies);
    const ally = fight.player.run.roster.find((e) => e.rosterId === APPRENTICE_ROSTER_ID)!;
    assert.strictEqual(ally.heroId, apprenticeId('Basic'));
    assert.strictEqual(levelOf(ally), STARTING_LEVEL);
    const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: first.floors.length - 1 } }, content, first, place, enemies);
    assert.ok(!boss.ai.run.roster.some((e) => e.heroId.startsWith('apprentice')), 'no Rival across the field while it walks beside you');
    const won = winFloor(state, content, first, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
    assert.deepStrictEqual(won.report.map((r) => r.heroId), [starter], 'the guide earns nothing');
  }
});

test('campaign: in Wild\'s Edge every fight is a Basic Doodle beside one the starter beats, and every foe pays Basic', () => {
  for (const starter of STARTER_IDS) {
    const base = pastOpening(withSecond(createCampaign(content, starter, 12)));
    const edge = campaignDungeon(base, 'wildsEdge');
    assert.deepStrictEqual(edge.ranks.map((r) => r.rank), [1]);
    for (let walk = 0; walk < 6; walk++) {
      const state = startExpedition({ ...base, expeditions: walk }, content, edge, 1);
      const fight = floorEncounter(state, content, edge, locations.wildsEdge, enemies);
      const [native, prey] = fight.ai.run.roster.map((e) => allCombatants[e.heroId].types[0]);
      assert.strictEqual(native, 'Basic');
      assert.ok(resolveTypeMult(typeChart, heroes[starter].types[0], [prey]) >= 2, `${starter} beats ${prey}`);
      const won = winFloor(state, content, edge, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
      assert.deepStrictEqual(won.essence, { Basic: 2 * edge.ranks[0].essencePerFoe });
    }
  }
});

test('campaign: every foe beaten leaves essence of its own element, banked at once, and a boss leaves more', () => {
  let state = startExpedition(pastOpening(withSecond(createCampaign(content, 'cinderKnight', 12))), content, forest, 1);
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

test('campaign: a walk forks, keeps three fights whatever is picked, and never makes the rescue the only way on', () => {
  for (let seed = 0; seed < 40; seed++) {
    const cleared: Record<string, number> = seed % 2 === 0 ? {} : { forbiddenForest: 1 };
    const state = startExpedition(pastOpening({ ...withSecond(createCampaign(content, 'cinderKnight', 300 + seed)), cleared }), content, forest, 1);
    const stops = state.expedition!.stops;
    assert.strictEqual(stops.length, forest.floors.length);
    stops.forEach((floor, i) => assert.strictEqual(floor.length === 1 ? floor[0].kind : 'fork', i === 0 || forest.floors[i] !== 'fight' ? forest.floors[i] : floor.length === 1 ? 'fight' : 'fork'));
    const fights = (floor: Stop[]) => floor.every((s) => s.kind === 'fight' || s.kind === 'elite' || s.kind === 'rescue');
    assert.ok(stops.filter((floor) => fights(floor)).length >= 3, 'three fights before the boss on any path');
    for (const floor of stops) if (floor.some((s) => s.kind === 'rescue')) assert.ok(floor.some((s) => s.kind !== 'rescue'), 'a rescue can always be passed');
    assert.ok(stops.flat().some((s) => s.kind === 'elite'));
    assert.ok(stops.flat().some((s) => s.kind === 'box' || s.kind === 'item'));
  }
});

test('campaign: an Elite stands two levels up with an affix and pays double', () => {
  let state = startExpedition(pastOpening(withSecond(createCampaign(content, 'cinderKnight', 22))), content, forest, 1);
  const floor = state.expedition!.stops.findIndex((f) => f.some((s) => s.kind === 'elite'));
  const stopIndex = state.expedition!.stops[floor].findIndex((s) => s.kind === 'elite');
  state = { ...state, expedition: { ...state.expedition!, floor } };
  const plain = floorEncounter(state, content, forest, locations.forbiddenForest, enemies, 1 - stopIndex);
  const elite = floorEncounter(state, content, forest, locations.forbiddenForest, enemies, stopIndex);
  assert.strictEqual(levelOf(elite.ai.run.roster[0]), floorLevel(forest, forest.ranks[0], floor) + ELITE_LEVEL_BONUS);
  assert.ok(elite.ai.run.roster.every((e) => e.bonusPassiveGrants.length > 0), 'every foe wears the affix');
  const won = winFloor(state, content, forest, elite, createCombatStateFromEncounters(elite, {}), allCombatants);
  assert.strictEqual(won.paint, forest.ranks[0].paintPerFight * ELITE_REWARD);
  assert.deepStrictEqual(won.state.expedition!.taken[won.state.expedition!.taken.length - 1], stopIndex);
  assert.strictEqual(won.state.expedition!.floor, floor + 1);
  assert.ok(plain.ai.run.roster.every((e) => e.bonusPassiveGrants.length === 0));
});

test('campaign: an Essence Box opens to a random draw, the same on a reload, and the walk goes on', () => {
  const kinds = new Set<string>();
  for (let seed = 0; seed < 20; seed++) {
    let state = startExpedition(pastOpening(withSecond(createCampaign(content, 'cinderKnight', 500 + seed))), content, forest, 1);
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

test('campaign: a box turns a better colour only for holding more, and every colour turns up', () => {
  const seen = BOX_TIERS.map(() => 0).concat(0);
  for (let seed = 1; seed <= 2000; seed++) {
    const essence = rollBox(seed * 31 + 7, 16);
    const foes = Object.values(essence).reduce((a, b) => a + b, 0) / 16;
    const tier = boxTier(essence, 16);
    assert.ok((tier === 0 || foes >= BOX_TIERS[tier - 1]) && (tier === BOX_TIERS.length || foes < BOX_TIERS[tier]), `${foes} foes' worth is colour ${tier}`);
    seen[tier] += 1;
  }
  assert.ok(seen.every((n, i) => n > 100 && (i === 0 || n < seen[i - 1])), `each colour rarer than the last: ${seen}`);
});

test('campaign: items lie on the road only once a boss has fallen, never one already owned, and go to the stash', () => {
  const fresh = withSecond(createCampaign(content, 'cinderKnight', 40));
  const edge = campaignDungeon(fresh, 'wildsEdge');
  for (let walk = 0; walk < 30; walk++) assert.ok(!startExpedition({ ...fresh, expeditions: walk }, content, edge, 1).expedition!.stops.flat().some((s) => s.kind === 'item'));
  const later = { ...fresh, cleared: { wildsEdge: 1, forbiddenForest: 1 }, items: [FIRST_ITEM_ID] };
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

test('campaign: a Guardian fields its gentle kit at Rank I and its own from Rank II', () => {
  const placing = createCampaign(content, 'cinderKnight', 2);
  for (const id of DUNGEON_ORDER.filter((d) => !dungeons[d].finale)) {
    const dungeon = campaignDungeon(placing, id);
    const location = locations[dungeon.locationId];
    const guardian = enemies[location.guardianFinalEnemyId!];
    for (const kit of Object.values(dungeon.bossKits)) for (const move of kit!) assert.ok(moves[move], `${id}: ${move}`);
    const kitAt = (rank: number) => {
      const state = startExpedition({ ...withSecond(placing), cleared: Object.fromEntries(DUNGEON_ORDER.map((d) => [d, d === id ? rank - 1 : 1])), interludes: [...INTERLUDES.map((x) => x.id), ...FIRST_BOUTS] }, content, dungeon, rank);
      const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: dungeon.floors.length - 1 } }, book, dungeon, location, enemies);
      return boss.ai.run.roster.find((e) => e.heroId === guardian.id)!.unlockedMoveIds;
    };
    assert.deepStrictEqual(kitAt(1), dungeon.bossKits[1], `${id} Rank I`);
    if (dungeon.ranks.length > 1) assert.deepStrictEqual(kitAt(2), dungeon.bossKits[2] ?? guardian.moveIds, `${id} Rank II`);
  }
});

test('campaign: Quill\'s challenge fields a Basic Quill and the two starters passed over, and opens the fourth dungeon past Wild\'s Edge', () => {
  for (const starter of STARTER_IDS) {
    let state = createCampaign(content, starter, 4);
    assert.ok(!interludeOpen(state, CHALLENGE));
    state = { ...state, cleared: Object.fromEntries(state.order.slice(0, CHALLENGE.place).map((id) => [id, 1])), interludes: FIRST_BOUTS };
    assert.ok(interludeOpen(state, CHALLENGE) && !interludeWon(state, CHALLENGE));
    const fourth = state.order[CHALLENGE.place];
    assert.ok(!dungeonOpen(state, fourth));
    const fight = interludeEncounter(state, content, CHALLENGE);
    const ids = fight.ai.run.roster.map((e) => e.heroId);
    assert.strictEqual(ids[0], apprenticeId('Basic'), `${starter}: Quill as himself`);
    assert.ok(ids.slice(1).some((id) => heroes[id].types[0] === counterTypeOf(heroes[starter].types[0])), `${starter}: its counter stands beside him`);
    assert.deepStrictEqual(ids.slice(1).sort(), STARTER_IDS.filter((id) => id !== starter).sort());
    assert.ok(fight.boss);
    for (const e of fight.ai.run.roster.slice(1)) assert.strictEqual(levelOf(e), CHALLENGE.level);
    const won = winInterlude(state, content, CHALLENGE, fight);
    assert.ok(interludeWon(won.state, CHALLENGE) && dungeonOpen(won.state, fourth));
    assert.deepStrictEqual(won.joined, [], 'the starters stay with Quill until his last challenge');
    assert.ok(won.report.every((line) => line.xp > 0));
  }
});

test('campaign: Quill\'s rematch opens on the last dungeon\'s Rank II and fields the starters passed over, then counters to the party, none held', () => {
  for (const starter of STARTER_IDS) {
    const base = createCampaign(content, starter, 6);
    const last = base.order[REMATCH.place - 1];
    const roster = [base.roster[0], ...['kappa', 'crimson'].map((id) => campaignHero(content, id, id, 30, () => 0.5))];
    let state = { ...base, roster, party: roster.map((e) => e.rosterId), interludes: [...FIRST_BOUTS, 'quillsChallenge'], cleared: Object.fromEntries(base.order.slice(0, REMATCH.place).map((id) => [id, 1])) };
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
      assert.ok(!STARTER_IDS.includes(e.heroId) && !roster.some((r) => r.heroId === e.heroId));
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
    assert.deepStrictEqual(won.joined, [], 'nobody joins from it');
  }
});

test('campaign: Rank II opens once Rank I is cleared', () => {
  const state = pastOpening(createCampaign(content, 'cinderKnight', 1));
  assert.ok(rankOpen(state, forest, 1));
  assert.ok(!rankOpen(state, forest, 2));
  assert.strictEqual(startExpedition(state, content, forest, 2).expedition, null);
  assert.ok(rankOpen({ ...state, cleared: { wildsEdge: 1, forbiddenForest: 1 } }, forest, 2));
});

test('campaign: every floor of every rank fields a fight, the boss the Guardian and, where the rank says, the Reader\'s hero or Quill', () => {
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
        const fight = floorEncounter(state, book, dungeon, location, enemies);
        assert.ok(fight.ai.run.roster.length >= (fight.boss && !rival ? 1 : 2), `${id} rank ${rank} floor ${i}`);
        assert.strictEqual(fight.boss, floor === 'boss');
        if (fight.boss) assert.ok(fight.ai.run.roster.some((e) => e.heroId === location.guardianFinalEnemyId), `${id}: its Guardian`);
        const partner = gymAt(id)?.signatureHeroId ?? 'apprentice';
        if (fight.boss) assert.strictEqual(fight.ai.run.roster.some((e) => e.heroId.startsWith(partner)), rival, `${id} rank ${rank}: ${partner}`);
      });
    }
  }
  assert.ok(fightsAt('forbiddenForest', 2, 'sunup'));
});

function fightsAt(dungeonId: string, rank: number, heroId: string): boolean {
  const base = withSecond(createCampaign(content, 'cinderKnight', 2));
  const dungeon = campaignDungeon(base, dungeonId);
  const state = startExpedition({ ...base, cleared: { wildsEdge: 1, [dungeonId]: rank - 1 } }, content, dungeon, rank);
  const boss = floorEncounter({ ...state, expedition: { ...state.expedition!, floor: dungeon.floors.length - 1 } }, book, dungeon, locations[dungeon.locationId], enemies);
  return boss.ai.run.roster.some((e) => e.heroId === heroId);
}

test('campaign: a loss never counts as a boss clear', () => {
  const placing = createCampaign(content, 'cinderKnight', 9);
  const foundry = campaignDungeon(placing, 'moltenFoundry');
  let state = startExpedition({ ...placing, cleared: { forbiddenForest: 1 }, interludes: FIRST_BOUTS }, content, foundry, 1);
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

test('campaign: a level costs about as many fights at 60 as at 20, and a third Doodle adds XP but no essence', () => {
  const fights = (level: number) => (xpForLevel(level + 1) - xpForLevel(level)) / foeXp(level, false);
  assert.ok(fights(60) < fights(20) * 1.1);
  assert.strictEqual(foeXp(8, false), 32);
  let state = pastOpening(createCampaign(content, 'cinderKnight', 5));
  state = { ...state, cleared: { ...state.cleared, [forest.id]: 1 } };
  const late = campaignDungeon(state, forest.id);
  state = startExpedition(state, content, late, 2);
  assert.ok(state.expedition);
  const stop: Stop = { kind: 'fight' };
  const side = (rank: number) => stopEncounter(state, content, late, locations.forbiddenForest, enemies, { stop, rank: rankOf(late, rank), level: 20, seed: 3 }).ai;
  assert.strictEqual(side(1).run.roster.length, 2);
  assert.strictEqual(side(2).run.roster.length, 3);
  assert.strictEqual(side(2).squad.benchIds.length, 1);
  assert.strictEqual(essenceFoes(side(2).run.roster).length, 2);
});

test('campaign: a win carries wounds and Paint forward, a Rest heals and leaves the Paint carried, the boss clears and banks all', () => {
  let state = startExpedition(pastOpening(createCampaign(content, 'cinderKnight', 5)), content, forest, 1);
  const fight = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  const combat = createCombatStateFromEncounters(fight, { [state.party[0]]: 5 });
  let won = winFloor(state, content, forest, fight, combat, allCombatants);
  state = won.state;
  assert.strictEqual(state.expedition!.floor, 1);
  assert.strictEqual(state.expedition!.unsecuredPaint, forest.ranks[0].paintPerFight);
  assert.ok(state.roster[0].wounds > 0);
  state = { ...state, expedition: { ...state.expedition!, floor: 2 } };
  const rest = restFloor(state);
  assert.strictEqual(rest.expedition!.unsecuredPaint, forest.ranks[0].paintPerFight);
  assert.strictEqual(rest.paint, 0);
  assert.strictEqual(rest.roster[0].wounds, 0);

  state = { ...rest, expedition: { ...rest.expedition!, floor: 5, unsecuredPaint: 20 } };
  const boss = floorEncounter(state, content, forest, locations.forbiddenForest, enemies);
  won = winFloor(state, content, forest, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  assert.ok(won.cleared);
  assert.strictEqual(won.state.expedition, null);
  assert.strictEqual(won.state.cleared.forbiddenForest, 1);
  assert.strictEqual(won.state.paint, 20 + forest.ranks[0].bossPaint + FIRST_CLEAR_PAINT);
});

test('campaign: a loss keeps XP, drops the unbanked Paint and pays the rank\'s share of the bank', () => {
  let state = startExpedition({ ...pastOpening(createCampaign(content, 'cinderKnight', 6)), paint: 200 }, content, forest, 1);
  state = { ...state, expedition: { ...state.expedition!, unsecuredPaint: 30 } };
  const xpBefore = state.roster.map((e) => e.xp);
  const defeat = loseExpedition(state, forest);
  assert.strictEqual(defeat.unsecuredLost, 30);
  assert.strictEqual(defeat.bankLost, 20);
  assert.strictEqual(defeat.state.paint, 180);
  assert.strictEqual(defeat.state.expedition, null);
  assert.deepStrictEqual(defeat.state.roster.map((e) => e.xp), xpBefore);
});

test('campaign: the save round-trips, mid-expedition included', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const state = startExpedition(pastOpening(createCampaign(content, 'rime', 7)), content, forest, 1);
  const read = decodeCampaign(encodeCampaign(state), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, state);
  assert.ok(!decodeCampaign('{"version":1}', index, new Set()).ok);
  const { order: _order, ...old } = state;
  const legacy = decodeCampaign(JSON.stringify(old), index, new Set(Object.keys(dungeons)));
  assert.deepStrictEqual(legacy.ok && legacy.state.order, [...DUNGEON_ORDER], 'a save from before the starter chose keeps the Forest first');
  const walking = startExpedition(pastOpening(createCampaign(content, 'cinderKnight', 7)), content, forest, 1);
  const { stops: _stops, taken: _taken, ...unforked } = walking.expedition!;
  const line = decodeCampaign(JSON.stringify({ ...walking, expedition: { ...unforked, floor: 2, wanderer: { floor: 3, heroId: 'kettle' } } }), index, new Set(Object.keys(dungeons)));
  assert.ok(line.ok, line.ok ? '' : line.reason);
  const walk = line.ok ? line.state.expedition! : null;
  assert.deepStrictEqual(walk?.stops.map((f) => f.map((s) => s.kind)), forest.floors.map((kind, i) => [i === 3 ? 'rescue' : kind]), 'a walk from before forks resumes on its old line');
  assert.deepStrictEqual(walk?.taken, [0, 0]);
});

test("campaign: a save from before Wild's Edge has it behind a party past its first chapter, and one that isn't comes home to start there", () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const base = createCampaign(content, 'tidecaller', 7);
  const read = (value: object) => {
    const r = decodeCampaign(JSON.stringify(value), index, new Set(Object.keys(dungeons)));
    assert.ok(r.ok, r.ok ? '' : r.reason);
    return r.ok ? r.state : base;
  };
  const order = base.order.slice(1);
  const foundry = campaignDungeon(base, 'moltenFoundry');
  const walking = startExpedition(pastOpening(base), content, foundry, 1);
  const past = read({ ...walking, order, cleared: { moltenFoundry: 1 }, clears: { 'moltenFoundry:1': 2 } });
  assert.deepStrictEqual(past.order, base.order);
  assert.deepStrictEqual([past.cleared, past.clears], [{ wildsEdge: 1, moltenFoundry: 1 }, { 'wildsEdge:1': 1, 'moltenFoundry:1': 2 }]);
  assert.ok(past.expedition && !isGuided(past), 'its walk goes on');
  const fresh = read({ ...walking, order, cleared: {}, tutorial: false });
  assert.strictEqual(fresh.expedition, null);
  assert.ok(isGuided(fresh) && dungeonOpen(fresh, 'wildsEdge') && !dungeonOpen(fresh, 'moltenFoundry'));
  assert.deepStrictEqual(read(past).cleared, past.cleared, 'read again, nothing changes');
});

test('campaign: the first boss clear drops the first item, and no clear after it does', () => {
  const edge = campaignDungeon(createCampaign(content, 'cinderKnight', 5), 'wildsEdge');
  const clearEdge = (from: CampaignState) => {
    let state = startExpedition(from, content, edge, 1);
    state = { ...state, expedition: { ...state.expedition!, floor: edge.floors.length - 1 } };
    const boss = floorEncounter(state, content, edge, locations.wildsEdge, enemies);
    return winFloor(state, content, edge, boss, createCombatStateFromEncounters(boss, {}), allCombatants);
  };
  const first = clearEdge(createCampaign(content, 'cinderKnight', 5));
  assert.strictEqual(first.item, FIRST_ITEM_ID);
  assert.deepStrictEqual(first.state.items, [FIRST_ITEM_ID]);
  const again = clearEdge(first.state);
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

test('campaign: an item another hero holds trades for the one in hand, or leaves that hero with nothing', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  const kappa = campaignHero(content, 'kappa', 'kappa', 5, () => 0.5);
  const state = { ...base, roster: [base.roster[0], { ...kappa, equipment: [FIRST_ITEM_ID] }], items: ['moonLocket'] };
  const cinder = base.roster[0].rosterId;
  const held = holdItem(holdItem(state, cinder, 'moonLocket'), cinder, FIRST_ITEM_ID);
  assert.deepStrictEqual(held.roster[0].equipment, [FIRST_ITEM_ID]);
  assert.deepStrictEqual(held.roster[1].equipment, ['moonLocket'], 'Kappa takes the item Cinder held');
  assert.deepStrictEqual(held.items, []);
  const taken = holdItem(state, cinder, FIRST_ITEM_ID);
  assert.deepStrictEqual(taken.roster[1].equipment, [], 'with nothing to trade, the holder is left with none');
  assert.deepStrictEqual(taken.items, ['moonLocket']);
  assert.strictEqual(holdItem(held, cinder, FIRST_ITEM_ID), held, 'an item already held is a no-op');
});

test('campaign: a held item goes into the fight with its hero', () => {
  const base = createCampaign(content, 'cinderKnight', 5);
  const held = holdItem({ ...base, items: [FIRST_ITEM_ID] }, base.roster[0].rosterId, FIRST_ITEM_ID);
  const state = startExpedition(pastOpening(held), content, forest, 1);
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
  assert.strictEqual(pool.length, state.order.length - 2, 'every chapter but the opening and the Library itself');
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
  assert.strictEqual(roster[0].inkLines?.length, placing.order.length - 2);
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
  assert.strictEqual(LAST.place, 9, 'Chapter 10');
  for (const starter of STARTER_IDS) {
    const base = createCampaign(content, starter, 9);
    const hired = STARTER_IDS.find((id) => id !== starter)!;
    const roster = [base.roster[0], ...[hired, 'kappa', 'crimson'].filter((id) => id !== starter).slice(0, 2).map((id) => campaignHero(content, id, id, 54, () => 0.5))];
    const walked = Object.fromEntries(base.order.slice(0, LAST.place).map((id) => [id, 1]));
    let state = { ...base, roster, party: roster.map((e) => e.rosterId), interludes: [...FIRST_BOUTS, 'quillsChallenge', 'quillsRematch'], cleared: walked };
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
    assert.deepStrictEqual([...won.joined].sort(), [...passedOver].sort(), 'the last challenge brings the starters home');
    for (const id of passedOver) assert.strictEqual(levelOf(won.state.roster.find((e) => e.heroId === id)!), LAST.level);
  }
});

test('campaign: a chapter already walked stays open when a challenge is added in front of it', () => {
  const base = createCampaign(content, 'sprig', 9);
  const state = { ...base, interludes: ['quillsChallenge', 'quillsRematch'], cleared: Object.fromEntries(base.order.slice(0, LAST.place + 1).map((id) => [id, 1])) };
  assert.ok(dungeonOpen(state, state.order[LAST.place]));
});

test("campaign: the first three chapters' Rank III past Wild's Edge opens on Quill's rematch, the rest on the book's first ending", () => {
  const placing = createCampaign(content, 'sprig', 5);
  const first = campaignDungeon(placing, placing.order[1]);
  assert.ok(first.ranks.length >= 3, 'every chapter past the opening has three ranks');
  const cleared = Object.fromEntries(placing.order.map((id) => [id, 2]));
  const before = { ...placing, cleared, interludes: ['quillsChallenge'] };
  const beaten = { ...before, interludes: ['quillsChallenge', 'quillsRematch'] };
  const ended = { ...beaten, interludes: INTERLUDES.map((x) => x.id), clears: { 'inkmastersLibrary:1': 1 } };
  placing.order.filter((id) => !dungeons[id].finale && !dungeons[id].opening).forEach((id, place) => {
    const dungeon = campaignDungeon(placing, id);
    assert.ok(!rankOpen(before, dungeon, 3), `${id} is shut before the rematch`);
    assert.strictEqual(rankOpen(beaten, dungeon, 3), place < 3, `${id} after the rematch`);
    assert.ok(rankOpen(ended, dungeon, 3), `${id} after the ending`);
  });
  assert.ok(!rankOpen({ ...beaten, cleared: { ...cleared, [first.id]: 1 } }, first, 3), 'and still after its Rank II');
  const climb = placing.order.flatMap((id, place) => campaignDungeon(placing, id).ranks.filter((r) => r.rank < 3 || place <= 3).map((r) => r.bossLevel)).filter((l) => l > REMATCH.level && l < LAST.level).sort((a, b) => a - b);
  [REMATCH.level, ...climb, LAST.level].reduce((from, to) => (assert.ok(to - from <= 5, `no gap over five levels between ${from} and ${to}`), to));
  for (const id of placing.order) for (const rank of campaignDungeon(placing, id).ranks) assert.ok(rank.bossLevel <= 100 && Math.max(...rank.fightLevels) <= 100, `${id} ${rank.rank} past the cap`);
});

test('campaign: a Rank III Guardian fields its own kit and item, two Doodles behind it in the postgame, and its item is paid once', () => {
  const placing = createCampaign(content, 'cinderKnight', 2);
  const ready = { ...withSecond(placing), cleared: Object.fromEntries(DUNGEON_ORDER.map((id) => [id, 2])), clears: { 'inkmastersLibrary:1': 1 }, interludes: INTERLUDES.map((x) => x.id) };
  for (const id of placing.order) {
    const dungeon = campaignDungeon(placing, id);
    if (dungeon.finale || dungeon.opening) continue;
    const location = locations[dungeon.locationId];
    const kit = dungeon.bossKits[3]!;
    const prize = dungeon.bossItems?.[3];
    assert.ok(kit && prize && equipment[prize], `${id} has a Rank III kit and item`);
    for (const move of kit) assert.ok(moves[move], `${id}: ${move}`);
    assert.ok(moves[equipment[prize].active!.moveId], `${prize} fires a move`);
    const at = startExpedition(ready, content, dungeon, 3);
    const boss = { ...at, expedition: { ...at.expedition!, floor: dungeon.floors.length - 1 } };
    const fight = floorEncounter(boss, book, dungeon, location, enemies);
    const guardian = fight.ai.run.roster.find((e) => e.heroId === location.guardianFinalEnemyId)!;
    assert.deepStrictEqual(guardian.unlockedMoveIds, kit);
    assert.deepStrictEqual(guardian.equipment, [prize]);
    const place = placing.order.indexOf(id);
    const escorts = place === 1 || place === 2 ? 1 : 2;
    assert.strictEqual(fight.ai.run.roster.length, 2 + escorts, `${id}: Guardian, Rival and ${escorts} Doodles`);
    assert.strictEqual(fight.ai.squad.benchIds.length, escorts);
    const won = winFloor(boss, content, dungeon, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
    assert.strictEqual(won.item, prize, `${id} pays its item`);
    assert.ok(won.state.items.includes(prize));
    const again = startExpedition(won.state, content, dungeon, 3);
    const bossAgain = { ...again, expedition: { ...again.expedition!, floor: dungeon.floors.length - 1 } };
    const fightAgain = floorEncounter(bossAgain, book, dungeon, location, enemies);
    assert.strictEqual(winFloor(bossAgain, content, dungeon, fightAgain, createCombatStateFromEncounters(fightAgain, {}), allCombatants).item, null, `${id} pays it once`);
  }
});

test("campaign: a later Guardian's extra Doodles pay no XP and no essence, and its boosts reach the fight", () => {
  const placing = withSecond(createCampaign(content, 'cinderKnight', 5));
  const dungeon = campaignDungeon(placing, 'blightedShrine');
  const ready = { ...placing, cleared: Object.fromEntries(DUNGEON_ORDER.map((d) => [d, 2])), interludes: [...INTERLUDES.map((x) => x.id), ...FIRST_BOUTS] };
  const at = startExpedition(ready, content, dungeon, 1);
  const boss = { ...at, expedition: { ...at.expedition!, floor: dungeon.floors.length - 1 } };
  const fight = floorEncounter(boss, book, dungeon, locations.blightedShrine, enemies);
  const side = fight.ai.run.roster;
  assert.strictEqual(side.length, 4);
  assert.strictEqual(new Set(side.map((e) => e.rosterId)).size, 4);
  assert.strictEqual(essenceFoes(side).length, 2);
  assert.deepStrictEqual(side[0].bonusStatGrants, dungeon.bossGrants![1]);
  const combat = createCombatStateFromEncounters(fight, {});
  const bare = { ...fight, ai: { ...fight.ai, run: { ...fight.ai.run, roster: side.slice(0, 2) } } };
  const won = winFloor(boss, content, dungeon, fight, combat, allCombatants);
  assert.deepStrictEqual(won.report.map((r) => r.xp), winFloor(boss, content, dungeon, bare, combat, allCombatants).report.map((r) => r.xp));
});

test('campaign: a Guardian mostly attacks, and plans its turns past Rank I of the first four places', () => {
  for (const dungeon of Object.values(dungeons)) for (const [rank, kit] of Object.entries(dungeon.bossKits)) {
    assert.ok(kit!.filter((m) => moves[m].kind === 'damage').length >= 3, `${dungeon.id} Rank ${rank}`);
  }
  const base = withSecond(createCampaign(content, 'cinderKnight', 2));
  const plans = (id: string, rank: number) => {
    const dungeon = campaignDungeon(base, id);
    const state = startExpedition({ ...base, cleared: Object.fromEntries(DUNGEON_ORDER.map((d) => [d, 2])), interludes: [...INTERLUDES.map((x) => x.id), ...FIRST_BOUTS] }, content, dungeon, rank);
    return floorEncounter({ ...state, expedition: { ...state.expedition!, floor: dungeon.floors.length - 1 } }, book, dungeon, locations[dungeon.locationId], enemies).plans;
  };
  assert.ok(!plans('wildsEdge', 1) && !plans(base.order[1], 1) && plans(base.order[1], 2) && plans(base.order[4], 1));
});

test("campaign: a Reader's own hero fights beside the Guardian with moves its level has learned, evolved from level 20", () => {
  for (const gym of gyms) for (const level of [11, 19, 26, 40, 91]) {
    const entry = signatureEntry(book, gym.dungeonId, level, seeded(level))!;
    assert.strictEqual(entry.heroId, gym.signatureHeroId);
    assert.ok(entry.unlockedMoveIds.length >= 3, `${entry.heroId} at ${level}: ${entry.unlockedMoveIds}`);
    assert.ok(entry.unlockedMoveIds.some((m) => moves[m].kind === 'damage'));
    const learned = learnsetFor(rosterHeroes[entry.heroId], campaignProgression, moves).filter((e) => e.level <= level).map((e) => e.moveId);
    for (const m of entry.unlockedMoveIds) assert.ok(learned.includes(m), `${entry.heroId} at ${level}: ${m}`);
    assert.strictEqual(!!entry.formId, level >= 20);
  }
  assert.strictEqual(signatureEntry(book, 'wildsEdge', 11, seeded(1)), null);
});

test("campaign: a rank's first clear pays an item the roster can use, and a repeat pays only to catch an older save up", () => {
  const base = withSecond(createCampaign(content, 'cinderKnight', 2));
  const forest = campaignDungeon(base, base.order[1]);
  const opened = { ...base, cleared: { wildsEdge: 1 }, clears: { 'wildsEdge:1': 1 }, items: [FIRST_ITEM_ID] };
  const prize = prizeFor(opened, forest, 1, rosterHeroes)!;
  const types = opened.roster.flatMap((e) => rosterHeroes[e.heroId].types);
  assert.ok(equipment[prize].tier === 'early' && types.includes(equipment[prize].requiresType!), prize);
  const paid = { ...opened, clears: { ...opened.clears, [`${forest.id}:1`]: 1 }, items: [FIRST_ITEM_ID, prize] };
  assert.strictEqual(prizeFor(paid, forest, 1, rosterHeroes), null);
  const older = { ...paid, items: [FIRST_ITEM_ID] };
  assert.ok(prizeFor(older, forest, 1, rosterHeroes), 'an older save is owed one');
});
