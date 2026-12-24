// One node, one encounter (src/run/encounters.ts): the draw is seeded off the map so the tile's
// preview and the tap's fight agree, and the fork's two options never show the same typing
// (docs/titanspawn-overhaul.md §4, phase 3).

import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { enemies } from '../src/data/enemies';
import { allCombatants } from '../src/data/content';
import { progressionTable } from '../src/data/progression';
import { titanspawn } from '../src/data/titanspawn';
import { doodles } from '../src/data/doodles';
import { encountersBeforeRow, generateMap } from '../src/run/map';
import { levelOf } from '../src/run/growth';
import { generateItinerary, locationForAct } from '../src/run/locations';
import { addRosterEntry, createRosterEntry, createRunState, type RunState } from '../src/run/state';
import { HERO_FIGHT_TYPE_COUNT, encounterSeedFor, heroFightTypeOf, heroFightTypes, nodeEncounter, scoutedTypes, type EncounterContext } from '../src/run/encounters';
import { TYPES, typeChart } from '../src/data/typechart';
import { resolveTypeMult } from '../src/engine/damage/typeMult';
import { rivalTypeFor } from '../src/run/rival';
import { APPRENTICE_ROSTER_ID, APPRENTICE_SIGNATURE_ID, isApprenticeId } from '../src/data/apprentice';
import { locations } from '../src/data/locations';
import { isRecruitable } from '../src/run/recruitment';
import { wokenChampion, wokenChampionMark } from '../src/run/cycles';
import { championGradeFor, encounterScaling } from '../src/run/difficulty';
import { appendFinalEnemy } from '../src/run/enemyGen';

function runAt(seed: number, act: number): RunState {
  let run = createRunState();
  for (const id of ['valor', 'packAlpha', 'crimson', 'tidecaller']) run = addRosterEntry(run, createRosterEntry(id, id, heroes[id].moveIds));
  return { ...run, map: generateMap(seed, act), locationIds: generateItinerary(seed), actNumber: act, fightsStarted: 2, encountersWon: 4 };
}

function contextFor(run: RunState): EncounterContext {
  return { run, location: locationForAct(run.locationIds, run.actNumber), heroes, allCombatants, enemies, progression: progressionTable };
}

function nodesOfType(run: RunState, type: string) {
  return Object.values(run.map!.nodes).filter((n) => n.type === type);
}

test('encounters: the seed is a function of the map and the node, so two builds of one node agree', () => {
  const run = runAt(11, 3);
  const ctx = contextFor(run);
  for (const node of Object.values(run.map!.nodes)) {
    if (!['fight', 'skirmish', 'elite', 'boss'].includes(node.type)) continue;
    const a = nodeEncounter(node, ctx);
    const b = nodeEncounter(node, ctx);
    assert.deepStrictEqual(a.run.roster, b.run.roster, `${node.id} drew twice and differed`);
    assert.deepStrictEqual(a.squad, b.squad);
  }
  assert.notStrictEqual(encounterSeedFor(run.map!, 'r2-c0'), encounterSeedFor(run.map!, 'r5-c0'));
  assert.notStrictEqual(encounterSeedFor(run.map!, 'r2-c0'), encounterSeedFor({ ...run.map!, seed: run.map!.seed + 1 }, 'r2-c0'));
  assert.notStrictEqual(encounterSeedFor(run.map!, 'r2-c0'), encounterSeedFor(run.map!, 'r2-c0', 1), 'the salt re-rolls');
});

test('encounters: a hero fight offers up to three types in chart order, one of them fielded, fixed by the map', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const run = runAt(seed, 1 + (seed % 4));
    const ctx = contextFor(run);
    const fielded = new Set(run.roster.flatMap((r) => heroes[r.heroId].types));
    for (const node of nodesOfType(run, 'skirmish')) {
      const offered = heroFightTypes(node, ctx, TYPES);
      assert.ok(offered.length >= 1 && offered.length <= HERO_FIGHT_TYPE_COUNT, `seed ${seed}: ${offered.length} types`);
      assert.deepStrictEqual(offered, TYPES.filter((t) => offered.includes(t)), 'chart order');
      assert.ok(offered.some((t) => fielded.has(t)), `seed ${seed}: no fielded type on ${node.id}`);
      assert.deepStrictEqual(heroFightTypes(node, ctx, TYPES), offered, 'the same offer twice');
    }
  }
});

test('encounters: a hero fight row lays one tile a type, each tile its own', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const run = runAt(seed, 1 + (seed % 4));
    const ctx = contextFor(run);
    for (const row of run.map!.rows) {
      const tiles = row.map((id) => run.map!.nodes[id]).filter((n) => n.type === 'skirmish');
      if (tiles.length === 0) continue;
      const offered = heroFightTypes(tiles[0], ctx, TYPES);
      const types = tiles.map((n) => heroFightTypeOf(n, ctx, TYPES));
      for (const n of tiles) assert.deepStrictEqual(heroFightTypes(n, ctx, TYPES), offered, 'every tile reads the same offer');
      if (offered.length === tiles.length) assert.deepStrictEqual(types, offered, `seed ${seed}: one tile a type`);
    }
  }
});

