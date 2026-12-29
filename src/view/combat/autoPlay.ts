// Round playback speed: the console's two Auto keys, and the one place their
// setting is remembered. A preference, not a record of play, so it lives beside
// the audio prefs in its own key rather than in the Profile.

export type AutoPlayMode = 'off' | 'auto' | 'fast';

const STORAGE_KEY = 'titanpact.autoplay';

/** Pause between auto-advanced beats. `auto` is a reading pace; `fast` is for a player who already knows what a round says. */
export const AUTO_PLAY_STEP_MS: Record<Exclude<AutoPlayMode, 'off'>, number> = {
  auto: 550,
  fast: 120,
};

/** From a move's declaration to its hit: the cast's travel (MoveFxLayer CAST), and no tap between them. */
export const WIND_UP_MS = 600;
export const SIGNATURE_WIND_UP_MS = 780;
export const FAST_WIND_UP_MS = 200;
/** A tap this soon after a hit lands by itself was meant to hurry it, so it never skips what it did. */
export const LANDED_GRACE_MS = 260;

/** The least an item's firing beat holds, the length of its pop (activeItems.css item-pop). */
export const ITEM_POP_MS = 700;

/** Added to a beat that lands a move: what it did is what a round is about, so it holds longest. */
export const AUTO_PLAY_CAST_MS: Record<Exclude<AutoPlayMode, 'off'>, number> = {
  auto: 350,
  fast: 0,
};

export function readAutoPlayMode(): AutoPlayMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === 'auto' || raw === 'fast' ? raw : 'off';
  } catch {
    // Private-mode Safari throws on localStorage access.
    return 'off';
  }
}

export function writeAutoPlayMode(mode: AutoPlayMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* Storage unavailable — the setting still holds for the session. */
  }
}
