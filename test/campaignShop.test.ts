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
import { LOOKS, looks } from '../src/data/looks';
import { entryStatModifiers } from '../src/run/entryStats';
import { buildContentIndex } from '../src/run/save';
import { campaignDungeon, createCampaign, drawStops, floorEncounter, KEEPER_PLACE, loseExpedition, STARTER_IDS, winFloor, palettesLeft, restock, SHOP_PARTY_SPOTS, SHOP_STOCK_SIZE, type CampaignState } from '../src/run/campaign';
import { BOX_PRICE, buyBox, buyPalette, REROLL_PRICE, REROLL_STEP, rerollPrice, rerollShop, shopOpen, wearLook } from '../src/run/campaignShop';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { joinHero } from '../src/run/campaign';
import { createCombatStateFromEncounters } from './campaignFixtures';

const content = { heroes, moves, progression: progressionTable };
const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
const read = (raw: string) => decodeCampaign(raw, index, new Set(Object.keys(dungeons)));
const base = { ...createCampaign(content, 'cinderKnight', 5), paint: 5000 };
const open = restock({ ...base, shopkeeper: true });
const modifiers = (state: CampaignState) => entryStatModifiers(state.roster[0], equipment, passives, {});

test('shop: closed until its keeper is saved, whatever is cleared, then a shelf of Palettes for heroes held', () => {
  assert.ok(!shopOpen({ ...base, cleared: { [base.order[0]]: 1, [base.order[1]]: 1 } }) && shopOpen(open));
  assert.strictEqual(open.shop.stock.length, SHOP_STOCK_SIZE);
  assert.ok(open.shop.stock.every((o) => o.heroId === 'cinderKnight' && looks[o.lookId]));
  assert.strictEqual(new Set(open.shop.stock.map((o) => o.lookId)).size, SHOP_STOCK_SIZE, 'no Palette twice');
});

test('shop: the keeper is cornered once on Chapter 3, on a floor every walk must pass, and stays saved after a loss', () => {
  for (const starterId of STARTER_IDS) {
    const start = createCampaign(content, starterId, 5);
    const ready = { ...start, tutorial: false, cleared: { [start.order[0]]: 1, [start.order[1]]: 1 }, party: [starterId] };
    for (let seed = 0; seed < 40; seed++) {
      const floorsOf = (state: CampaignState, place: number) => drawStops(state, campaignDungeon(state, state.order[place]), 1, rosterHeroes, seed).filter((stops) => stops.some((s) => s.keeper));
      const [held, ...more] = floorsOf(ready, KEEPER_PLACE);
      assert.ok(held?.length === 1 && more.length === 0, 'one floor, with no way round it');
      assert.strictEqual(held[0].kind, 'fight');
      assert.strictEqual(floorsOf(ready, KEEPER_PLACE - 1).length + floorsOf({ ...ready, shopkeeper: true }, KEEPER_PLACE).length, 0);
    }
  }
});

test('shop: winning the keeper\'s fight opens it for good, and the save keeps both', () => {
  const start = createCampaign(content, 'cinderKnight', 5);
  const dungeon = campaignDungeon(start, start.order[KEEPER_PLACE]);
  const stops = dungeon.floors.map((kind, i) => [i === 0 ? { kind: 'fight' as const, keeper: true } : { kind }]);
  const walking: CampaignState = { ...start, tutorial: false, cleared: { [start.order[0]]: 1, [start.order[1]]: 1 }, expedition: { dungeonId: dungeon.id, rank: 1, floor: 0, unsecuredPaint: 0, seed: 9, stops, taken: [] } };
  const again = read(encodeCampaign(walking));
  assert.ok(again.ok && !again.state.shopkeeper && again.state.expedition?.stops[0][0].keeper, 'a Shop not yet earned stays shut, its keeper still on the walk');
  const fight = floorEncounter(walking, content, dungeon, locations[dungeon.locationId], enemies);
  const combat = createCombatStateFromEncounters(fight, {});
  const won = winFloor(walking, content, dungeon, fight, combat, allCombatants).state;
  assert.ok(shopOpen(won));
  assert.ok(shopOpen(loseExpedition(won, dungeon).state));
});

test('shop: a file from before the keeper keeps a Shop it had open', () => {
  const { shopkeeper: _s, ...rest } = JSON.parse(encodeCampaign({ ...base, cleared: { [base.order[0]]: 1 } }));
  const old = read(JSON.stringify(rest));
  assert.ok(old.ok && shopOpen(old.state));
});

test('shop: a full camp\'s shelf keeps places for the party and shows no hero twice', () => {
  let state: CampaignState = open;
  for (const id of ['rime', 'crag', 'fang', 'valor', 'solace', 'kappa', 'ursa', 'zenith', 'rex', 'pixie'].filter((h) => heroes[h])) state = joinHero(state, content, id, 10, 3);
  const inParty = new Set(state.roster.filter((e) => state.party.includes(e.rosterId)).map((e) => e.heroId));
  for (let i = 0; i < 20; i++) {
    state = restock(state);
    const shown = state.shop.stock.map((o) => o.heroId);
    assert.strictEqual(new Set(shown).size, SHOP_STOCK_SIZE);
    assert.ok(shown.filter((h) => inParty.has(h)).length >= SHOP_PARTY_SPOTS);
  }
});

