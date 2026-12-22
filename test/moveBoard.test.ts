import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { equipment } from '../src/data/equipment';
import { passives } from '../src/data/passives';
import { locations } from '../src/data/locations';
import { relics } from '../src/data/relics';
import { TYPES } from '../src/data/typechart';
import { CHAMPION_IDS } from '../src/data/enemies';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { dungeons } from '../src/data/dungeons';
import { awardXp, campaignHero, createCampaign, type CampaignState } from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { buildContentIndex } from '../src/run/save';
import { learnsetFor } from '../src/run/learnset';
import { BOARD_SLOTS, FORM_MOVES, MOVE_PRICE, boardFor, buyMove, buyRefusal, canBuyAny, knownMoveIds, legacyPourRefund, movePool, poolMovesKnown } from '../src/run/moveBoard';

const content = { heroes, moves, progression: progressionTable };
const index = () => buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });

function withFire(fire: number): CampaignState {
  return { ...createCampaign(content, 'cinderKnight', 0), essence: { Fire: fire } };
}

test('move board: every pool is evened to the board, the kit and the signature on it, nothing twice', () => {
  const max = BOARD_SLOTS.early + BOARD_SLOTS.mid + BOARD_SLOTS.late;
  for (const hero of Object.values(heroes)) {
    const pool = movePool(hero, progressionTable, moves);
    assert.ok(pool.length <= max, hero.id);
    for (const tier of ['early', 'mid', 'late'] as const) assert.ok(pool.filter((m) => m.tier === tier).length <= BOARD_SLOTS[tier], `${hero.id} ${tier}`);
    assert.strictEqual(new Set(pool.map((m) => m.moveId)).size, pool.length, hero.id);
    for (const id of hero.moveIds) assert.ok(pool.some((m) => m.moveId === id), `${hero.id} kit ${id}`);
    if (hero.signatureMoveId) assert.ok(pool.some((m) => m.signature && m.moveId === hero.signatureMoveId), `${hero.id} signature`);
  }
});

test('move board: a move is bought once in the hero\'s own element, kept, and another element never pays', () => {
  const state = withFire(1000);
  const id = state.roster[0].rosterId;
  const target = boardFor('cinderKnight').find((m) => m.tier === 'early' && !knownMoveIds(state.roster[0]).includes(m.moveId))!;
  const bought = buyMove(state, id, target.moveId);
  assert.strictEqual(bought.essence.Fire, 1000 - MOVE_PRICE.early);
  assert.ok(knownMoveIds(bought.roster[0]).includes(target.moveId));
  assert.strictEqual(buyRefusal(bought, bought.roster[0], target.moveId), 'known');
  assert.strictEqual(buyMove(bought, id, target.moveId), bought);

  const poor = { ...state, essence: { Nature: 999 } };
  assert.strictEqual(buyRefusal(poor, poor.roster[0], target.moveId), 'short');
  assert.strictEqual(buyMove(poor, id, target.moveId), poor);
});

test('move board: Mid opens at the first form\'s count, Late at the second\'s', () => {
  let state = withFire(100000);
  const id = state.roster[0].rosterId;
  const pool = boardFor('cinderKnight');
  const mid = pool.find((m) => m.tier === 'mid')!;
  const late = pool.find((m) => m.tier === 'late')!;
  if (poolMovesKnown(state.roster[0]) < FORM_MOVES[0]) assert.strictEqual(buyRefusal(state, state.roster[0], mid.moveId), 'locked');
  for (const m of pool.filter((m) => m.tier !== 'late')) state = buyMove(state, id, m.moveId);
  assert.ok(poolMovesKnown(state.roster[0]) >= FORM_MOVES[1]);
  assert.strictEqual(buyRefusal(state, state.roster[0], late.moveId), null);
  for (const m of pool) state = buyMove(state, id, m.moveId);
  assert.strictEqual(poolMovesKnown(state.roster[0]), pool.length, 'the whole pool can be owned');
  assert.ok(!canBuyAny(state, state.roster[0]));
});

test('move board: a level teaches nothing; a hero joining arrives with the pool moves its level reached', () => {
  const state = createCampaign(content, 'rime', 4);
  const before = knownMoveIds(state.roster[0]);
  const grown = awardXp(state, content, [40, 40, 40], true, 1).state;
  assert.deepStrictEqual(knownMoveIds(grown.roster[0]), before);

  const joined = campaignHero(content, 'rime', 'rime', 30, () => 0.5);
  const pool = new Set(movePool(heroes.rime, progressionTable, moves).map((m) => m.moveId));
  const reached = learnsetFor(heroes.rime, progressionTable, moves).filter((e) => e.level <= 30 && pool.has(e.moveId)).map((e) => e.moveId);
  assert.deepStrictEqual(new Set(knownMoveIds(joined)), new Set(reached));
});

test('move board: an old save gets its poured essence and held erasers back', () => {
  const state = withFire(0);
  const raw = JSON.parse(encodeCampaign(state));
  raw.roster[0].essenceSteps = { attack: 3, speed: 2 };
  raw.erasers = 2;
  raw.coins = 10;
  const read = decodeCampaign(JSON.stringify(raw), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.strictEqual(read.ok && read.state.essence.Fire, legacyPourRefund(5));
  assert.strictEqual(read.ok && read.state.coins, 10 + 2 * 150);
  assert.strictEqual(read.ok && 'essenceSteps' in read.state.roster[0], false);
});

test('move board: bought moves survive a save', () => {
  const state = withFire(1000);
  const target = boardFor('cinderKnight').find((m) => !knownMoveIds(state.roster[0]).includes(m.moveId) && m.tier === 'early')!;
  const bought = buyMove(state, state.roster[0].rosterId, target.moveId);
  const read = decodeCampaign(encodeCampaign(bought), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, bought);
});
