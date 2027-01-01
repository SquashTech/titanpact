// How each Reader is met at the fire of their own chapter (docs/readers.md §4a), beat by beat. Points are measured
// from where the party stops: the fire burns at (-68, -8), and `up` is the road on to the Guardian.

export interface MeetSpot {
  x: number;
  y: number;
}
export type MeetActor = 'reader' | 'hero' | 'lead';
export type Emote = 'alarm' | 'ask' | 'dots' | 'heart';

export type MeetBeat =
  | { say: string; by?: 'quill' }
  /** `up`: this far on along the road. `on`: the next beat doesn't wait for it. */
  | { walk: MeetActor; to: readonly MeetSpot[] | { up: number }; pace?: number; on?: boolean }
  | { emote: Emote; who: MeetActor }
  | { hop: MeetActor; times?: number }
  /** The view follows someone, or comes back to the fire. */
  | { look: MeetActor | 'fire' | { up: number } }
  /** The ink takes the hero where it stands. */
  | { ink: true }
  | { puff: MeetActor | { up: number }; colour?: 'element' | 'ink' }
  /** Steps out of nowhere. */
  | { appear: 'reader' | 'hero' }
  | { shake: true }
  | { rain: boolean }
  | { wait: number };

export interface Meeting {
  /** Where they are as the party walks in; none is out of sight. */
  reader: MeetSpot | null;
  hero: MeetSpot | null;
  /** Said first, by the first Reader a campaign meets: shut in too, and never left. */
  first?: string;
  beats: readonly MeetBeat[];
}

/** Quill, when the first of them is met. That he can always tell one is the clue to what he is (docs/readers.md §2). */
export const QUILL_TELLS = "That's a Reader, like you! I can always tell. I've never known how.";

const SEAT = { x: -138, y: 12 };
const BY_FIRE = { x: -68, y: 44 };
const BACK = { x: -68, y: -58 };

