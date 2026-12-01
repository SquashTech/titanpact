import * as assert from 'assert';
import { test } from './harness';
import { deliveryFor, isSignatureMove, moveFxFor, playsOnEach, spansRow } from '../src/view/combat/moveFx';
import { moves } from '../src/data/moves';
import { signatureMoves } from '../src/data/signatures';

test('move fx: a move that hits a whole side crosses the whole side', () => {
  for (const move of Object.values(moves)) {
    if (move.target !== 'bothEnemies' && move.target !== 'allOthers' && move.target !== 'bothAllies') continue;
    const { delivery } = moveFxFor(move);
    assert.ok(spansRow(delivery) || playsOnEach(delivery), `${move.id} hits a side but its delivery (${delivery}) lands on one figure`);
  }
});

test('move fx: a move on one target lands on that figure, not across the row', () => {
  for (const move of Object.values(moves)) {
    if (move.target !== 'singleEnemy' && move.target !== 'singleAlly' && move.target !== 'self') continue;
    const { delivery } = moveFxFor(move);
    assert.ok(!spansRow(delivery), `${move.id} has one target but a row delivery (${delivery})`);
  }
});

test('move fx: a physical single strike is the hero itself unless it is thrown or falls', () => {
  assert.strictEqual(deliveryFor(moves.rend), 'dash');
  assert.strictEqual(deliveryFor(moves.huntersArrow), 'shot');
  assert.strictEqual(deliveryFor(moves.firestorm), 'wall');
  assert.strictEqual(deliveryFor(moves.rockfall), 'rain');
});

test('move fx: every signature has a picture of its own and stops the field', () => {
  for (const move of Object.values(signatureMoves)) {
    assert.ok(isSignatureMove(move.id), `${move.id} is a signature with no picture of its own`);
    assert.strictEqual(moveFxFor(move).grand, 'signature', move.id);
  }
  assert.strictEqual(moveFxFor(moves.rend).grand, undefined);
});

test('move fx: a Late move lands louder than an Early one', () => {
  const late = Object.values(moves).find((m) => m.tier === 'late' && !isSignatureMove(m.id));
  assert.ok(late);
  assert.strictEqual(moveFxFor(late).grand, 'late');
});
