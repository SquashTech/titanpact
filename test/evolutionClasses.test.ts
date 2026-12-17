// Evolution Classes (docs/evolution-classes.md): a path is a Class, and a Class always pays one kind of
// move. Two of a hero's three paths graft a type; none pays a passive, and only an off-stat one a stat raise.

import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { spawnSlate } from '../src/data/titanspawn';
import { atEvolution, chooseEvolutionPath, levelMovePool, type EvolutionPath } from '../src/run/progression';
import { CLASS_MOVE_KIND, EVOLUTION_CLASS_IDS, evolutionMoveFor } from '../src/run/evolutionClasses';
import { addRosterEntry, createRosterEntry, createRunState, type RunState } from '../src/run/state';
import { equipment } from '../src/data/equipment';
import { passives } from '../src/data/passives';
import { entryPassiveCounts, entryStatModifiers } from '../src/run/entryStats';
import { OFF_STAT_GAP } from '../src/data/progression';

function pathsOf(heroId: string): EvolutionPath[] {
  return (progressionTable.evolutions[heroId] ?? []).flatMap((node) => node.paths);
}

const heroIds = Object.keys(heroes);

function seed(id: string): RunState {
  return addRosterEntry(createRunState(), atEvolution(createRosterEntry(id, id, heroes[id].moveIds)));
}

test('evolution classes: every hero has one Evolution node of three paths, three different Classes', () => {
  for (const heroId of heroIds) {
    const paths = pathsOf(heroId);
    assert.strictEqual(paths.length, 3, heroId);
    assert.strictEqual(new Set(paths.map((p) => p.evolutionClass)).size, 3, `${heroId}'s paths share a Class`);
    for (const path of paths) assert.ok(EVOLUTION_CLASS_IDS.includes(path.evolutionClass), `${path.id} has no known Class`);
  }
});

test('evolution classes: a path pays one move, of its Class\'s kind, in the type it lands on', () => {
  for (const heroId of heroIds) {
    const hero = heroes[heroId];
    const paths = pathsOf(heroId);
    for (const path of paths) {
      assert.strictEqual(path.unlocksMoveIds.length, 1, `${path.id} grants ${path.unlocksMoveIds.length} moves, not one`);
      const move = moves[path.unlocksMoveIds[0]];
      assert.ok(move, `${path.id} grants an unknown move`);
      assert.ok(CLASS_MOVE_KIND[path.evolutionClass](move), `${path.id}: ${move.id} is not a ${path.evolutionClass} move`);
      const types = path.typeGraft ? [path.typeGraft] : hero.types;
      assert.ok(types.includes(move.type), `${path.id}: ${move.id} is ${move.type}, not ${types.join('/')}`);
      assert.ok(!hero.moveIds.includes(move.id), `${path.id} grants a move the hero starts with`);
    }
    assert.strictEqual(new Set(paths.map((p) => p.unlocksMoveIds[0])).size, 3, `${heroId}'s paths share a move`);
    const grafts = paths.filter((path) => path.typeGraft).map((path) => path.typeGraft);
    // The wheel folded some grafts onto the hero's own element or onto each other; two-form Evolutions (docs/campaign.md §9) replace the paths.
    assert.ok(grafts.length <= 2, `${heroId} has ${grafts.length} type paths`);
    assert.ok(grafts.every((t) => !hero.types.includes(t!)), `${heroId} grafts a type it already holds`);
    for (const graft of grafts) assert.ok(!hero.types.includes(graft!), `${heroId} grafts its own ${graft}`);
  }
});

test('evolution classes: a move ranks already taught gives way to the next of its kind', () => {
  for (const heroId of heroIds) {
    const hero = heroes[heroId];
    for (const path of pathsOf(heroId)) {
      const pinned = path.unlocksMoveIds[0];
      assert.strictEqual(evolutionMoveFor(path, hero, []), pinned);
      const fallback = evolutionMoveFor(path, hero, [pinned]);
      if (fallback === null) continue;
      assert.notStrictEqual(fallback, pinned);
      assert.ok(CLASS_MOVE_KIND[path.evolutionClass](moves[fallback]), `${path.id}: the fallback ${fallback} is off its Class`);
    }
  }
});

