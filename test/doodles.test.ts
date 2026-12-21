// The Doodle verbs (docs/doodles.md §5, phase 2): a passive that hears its holder's own knockout,
// role profiles the enemy AI plays, and hallway fights drawn from an authored table.

import * as assert from 'assert';
import { test } from './harness';
import { createFightState, withFullPools } from './fixtures';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { locations } from '../src/data/locations';
import { titanspawn } from '../src/data/titanspawn';
import { doodles } from '../src/data/doodles';
import { doodleEncounters, type DoodleEncounterDefinition } from '../src/data/doodleEncounters';
import { resolveRound } from '../src/engine/combat/resolveRound';
import type { Action } from '../src/engine/combat/actions';
import type { CombatState } from '../src/engine/state';
import type { CombatEvent } from '../src/engine/events';
import { getMaxHp } from '../src/engine/state';
import type { MoveDefinition } from '../src/engine/content';
import { pickAiAction, type AiContext } from '../src/run/ai';
import { passiveKeywordOf } from '../src/run/keywords';
import { doodleEncounterFor, hallwayEncounter, mobEncounter } from '../src/run/spawn';
import { encounterScaling } from '../src/run/difficulty';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

function fight(): CombatState {
  const base = createFightState(
    41,
    [
      { combatantId: 'a1', heroId: 'ashwing', side: 'A' },
      { combatantId: 'a2', heroId: 'aegis', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'crag', side: 'B' },
      { combatantId: 'b2', heroId: 'sentinel', side: 'B' },
    ]
  );
  return { ...base, combatants: Object.fromEntries(Object.entries(base.combatants).map(([id, c]) => [id, withFullPools(c)])) } as CombatState;
}

function withFuse(state: CombatState, id: string, hp: number): CombatState {
  const c = state.combatants[id];
  return { ...state, combatants: { ...state.combatants, [id]: { ...c, currentHp: hp, passives: { ...c.passives, fuse: { passiveId: 'fuse', stacks: 1 } } } } };
}

test('doodles: Fuse Burns both foes when its holder is knocked out, and not before', () => {
  const hit = [{ kind: 'move', combatantId: 'a1', moveId: 'ember', declaredTarget: 'b1' } as Action];
  const burned = (events: readonly CombatEvent[]) =>
    events.flatMap((e) => (e.type === 'StatusApplied' && e.statusId === 'Burn' ? [e.combatantId] : []));

  const knocked = resolveRound(withFuse(fight(), 'b1', 1), hit, config);
  assert.ok(knocked.state.combatants.b1.fainted, 'the hit knocks the holder out');
  assert.ok(burned(knocked.events).includes('a1') && burned(knocked.events).includes('a2'), 'both foes Burn');

  const standing = resolveRound(withFuse(fight(), 'b1', 9999), hit, config);
  assert.ok(!standing.state.combatants.b1.fainted);
  assert.ok(!burned(standing.events).some((id) => id === 'a1' || id === 'a2'), 'no knockout, no burst');
});

test("doodles: Martyr Renews its partner when its holder is knocked out, and no foe", () => {
  const base = fight();
  const c = base.combatants.b1;
  const doomed = { ...base, combatants: { ...base.combatants, b1: { ...c, currentHp: 1, passives: { martyr: { passiveId: 'martyr', stacks: 1 } } } } };
  const { state, events } = resolveRound(doomed, [{ kind: 'move', combatantId: 'a1', moveId: 'ember', declaredTarget: 'b1' } as Action], config);
  assert.ok(state.combatants.b1.fainted);
  const renewed = events.flatMap((e) => (e.type === 'StatusApplied' && e.statusId === 'Renew' ? [e.combatantId] : []));
  assert.deepStrictEqual(renewed, ['b2']);
});

test('doodles: Runeburst writes a Rune on both foes when its holder is knocked out', () => {
  const base = fight();
  const c = base.combatants.b1;
  const doomed = { ...base, combatants: { ...base.combatants, b1: { ...c, currentHp: 1, passives: { runeburst: { passiveId: 'runeburst', stacks: 1 } } } } };
  const { state, events } = resolveRound(doomed, [{ kind: 'move', combatantId: 'a1', moveId: 'ember', declaredTarget: 'b1' } as Action], config);
  assert.ok(state.combatants.b1.fainted);
  const runed = events.flatMap((e) => (e.type === 'StatusApplied' && e.statusId === 'Rune' ? [e.combatantId] : []));
  assert.deepStrictEqual([...runed].sort(), ['a1', 'a2']);
});

test('doodles: Jumpscare Sunders both foes when its holder is knocked out', () => {
  const base = fight();
  const c = base.combatants.b1;
  const doomed = { ...base, combatants: { ...base.combatants, b1: { ...c, currentHp: 1, passives: { jumpscare: { passiveId: 'jumpscare', stacks: 1 } } } } };
  const { state, events } = resolveRound(doomed, [{ kind: 'move', combatantId: 'a1', moveId: 'ember', declaredTarget: 'b1' } as Action], config);
  assert.ok(state.combatants.b1.fainted);
  const sundered = events.flatMap((e) => (e.type === 'StatusApplied' && e.statusId === 'Sunder' ? [e.combatantId] : []));
  assert.deepStrictEqual([...sundered].sort(), ['a1', 'a2']);
});

