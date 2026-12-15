// The Rival (docs/guardian-pairs.md): one hero chosen at the run's start who stands beside every
// Guardian, the same hero on the same Evolution path each chapter, grown to the Guardian's level.

import type { HeroLookup } from '../engine/state';
import { typeChart } from '../data/typechart';
import { resolveTypeMult } from '../engine/damage/typeMult';
import { createRng, nextFloat } from '../engine/rng/seededRng';

export interface Rival {
  heroId: string;
  /** Fixes the rival's path and kit across the run's chapters. */
  seed: number;
}

export const RIVAL_ROSTER_PREFIX = 'rival-';

export function rivalRosterId(heroId: string): string {
  return `${RIVAL_ROSTER_PREFIX}${heroId}`;
}

/** Like a rival who picks the starter that beats yours: a hero whose own type hits the first drafted hero hard, if any does. */
export function chooseRival(seed: number, draftedIds: readonly string[], pool: HeroLookup): Rival | null {
  const candidates = Object.keys(pool).filter((id) => !draftedIds.includes(id)).sort();
  if (candidates.length === 0) return null;
  const lead = pool[draftedIds[0]];
  const counters = lead ? candidates.filter((id) => pool[id].types.some((type) => resolveTypeMult(typeChart, type, lead.types) >= 2)) : [];
  const from = counters.length > 0 ? counters : candidates;
  const { value, nextState } = nextFloat(createRng(seed));
  return { heroId: from[Math.floor(value * from.length)], seed: Math.floor(nextFloat(nextState).value * 0x7fffffff) };
}
