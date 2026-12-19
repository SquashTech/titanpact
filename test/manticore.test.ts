// The Manticore (src/data/enemies.ts) and Archon Blast (src/data/moves.ts): the decided numbers a
// balance pass could move without noticing. Bench placement and non-recruitability: enemyGen.test.ts.

import * as assert from 'assert';
import { test } from './harness';
import { moves } from '../src/data/moves';
import { enemies, ENDBRINGER_ID, MANTICORE_ID } from '../src/data/enemies';
import { locations, ACT_ONE_LOCATION_ID } from '../src/data/locations';
import { statusApplicationsOf, type StatKey } from '../src/engine/content';
import { apprenticeMoves } from '../src/data/apprentice';
import { COMBAT_BUDGET_STATS, statBudgetTotal, grantBudgetTotal } from '../src/run/statBudget';

/** The game's stat-total convention (docs/run-loop.md "Measured baseline") — six combat stats, not mana or MP Regen. */
const COMBAT_STATS = COMBAT_BUDGET_STATS;

test('manticore: the authored stat total is 540 — the one champion under 550 — on the same six stats the difficulty curve measures', () => {
  const lord = enemies[MANTICORE_ID];
  const total = statBudgetTotal(lord.baseStats, COMBAT_STATS);
  // Was 600. Batch simulation put the Act 1 Guardian at a 4.6% player win rate — the run's
  // single choke point — so the champion came down 50 points, almost all of it off Attack.
  // 540 since 2026-09-30 (per user direction): -10 Wisdom taken out outright to shorten the Act 1
  // Guardian, which is always his fight.
  // The seal's HP (docs/doodles.md §4) sits outside the line: half the HP, at the enemy line's half price.
  assert.strictEqual(total - lord.baseStats.hp / 4, 540);
  // Mean Act 1 Guardian sits at 432, the Goblin Chief at 218.
  assert.ok(total > 432, 'the champion should out-stat the boss he reinforces');
  // Attack is the term Enfeeble multiplies, so it carries the cut: 90 -> 65, then 65 -> 55 on
  // 2026-09-15 (into +20 HP) — the Act 1 Guardian measured 77% with everything else re-fitted.
  // Back up to 70 on 2026-09-30 (from -15 Defense, per user direction): the fight had turned from
  // a wall into a chore, and a harder hit is what makes a shorter one.
  assert.strictEqual(lord.baseStats.attack, 70);
});

test('manticore: every stat is a multiple of 5 — the locked authoring rule, not a coincidence', () => {
  const lord = enemies[MANTICORE_ID];
  for (const [stat, value] of Object.entries(lord.baseStats)) {
    assert.strictEqual(value % 5, 0, `${stat} = ${value} is not a multiple of 5 (CLAUDE.md "Stat modifiers")`);
  }
});

test('manticore: 20 MP Regen is the ceiling, and it is what makes the kit castable', () => {
  const lord = enemies[MANTICORE_ID];
  assert.strictEqual(lord.baseStats.mpRegen, 20);
  for (const other of Object.values(enemies)) {
    if (other.id === MANTICORE_ID) continue;
    // The Endbringer is the documented exception and the only one: it out-scales every
    // champion on every axis by design (docs/lore.md §7).
    if (other.id === ENDBRINGER_ID) continue;
    assert.ok(other.baseStats.mpRegen <= 20, `${other.id} out-regens the champion`);
  }
  assert.ok(enemies[ENDBRINGER_ID].baseStats.mpRegen > 20, 'the Endbringer should be the one thing above the band');
  // He must never arrive and then Rest.
  const costs = lord.moveIds.map((id) => moves[id].manaCost);
  assert.ok(Math.min(...costs) <= lord.baseStats.mpRegen * 2, 'a full round of regen does not reach his cheapest move');
  assert.ok(lord.baseStats.manaPool >= Math.min(...costs) * 2, 'he cannot open with two moves');
});

test('manticore: the kit is four moves — the MOVE_CAP — spanning both damage pipelines', () => {
  const lord = enemies[MANTICORE_ID];
  // Claw sets Bleed (20%), Maul doubles into it — a setup the player can outpace, where the
  // Thrash/Momentum Swing kit it replaced simply killed a hero per round from turn one.
  assert.deepStrictEqual([...lord.moveIds], ['reedSlice', 'maul', 'enfeeble', 'archonBlast']);
  assert.strictEqual(moves.maul.conditionalPower!.requiresTargetStatus, statusApplicationsOf(moves.claw)[0].statusId);
  const categories = new Set(lord.moveIds.map((id) => moves[id].category));
  assert.ok(categories.has('physical') && categories.has('magical'));
  const kitTypes = new Set(lord.moveIds.map((id) => moves[id].type));
  for (const type of lord.types) assert.ok(kitTypes.has(type), `nothing in the kit gets STAB off ${type}`);
});

test('manticore: every location fields a Guardian champion, and the finale bench ends on the Endbringer', () => {
  assert.strictEqual(locations[ACT_ONE_LOCATION_ID].guardianFinalEnemyId, MANTICORE_ID);
  const withChampions = Object.values(locations).filter((l) => l.guardianFinalEnemyId !== null);
  // The Threshold's "champion" is the Endbringer itself — the finale's bench ends on it.
  assert.deepStrictEqual(withChampions.map((l) => l.id), [
    ACT_ONE_LOCATION_ID,
    'blightedShrine',
    'forbiddenForest',
    'moltenFoundry',
    'stormCoast',
    'necropolis',
    'theThreshold',
    'holySanctum',
    'dreamingSpires',
    'thunderAerie',
    'frozenReach',
  ]);
  // appendFinalEnemy no-ops on an unknown id, so a dangling id silently skips the entrance.
  for (const location of withChampions) assert.ok(location.guardianFinalEnemyId! in enemies);
});

test('archonBlast: 30 base power for 40 mana, magical, and the +20 Wisdom lands on the CASTER', () => {
  const move = moves.archonBlast;
  assert.strictEqual(move.type, 'Ink');
  assert.strictEqual(move.category, 'magical');
  assert.strictEqual(move.kind, 'damage');
  // Ink is 2x into every hero, so 30 lands as 60. Shared with the Kraken and the Left Hand.
  assert.strictEqual(move.basePower, 30);
  assert.strictEqual(move.manaCost, 40);
  assert.deepStrictEqual(move.statDeltas, [{ stat: 'wisdom', stages: 1 }]);
  // Without statDeltaTarget the deltas follow the move's targets and hand the ENEMY the Wisdom.
  assert.strictEqual(move.statDeltaTarget, 'self');
});

test('archonBlast: Mid on the Ancient slate, and every Ancient move carries a tier now (test/ancientMoves)', () => {
  assert.strictEqual(moves.archonBlast.tier, 'mid');
  for (const move of Object.values(moves)) {
    if (move.type === 'Ink' && !(move.id in apprenticeMoves)) assert.ok(move.tier, `${move.id} carries no tier`);
  }
});
