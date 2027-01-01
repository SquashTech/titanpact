import assert from 'node:assert';
import { readdirSync } from 'node:fs';
import { createCampaign, awardXp, joinHero, type CampaignState } from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { buildContentIndex } from '../src/run/save';
import { BENCH_LESSON, benchBuilt, canMake, CRAFT_STEPS, EMPTY_HOARD, findTreasure, makeTreasure, materialsWon, nextCost, spareMaterials, sparePaint, tradeSpares, treasureBonus } from '../src/run/treasures';
import { CRAFTED_TREASURES, FOUND_TREASURES, GOLD_LEAF_ID, MATERIALS } from '../src/data/treasures';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { DUNGEON_ORDER, dungeons } from '../src/data/dungeons';
import { equipment } from '../src/data/equipment';
import { CHAMPION_IDS } from '../src/data/enemies';
import { locations } from '../src/data/locations';
import { moves } from '../src/data/moves';
import { passives } from '../src/data/passives';
import { relics } from '../src/data/relics';
import { TYPES } from '../src/data/typechart';
import { entryStatModifiers } from '../src/run/entryStats';
import type { RosterEntry } from '../src/run/state';
import { test } from './harness';

const attackOf = (entry: RosterEntry) => entryStatModifiers(entry, equipment, passives, {}).attack ?? 0;
const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const index = () => buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
const rich = (state: CampaignState): CampaignState => ({ ...state, hoard: { ...state.hoard, materials: Object.fromEntries([...MATERIALS.map((m) => m.id), GOLD_LEAF_ID].map((id) => [id, 99])) } });

test('treasures: every chapter but the first and the last has one material, in exactly two Treasures, and everything is drawn', () => {
  assert.deepStrictEqual(MATERIALS.map((m) => m.dungeonId).sort(), DUNGEON_ORDER.filter((id) => !dungeons[id].opening && !dungeons[id].finale).sort());
  for (const m of MATERIALS) {
    assert.strictEqual(CRAFTED_TREASURES.filter((t) => t.lead === m.id).length, 1, m.id);
    assert.strictEqual(CRAFTED_TREASURES.filter((t) => t.second === m.id).length, 1, m.id);
  }
  const drawn = (folder: string) => new Set(readdirSync(`art/campaign/icons/${folder}`).map((f) => f.replace('.svg', '')));
  for (const id of [...MATERIALS.map((m) => m.id), GOLD_LEAF_ID]) assert.ok(drawn('mat').has(id), id);
  for (const t of [...CRAFTED_TREASURES, ...FOUND_TREASURES]) assert.ok(drawn('treasure').has(t.id), t.id);
});

test('treasures: a step made is paid for and raises every hero, one who joins later too', () => {
  let state = rich(createCampaign(content, 'cinderKnight', 5));
  const before = attackOf(state.roster[0]);
  const whetstone = CRAFTED_TREASURES.find((t) => t.id === 'whetstone')!;
  const cost = nextCost(state.hoard, whetstone)!;
  state = makeTreasure(state, rosterHeroes, 'whetstone');
  assert.strictEqual(state.hoard.materials.forgeIron, 99 - cost.forgeIron);
  for (let i = 0; i < CRAFT_STEPS + 2; i++) state = makeTreasure(state, rosterHeroes, 'whetstone');
  assert.ok(!canMake(state.hoard, whetstone) && nextCost(state.hoard, whetstone) === null);
  assert.strictEqual(attackOf(state.roster[0]) - before, 15);
  state = joinHero(state, content, 'tidecaller', 9, 3);
  assert.strictEqual(state.roster[1].treasureStatGrants?.attack, 15);
  assert.strictEqual(makeTreasure({ ...state, hoard: EMPTY_HOARD }, rosterHeroes, 'whetstone').hoard, EMPTY_HOARD);
});

