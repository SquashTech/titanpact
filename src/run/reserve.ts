// The reserve learns silently (docs/seats-and-copies.md §2.4–2.5): the signature its levels reach is
// paid on the spot, so seating a hero never brings a backlog. Other moves come on copies (docs/packs.md §3).

import type { HeroDefinition } from '../engine/content';
import { grantOfferedMove, pendingSignature } from './progression';
import type { RunState } from './state';

export function learnReserveMoves(run: RunState, heroLookup: Record<string, HeroDefinition>): RunState {
  let next = run;
  for (const { rosterId } of run.reserve) {
    const current = () => next.reserve.find((r) => r.rosterId === rosterId)!;
    const hero = heroLookup[current().heroId];
    const signature = pendingSignature(hero, current());
    if (signature) next = grantOfferedMove(next, rosterId, signature);
  }
  return next;
}