test('evolution classes: a Class move on the weaker hand raises that hand, and only then', () => {
  for (const heroId of heroIds) {
    const { attack, intelligence } = heroes[heroId].baseStats;
    for (const path of pathsOf(heroId)) {
      const move = moves[path.unlocksMoveIds[0]];
      const swing = move.category === 'physical' ? attack : intelligence;
      const other = move.category === 'physical' ? intelligence : attack;
      const offStat = move.kind === 'damage' && swing + OFF_STAT_GAP <= other;
      assert.strictEqual(path.matchesOffense === true, offStat, `${path.id}: matchesOffense should be ${offStat}`);
    }
  }
  const grizzly = pathsOf('ursa').find((p) => p.matchesOffense)!;
  const run = chooseEvolutionPath(seed('ursa'), progressionTable, heroes, 'ursa', grizzly.id);
  const entry = run.roster[0];
  const intMod = (e: typeof entry) => entryStatModifiers(e, equipment, passives, entryPassiveCounts(e, equipment)).intelligence ?? 0;
  const raise = intMod(entry) - intMod({ ...entry, chosenPathIds: [] });
  const own = (stat: 'attack' | 'intelligence') => heroes.ursa.baseStats[stat] + (entry.growthStatGrants[stat] ?? 0);
  assert.strictEqual(own('intelligence') + raise, own('attack'), 'Intelligence rises to Attack');
  const other = pathsOf('ursa').find((p) => !p.matchesOffense)!;
  const plain = chooseEvolutionPath(seed('ursa'), progressionTable, heroes, 'ursa', other.id).roster[0];
  assert.strictEqual(intMod(plain), intMod({ ...plain, chosenPathIds: [] }), 'an on-stat path raises nothing');
});

test('evolution classes: choosing a path teaches its Class move and nothing else', () => {
  let run = seed('pincer');
  const path = pathsOf('pincer')[1];
  const before = run.roster[0];
  run = chooseEvolutionPath(run, progressionTable, heroes, 'pincer', path.id);
  const after = run.roster[0];
  assert.ok(after.unlockedMoveIds.includes(path.unlocksMoveIds[0]), 'below the cap, the move lands');
  assert.deepStrictEqual(after.evolutionPassiveGrants, before.evolutionPassiveGrants, 'no passive');
  assert.deepStrictEqual(after.evolutionStatGrants, before.evolutionStatGrants, 'no stat line');
  assert.strictEqual(after.evolutionTypeGraft, path.typeGraft);
});

test('evolution classes: a graft opens its type\'s line, a hit and a tool at Mid and at Late, on the column the hero swings with', () => {
  for (const heroId of heroIds) {
    const hero = heroes[heroId];
    const own = new Set([...hero.moveIds, ...(progressionTable.moveTiers[heroId] ?? [])]);
    for (const path of pathsOf(heroId)) {
      if (!path.typeGraft) {
        assert.ok(!path.learnableMoveIds?.length, `${path.id} keeps the typing and still opens a line`);
        continue;
      }
      const physical = hero.baseStats.attack >= hero.baseStats.intelligence;
      const open = spawnSlate(path.typeGraft).filter(
        (id) => !own.has(id) && !path.unlocksMoveIds.includes(id) && (moves[id].kind !== 'damage' || moves[id].category === (physical ? 'physical' : 'magical'))
      );
      const line = [...(path.learnableMoveIds ?? [])];
      assert.ok(line.length > 0, `${path.id} opens an empty line`);
      for (const id of line) assert.ok(open.includes(id), `${path.id}: ${id} is not on the open slate`);
      for (const tier of ['mid', 'late'] as const) {
        const inTier = open.filter((id) => moves[id].tier === tier);
        assert.strictEqual(line.filter((id) => moves[id].tier === tier).length, Math.min(2, inTier.length), `${path.id}: two ${tier} moves where the slate has them`);
      }
    }
  }
});

test('evolution classes: a grafted Cinder is offered its new type\'s line on the level-up roll', () => {
  const path = pathsOf('cinderKnight').find((p) => p.typeGraft === 'Arcane')!;
  let run = seed('cinderKnight');
  run = chooseEvolutionPath(run, progressionTable, heroes, 'cinderKnight', path.id);
  const entry = { ...run.roster[0], xp: 30 ** 3 };
  const pool = levelMovePool(progressionTable, moves, heroes.cinderKnight, entry);
  assert.ok(pool.some((id) => moves[id].type === 'Arcane'), 'the Storm line joins the pool');
  assert.ok(!pool.includes(path.unlocksMoveIds[0]), 'the granted move is not offered again');
});
