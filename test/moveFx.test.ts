import * as assert from 'assert';
import { test } from './harness';
import { deliveryFor, spansRow } from '../src/view/combat/moveFx';
import { moves } from '../src/data/moves';

test('move fx: a move that hits a whole side crosses the whole side', () => {
  for (const move of Object.values(moves)) {
    if (move.target !== 'bothEnemies' && move.target !== 'allOthers' && move.target !== 'bothAllies') continue;
    assert.ok(spansRow(deliveryFor(move)), `${move.id} hits a side but its delivery (${deliveryFor(move)}) lands on one figure`);
  }
});

test('move fx: a move on one target lands on that figure, not across the row', () => {
  for (const move of Object.values(moves)) {
    if (move.target !== 'singleEnemy' && move.target !== 'singleAlly' && move.target !== 'self') continue;
    assert.ok(!spansRow(deliveryFor(move)), `${move.id} has one target but a row delivery (${deliveryFor(move)})`);
  }
});

test('move fx: a physical single strike is the hero itself unless it is thrown or falls', () => {
  assert.strictEqual(deliveryFor(moves.rend), 'dash');
  assert.strictEqual(deliveryFor(moves.huntersArrow), 'shot');
  assert.strictEqual(deliveryFor(moves.firestorm), 'wall');
  assert.strictEqual(deliveryFor(moves.rockfall), 'rain');
});