test('shop: a reroll costs more each time until the party comes home, and draws a new shelf', () => {
  assert.strictEqual(rerollPrice(open), REROLL_PRICE);
  const once = rerollShop(open);
  assert.strictEqual(once.paint, open.paint - REROLL_PRICE);
  assert.strictEqual(rerollPrice(once), REROLL_PRICE + REROLL_STEP);
  assert.notStrictEqual(once.shop.rotation, open.shop.rotation);
  assert.strictEqual(rerollPrice(restock(once)), REROLL_PRICE, 'coming home resets the price');
  const broke = { ...open, paint: 0 };
  assert.strictEqual(rerollShop(broke), broke, 'short of Paint rerolls nothing');
});

test('shop: an Essence Box is always for sale once it opens, and banks a random draw', () => {
  assert.strictEqual(buyBox(base).state, base, 'no box before the Shop opens');
  let state = open;
  const draws = new Set<string>();
  for (let i = 0; i < 6; i++) {
    const { state: next, essence } = buyBox(state);
    assert.strictEqual(next.paint, state.paint - BOX_PRICE);
    assert.ok(Object.keys(essence).length > 0);
    for (const [t, n] of Object.entries(essence)) assert.strictEqual(next.essence[t], (state.essence[t] ?? 0) + n);
    draws.add(JSON.stringify(essence));
    state = next;
  }
  assert.ok(draws.size > 1, 'boxes draw differently');
});

test('palettes: only bought off the shelf, and worn only when told to', () => {
  const offer = open.shop.stock[0];
  const price = looks[offer.lookId].price;
  assert.strictEqual(buyPalette({ ...open, paint: price - 1 }, offer).looks.cinderKnight, undefined, 'short of Paint buys nothing');
  const bought = buyPalette(open, offer);
  assert.strictEqual(bought.paint, open.paint - price);
  assert.deepStrictEqual(bought.looks, { cinderKnight: [offer.lookId] });
  assert.deepStrictEqual(bought.wearing, {});
  assert.strictEqual(bought.shop.stock.length, SHOP_STOCK_SIZE - 1, 'its gap stays until the next roll');
  assert.strictEqual(buyPalette(bought, offer), bought, 'a Palette owned is not bought twice');
  const missing = LOOKS.find((l) => !open.shop.stock.some((o) => o.lookId === l.id))!;
  assert.strictEqual(buyPalette(open, { heroId: 'cinderKnight', lookId: missing.id }), open, 'one off the shelf is not for sale');
  assert.strictEqual(wearLook(bought, 'cinderKnight', missing.id), bought, 'one not owned is not worn');
  const worn = wearLook(bought, 'cinderKnight', offer.lookId);
  assert.strictEqual(worn.wearing.cinderKnight, offer.lookId);
  assert.ok(!('cinderKnight' in wearLook(worn, 'cinderKnight', null).wearing));
});

test('palettes: each makes the hero stronger by its own stat, with no limit, worn or not', () => {
  const stats = ['hp', 'attack', 'defense', 'intelligence', 'wisdom', 'speed', 'manaPool'] as const;
  const before = modifiers(open);
  let state: CampaignState = open;
  while (palettesLeft(state).length > 0) {
    if (state.shop.stock.length === 0) state = restock(state);
    const offer = state.shop.stock[0];
    const had = modifiers(state);
    state = buyPalette(state, offer);
    for (const stat of stats) assert.strictEqual((modifiers(state)[stat] ?? 0) - (had[stat] ?? 0), looks[offer.lookId].grants[stat] ?? 0, `${offer.lookId} ${stat}`);
  }
  assert.deepStrictEqual(state.wearing, {});
  const all = modifiers(state);
  const total = stats.map((stat) => (all[stat] ?? 0) - (before[stat] ?? 0));
  assert.deepStrictEqual(total, [30, 10, 10, 10, 10, 5, 10]);
  const again = read(encodeCampaign(state));
  assert.ok(again.ok, again.ok ? '' : again.reason);
  if (again.ok) assert.deepStrictEqual(modifiers(again.state), all, 'kept by the save, and never counted twice');
});

test('palettes: Attack and Intelligence are only ever raised together, so none is wasted on a hero', () => {
  for (const l of LOOKS) {
    assert.ok(Object.keys(l.grants).length > 0, l.id);
    assert.strictEqual(l.grants.attack, l.grants.intelligence, l.id);
  }
});

test('palettes: every one bought empties the shelf for good', () => {
  const all = { ...open, looks: { cinderKnight: LOOKS.map((l) => l.id) } };
  assert.strictEqual(palettesLeft(all).length, 0);
  assert.deepStrictEqual(restock(all).shop.stock, []);
  assert.strictEqual(rerollShop(all), all);
});

test('palettes: a save from the coin days turns coins and drops into Paint, keeps its looks and gets a new shelf', () => {
  const { paint: _p, ...rest } = JSON.parse(encodeCampaign(open));
  const old = { ...rest, coins: 120, paint: 30, looks: { cinderKnight: ['gilded'] }, wearing: { cinderKnight: 'gilded' }, shop: { ...rest.shop, stock: ['heartLocket'] } };
  const legacy = read(JSON.stringify(old));
  assert.ok(legacy.ok, legacy.ok ? '' : legacy.reason);
  if (!legacy.ok) return;
  assert.strictEqual(legacy.state.paint, 120 + 30 * 5);
  assert.strictEqual(legacy.state.wearing.cinderKnight, 'gilded');
  assert.strictEqual(legacy.state.roster[0].paletteStatGrants?.hp, looks.gilded.grants.hp);
  assert.strictEqual(legacy.state.shop.stock.length, SHOP_STOCK_SIZE);
});
