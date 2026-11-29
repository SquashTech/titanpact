// The reserve learns silently (docs/seats-and-copies.md §2.4–2.5): every schedule entry and the
// signature its levels have reached are paid on the spot, so seating a hero never brings a backlog.

import type { HeroDefinition } from '../engine/content';
import { progressionTable } from '../data/progression';
import { moves } from '../data/moves';
import { grantOfferedMove, levelMovePool, pendingScheduleEntry, pendingSignature, takeScheduleEntry } from './progression';
import type { RunState } from './state';

export function learnReserveMoves(
  run: RunState,
  heroLookup: Record<string, HeroDefinition>,
  randomFor: (rosterId: string) => () => number
): RunState {
  let next = run;
  for (const { rosterId } of run.reserve) {
    const random = randomFor(rosterId);
    const current = () => next.reserve.find((r) => r.rosterId === rosterId)!;
    const hero = heroLookup[current().heroId];
    const signature = pendingSignature(hero, current());
    if (signature) next = grantOfferedMove(next, rosterId, signature);
    while (pendingScheduleEntry(hero, current())) {
      const pool = levelMovePool(progressionTable, moves, hero, current());
      next = takeScheduleEntry(next, rosterId);
      if (pool.length > 0) next = grantOfferedMove(next, rosterId, pool[Math.floor(random() * pool.length)]);
    }
  }
  return next;
}
