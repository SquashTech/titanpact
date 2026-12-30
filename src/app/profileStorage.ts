// The storage half of the player profile, and the one place that erases everything.
// Rules live in src/run/profile.ts.

import { heroes } from '../data/heroes';
import { progressionTable } from '../data/progression';
import { createProfile, decodeProfile, type Profile } from '../run/profile';
import { withBackfilledWardens } from '../run/wardens';
import { clearSave } from './saveStorage';
import { clearCampaign } from './campaignStorage';

const PROFILE_KEY = 'titanpact.profile';

const knownHeroIds: ReadonlySet<string> = new Set(Object.keys(heroes));
const knownPathIds: ReadonlySet<string> = new Set(
  Object.values(progressionTable.evolutions).flatMap((nodes) => nodes.flatMap((node) => node.paths.map((path) => path.id)))
);

export function readProfile(): Profile {
  let raw: string | null;
  try {
    raw = localStorage.getItem(PROFILE_KEY);
  } catch {
    // Private-mode Safari throws on access; the session still plays, it just does not record.
    return createProfile();
  }
  if (!raw) return createProfile();
  try {
    // A win from before the Wardens seats its band on first read (run/wardens.ts).
    return withBackfilledWardens(decodeProfile(JSON.parse(raw), knownHeroIds, knownPathIds), heroes, progressionTable);
  } catch {
    return createProfile();
  }
}

/**
 * Read, apply, write. The profile is deliberately NOT held in React state: playtime flushes
 * on a timer, and a state update on that timer would re-render the whole tree mid-fight for
 * a number nothing on screen is showing. Screens that display it read it when they open.
 */
export function updateProfile(apply: (profile: Profile) => Profile): Profile {
  const next = apply(readProfile());
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  } catch {
    /* Storage unavailable or full — the session continues unrecorded. */
  }
  return next;
}

/**
 * Erases the campaign, the profile and any parked run. Audio settings are left alone: they are preferences,
 * not a record of play, and wiping them makes a reset feel broken rather than clean. Wait for it before reloading.
 */
export async function eraseAllData(): Promise<void> {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    /* Nothing readable to erase. */
  }
  clearSave();
  await clearCampaign();
}
