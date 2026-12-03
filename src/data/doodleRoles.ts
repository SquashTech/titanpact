// What each Doodle role plays (docs/doodles.md §3): rules that raise one kind of move at its
// moment, read by run/ai.ts. A rule never scripts a fight; with no rule holding, a role plays the
// type chart like any enemy.

import type { DoodleRole } from '../engine/content';

/** The kinds of move a rule can prefer, read off the move and the board (run/ai.ts `hasTrait`). */
export type RoleMoveTrait = 'setsField' | 'redirects' | 'heals' | 'shields' | 'hexes' | 'detonates' | 'inkHit';

export interface RoleRule {
  prefer: RoleMoveTrait;
  /** Its active partner stands under this share of its max HP. */
  partnerHpBelow?: number;
  /** The caster is under this share of its own. */
  selfHpBelow?: number;
}

export const ROLE_PROFILES: Record<DoodleRole, readonly RoleRule[]> = {
  kindler:   [{ prefer: 'setsField' }],
  bodyguard: [{ prefer: 'redirects', partnerHpBelow: 0.75 }, { prefer: 'shields', selfHpBelow: 0.5 }],
  mender:    [{ prefer: 'heals', partnerHpBelow: 0.6 }, { prefer: 'shields', partnerHpBelow: 0.9 }],
  popper:    [],
  swelling:  [{ prefer: 'shields', selfHpBelow: 0.5 }],
  hexer:     [{ prefer: 'detonates' }, { prefer: 'hexes' }],
  scribble:  [{ prefer: 'inkHit' }],
};
