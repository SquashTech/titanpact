// What a beat says out loud (src/audio/beatSfx.ts, sounds.ts): a missing row is silence nobody notices.

import * as assert from 'assert';
import { test } from './harness';
import { sounds } from '../src/audio/sounds';
import { tickTurns, type Beat } from '../src/view/combat/buildBeats';
import { moves } from '../src/data/moves';

test('combat sounds: every element is heard drawn in and landing', () => {
  for (const type of new Set(Object.values(moves).map((m) => m.type))) {
    assert.ok(`cast.${type}` in sounds, `${type} lands in silence`);
    assert.ok(`wind.${type}` in sounds, `${type} is drawn in in silence`);
  }
});

test('combat sounds: at a round\'s end each status takes a turn of its own, together on everyone holding it', () => {
  const tick = (combatantId: string, statusId: string, kind = 'damage', blocked?: true) => ({ type: 'StatusTicked', combatantId, statusId, kind, amount: 5, blocked });
  const turns = tickTurns({ events: [tick('a', 'Renew', 'heal'), tick('b', 'Poison'), tick('a', 'Poison'), tick('a', 'Burn'), tick('b', 'Provoke', 'duration'), tick('b', 'Bleed', 'damage', true)] } as unknown as Pick<Beat, 'events'>);
  assert.deepStrictEqual([...turns.keys()], ['Burn', 'Poison', 'Renew']);
  const at = [...turns.values()];
  assert.ok(at[0] === 0 && at[1] > at[0] && at[2] > at[1]);
  for (const id of turns.keys()) assert.ok(`tick.${id}` in sounds, `${id} ticks in silence`);
});
