import * as assert from 'assert';
import { test } from './harness';
import { PAGES_BY_FIGHT, grantPages, pagesForFight, spendPages } from '../src/run/pages';
import { createRunState } from '../src/run/state';

test('pages: a run opens with none', () => {
  assert.strictEqual(createRunState().pages, 0);
});

test('pages: a fight pays by its kind, the Guardian most, the finale and map nodes nothing', () => {
  assert.ok(pagesForFight('boss') > pagesForFight('skirmish'));
  assert.ok(pagesForFight('skirmish') > pagesForFight('fight'));
  assert.strictEqual(pagesForFight('finale'), 0);
  assert.strictEqual(pagesForFight('restReward'), 0);
  assert.ok(Object.values(PAGES_BY_FIGHT).every((n) => Number.isInteger(n) && n! > 0));
});

test('pages: they bank, and a spend past what is held throws', () => {
  let run = grantPages(createRunState(), 3);
  run = grantPages(run, 2);
  assert.strictEqual(run.pages, 5);
  assert.strictEqual(spendPages(run, 5).pages, 0);
  assert.throws(() => spendPages(run, 6));
});
