// Packs (docs/packs.md): a copy each of three heroes, every one taken.

import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { rosterHeroes } from '../src/data/content';
import { HERO_ROLES, heroRoles } from '../src/data/heroRoles';
import { generateMap } from '../src/run/map';
import { MAX_COPIES } from '../src/run/mastery';
import { PACK_COPIES, packHeroIds, packSeatThemes, packThemeOf, themeFits } from '../src/run/packs';
import { createRosterEntry, createRunState, heldEntries, joinRun, rosterFull, type RunState } from '../src/run/state';

function party(ids: string[], seed = 1): RunState {
  let run: RunState = { ...createRunState(), encountersWon: 6, map: generateMap(seed, 1) };
  for (const id of ids) run = joinRun(run, createRosterEntry(id, id, heroes[id].moveIds));
  return run;
}

function seeded(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

test('packs: every hero a pack can deal carries a role, and every role holds enough for a pack', () => {
  for (const id of Object.keys(rosterHeroes)) assert.ok(heroRoles[id], `${id} has no role`);
  for (const id of Object.keys(heroRoles)) assert.ok(rosterHeroes[id], `${id} is not a hero`);
  for (const role of HERO_ROLES) assert.ok(Object.values(heroRoles).filter((r) => r === role).length >= PACK_COPIES * 3, `${role} is thin`);
});

test('packs: a seat holds a role pack and a type pack the roster fields, the same on every read', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const run = party(['valor', 'crimson'], seed);
    for (const row of [3, 7]) {
      const themes = packSeatThemes(run, row, rosterHeroes);
      assert.deepStrictEqual(themes.map((t) => t.kind).sort(), ['role', 'type']);
      const type = themes.find((t) => t.kind === 'type');
      assert.ok(type?.kind === 'type' && ['Iron', 'Fire'].includes(type.type), `seed ${seed}: ${JSON.stringify(type)}`);
      assert.deepStrictEqual(packSeatThemes(run, row, rosterHeroes), themes);
      const tiles = run.map!.rows[row].map((id) => packThemeOf(run, run.map!.nodes[id], rosterHeroes));
      assert.deepStrictEqual(tiles, themes);
    }
  }
});

test('packs: a pack deals three different heroes, all fitting it, none capped or departed', () => {
  const run = { ...party(['valor', 'crimson', 'aegis']), departedHeroIds: ['tinder'] };
  for (const theme of [{ kind: 'role', role: 'caster' }, { kind: 'type', type: 'Fire' }] as const) {
    for (let s = 1; s <= 20; s++) {
      const ids = packHeroIds(theme, run, rosterHeroes, seeded(s));
      assert.strictEqual(ids.length, PACK_COPIES);
      assert.strictEqual(new Set(ids).size, PACK_COPIES);
      assert.ok(ids.every((id) => themeFits(theme, rosterHeroes[id])), `${JSON.stringify(theme)}: ${ids}`);
      assert.ok(!ids.includes('tinder'));
    }
  }
  const capped = { ...run, roster: run.roster.map((r) => (r.heroId === 'crimson' ? { ...r, copies: MAX_COPIES } : r)) };
  for (let s = 1; s <= 20; s++) assert.ok(!packHeroIds({ kind: 'type', type: 'Fire' }, capped, rosterHeroes, seeded(s)).includes('crimson'));
});

test('packs: a pack leans toward heroes already held', () => {
  const run = party(['crimson', 'cinderKnight', 'drake']);
  let held = 0;
  for (let s = 1; s <= 200; s++) held += packHeroIds({ kind: 'type', type: 'Fire' }, run, rosterHeroes, seeded(s)).filter((id) => ['crimson', 'cinderKnight', 'drake'].includes(id)).length;
  assert.ok(held > 200, `${held} held copies in 600`);
});

test('packs: a full roster is dealt only heroes it holds, while the theme has one', () => {
  let run = party(['valor', 'rime', 'tidecaller', 'ursa', 'skyshear', 'motley', 'crimson', 'cinderKnight', 'aegis', 'tempest']);
  assert.ok(rosterFull(run));
  const held = new Set(heldEntries(run).map((r) => r.heroId));
  for (let s = 1; s <= 20; s++) assert.ok(packHeroIds({ kind: 'type', type: 'Fire' }, run, rosterHeroes, seeded(s)).every((id) => held.has(id)));
  run = { ...run };
  const none = packHeroIds({ kind: 'type', type: 'Shadow' }, run, rosterHeroes, seeded(3));
  assert.ok(none.length > 0 && none.every((id) => !held.has(id)), 'a theme with none of yours still deals, and those copies are Pages');
});
