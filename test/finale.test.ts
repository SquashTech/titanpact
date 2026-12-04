// The finale act — the final battle (docs/run-loop.md §4, docs/lore.md). The
// decided shape a later pass could move without noticing: what the finale fields, in
// what order, at what power, and the three windows 6v6 actually opens.

import * as assert from 'assert';
import { test } from './harness';
import {
  enemies,
  finaleEnemies,
  unsealedChampions,
  unsealedIdFor,
  CHAMPION_IDS,
  ENDBRINGER_ID,
} from '../src/data/enemies';
import { FINALE_LOCATION_ID, ITINERARY_POOL_IDS, locations } from '../src/data/locations';
import { typeChart } from '../src/data/typechart';
import { resolveTypeMult } from '../src/engine/damage/typeMult';
import { generateFinaleEncounter } from '../src/run/enemyGen';
import { titanspawn } from '../src/data/titanspawn';
import { MASTERY_CAP } from '../src/run/mastery';
import { generateItinerary, unbrokenSealLocationIds } from '../src/run/locations';
import { generateMap } from '../src/run/map';
import { recordBrokenSeal } from '../src/run/runProgress';
import { equipment } from '../src/data/equipment';
import { requiredSquadSize, STANDARD_SQUAD_SIZE } from '../src/run/squad';
import {
  addRosterEntry,
  createRosterEntry,
  createRunState,
  FINALE_ACT,
  ROSTER_CAP,
  SEAL_ACTS,
  TOTAL_ACTS,
  type BrokenSeal,
} from '../src/run/state';
import type { StatKey } from '../src/engine/content';
import { COMBAT_BUDGET_STATS, statBudgetTotal, grantBudgetTotal } from '../src/run/statBudget';
import { levelOf } from '../src/run/growth';

const COMBAT_STATS = COMBAT_BUDGET_STATS;

function statTotal(id: string): number {
  return statBudgetTotal(enemies[id].baseStats, COMBAT_STATS);
}

function seal(actNumber: number, championId: string, level = 1, statGrants: Partial<Record<StatKey, number>> = {}, growthStatGrants: Partial<Record<StatKey, number>> = {}, locationId = 'wildsEdge'): BrokenSeal {
  return { actNumber, locationId, championId, level, statGrants, growthStatGrants };
}

// --- The Endbringer ---

test('endbringer: mono-Ink, so every type hits it for 1x and Ink for 0.5x', () => {
  const titan = enemies[ENDBRINGER_ID];
  assert.deepStrictEqual([...titan.types], ['Ink']);
  for (const attacker of Object.keys(typeChart) as (keyof typeof typeChart)[]) {
    const expected = attacker === 'Ink' ? 0.5 : 1;
    assert.strictEqual(resolveTypeMult(typeChart, attacker, titan.types), expected, `${attacker} into the Herald`);
  }
});

test('endbringer: 900 stats — a step above the champions, not a different number class', () => {
  // 860 from 2026-10-02 to 2026-11-02: the four-act re-fit's Attack and Intelligence cut, undone in docs/titan-eyes.md §10.7.
  // The doubled HP that replaced the Ancient wall (docs/doodles.md §4) sits outside the line.
  assert.strictEqual(statTotal(ENDBRINGER_ID) - enemies[ENDBRINGER_ID].baseStats.hp / 4, 900);
  for (const id of CHAMPION_IDS) {
    assert.ok(statTotal(ENDBRINGER_ID) > statTotal(id), `${id} matches the Titan`);
  }
  // Speed 95 clears the fastest authored hero (90) and nothing more: it is a Speed number,
  // not an exemption, and every priority bracket still beats it.
  assert.strictEqual(enemies[ENDBRINGER_ID].baseStats.speed, 95);
});

test('endbringer: it is the ONE mono-Ancient combatant — a second would read as a second Titan', () => {
  for (const other of Object.values(enemies)) {
    if (other.id === ENDBRINGER_ID) continue;
    assert.ok(!(other.types.length === 1 && other.types[0] === 'Ink'), `${other.id} is also a wall`);
  }
});

// --- Unsealing ---

