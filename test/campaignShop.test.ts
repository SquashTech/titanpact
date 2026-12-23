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
import { LOOKS, looks, PALETTE_BUFFS } from '../src/data/looks';
import { entryStatModifiers } from '../src/run/entryStats';
import { buildContentIndex } from '../src/run/save';
import { createCampaign, palettesLeft, restock, SHOP_PARTY_SPOTS, SHOP_STOCK_SIZE, type CampaignState } from '../src/run/campaign';
import { BOX_PRICE, buyBox, buyPalette, nextPaletteBuff, REROLL_PRICE, REROLL_STEP, rerollPrice, rerollShop, shopOpen, wearLook } from '../src/run/campaignShop';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { joinHero } from '../src/run/campaign';

const content = { heroes, moves, progression: progressionTable };
const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
const read = (raw: string) => decodeCampaign(raw, index, new Set(Object.keys(dungeons)));
const base = { ...createCampaign(content, 'cinderKnight', 5), paint: 5000 };
const open = restock({ ...base, cleared: { [base.order[0]]: 1 } });
const modifiers = (state: CampaignState) => entryStatModifiers(state.roster[0], equipment, passives, {});

test('shop: closed until a dungeon is cleared, then a shelf of Palettes for heroes held', () => {
  assert.ok(!shopOpen(base) && shopOpen(open));
  assert.strictEqual(open.shop.stock.length, SHOP_STOCK_SIZE);
  assert.ok(open.shop.stock.every((o) => o.heroId === 'cinderKnight' && looks[o.lookId]));
  assert.strictEqual(new Set(open.shop.stock.map((o) => o.lookId)).size, SHOP_STOCK_SIZE, 'no Palette twice');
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

test('palettes: the first three each make the hero stronger, by order and never by colour, worn or not', () => {
  const before = modifiers(open);
  let state: CampaignState = open;
  for (const [i, buff] of PALETTE_BUFFS.entries()) {
    assert.deepStrictEqual(nextPaletteBuff(state, 'cinderKnight'), buff);
    const had = modifiers(state)[buff.stat] ?? 0;
    state = buyPalette(state, state.shop.stock[0]);
    assert.strictEqual((modifiers(state)[buff.stat] ?? 0) - had, buff.amount, `Palette ${i + 1}`);
  }
  assert.strictEqual(nextPaletteBuff(state, 'cinderKnight'), null);
  const three = modifiers(state);
  assert.deepStrictEqual(modifiers(buyPalette(state, state.shop.stock[0])), three, 'a fourth is for looks');
  const again = read(encodeCampaign(state));
  assert.ok(again.ok, again.ok ? '' : again.reason);
  if (again.ok) {
    assert.deepStrictEqual(modifiers(again.state), three, 'kept by the save, and never counted twice');
    assert.deepStrictEqual(again.state.shop, state.shop);
  }
  assert.notDeepStrictEqual(before, three);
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
  assert.strictEqual(legacy.state.roster[0].paletteStatGrants?.hp, PALETTE_BUFFS[0].amount);
  assert.strictEqual(legacy.state.shop.stock.length, SHOP_STOCK_SIZE);
});
