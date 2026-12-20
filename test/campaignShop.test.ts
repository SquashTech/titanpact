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
import { createCampaign, ERASER_DUNGEON_INDEX, ERASER_PRICE, ERASER_RANK } from '../src/run/campaign';
import { buyEraser, buyItem, buyLook, ITEM_PRICE, LOOK_PRICE, shopItems, shopOpen, wearLook } from '../src/run/campaignShop';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';

const content = { heroes, moves, progression: progressionTable };

test('shop: closed until a dungeon is cleared, then it sells that dungeon\'s items for coins', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  assert.ok(!shopOpen(base));
  const cleared = { ...base, cleared: { [base.order[0]]: 1 } };
  const stock = shopItems(cleared);
  assert.ok(shopOpen(cleared) && stock.length > 0);
  const bought = buyItem(cleared, stock[0]);
  assert.strictEqual(bought.coins, 1000 - ITEM_PRICE);
  assert.deepStrictEqual(bought.items, [stock[0]]);
  assert.ok(!shopItems(bought).includes(stock[0]), 'an owned item leaves the shelf');
  assert.strictEqual(buyItem({ ...cleared, coins: ITEM_PRICE - 1 }, stock[0]).items.length, 0, 'short of coins buys nothing');
});

test('shop: erasers are sold once they turn up', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  assert.strictEqual(buyEraser(base), base);
  const open = { ...base, cleared: { [base.order[ERASER_DUNGEON_INDEX]]: ERASER_RANK } };
  const bought = buyEraser(open);
  assert.strictEqual(bought.erasers, 1);
  assert.strictEqual(bought.coins, 1000 - ERASER_PRICE);
});

test('looks: bought for a held hero and worn at once, swapped free, and kept by the save', () => {
  const base = { ...createCampaign(content, 'cinderKnight', 5), coins: 1000 };
  const bought = buyLook(base, 'cinderKnight', 'gilded');
  assert.strictEqual(bought.coins, 1000 - LOOK_PRICE);
  assert.deepStrictEqual(bought.looks, { cinderKnight: ['gilded'] });
  assert.strictEqual(bought.wearing.cinderKnight, 'gilded');
  assert.strictEqual(buyLook(bought, 'cinderKnight', 'gilded'), bought, 'a look owned is not bought twice');
  assert.strictEqual(buyLook(bought, 'kappa', 'gilded'), bought, 'a hero not held gets no look');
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