/** By gym id. */
export const MEETINGS: Record<string, Meeting> = {
  light: {
    reader: { x: -112, y: 32 },
    hero: BACK,
    first: 'Did the Inkmaster shut you in too? I only stopped here for the night. That was ages ago.',
    beats: [
      { say: 'Quiet, now. Sunup has only just dropped...' },
      { hop: 'hero', times: 2 },
      { shake: true },
      { emote: 'alarm', who: 'lead' },
      { say: '...off. Good morning, Sunup.' },
      { walk: 'hero', to: [BY_FIRE, { x: 0, y: -24 }], pace: 150 },
      { walk: 'hero', to: { up: 190 }, pace: 170, on: true },
      { look: { up: 130 } },
      { say: "Not the Guardian! Don't you dare wake the Guardian!" },
      { ink: true },
      { emote: 'alarm', who: 'reader' },
      { walk: 'hero', to: { up: 520 }, pace: 200 },
      { look: 'fire' },
      { emote: 'dots', who: 'reader' },
      { say: 'Sit. Sleep. Then go and get my rooster back.' },
    ],
  },
  steel: {
    reader: SEAT,
    hero: { x: 2, y: -44 },
    first: 'Inkmaster shut you in too, then. Me, I got this far and found a forge. Stayed.',
    beats: [
      { hop: 'hero', times: 2 },
      { say: 'Dozer. No.' },
      { hop: 'hero', times: 3 },
      { say: 'Dozer.' },
      { walk: 'hero', to: { up: 560 }, pace: 330, on: true },
      { look: { up: 90 } },
      { wait: 1500 },
      { shake: true },
      { emote: 'alarm', who: 'lead' },
      { look: 'fire' },
      { say: 'That was the Guardian.' },
      { shake: true },
      { wait: 500 },
      { shake: true },
      { emote: 'dots', who: 'reader' },
      { say: "Gone quiet. Dozer's never quiet." },
      { walk: 'reader', to: [BY_FIRE], pace: 70 },
      { say: 'Eat something. Then bring Dozer home.' },
    ],
  },
  arcane: {
    reader: { x: -120, y: 30 },
    hero: { x: -28, y: -52 },
    first: 'Did the Inkmaster shut you in too? I was on my way out, and then I found all this Mana!',
    beats: [
      { hop: 'hero' },
      { say: "Stop! Nobody breathe! Potluck's about to do something!" },
      { emote: 'dots', who: 'hero' },
      { wait: 500 },
      { say: 'Any second...' },
      { hop: 'hero', times: 3 },
      { puff: 'hero', colour: 'element' },
      { shake: true },
      { walk: 'hero', to: { up: 600 }, pace: 620, on: true },
      { emote: 'alarm', who: 'lead' },
      { hop: 'reader', times: 2 },
      { say: 'Did you see how far that went?' },
      { walk: 'reader', to: [BY_FIRE, { x: -20, y: 30 }, { x: -6, y: -30 }], pace: 130 },
      { look: { up: 120 } },
      { puff: { up: 200 }, colour: 'ink' },
      { emote: 'ask', who: 'reader' },
      { say: "Oh. That's where the Guardian lives." },
      { look: 'fire' },
      { say: 'Get Potluck back for me! I never saw what was in the pot!' },
    ],
  },
  fire: {
    reader: SEAT,
    hero: { x: -24, y: -50 },
    beats: [
      { say: 'You look cold! Taper, warm them up!' },
      { walk: 'hero', to: [{ x: -24, y: -2 }], pace: 90 },
      { puff: 'lead', colour: 'element' },
      { hop: 'lead', times: 3 },
      { emote: 'alarm', who: 'lead' },
      { say: "Ha! There, that's better. Now go and light the road for them!" },
      { walk: 'hero', to: { up: 70 }, pace: 110 },
      { look: { up: 110 } },
      { puff: 'hero', colour: 'element' },
      { walk: 'hero', to: { up: 150 }, pace: 110 },
      { puff: 'hero', colour: 'element' },
      { walk: 'hero', to: { up: 215 }, pace: 110 },
      { ink: true },
      { walk: 'hero', to: { up: 560 }, pace: 180 },
      { look: 'fire' },
      { emote: 'ask', who: 'reader' },
      { say: 'Something put Taper out. Nobody puts Taper out!' },
      { hop: 'reader', times: 2 },
      { say: 'I like them already. Save some of them for me!' },
    ],
  },
  water: {
    reader: SEAT,
    hero: { x: 40, y: -40 },
    beats: [
      { rain: true },
      { say: 'Evening. Mind the penguin.' },
      { walk: 'hero', to: [{ x: 34, y: -12 }], pace: 50 },
      { emote: 'heart', who: 'hero' },
      { emote: 'dots', who: 'lead' },
      { say: "That's Mizzle. So's the rain." },
      { walk: 'hero', to: { up: 210 }, pace: 90 },
      { rain: false },
      { say: "There, see? Off it goes. You'll dry." },
      { look: { up: 130 } },
      { ink: true },
      { rain: true },
      { shake: true },
      { walk: 'hero', to: { up: 560 }, pace: 190 },
      { rain: false },
      { look: 'fire' },
      { emote: 'dots', who: 'reader' },
      { say: 'Forty years at sea, and I never saw weather like that.' },
      { say: "Fetch my penguin, friend. I'll put the kettle on." },
    ],
  },
  shadow: {
    reader: null,
    hero: null,
    beats: [
      { wait: 500 },
      { emote: 'ask', who: 'lead' },
      { appear: 'hero' },
      { walk: 'hero', to: [{ x: 60, y: -10 }, { x: 28, y: 4 }], pace: 260 },
      { hop: 'lead' },
      { walk: 'hero', to: [{ x: -10, y: -34 }], pace: 280 },
      { walk: 'hero', to: { up: 180 }, pace: 260, on: true },
      { emote: 'alarm', who: 'lead' },
      { appear: 'reader' },
      { say: 'Count your pockets.' },
      { emote: 'ask', who: 'lead' },
      { say: 'Count them again.' },
      { look: { up: 120 } },
      { ink: true },
      { walk: 'hero', to: { up: 540 }, pace: 210 },
      { look: 'fire' },
      { emote: 'dots', who: 'reader' },
      { say: 'Hm. Somebody has stolen my thief.' },
      { say: "Steal Pilfer back, and you can keep the spoons. They're yours." },
    ],
  },
  spirit: {
    reader: SEAT,
    hero: { x: -8, y: -36 },
    beats: [
      { say: "Shh, dear. Tarry's setting off for the top." },
      { walk: 'hero', to: { up: 56 }, pace: 12, on: true },
      { wait: 2200 },
      { emote: 'dots', who: 'lead' },
      { wait: 900 },
      { say: 'Since Tuesday.' },
      { look: { up: 60 } },
      { ink: true },
      { walk: 'hero', to: { up: 560 }, pace: 520 },
      { emote: 'alarm', who: 'lead' },
      { look: 'fire' },
      { emote: 'ask', who: 'reader' },
      { say: 'Well. That was never Tarry.' },
      { walk: 'reader', to: [BY_FIRE], pace: 34 },
      { say: "Go and see, would you? I'd come along, but I've only just sat down." },
    ],
  },
  nature: {
    reader: SEAT,
    hero: { x: -28, y: -54 },
    beats: [
      { say: 'Hold still! Bumble thinks you might be a flower.' },
      { walk: 'hero', to: [{ x: 52, y: -6 }, { x: 44, y: 40 }, { x: -26, y: 44 }, { x: -18, y: -14 }, { x: 14, y: -22 }], pace: 170 },
      { emote: 'heart', who: 'hero' },
      { say: "You are! Oh, that's lovely. I had you down as a shrub." },
      { walk: 'hero', to: { up: 200 }, pace: 140, on: true },
      { look: { up: 130 } },
      { wait: 1300 },
      { ink: true },
      { walk: 'hero', to: { up: 560 }, pace: 190 },
      { look: 'fire' },
      { emote: 'ask', who: 'reader' },
      { say: 'Bumble?' },
      { wait: 700 },
      { say: "I can always hear Bumble. You'll listen out, won't you? It's a sort of hum." },
    ],
  },
};
