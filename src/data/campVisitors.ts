// Who comes to the camp between expeditions (docs/campaign.md §8b). A resident moves in once its
// chapter's Rank I falls; Quill is always about. Each brings one kind of gift, every time.

export type GiftKind = 'box' | 'candy' | 'paint' | 'eraser';

export interface CampVisitorDefinition {
  id: string;
  name: string;
  gift: GiftKind;
  /** The dungeon whose first clear brings them to live at camp; null for Quill, who just turns up. */
  home: string | null;
  /** What they say on arrival with a gift, one picked a visit. */
  lines: readonly string[];
  /** What they say once the gift is taken and they are only hanging about. */
  idle: string;
  /** Their first words, the visit they move in. */
  hello?: string;
}

export const CAMP_VISITORS: readonly CampVisitorDefinition[] = [
  {
    id: 'quill',
    name: 'Quill',
    gift: 'paint',
    home: null,
    lines: ["I mixed some paint from the Inkmaster's spills. Don't tell him.", 'Every page you finish, he writes another. Have some colour for it.', 'Left over from the last chapter. It would only dry out on me.'],
    idle: "I'll be here when you get back.",
  },
  {
    id: 'huntress',
    name: 'Hazel',
    gift: 'box',
    home: 'forbiddenForest',
    hello: "You cleared the Forest, so I followed you out. Mind if I stay?",
    lines: ['Found this under a root. It hums when you shake it.', 'The Forest keeps dropping these. Take it before it grows moss.', 'Picked it up on my rounds. Smells like rain.'],
    idle: 'Quiet tonight. I like it.',
  },
  {
    id: 'forgemistress',
    name: 'Brenna',
    gift: 'candy',
    home: 'moltenFoundry',
    hello: 'The Foundry went cold the day you won. Your fire looked warmer.',
    lines: ['Forge-baked. One bite and a hero catches up with the rest.', 'I made too many again. Feed one to whoever is lagging.', 'Still warm. Give it to someone who needs a hand up.'],
    idle: "Fire's good. Don't let it go out.",
  },
  {
    id: 'archmage',
    name: 'Corvin',
    gift: 'box',
    home: 'stormCoast',
    hello: 'The tide washed me up at your tent. I shall consider it fate.',
    lines: ['Salvaged from a wreck. Arcane, mostly. Possibly fish.', 'The storm left this on the shore. I have no use for it.', 'A gift. Do not ask where it came from.'],
    idle: 'Hm. The stars are crooked tonight.',
  },
  {
    id: 'hexwright',
    name: 'Nyx',
    gift: 'eraser',
    home: 'blightedShrine',
    hello: 'The Shrine is quieter without me. Your camp is noisier. Good.',
    lines: ['An eraser. Rub out what you poured, and pour it again.', 'Everyone changes their mind. This makes it cheap.', 'Take it. Mistakes should come off clean.'],
    idle: 'I can wait.',
  },
];

export const campVisitors: Record<string, CampVisitorDefinition> = Object.fromEntries(CAMP_VISITORS.map((v) => [v.id, v]));
