// Wall-clock estimate for a run. The sim counts what a run is MADE of — beats to
// watch, actions to declare, screens to pass through — and this file prices each in
// seconds. The counts are measured; the prices are assumptions, and every one is
// here so a playtest can correct it in one place.

/** Every screen a run passes through that the sim can count. */
export type ScreenKind =
  | 'draft'
  | 'mapPick'
  | 'squadSelect'
  | 'fightOpen'
  | 'fightResult'
  | 'levelUp'
  | 'drop'
  | 'offer'
  | 'moveLearned'
  | 'evolution'
  | 'hoard'
  | 'pactSeal'
  | 'actIntro'
  | 'scrollReward'
  | 'recruitReward'
  | 'manaWellReward'
  | 'blessingReward'
  | 'restReward'
  | 'equipmentReward'
  | 'passiveReward'
  | 'forgeReward'
  | 'leyLineReward'
  | 'mentorReward'
  | 'tutorReward'
  | 'scribeReward'
  | 'academyReward'
  | 'patronSeat'
  | 'packReward'
  | 'blacksmith'
  | 'event'
  | 'shop'
  | 'heroFightPick'
  | 'copyPick'
  | 'copyReward';

/**
 * Seconds a player spends on each screen, for a player reading at a normal pace and making the
 * choice the screen asks for. A report screen (level-up, Pact Seal) is its animation plus a tap;
 * a choice screen is the animation plus the comparison it asks for.
 */
export const SCREEN_SECONDS: Record<ScreenKind, number> = {
  draft: 45,
  mapPick: 5,
  squadSelect: 10,
  fightOpen: 5,
  fightResult: 6,
  levelUp: 6,
  drop: 12,
  // A schedule offer at the cap is the replace-or-decline question; below it the move simply
  // lands and the screen is a receipt — one look, one tap.
  offer: 12,
  moveLearned: 4,
  evolution: 30,
  hoard: 12,
  pactSeal: 8,
  actIntro: 8,
  // Three taps on a pick-a-hero screen, no comparison asked: the Forge's price.
  scrollReward: 10,
  // Three types read, one tap, the arrival's beat.
  recruitReward: 12,
  // A pick-a-hero screen, the Forge's price.
  manaWellReward: 10,
  blessingReward: 8,
  // A receipt with one tap on it.
  restReward: 6,
  equipmentReward: 25,
  passiveReward: 20,
  // One tap on a bench of pieces, then an element, the beat over it.
  forgeReward: 10,
  // A pick-a-hero screen, the Mana Well's price.
  leyLineReward: 10,
  mentorReward: 15,
  tutorReward: 30,
  // Two taps on a pick-a-hero screen, no comparison asked: the Forge's price, less.
  scribeReward: 8,
  // Pick a hero, then one of three verbs to read: the old Crucible's price.
  academyReward: 20,
  // The greeting, then a rung's one or two steps: the Academy's price, a step more.
  patronSeat: 25,
  // The pack shown, one tap, then a deal a copy (~3s each).
  packReward: 14,
  blacksmith: 30,
  event: 15,
  // Three doors, then the door's own screen.
  shop: 25,
  // Two or three types read against the roster, one tap.
  heroFightPick: 10,
  // Up to four beaten heroes compared, one tap, then the deal onto the card (~3s).
  copyPick: 15,
  // The two-copy deal, and the Evolution's burst when it lands.
  copyReward: 8,
};

export interface PaceProfile {
  id: string;
  label: string;
  /** Seconds per beat during round playback. */
  beatSeconds: number;
  /** Seconds to declare one hero's action (move + target, or a switch). */
  actionSeconds: number;
  /** Multiplier on SCREEN_SECONDS — a player who knows the screens moves through them faster. */
  screenScale: number;
}

/** src/view/combat/autoPlay.ts AUTO_PLAY_STEP_MS — not imported, since that file touches localStorage. */
const AUTO_STEP_S = 0.5;
const FAST_STEP_S = 0.12;
const RENDER_OVERHEAD_S = 0.08;

/**
 * Three players. `reader` taps every beat and reads it (autoplay off, the default); `auto` holds
 * the Auto key at its reading pace; `veteran` runs Fast and already knows what a round says.
 */
export const PACE_PROFILES: readonly PaceProfile[] = [
  { id: 'reader', label: 'Reader (tap every beat)', beatSeconds: 0.9, actionSeconds: 6, screenScale: 1 },
  { id: 'auto', label: 'Auto', beatSeconds: AUTO_STEP_S + RENDER_OVERHEAD_S, actionSeconds: 4, screenScale: 0.75 },
  { id: 'veteran', label: 'Veteran (Fast)', beatSeconds: FAST_STEP_S + RENDER_OVERHEAD_S, actionSeconds: 2.5, screenScale: 0.5 },
];

export interface TimeCounts {
  fights: number;
  rounds: number;
  beats: number;
  /** Player-side action declarations (one per active hero per round). */
  actions: number;
  screens: Partial<Record<ScreenKind, number>>;
}

export function emptyTimeCounts(): TimeCounts {
  return { fights: 0, rounds: 0, beats: 0, actions: 0, screens: {} };
}

export function addTimeCounts(into: TimeCounts, from: TimeCounts): void {
  into.fights += from.fights;
  into.rounds += from.rounds;
  into.beats += from.beats;
  into.actions += from.actions;
  for (const key of Object.keys(from.screens) as ScreenKind[]) {
    into.screens[key] = (into.screens[key] ?? 0) + (from.screens[key] ?? 0);
  }
}

export interface TimeBreakdown {
  beats: number;
  actions: number;
  screens: number;
  total: number;
}

/** Seconds, split by where they go. */
export function secondsFor(counts: TimeCounts, profile: PaceProfile): TimeBreakdown {
  const beats = counts.beats * profile.beatSeconds;
  const actions = counts.actions * profile.actionSeconds;
  let screens = 0;
  for (const key of Object.keys(counts.screens) as ScreenKind[]) {
    screens += (counts.screens[key] ?? 0) * SCREEN_SECONDS[key] * profile.screenScale;
  }
  return { beats, actions, screens, total: beats + actions + screens };
}
