// The Shop (docs/pages.md §2–3).

import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { equipment } from '../src/data/equipment';
import { MAX_COPIES } from '../src/run/copies';
import {
  COPY_PRICE,
  ITEM_PRICE,
  PACK_PRICE,
  SHOP_COPY_SLOTS,
  markBought,
  openShop,
  rerollPrice,
  rerollShop,
  warePrice,
  wareTheme,
} from '../src/run/shop';
import { PACK_COPIES, packHeroIds } from '../src/run/packs';
import { createRosterEntry, createRunState, heldEntries, joinRun, rosterFull, type RunState } from '../src/run/state';

function party(ids: string[]): RunState {
  let run = { ...createRunState(), encountersWon: 6, pages: 10 };
  for (const id of ids) run = joinRun(run, createRosterEntry(id, id, heroes[id].moveIds));
  return run;
}

function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

test('shop: three copies, an item and a pack, the copies three distinct heroes', () => {
  const run = party(['valor', 'crimson']);
  for (let seed = 1; seed <= 30; seed++) {
    const { wares, rerolls } = openShop(run, heroes, seeded(seed));
    assert.strictEqual(rerolls, 0);
    const copies = wares.filter((w) => w?.kind === 'copy').map((w) => (w as { heroId: string }).heroId);
    assert.strictEqual(copies.length, SHOP_COPY_SLOTS);
    assert.strictEqual(new Set(copies).size, copies.length, `seed ${seed}: a hero twice`);
    assert.strictEqual(wares.filter((w) => w?.kind === 'item').length, 1);
    assert.strictEqual(wares.filter((w) => w?.kind === 'typePack' || w?.kind === 'bookmark').length, 1);
  }
});

test('shop: a copy is a held hero below the cap or a new hero of a fielded type, never a capped one', () => {
  let run = party(['valor', 'crimson']);
  run = { ...run, roster: run.roster.map((r) => (r.heroId === 'valor' ? { ...r, copies: MAX_COPIES } : r)) };
  const fielded = new Set([...heroes.valor.types, ...heroes.crimson.types]);
  let heldSeen = false;
  for (let seed = 1; seed <= 60; seed++) {
    for (const ware of openShop(run, heroes, seeded(seed)).wares) {
      if (ware?.kind !== 'copy') continue;
      assert.notStrictEqual(ware.heroId, 'valor', 'a capped hero is never sold');
      if (ware.heroId === 'crimson') heldSeen = true;
      else assert.ok(heroes[ware.heroId].types.some((t) => fielded.has(t)), `${ware.heroId} shares no type`);
    }
  }
  assert.ok(heldSeen, 'the held hero turns up');
});

test('shop: prices — a copy, a pack, an item by rarity, and a reroll that climbs', () => {
  assert.strictEqual(warePrice({ kind: 'copy', heroId: 'valor' }), COPY_PRICE);
  assert.strictEqual(warePrice({ kind: 'bookmark' }), PACK_PRICE);
  const item = Object.values(equipment).find((e) => e.rarity === 'epic')!;
  assert.strictEqual(warePrice({ kind: 'item', itemId: item.id }), ITEM_PRICE.epic);
  assert.deepStrictEqual([0, 1, 2, 3].map(rerollPrice), [1, 2, 3, 4]);
});

test('shop: a bought slot stays empty until the reroll, which counts', () => {
  const run = party(['valor']);
  const stock = markBought(openShop(run, heroes, seeded(3)), 0);
  assert.strictEqual(stock.wares[0], null);
  const rolled = rerollShop(stock, run, heroes, seeded(4));
  assert.strictEqual(rolled.rerolls, 1);
  assert.ok(rolled.wares.every((w) => w !== null));
});

test('shop: a type pack deals three of its type, a Roster Pack only heroes held', () => {
  const run = party(['valor', 'crimson', 'aegis', 'zenith']);
  const fire = packHeroIds(wareTheme({ kind: 'typePack', type: 'Fire' }), run, heroes, seeded(5));
  assert.strictEqual(fire.length, PACK_COPIES);
  assert.ok(fire.every((id) => heroes[id].types.includes('Fire')));
  const held = new Set(heldEntries(run).map((r) => r.heroId));
  const roster = packHeroIds(wareTheme({ kind: 'bookmark' }), run, heroes, seeded(6));
  assert.strictEqual(roster.length, PACK_COPIES);
  assert.ok(roster.every((id) => held.has(id)));
});

test('shop: a full roster is offered copies only of heroes it holds', () => {
  const run = party(['valor', 'rime', 'tidecaller', 'ursa', 'skyshear', 'motley', 'crimson', 'cinderKnight', 'aegis', 'tempest']);
  assert.ok(rosterFull(run));
  const held = new Set(heldEntries(run).map((r) => r.heroId));
  for (let s = 1; s <= 20; s++) {
    for (const ware of openShop(run, heroes, seeded(s)).wares) if (ware?.kind === 'copy') assert.ok(held.has(ware.heroId), ware.heroId);
  }
});
