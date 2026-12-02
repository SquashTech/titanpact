// The Camp (docs/guild-hall-overhaul.md §3, §10): the forced row before the Guardian, three doors,
// each a bundle of rewards; one is taken.

import { CAMP_BUNDLES, MEND_BUNDLES, PLAIN_MEND, RETIRED_BUNDLES } from '../data/campBundles';
import { rollEquipmentDrops } from '../data/equipment';
import { canBless } from './blessings';
import { ITEM_RICH_ACTS } from './map';
import { rarityWeightsFor } from './equipment';
import type { RunState } from './state';

export type CampPiece =
  | { kind: 'mend' }
  /** `take` pieces chosen of `of` on the act's standard curve, each into a seat. */
  | { kind: 'gear'; take: number; of: number }
  | { kind: 'blessing' };

export interface CampBundle {
  id: string;
  pieces: readonly CampPiece[];
}

export const CAMP_DOOR_COUNT = 3;

const BUNDLES_BY_ID: Readonly<Record<string, CampBundle>> = Object.fromEntries(
  [...MEND_BUNDLES, PLAIN_MEND, ...CAMP_BUNDLES, ...RETIRED_BUNDLES].map((bundle) => [bundle.id, bundle])
);

export function campBundle(id: string): CampBundle | undefined {
  return BUNDLES_BY_ID[id];
}

/** Whether every piece of a bundle has somebody to take it: a Blessing a hero without one. */
export function bundleOpen(run: RunState, bundle: CampBundle): boolean {
  return bundle.pieces.every((piece) => {
    if (piece.kind === 'blessing') return run.roster.some(canBless);
    return true;
  });
}

/** The Camp's three doors: a Mend bundle first (a plain Mend after ITEM_RICH_ACTS), then two distinct others, each one somebody can take. */
export function rollCampDoors(run: RunState, random: () => number = Math.random): string[] {
  const mends = run.actNumber > ITEM_RICH_ACTS ? [] : MEND_BUNDLES.filter((bundle) => bundleOpen(run, bundle));
  const mend = mends.length > 0 ? mends[Math.floor(random() * mends.length)] : PLAIN_MEND;
  const pool = CAMP_BUNDLES.filter((bundle) => bundleOpen(run, bundle));
  const others: string[] = [];
  while (others.length < CAMP_DOOR_COUNT - 1 && pool.length > 0) others.push(pool.splice(Math.floor(random() * pool.length), 1)[0].id);
  return [mend.id, ...others];
}

/** `count` pieces on the act's standard curve. */
export function rollCampGear(actNumber: number, count: number, random: () => number = Math.random, fields?: ReadonlySet<string>): string[] {
  return rollEquipmentDrops(count, rarityWeightsFor(actNumber, 'standard'), random, fields).map((item) => item.id);
}