test('encounters: a picked type fields only heroes of it, held ones included; Act 1 is a 2v2', () => {
  for (const act of [1, 2, 3, 4]) {
    const run = runAt(7, act);
    const ctx = contextFor(run);
    for (const node of nodesOfType(run, 'skirmish')) {
      for (const type of heroFightTypes(node, ctx, TYPES)) {
        const encounter = nodeEncounter(node, ctx, type);
        assert.ok(encounter.run.roster.length >= 1);
        if (act === 1) assert.ok(encounter.run.roster.length <= 2, 'the first hero fights of a run stay light');
        for (const entry of encounter.run.roster) {
          assert.ok(heroes[entry.heroId]?.types.includes(type), `${entry.heroId} is not ${type}`);
          assert.ok(isRecruitable(entry.heroId, heroes));
        }
        assert.deepStrictEqual(nodeEncounter(node, ctx, type).run.roster, encounter.run.roster, 'deterministic');
      }
    }
  }
});

test('encounters: the preview lists every type on the enemy side, active first, deduped', () => {
  const run = runAt(5, 2);
  const [skirmish] = nodesOfType(run, 'skirmish');
  const encounter = nodeEncounter(skirmish, contextFor(run));
  const types = scoutedTypes(encounter, allCombatants);
  assert.strictEqual(new Set(types).size, types.length);
  const [firstActive] = encounter.squad.activeIds;
  const firstHero = allCombatants[encounter.run.roster.find((r) => r.rosterId === firstActive)!.heroId];
  assert.strictEqual(types[0], firstHero.types[0], 'the lead is the first active hero');
  for (const entry of encounter.run.roster) for (const t of allCombatants[entry.heroId].types) assert.ok(types.includes(t));
});

test('encounters: the mob nodes draw spawn and the Guardian leads beside the apprentice, nobody benched', () => {
  const run = runAt(9, 4);
  const ctx = contextFor(run);
  const [opener] = nodesOfType(run, 'fight');
  for (const entry of nodeEncounter(opener, ctx).run.roster) assert.ok(entry.heroId in titanspawn || entry.heroId in doodles, `${entry.heroId} is not a Doodle`);
  const [boss] = nodesOfType(run, 'boss');
  const guardian = nodeEncounter(boss, ctx);
  assert.strictEqual(guardian.run.roster.length, 2);
  assert.deepStrictEqual(guardian.squad.activeIds, [ctx.location.guardianFinalEnemyId, APPRENTICE_ROSTER_ID]);
  assert.deepStrictEqual(guardian.squad.benchIds, []);
  const champion = guardian.run.roster.find((r) => r.rosterId === ctx.location.guardianFinalEnemyId)!;
  const rival = guardian.run.roster.find((r) => r.rosterId === APPRENTICE_ROSTER_ID)!;
  assert.ok(isApprenticeId(rival.heroId));
  assert.strictEqual(levelOf(rival), levelOf(champion), 'the apprentice stands at the Guardian’s level');
});

test('encounters: the apprentice wears a type of the Location, never the Guardian’s, and it covers the Guardian', () => {
  for (const location of Object.values(locations)) {
    const guardian = location.guardianFinalEnemyId ? enemies[location.guardianFinalEnemyId] : undefined;
    if (!guardian) continue;
    const type = rivalTypeFor(location);
    assert.ok(!guardian.types.includes(type), `${location.id}: the apprentice shares the Guardian’s type`);
    const own = (location.spawnTypes ?? []).filter((t) => t !== 'Ink' && t !== 'Basic' && !guardian.types.includes(t));
    if (own.length > 0) assert.ok(own.includes(type), `${location.id}: ${type} is not one of the Location’s types`);
    const weakTo = TYPES.filter((t) => resolveTypeMult(typeChart, t, guardian.types) >= 2);
    const taken = (c: string) => weakTo.reduce((sum, t) => sum + resolveTypeMult(typeChart, t, [c as typeof type]), 0);
    for (const other of own) assert.ok(taken(type) <= taken(other), `${location.id}: ${other} covers the Guardian better than ${type}`);
  }
});