test('treasures: a found one is for heroes of its element, once, and a save works all of it out again', () => {
  let state = joinHero(createCampaign(content, 'cinderKnight', 5), content, 'tidecaller', 9, 3);
  state = findTreasure(findTreasure(state, rosterHeroes, 'dragonEmber'), rosterHeroes, 'dragonEmber');
  assert.deepStrictEqual(state.hoard.found, ['dragonEmber']);
  state = makeTreasure(rich(state), rosterHeroes, 'morningChime');
  assert.strictEqual(state.roster[0].treasureStatGrants?.attack, 10);
  assert.strictEqual(state.roster[1].treasureStatGrants?.attack, undefined);
  assert.strictEqual(state.roster[1].bonusStatusGrants.Grace, 5);
  const read = decodeCampaign(encodeCampaign(state), index(), new Set(DUNGEON_ORDER));
  assert.ok(read.ok, read.ok ? '' : JSON.stringify(read));
  assert.ok(read.ok && read.state.roster[0].treasureStatGrants?.attack === 10 && read.state.roster[1].bonusStatusGrants.Grace === 5);
  assert.deepStrictEqual(read.ok && read.state.hoard, state.hoard);
  const { hoard: _, ...old } = state;
  const before = decodeCampaign(JSON.stringify(old), index(), new Set(DUNGEON_ORDER));
  assert.ok(before.ok && before.state.hoard.found.length === 0 && !before.state.roster[1].bonusStatusGrants.Grace);
});

test('treasures: the Feather Quill pays more XP', () => {
  const plain = createCampaign(content, 'cinderKnight', 5);
  const quill = makeTreasure(rich(plain), rosterHeroes, 'featherQuill');
  const xp = (s: CampaignState) => awardXp(s, content, [5, 5], false, 1).report[0].xp;
  assert.strictEqual(xp(quill), Math.round(xp(plain) * 1.05));
});

test('treasures: a nest and a hard fight always leave the material of the place, a Guardian falling for the first time Gold Leaf', () => {
  const never = () => 0.999;
  assert.deepStrictEqual(materialsWon(EMPTY_HOARD, 'stormCoast', { kind: 'plain' }, never).won, {});
  assert.deepStrictEqual(materialsWon(EMPTY_HOARD, 'stormCoast', { kind: 'nest' }, never).won, { seaGlass: 1 });
  assert.deepStrictEqual(materialsWon(EMPTY_HOARD, 'stormCoast', { kind: 'boss', first: true }, never).won, { seaGlass: 2, goldLeaf: 1 });
  assert.deepStrictEqual(materialsWon(EMPTY_HOARD, 'wildsEdge', { kind: 'boss', first: true }, never).won, {});
  let hoard = EMPTY_HOARD;
  for (let i = 0; i < 9; i++) hoard = materialsWon(hoard, 'stormCoast', { kind: 'hard' }, never).hoard;
  assert.strictEqual(hoard.missed, 9);
  assert.strictEqual(materialsWon(hoard, 'stormCoast', { kind: 'hard' }, never).won.goldLeaf, 1, 'never more than ten hard fights without one');
});

test('treasures: only what nothing is left to make from is traded', () => {
  let state = rich(createCampaign(content, 'cinderKnight', 5));
  const kept = 99 - spareMaterials(state.hoard).amber;
  const owed = sparePaint(state.hoard);
  state = tradeSpares(state);
  assert.strictEqual(state.paint, owed);
  assert.strictEqual(state.hoard.materials.amber, kept);
  for (const t of CRAFTED_TREASURES) for (let i = 0; i < CRAFT_STEPS; i++) state = makeTreasure(state, rosterHeroes, t.id);
  assert.ok(CRAFTED_TREASURES.every((t) => nextCost(state.hoard, t) === null), 'what was kept makes all of them');
  assert.ok(Object.values(state.hoard.materials).every((n) => n === 0));
  assert.ok(treasureBonus(state.hoard).healPower > 0);
});

test('treasures: the workbench waits for something to make and for the visitor to be seen to, then stays', () => {
  const base = createCampaign(content, 'sprig', 5);
  const [treasure] = CRAFTED_TREASURES;
  const holding = (n: number): CampaignState => ({ ...base, hoard: { ...EMPTY_HOARD, materials: { [treasure.lead]: n } } });
  assert.ok(!benchBuilt(holding(1)));
  assert.ok(benchBuilt(holding(4)));
  assert.ok(!benchBuilt({ ...holding(4), camp: { ...base.camp, homecoming: true } }));
  assert.ok(benchBuilt(makeTreasure(holding(4), rosterHeroes, treasure.id)));
  assert.ok(benchBuilt({ ...base, lessons: [BENCH_LESSON] }));
});