test("doodles: a knockout passive reads as the Knocked Out badge, and an ally's fall does not set it off", () => {
  assert.strictEqual(passiveKeywordOf(passives.fuse)?.id, 'fall');
  const state = withFuse(fight(), 'b2', 9999);
  const c = state.combatants.b1;
  const doomed = { ...state, combatants: { ...state.combatants, b1: { ...c, currentHp: 1 } } };
  const { events } = resolveRound(doomed, [{ kind: 'move', combatantId: 'a1', moveId: 'ember', declaredTarget: 'b1' } as Action], config);
  assert.ok(!events.some((e) => e.type === 'StatusApplied' && e.statusId === 'Burn' && (e.combatantId === 'a1' || e.combatantId === 'a2')));
});

const testMoves: Record<string, MoveDefinition> = {
  bolt: { id: 'bolt', name: 'Bolt', type: 'Fire', category: 'magical', kind: 'damage', basePower: 40, manaCost: 10, priority: 0, target: 'singleEnemy' },
  mend: { id: 'mend', name: 'Mend', type: 'Light', category: 'magical', kind: 'heal', healPower: 30, manaCost: 10, priority: 0, target: 'singleAlly' },
};

/** The share of the roll space in which the caster heals. */
function healShare(partnerHp: number, role?: 'mender'): number {
  const base = createFightState(
    7,
    [
      { combatantId: 'p1', heroId: 'tempest', side: 'A' },
      { combatantId: 'p2', heroId: 'stormRanger', side: 'A' },
    ],
    [
      { combatantId: 'm', heroId: 'crimson', side: 'B' },
      { combatantId: 'w', heroId: 'crimson', side: 'B' },
    ]
  );
  const lookup = { ...heroes, crimson: { ...heroes.crimson, role } };
  const w = base.combatants.w;
  const state = { ...base, combatants: { ...base.combatants, w: { ...w, currentHp: Math.round(getMaxHp(heroes.crimson, w) * partnerHp) } } } as CombatState;
  let heals = 0;
  for (let i = 0; i < 200; i++) {
    const ctx: AiContext = { heroes: lookup, moves: testMoves, statuses, typeChart, moveIdsFor: () => ['bolt', 'mend'], random: () => (i + 0.5) / 200 };
    const action = pickAiAction(state, 'm', ctx);
    if (action.kind === 'move' && action.moveId === 'mend') heals++;
  }
  return heals / 200;
}

test('doodles: a Mender reaches for its heal once its partner is low, and only a Mender does', () => {
  const plain = healShare(0.3);
  const calm = healShare(0.8, 'mender');
  const urgent = healShare(0.3, 'mender');
  assert.ok(Math.abs(calm - plain) < 0.05, `above the line the role changes nothing (${calm} vs ${plain})`);
  assert.ok(urgent > 0.8, `under it the heal is the usual pick (${urgent})`);
  assert.ok(urgent < 1, 'and never the only one');
});

const table: Record<string, DoodleEncounterDefinition> = {
  pair: { id: 'pair', name: 'Hot Pair', locationId: 'moltenFoundry', acts: [1], doodleIds: ['kindler', 'emberling'] },
  later: { id: 'later', name: 'Later', locationId: 'moltenFoundry', acts: [3], doodleIds: ['boilerpop', 'tinker'] },
};

test("doodles: a hallway draws its Location's encounter for the act, and two bare Doodles where it has none", () => {
  const foundry = locations.moltenFoundry;
  const scaling = encounterScaling('fight', 1);
  for (let seed = 0; seed < 20; seed++) assert.strictEqual(doodleEncounterFor(foundry, 1, seed, 1, table)?.id, 'pair');
  assert.strictEqual(doodleEncounterFor(foundry, 2, 3, 1, table), null);
  assert.strictEqual(doodleEncounterFor(locations.necropolis, 1, 3, 1, table), null);

  const authored = hallwayEncounter(foundry, 1, 5, 1, scaling, table);
  assert.deepStrictEqual(authored.run.roster.map((r) => r.heroId), table.pair.doodleIds, 'the authored bodies, in order');
  const later = hallwayEncounter(foundry, 3, 5, 1, encounterScaling('fight', 3), table);
  assert.deepStrictEqual(later.run.roster.map((r) => r.heroId), ['boilerpopMid', 'tinkerMid'], "the act's tier picks each body");

  const bare = hallwayEncounter(foundry, 2, 5, 1, scaling, table);
  assert.deepStrictEqual(bare.run.roster.map((r) => r.heroId), mobEncounter(foundry, 2, 5, scaling).run.roster.map((r) => r.heroId));
});

