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
export const quillEssence = (hero: string, element: string) => `I've been saving this ${element} essence for ${hero}. Any other ${element} Hero you meet can use all of it too! Take it, and I'll show you what it does.`;
/** Over the element chart, back at camp with two heroes. */
export const QUILL_ELEMENTS = "Every hero has an element. Hit one with what it's weak to, and it hurts twice as much.";

/** Fang, out of the trees after the opening fight. */
export const QUILL_FANG: readonly string[] = [
  "Somebody's hiding in there! Wait, I know that one. That's Fang, a hero like the others.",
  "Oh no, that's the Inkmaster's ink. It makes a hero fight for him! But it's only just caught Fang, so it hasn't got a proper hold.",
  "Paint takes ink off, and you've just won some. Go on, wash Fang clean!",
];

/** The first hero met in the ink, one tap a line: the ink takes hold after the first. `forked`: another path stands beside it. `kept`: on a map, where the win alone brings the hero along for good. */
export const quillRescue = (hero: string, forked: boolean, kept: boolean): readonly string[] => [
  `Wait, I know that one. That's ${hero}, a hero like the others!`,
  `Oh no. The ink has a far deeper hold on ${hero} than it had on Fang. We'll have to fight, and an inked hero is tougher than any Doodle.`,
  ...(kept
    ? [`Win, and the ink lets go. A little Paint washes off the rest, and ${hero} walks with us!`, `And if we fall, ${hero} will still be here. We can come back and try again.`]
    : [`Win, and the ink lets go. ${hero} will follow you from there, but won't be fit to fight.`, `Then beat the Guardian, and a little Paint washes off the rest. Fall before that, and the ink takes ${hero} back.`]),
  ...(forked ? ["It's a hard fight. If the party is hurting, take the other path."] : []),
];

/** The first fork with a hero in the ink either side. */
export const quillChoice = (one: string, other: string): readonly string[] => [
  `There are two of them this time! The ink has ${one} and ${other}.`,
  "We can only reach one before the other is dragged off. Don't worry. We'll run into whoever we leave another day.",
  "Have a good look at them both, and go for the one you'd most like with us. If the party is hurting, there's a way between.",
];

/** Who keeps the Shop, by Doodle line. */
export const KEEPER = { id: 'nibbit', name: 'Nibbit' };

/** Quill at the stop where the keeper is cornered. */
export const QUILL_KEEPER: readonly string[] = [
  "That's Nibbit! Nobody in this book mixes better paint.",
  "But Nibbit sells it to Heroes, and the Inkmaster hates that. He's sent his Doodles to put a stop to it!",
  "Win here, and Nibbit is safe. We could use a Shop at camp.",
];

/** The keeper, saved. */
export const KEEPER_SAVED: readonly string[] = [
  'You beat them! They were going to pour my paint in the river.',
  "I'll set up my stall at your camp. Come and see me when you're home, and bring your Paint!",
];

/** Quill either side of the first Reader met at a Rest. */
export const quillAtFire = (reader: string, element: string): { before: string; after: string } => ({
  before: `Somebody's at the fire! That's ${reader}, a Reader like you. I can always tell. I've never known how.`,
  after: `The Inkmaster shut other Readers in this book before you. Each one stopped at a chapter, for love of one element. ${reader}'s is ${element}.`,
});

/** The first Reader in the way, one tap a line. That he can always tell one is the clue to what he is (docs/readers.md §2). */
export const quillReader = (reader: string, element: string): readonly string[] => [
  `Somebody's up ahead! That's ${reader}, a Reader like you. I can always tell. I've never known how.`,
  'The Inkmaster shut other Readers in this book before you. Each one stopped at a chapter, and never left it.',
  `They all fell for one element, and every Hero they call fights around it. ${reader}'s is ${element}.`,
  "Doodles just swing. A Reader thinks like you do: their Heroes gang up, trade places, and go for whoever's weak to them.",
  `The next chapter stays shut until you beat ${reader}. Losing costs you nothing, so go and see what you're up against!`,
];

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
    won: "It's letting you through. Chapters 2, 3 and 4 have a Rank III now, too, and their Guardians are worse for it. None of this lot wanted that fight either.",
  },
  quillsLastChallenge: {
    name: "Quill's Last Challenge",
    intro: "The last team it will ever give me, and it took its time: every one evolved, every one armed. The {place} is behind us.",
    again: "It wrote them to win. You'll have to be better than the writing.",
    won: "That was everything it had to give me, and it's let the starters go. Next time it won't need a team. It'll just need me.",
  },
};
