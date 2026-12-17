import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { LEARN_WINDOWS, campaignSignatureLevel, learnsetFor, movesLearnedBetween } from '../src/run/learnset';
import { GRADE_BUDGET, GRADE_COST, GRADE_ROLL, GROWTH_PER_LEVEL, MAX_LEVEL, gapScaledXp, gradeExpectedPoints, type GrowthGrade } from '../src/run/growth';

test('learnset: the kit at 1, every pool move once inside its tier window, the signature at its level', () => {
  for (const hero of Object.values(heroes)) {
    const set = learnsetFor(hero, progressionTable, moves);
    const ids = set.map((e) => e.moveId);
    assert.strictEqual(new Set(ids).size, ids.length, `${hero.id} learns a move twice`);
    for (const id of hero.moveIds) assert.deepStrictEqual(set.find((e) => e.moveId === id)?.level, 1, `${hero.id}: ${id}`);
    for (const id of progressionTable.moveTiers[hero.id] ?? []) {
      if (hero.moveIds.includes(id) || id === hero.signatureMoveId) continue;
      const entry = set.find((e) => e.moveId === id)!;
      const [first, last] = LEARN_WINDOWS[moves[id].tier ?? 'mid'];
      assert.ok(entry.level >= first && entry.level <= last, `${hero.id}: ${id} at ${entry.level}`);
    }
    if (hero.signatureMoveId) assert.strictEqual(set.find((e) => e.moveId === hero.signatureMoveId)?.level, campaignSignatureLevel(hero));
    for (let i = 1; i < set.length; i++) assert.ok(set[i - 1].level <= set[i].level, `${hero.id} is out of order`);
  }
});

test('learnset: a climb learns exactly the moves whose level it crosses', () => {
  const set = learnsetFor(heroes.kiln, progressionTable, moves);
  assert.deepStrictEqual(movesLearnedBetween(set, 0, 100), set.map((e) => e.moveId));
  assert.deepStrictEqual(movesLearnedBetween(set, 1, 1), []);
  const firstLearn = set.find((e) => e.level > 1)!;
  assert.ok(movesLearnedBetween(set, firstLearn.level - 1, firstLearn.level).includes(firstLearn.moveId));
});

test('growth: the cap is 100, and a level pays the old roll scaled so level 100 stands about where 30 did', () => {
  assert.strictEqual(MAX_LEVEL, 100);
  for (const [grade, row] of Object.entries(GRADE_ROLL) as [GrowthGrade, readonly number[]][]) {
    assert.strictEqual(row.reduce((a, b) => a + b, 0), 100, grade);
    assert.ok(Math.abs(gradeExpectedPoints(grade) - GROWTH_PER_LEVEL * (0.1 + 0.3 * GRADE_COST[grade])) < 1e-9, grade);
  }
  const perLevel = GROWTH_PER_LEVEL * (7 * 0.1 + 0.3 * GRADE_BUDGET);
  const old = 7 * 0.1 + 0.3 * GRADE_BUDGET;
  assert.ok(Math.abs(perLevel * 99 - old * 29) / (old * 29) < 0.05);
});

test('growth: gap-scaled XP pays the figure at equal levels, more up the gap and less down it', () => {
  assert.strictEqual(gapScaledXp(100, 20, 20), 100);
  assert.ok(gapScaledXp(100, 25, 20) > 100);
  assert.ok(gapScaledXp(100, 10, 30) < 40);
});