test("doodles: Act 1's first fight is a Scribble beside one of the Location's own Doodles, wherever it is", () => {
  const { spawnPosition } = require('../src/data/titanspawn') as typeof import('../src/data/titanspawn');
  for (const location of [locations.wildsEdge, locations.moltenFoundry, locations.necropolis]) {
    for (let seed = 0; seed < 10; seed++) {
      assert.strictEqual(doodleEncounterFor(location, 1, seed, 0)?.id, 'firstDraft');
      assert.notStrictEqual(doodleEncounterFor(location, 1, seed, 1)?.id, 'firstDraft', 'only the first');
      assert.notStrictEqual(doodleEncounterFor(location, 2, seed, 0)?.id, 'firstDraft', 'only in Act 1');
      const [lead, partner, ...rest] = hallwayEncounter(location, 1, seed, 0, encounterScaling('fight', 1)).run.roster.map((r) => r.heroId);
      assert.strictEqual(lead, 'scribble');
      assert.strictEqual(rest.length, 0);
      const spawn = spawnPosition(partner);
      assert.ok(spawn && (location.spawnTypes ?? [titanspawn[partner].types[0]]).includes(titanspawn[partner].types[0]), `${partner} is ${location.id}'s own`);
    }
  }
});

test('doodles: every authored encounter names bodies that exist, in a Location that exists', () => {
  for (const e of Object.values(doodleEncounters)) {
    assert.ok(e.locationId === null || locations[e.locationId], `${e.id} is set in ${e.locationId}`);
    assert.ok(e.opener || e.doodleIds.length >= 2, `${e.id} fields fewer than two`);
    for (const id of e.doodleIds) assert.ok(titanspawn[id] ?? doodles[id], `${e.id} names ${id}`);
  }
});

test('doodles: every line sits on the spawn totals by tier and the grade budget, with a kit, a role and a sprite', () => {
  const { doodleLines, doodleId } = require('../src/data/doodles') as typeof import('../src/data/doodles');
  const { SPAWN_COMBAT_TOTAL, SPAWN_TIERS } = require('../src/data/titanspawn') as typeof import('../src/data/titanspawn');
  const { COMBAT_BUDGET_STATS, statBudgetTotal } = require('../src/run/statBudget') as typeof import('../src/run/statBudget');
  const { gradeBudgetOf, GRADE_BUDGET } = require('../src/run/growth') as typeof import('../src/run/growth');
  const fs = require('fs') as typeof import('fs');
  const path = require('path') as typeof import('path');
  for (const line of doodleLines) {
    assert.strictEqual(gradeBudgetOf(line.growthGrades), GRADE_BUDGET, `${line.id}'s grades`);
    assert.ok(fs.existsSync(path.join(__dirname, '../../art/heroes/doodles', `${line.id}.png`)), `${line.id} has a sprite`);
    for (const id of line.passiveIds) assert.ok(passives[id], `${line.id} holds ${id}`);
    for (const tier of SPAWN_TIERS) {
      const body = doodles[doodleId(line, tier)];
      assert.strictEqual(statBudgetTotal(body.baseStats, COMBAT_BUDGET_STATS), SPAWN_COMBAT_TOTAL[tier], `${body.id}'s total`);
      for (const id of body.moveIds) assert.ok(moves[id], `${body.id} knows ${id}`);
      assert.ok(body.moveIds.some((id) => moves[id].kind === 'damage'), `${body.id} can hit`);
    }
  }
});

/** A Location type whose Doodles are not drawn yet; delete the entry once they are. */
const AWAITING_DOODLES: Record<string, readonly string[]> = { emberSavanna: ['Basic'] };

test("doodles: every authored Location's pool covers its types, at least four roles and six fights", () => {
  const { doodleLineOf } = require('../src/data/doodles') as typeof import('../src/data/doodles');
  const authored = new Set(Object.values(doodleEncounters).flatMap((e) => (e.locationId ? [e.locationId] : [])));
  for (const id of ['moltenFoundry', 'forbiddenForest', 'stormCoast', 'blightedShrine', 'necropolis', 'holySanctum', 'thunderAerie', 'clockworkVault', 'emberSavanna']) assert.ok(authored.has(id), id);
  for (const id of authored) {
    const pool = Object.values(doodleEncounters).filter((e) => e.locationId === id);
    const lines = pool.flatMap((e) => e.doodleIds.map((d) => doodleLineOf(d))).filter((l): l is NonNullable<typeof l> => l !== undefined);
    assert.ok(pool.length >= 6, `${id} has six fights`);
    assert.ok(new Set(lines.map((l) => l.role)).size >= 4, `${id} has four roles`);
    for (const type of locations[id].spawnTypes ?? []) if (!AWAITING_DOODLES[id]?.includes(type)) assert.ok(lines.some((l) => l.type === type), `${id} has a ${type} Doodle`);
  }
});

test('doodles: no Doodle id is taken by any other combatant', () => {
  const { heroes: h } = require('../src/data/heroes') as typeof import('../src/data/heroes');
  const { enemies } = require('../src/data/enemies') as typeof import('../src/data/enemies');
  for (const id of Object.keys(doodles)) assert.ok(!(id in titanspawn) && !(id in h) && !(id in enemies), `${id} is taken`);
});
