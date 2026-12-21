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
import { buildContentIndex } from '../src/run/save';
import { createCampaign, ERASER_DUNGEON_INDEX, ERASER_PRICE, ERASER_RANK, restock, SHOP_STOCK_SIZE } from '../src/run/campaign';
import { BOX_PRICE, buyBox, buyCandy, buyEraser, CANDY_PRICE, buyItem, buyPalette, ITEM_PRICE, PALETTE_PRICE, REROLL_PRICE, REROLL_STEP, rerollPrice, rerollShop, shopItems, shopOpen, shopStock, wearLook } from '../src/run/campaignShop';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';

const content = { heroes, moves, progression: progressionTable };

test('shop: closed until a dungeon is cleared, then a shelf of that dungeon\'s items for coins', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  assert.ok(!shopOpen(base));
  const cleared = restock({ ...base, cleared: { [base.order[0]]: 1 } });
  const stock = shopStock(cleared);
  assert.ok(shopOpen(cleared) && stock.length > 0 && stock.length <= SHOP_STOCK_SIZE);
  assert.ok(stock.every((id) => shopItems(cleared).includes(id)));
  const bought = buyItem(cleared, stock[0]);
  assert.strictEqual(bought.coins, 1000 - ITEM_PRICE);
  assert.deepStrictEqual(bought.items, [stock[0]]);
  assert.ok(!shopStock(bought).includes(stock[0]), 'a bought item leaves the shelf');
  assert.strictEqual(shopStock(bought).length, stock.length - 1, 'its gap stays until the next roll');
  assert.strictEqual(buyItem({ ...cleared, coins: ITEM_PRICE - 1 }, stock[0]).items.length, 0, 'short of coins buys nothing');
});

test('shop: a reroll costs more each time until the party comes home, and draws a new shelf', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  const open = restock({ ...base, cleared: { [base.order[0]]: 2, [base.order[1]]: 2 } });
  assert.strictEqual(rerollPrice(open), REROLL_PRICE);
  const once = rerollShop(open);
  assert.strictEqual(once.coins, 1000 - REROLL_PRICE);
  assert.strictEqual(rerollPrice(once), REROLL_PRICE + REROLL_STEP);
  assert.notStrictEqual(once.shop.rotation, open.shop.rotation);
  assert.strictEqual(rerollPrice(restock(once)), REROLL_PRICE, 'coming home resets the price');
  const broke = { ...open, coins: 0 };
  assert.strictEqual(rerollShop(broke), broke, 'short of coins rerolls nothing');
});

test('shop: an Essence Box is always for sale once it opens, and banks a random draw', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  assert.strictEqual(buyBox(base).state, base, 'no box before the Shop opens');
  let state = restock({ ...base, cleared: { [base.order[0]]: 1 } });
  const draws = new Set<string>();
  for (let i = 0; i < 6; i++) {
    const { state: next, essence } = buyBox(state);
    assert.strictEqual(next.coins, state.coins - BOX_PRICE);
    assert.ok(Object.keys(essence).length > 0);
    for (const [t, n] of Object.entries(essence)) assert.strictEqual(next.essence[t], (state.essence[t] ?? 0) + n);
    draws.add(JSON.stringify(essence));
    state = next;
  }
  assert.ok(draws.size > 1, 'boxes draw differently');
});

test('shop: erasers are sold once they turn up', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  assert.strictEqual(buyEraser(base), base);
  const open = { ...base, cleared: { [base.order[ERASER_DUNGEON_INDEX]]: ERASER_RANK } };
  const bought = buyEraser(open);
  assert.strictEqual(bought.erasers, 1);
  assert.strictEqual(bought.coins, 1000 - ERASER_PRICE);
});

test('shop: Exp. Candy is on the counter once the Shop opens', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  assert.strictEqual(buyCandy(base), base, 'no candy before the Shop opens');
  const open = { ...base, cleared: { [base.order[0]]: 1 } };
  const bought = buyCandy(open);
  assert.strictEqual(bought.candy, open.candy + 1);
  assert.strictEqual(bought.coins, 1000 - CANDY_PRICE);
  assert.strictEqual(buyCandy({ ...open, coins: CANDY_PRICE - 1 }).candy, open.candy, 'short of coins buys nothing');
});

test('palettes: bought with Paint Drops for a held hero and worn at once, swapped free, and kept by the save', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000, paint: 100 };
  assert.strictEqual(buyPalette({ ...base, paint: PALETTE_PRICE - 1 }, 'cinderKnight', 'gilded').looks.cinderKnight, undefined, 'coins never buy one');
  const bought = buyPalette(base, 'cinderKnight', 'gilded');
  assert.strictEqual(bought.paint, 100 - PALETTE_PRICE);
  assert.strictEqual(bought.coins, 1000);
  assert.deepStrictEqual(bought.looks, { cinderKnight: ['gilded'] });
  assert.strictEqual(bought.wearing.cinderKnight, 'gilded');
  assert.strictEqual(buyPalette(bought, 'cinderKnight', 'gilded'), bought, 'a look owned is not bought twice');
  assert.strictEqual(buyPalette(bought, 'kappa', 'gilded'), bought, 'a hero not held gets no look');
  assert.strictEqual(wearLook(bought, 'cinderKnight', 'obsidian'), bought, 'a look not owned is not worn');
  const plain = wearLook(bought, 'cinderKnight', null);
  assert.ok(!('cinderKnight' in plain.wearing));
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });
  const read = decodeCampaign(encodeCampaign(bought), index, new Set(Object.keys(dungeons)));
  assert.ok(read.ok && read.state.wearing.cinderKnight === 'gilded' && read.state.looks.cinderKnight[0] === 'gilded');
  const { looks: _l, wearing: _w, ...old } = bought;
  const legacy = decodeCampaign(JSON.stringify(old), index, new Set(Object.keys(dungeons)));
  assert.ok(legacy.ok && Object.keys(legacy.state.looks).length === 0, 'a save from before looks reads as none');
});
