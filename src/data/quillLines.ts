// What Quill says before the campaign has a save: the frame, one tap a line, then the starter pick.

export const QUILL_INTRO: readonly string[] = [
  'Ah, the Inkmaster has trapped you in here as well. This is his storybook, and the only way out is its last page.',
  "You're a Reader, though! The Heroes in here will fight for you. Let me call some over.",
];

/** Once the three stand on the grass: the player taps one to read its card. */
export const QUILL_CHOOSE = "Choose which one you'd like to take with you.";
/** The partner chosen, as the two walk off down the path. */
export const quillSetOff = (hero: string) => `${hero} it is! Stay close.`;
/** With his gift of the starter's own essence, ahead of the tree's lesson. */
export const quillEssence = (hero: string, element: string) => `I've been saving this ${element} essence for ${hero}. Open it, and I'll show you what it does.`;
/** Over the element chart, ahead of the first recruit. */
export const QUILL_ELEMENTS = "Every hero has an element. Hit one with what it's weak to, and it hurts twice as much.";

/** Quill's word on each starter, once it is picked. */
export const QUILL_ON_STARTER: Record<string, string> = {
  cinderKnight: 'Cinder is the sturdiest of the three. It hits hard and sets foes burning.',
  tidecaller: 'Riptide is the quickest of the three. It strikes first and shields its partner.',
  sprig: 'Sprig keeps the whole team mended, and its magic is the strongest of the three.',
};

/** Quill at each interlude (docs/campaign.md §17); {place} is the dungeon it guards. */
export const QUILL_INTERLUDE: Record<string, { name: string; intro: string; again: string; won: string }> = {
  quillsChallenge: {
    name: "Quill's Challenge",
    intro: "The ink won't open the way to the {place} until you beat me. So beat me. It won't let me hold back.",
    again: "Not yet. Come back stronger. I'll be here; I don't get a choice.",
    won: "The way to the {place} is open. These two would rather walk with you, but the ink isn't done with them yet.",
  },
  quillsRematch: {
    name: "Quill's Rematch",
    intro: "It's made me stand here again, and it picked the rest of my team this time: every one chosen against yours.",
    again: 'It knew your weaknesses before you did. Come back once you know them better.',
    won: "It's letting you through. The first three chapters have a Rank III now, too, and their Guardians are worse for it. Take this lot along: none of them wanted this fight either.",
  },
  quillsLastChallenge: {
    name: "Quill's Last Challenge",
    intro: "The last team it will ever give me, and it took its time: every one evolved, every one armed. The {place} is behind us.",
    again: "It wrote them to win. You'll have to be better than the writing.",
    won: "That was everything it had to give me, and it's let the starters go. Next time it won't need a team. It'll just need me.",
  },
};
