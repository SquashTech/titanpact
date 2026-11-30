// The Camp's doors (docs/guild-hall-overhaul.md §10): each a bundle of rewards the game already has.
// One door is always a Mend bundle; the other two are drawn, distinct, from CAMP_BUNDLES.

import type { CampBundle } from '../run/camp';

/** The Mend door: a whole roster and one item of three (docs/seats-and-copies.md §4). */
export const MEND_BUNDLES: readonly CampBundle[] = [
  { id: 'mendItem', pieces: [{ kind: 'mend' }, { kind: 'gear', take: 1, of: 3 }] },
];

/** Doors no longer rolled, kept so a Camp saved on one still opens. */
export const RETIRED_BUNDLES: readonly CampBundle[] = [
  { id: 'mendBlessing', pieces: [{ kind: 'mend' }, { kind: 'blessing' }] },
];

/** The fallback Mend door, when the rider has nobody to take it. */
export const PLAIN_MEND: CampBundle = { id: 'mend', pieces: [{ kind: 'mend' }] };

/** The other two doors, each about one full reward. */
export const CAMP_BUNDLES: readonly CampBundle[] = [
  { id: 'item', pieces: [{ kind: 'gear', take: 1, of: 3 }] },
  { id: 'gear', pieces: [{ kind: 'gear', take: 2, of: 4 }] },
  { id: 'itemBlessing', pieces: [{ kind: 'gear', take: 1, of: 3 }, { kind: 'blessing' }] },
];
