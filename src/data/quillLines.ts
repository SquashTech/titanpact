// What Quill says before the campaign has a save: the frame, one tap a line, then the starter pick.

export const QUILL_INTRO: readonly string[] = [
  'Ah, it seems the Inkmaster has trapped you in here as well.',
  'This is his storybook. Every place in it ends with a Guardian, and past the last one is the way out.',
  "Nobody gets there alone. I'll teach you everything I know.",
];

export const QUILL_STARTER_ASK = 'First, a partner. Fire beats Nature, Nature beats Water, and Water beats Fire.';

/** Quill's word on each starter, once it is picked. */
export const QUILL_ON_STARTER: Record<string, string> = {
  cinderKnight: 'Cinder hits the hardest of the three, and sets foes burning.',
  tidecaller: 'Riptide shields the team. Slower to win, harder to beat.',
  sprig: "Sprig mends itself, and its seeds hit twice as hard while it's mending.",
};
