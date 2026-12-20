// Location selection and encounter biasing (docs/locations.md). A Location
// changes WHO you fight, never how the fight resolves.

import type { TypeId } from '../engine/content';
import type { HeroLookup } from '../engine/state';
import { createRng, nextFloat, type RngState } from '../engine/rng/seededRng';
import { ACT_ONE_LOCATION_ID, FINALE_LOCATION_ID, ITINERARY_POOL_IDS, locations, type LocationDefinition } from '../data/locations';
import type { PoolBias } from './enemyGen';
import { SEAL_ACTS, type RunState } from './state';

/**
 * Where a fight outside a run stands — the Trials and the Gauntlet borrow a run's places for their
 * backdrop and music only. Every Location but the Threshold, which is the finale's.
 */
export function arenaLocationIds(): string[] {
  return Object.keys(locations).filter((id) => id !== FINALE_LOCATION_ID && !locations[id].campaignOnly);
}

/**
 * Where a Trial of `type` stands: a Location that LEADS with the type (its first spawn type — the
 * Frozen Reach for Frost, the Holy Sanctum for Light), else the base Location holding it, since the
 * base five partition the fourteen (docs/titanspawn-overhaul.md §3). Null for Ink.
 */
export function locationForType(type: TypeId): string | null {
  // Basic belongs to no place, so it stands in the first.
  if (type === 'Basic') return ACT_ONE_LOCATION_ID;
  const all = Object.values(locations).filter((l) => !l.campaignOnly);
  return (all.find((l) => l.spawnTypes?.[0] === type) ?? all.find((l) => !l.fromCycle && l.spawnTypes?.includes(type)))?.id ?? null;
}

/**
 * `RunState.locationIds` is a HISTORY, index 0 = Act 1: a run knows where it has been and where
 * it stands, never where it is going. Every seal act after the first is drawn at random as it
 * opens (`seatNextLocation`); the finale is seated by `advanceToNextAct`. True while the current
 * act has no location yet.
 */
export function locationDue(run: RunState): boolean {
  return run.actNumber <= SEAL_ACTS && run.locationIds.length < run.actNumber;
}

/**
 * The seal locations a run may stand in: every base one, plus each a Cycle up to this run's has
 * granted (`LocationDefinition.fromCycle`, docs/cycles.md §6). Read once, where the pool is read —
 * omitted, it is Cycle I's, the base game.
 */
export function locationPool(cycle = 1): string[] {
  return Object.keys(locations).filter((id) => {
    const { fromCycle, lostFromCycle, campaignOnly } = locations[id];
    return id !== FINALE_LOCATION_ID && !campaignOnly && (!fromCycle || fromCycle <= cycle) && (!lostFromCycle || cycle < lostFromCycle);
  });
}

/**
 * Where Act 1 stands: Wild's Edge, until a Cycle opens the run somewhere else
 * (`LocationDefinition.actOneFromCycle`, docs/cycles.md §3) — the Frozen Reach from the Long
 * Winter on. The latest such Cycle reached wins.
 */
export function actOneLocationFor(cycle: number): string {
  const opening = Object.values(locations)
    .filter((l) => l.actOneFromCycle !== undefined && l.actOneFromCycle <= cycle)
    .sort((a, b) => b.actOneFromCycle! - a.actOneFromCycle!)[0];
  return opening?.id ?? ACT_ONE_LOCATION_ID;
}

/** Every seal location in the pool not yet visited — a location is never visited twice in one run. */
export function unvisitedLocationIds(visited: readonly string[], pool: readonly string[] = locationPool()): string[] {
  return pool.filter((id) => !visited.includes(id));
}

/**
 * Seats the current act's place: one of what is left, drawn flat off `seed` (docs/locations.md §1).
 * Unchanged when none is due or none is left.
 */
export function seatNextLocation(run: RunState, seed: number, pool: readonly string[] = locationPool()): RunState {
  if (!locationDue(run)) return run;
  const remaining = unvisitedLocationIds(run.locationIds, pool);
  if (remaining.length === 0) return run;
  const { value } = nextFloat(createRng(seed));
  return { ...run, locationIds: [...run.locationIds, remaining[Math.floor(value * remaining.length)]] };
}

/**
 * A whole run's places drawn at once — index 0 Wild's Edge, the last the Threshold, acts 2-5
 * without replacement — for a fixture or a dev route that stands a run past the draws it
 * would have made. A played run walks `seatNextLocation` instead;
 * the shape is the same, so exactly one pool location goes unvisited either way, which is the
 * sixth seal (docs/lore.md §5).
 */
export function generateItinerary(seed: number): string[] {
  let rng: RngState = createRng(seed);
  const remaining = [...ITINERARY_POOL_IDS];
  const itinerary: string[] = [ACT_ONE_LOCATION_ID];

  while (itinerary.length < SEAL_ACTS && remaining.length > 0) {
    const { value, nextState } = nextFloat(rng);
    rng = nextState;
    itinerary.push(remaining.splice(Math.floor(value * remaining.length), 1)[0]);
  }
  // A pool shorter than the run would slide the finale off act 6; locationForAct's
  // fallback, made explicit so the last index stays the last index.
  while (itinerary.length < SEAL_ACTS) itinerary.push(ACT_ONE_LOCATION_ID);
  itinerary.push(FINALE_LOCATION_ID);

  return itinerary;
}

/**
 * The base seal locations a run never visited — the seals that held (docs/lore.md §5). Exactly
 * one in the base game; a run that stood in a bought Location leaves two of the base six shut.
 */
export function unbrokenSealLocationIds(itinerary: readonly string[]): string[] {
  return ITINERARY_POOL_IDS.filter((id) => !itinerary.includes(id));
}

/** Falls back to Act 1's location: throwaway RunStates have no itinerary. */
export function locationForAct(itinerary: readonly string[], actNumber: number): LocationDefinition {
  return locations[itinerary[actNumber - 1]] ?? locations[ACT_ONE_LOCATION_ID];
}

/** Empty for a null (all-types) affinity. */
export function affinityHeroIds(location: LocationDefinition, pool: HeroLookup): string[] {
  const { affinity } = location;
  if (!affinity) return [];
  return Object.values(pool)
    .filter((hero) => hero.types.some((type) => affinity.includes(type)))
    .map((hero) => hero.id);
}

/** `slots` is "all but one": the last slot is a wildcard from the whole pool — a weighting, not a filter. */
export function locationBias(location: LocationDefinition, pool: HeroLookup, heroCount: number): PoolBias | undefined {
  const preferredIds = affinityHeroIds(location, pool);
  if (preferredIds.length === 0) return undefined;
  return { preferredIds, slots: Math.max(0, heroCount - 1) };
}