test('encounters: the apprentice keeps its signature and a move from each chapter before', () => {
  const at = (act: number) => {
    const run = runAt(9, act);
    const [boss] = nodesOfType(run, 'boss');
    return nodeEncounter(boss, contextFor(run)).run.roster.find((r) => r.rosterId === APPRENTICE_ROSTER_ID)!;
  };
  const chapters = [1, 2, 3, 4, 5].map(at);
  for (let i = 1; i < chapters.length; i++) assert.ok(levelOf(chapters[i]) > levelOf(chapters[i - 1]), `chapter ${i + 1} is further along`);
  for (const rival of chapters) {
    assert.strictEqual(rival.unlockedMoveIds[0], APPRENTICE_SIGNATURE_ID);
    assert.strictEqual(new Set(rival.unlockedMoveIds).size, rival.unlockedMoveIds.length);
    assert.strictEqual(rival.unlockedMoveIds.length, 4);
  }
  // What it took from a chapter it still carries in the next, unless three newer ones crowd it out.
  for (let i = 1; i < 3; i++) {
    const taken = chapters[i - 1].unlockedMoveIds[1];
    assert.ok(chapters[i].unlockedMoveIds.includes(taken), `chapter ${i + 1} forgot ${taken}`);
  }
});

test('encounters: from Cycle II the Guardian wakes — it wears its Mark and grows on hero grades, still beside the apprentice', () => {
  for (const act of [1, 2, 3, 4]) {
    const base = runAt(9, act);
    const [boss] = nodesOfType(base, 'boss');
    const asleep = nodeEncounter(boss, contextFor(base));
    const woken = nodeEncounter(boss, contextFor({ ...base, cycle: 2 }));
    const championId = contextFor(base).location.guardianFinalEnemyId!;
    const champion = (e: typeof woken) => e.run.roster.find((r) => r.rosterId === championId)!;

    for (const e of [asleep, woken]) assert.strictEqual(e.squad.activeIds[0], championId, `act ${act}: the champion leads`);
    assert.deepStrictEqual(champion(asleep).bonusPassiveGrants, [], `act ${act}: Base keeps the Mark off`);
    assert.deepStrictEqual(champion(woken).bonusPassiveGrants, [wokenChampionMark(enemies[championId])].filter((mark) => mark !== null), 'a Basic champion has no Mark to wear');
    assert.notDeepStrictEqual(wokenChampion(enemies[championId]).growthGrades, enemies[championId].growthGrades, 'the woken champion trades its E grades');
    assert.strictEqual(new Set([...woken.squad.activeIds, ...woken.squad.benchIds]).size, woken.run.roster.length, `act ${act}: every body fielded once`);
  }
});

test("encounters: a Base champion grows on its chapter's grade — E to chapter 3, D in 4, C in 5, the last seal", () => {
  assert.deepStrictEqual([1, 2, 3, 4, 5].map(championGradeFor), ['E', 'E', 'E', 'D', 'C']);
  // The same champion, seed and level on E and on C: the draw walks the row in order, so the
  // stronger row never pays less on a draw.
  const championId = 'manticore';
  const empty = { run: createRunState(), squad: { activeIds: [null, null] as [null, null], benchIds: [] } };
  const scaling = encounterScaling('boss', 4);
  const onE = appendFinalEnemy(empty, championId, enemies, 7, scaling).run.roster[0];
  const graded = { ...enemies[championId], growthGrades: Object.fromEntries(Object.keys(enemies[championId].growthGrades!).map((k) => [k, 'C'])) as typeof enemies[string]['growthGrades'] };
  const onC = appendFinalEnemy(empty, championId, { ...enemies, [championId]: graded }, 7, scaling).run.roster[0];
  const total = (grants: Record<string, number | undefined>) => Object.values(grants).reduce<number>((sum, v) => sum + (v ?? 0), 0);
  assert.ok(total(onC.growthStatGrants) > total(onE.growthStatGrants), 'C grows the champion further than E');
});

test('encounters: a hero on the roster is never drawn against the player', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const run = runAt(seed, 3);
    const ctx = contextFor(run);
    for (const node of [...nodesOfType(run, 'skirmish'), ...nodesOfType(run, 'elite')]) {
      for (const entry of nodeEncounter(node, ctx).run.roster) assert.ok(!run.roster.some((r) => r.heroId === entry.heroId));
    }
  }
});

test('encounters: a non-encounter node is refused rather than drawn', () => {
  const run = runAt(3, 2);
  const [reward] = Object.values(run.map!.nodes).filter((n) => n.type === 'shop');
  assert.throws(() => nodeEncounter(reward, contextFor(run)));
});

test('encounters: a hero fight fields the level its tile prints, row by row', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const run = runAt(seed, 1 + (seed % 4));
    const ctx = contextFor(run);
    for (const node of nodesOfType(run, 'skirmish')) {
      const printed = encounterScaling('skirmish', run.actNumber, encountersBeforeRow(node.row)).level;
      const type = heroFightTypeOf(node, ctx, TYPES)!;
      for (const entry of nodeEncounter(node, ctx, type).run.roster) assert.strictEqual(levelOf(entry), printed, `seed ${seed} ${node.id}`);
    }
  }
});
