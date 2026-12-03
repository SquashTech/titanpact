// Ranks (docs/ranks.md): copies fill a bar, a full bar is a rank, and every rank pays.

import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { equipment } from '../src/data/equipment';
import { passives } from '../src/data/passives';
import { entryPassiveCounts, entryStatModifiers } from '../src/run/entryStats';
import { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY } from '../src/run/mastery';
import { EVOLUTION_RANK, MAX_RANK, RANK_COPIES, RANK_STAT_GRANT, rankOf, rankPay, rankProgress, ranksCrossed, signatureRankFor } from '../src/run/ranks';
import { createRosterEntry } from '../src/run/state';

test('ranks: ten, each costing more than the last, the Evolution at 4 and the innate at 10', () => {
  assert.strictEqual(MAX_RANK, 10);
  for (let r = 2; r < RANK_COPIES.length; r++) assert.ok(RANK_COPIES[r] - RANK_COPIES[r - 1] >= RANK_COPIES[r - 1] - (RANK_COPIES[r - 2] ?? 0));
  assert.strictEqual(COPIES_FOR_EVOLUTION, RANK_COPIES[EVOLUTION_RANK - 1]);
  assert.strictEqual(COPIES_FOR_MASTERY, RANK_COPIES[MAX_RANK - 1]);
  assert.strictEqual(rankOf(1), 1);
  assert.strictEqual(rankOf(2), 1);
  assert.strictEqual(rankOf(3), 2);
  assert.strictEqual(rankOf(COPIES_FOR_MASTERY), 10);
  assert.strictEqual(rankOf(999), 10);
  assert.deepStrictEqual(ranksCrossed(2, 10), [2, 3, 4]);
  assert.deepStrictEqual(rankProgress(8), { rank: 3, into: 2, need: 4 });
});

test('ranks: every rank pays — no empty rank between 1 and 10', () => {
  for (const hero of Object.values(heroes)) {
    const pays = Array.from({ length: MAX_RANK }, (_, i) => rankPay(hero, i + 1));
    assert.strictEqual(pays[0], 'join');
    assert.strictEqual(pays[EVOLUTION_RANK - 1], 'evolution');
    assert.strictEqual(pays[MAX_RANK - 1], 'mastery');
    assert.strictEqual(pays.filter((p) => p === 'stats').length, 3, hero.id);
    assert.strictEqual(pays.filter((p) => p === 'move' || p === 'signature').length, 4, hero.id);
    if (hero.signatureMoveId) assert.strictEqual(pays.filter((p) => p === 'signature').length, 1, `${hero.id} learns its signature at a rank`);
  }
});

test('ranks: a signature teaches at 5, 7 or 9 by how hard it hits', () => {
  const ranks = new Set(Object.values(heroes).map(signatureRankFor).filter((r) => r !== null));
  assert.ok([...ranks].every((r) => [5, 7, 9].includes(r!)));
  assert.ok(ranks.size >= 2, 'the bands are used');
});

test('ranks: a stat rank adds its HP and Mana to the sheet a fight reads', () => {
  const base = createRosterEntry('crag', 'crag', heroes.crag.moveIds);
  const at = (copies: number) => entryStatModifiers({ ...base, copies }, equipment, passives, entryPassiveCounts({ ...base, copies }, equipment, {}));
  const before = at(RANK_COPIES[1]);
  const after = at(RANK_COPIES[2]);
  assert.strictEqual((after.hp ?? 0) - (before.hp ?? 0), RANK_STAT_GRANT.hp);
  assert.strictEqual((after.manaPool ?? 0) - (before.manaPool ?? 0), RANK_STAT_GRANT.manaPool);
  assert.strictEqual((at(COPIES_FOR_MASTERY).hp ?? 0) - (before.hp ?? 0), 3 * RANK_STAT_GRANT.hp!);
});