test('unsealed: a champion comes back with half its HP, and identical in every other way', () => {
  for (const id of CHAMPION_IDS) {
    const sealed = enemies[id];
    const unsealedForm = unsealedChampions[unsealedIdFor(id)];
    assert.ok(unsealedForm, `${id} has no unsealed form`);
    assert.deepStrictEqual([...unsealedForm.types], [...sealed.types]);
    assert.strictEqual(unsealedForm.name, sealed.name);
    assert.deepStrictEqual(unsealedForm.baseStats, { ...sealed.baseStats, hp: sealed.baseStats.hp / 2 });
    assert.deepStrictEqual([...unsealedForm.moveIds], [...sealed.moveIds]);
  }
});

test('unsealed: taking the seal off puts every champion back on the type chart', () => {
  // The whole balance reason for it (docs/lore.md §6): five Ancient walls plus the Titan
  // is a fight with no answers, and a fight with no answers ends on the Pact Clock.
  for (const id of CHAMPION_IDS) {
    const unsealedForm = unsealedChampions[unsealedIdFor(id)];
    const beatable = (Object.keys(typeChart) as (keyof typeof typeChart)[]).some(
      (attacker) => resolveTypeMult(typeChart, attacker, unsealedForm.types) > 1
    );
    assert.ok(beatable, `${id} is still a wall after unsealing`);
  }
});

test('brokenSeals: a re-resolved Guardian node never records the same act twice', () => {
  let run = createRunState();
  run = recordBrokenSeal(run, seal(1, 'manticore', 1));
  run = recordBrokenSeal(run, seal(1, 'manticore', 99));
  assert.strictEqual(run.brokenSeals.length, 1);
  assert.strictEqual(run.brokenSeals[0].level, 1);
});

// --- The itinerary ---

test('finale: an itinerary is TOTAL_ACTS long, ends at the Threshold, and leaves one seal unbroken', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const itinerary = generateItinerary(seed);
    assert.strictEqual(itinerary.length, TOTAL_ACTS);
    assert.strictEqual(itinerary[FINALE_ACT - 1], FINALE_LOCATION_ID);
    const visitedPool = ITINERARY_POOL_IDS.filter((id) => itinerary.includes(id));
    assert.strictEqual(visitedPool.length, SEAL_ACTS - 1, `seed ${seed}`);
    const unbroken = unbrokenSealLocationIds(itinerary);
    assert.strictEqual(unbroken.length, 1, `seed ${seed}`);
    for (const id of unbroken) assert.ok(!itinerary.includes(id));
  }
});

test('finale: the Threshold is a real location the draw can never produce', () => {
  assert.ok(locations[FINALE_LOCATION_ID]);
  assert.strictEqual(locations[FINALE_LOCATION_ID].guardianFinalEnemyId, ENDBRINGER_ID);
  assert.ok(!ITINERARY_POOL_IDS.includes(FINALE_LOCATION_ID));
});

// --- The map ---

test('finale: the finale act is one node — the one fight the Herald and the Eyes share', () => {
  const map = generateMap(1234, FINALE_ACT);
  assert.deepStrictEqual(
    map.rows.map((row) => row.map((id) => map.nodes[id].type)),
    [['finale']]
  );
  assert.deepStrictEqual(map.startNodeIds, [map.bossNodeId]);
  assert.strictEqual(map.nodes[map.bossNodeId].type, 'finale');
  // Seedless in effect: the same map whatever the run rolled.
  assert.deepStrictEqual(generateMap(9, FINALE_ACT).nodes, generateMap(1234, FINALE_ACT).nodes);
});

test('finale: the seal acts still get the branching map — only the finale is one node', () => {
  for (let act = 1; act <= SEAL_ACTS; act++) {
    const map = generateMap(5, act);
    assert.ok(map.rows.length > 2, `act ${act} collapsed`);
    assert.strictEqual(map.nodes[map.bossNodeId].type, 'boss');
  }
});

// --- The 6v6 windows ---

test('finale: the whole roster fields, as it does at every other fight', () => {
  assert.strictEqual(requiredSquadSize(6), STANDARD_SQUAD_SIZE);
  assert.strictEqual(requiredSquadSize(6, ROSTER_CAP), ROSTER_CAP);
  // Below the cap it is still "everyone", never a hero benched by omission.
  assert.strictEqual(requiredSquadSize(3, ROSTER_CAP), 3);
});
