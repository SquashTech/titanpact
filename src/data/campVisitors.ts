// Who comes to the camp between expeditions (docs/campaign.md §8b). A resident is a Doodle that
// followed the party home once its chapter's Rank I fell; Quill is always about. Each brings one kind
// of gift, every time. A resident's id is its Doodle line's, which is also its art.

export type GiftKind = 'box' | 'candy' | 'paint';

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
    id: 'gnubble',
    name: 'Gnubble',
    gift: 'box',
    home: 'wildsEdge',
    hello: 'You got past the Manticore! Nobody gets past the Manticore. Can I stay with you?',
    lines: ['I dug this up at the edge of the woods. It smells like you lot.', 'I sat on it until you got back, so nobody took it.', 'It is heavy. I carried it on my head.'],
    idle: 'I will guard the fire. I am good at standing.',
  },
  {
    id: 'burrfox',
    name: 'Burrfox',
    gift: 'box',
    home: 'forbiddenForest',
    hello: "You beat me fair! The Forest is lonely without its Guardian. Can I live here?",
    lines: ['This got stuck in my fur on the way back. It hums!', 'Found it under a root. Finders keepers, so now it is yours.', 'I sniffed it out all by myself. Open it!'],
    idle: 'Your fire is nicer than the Forest.',
  },
  {
    id: 'boilerpop',
    name: 'Boilerpop',
    gift: 'candy',
    home: 'moltenFoundry',
    hello: 'Nobody stokes me at the Foundry any more. Your fire is warm. I am staying.',
    lines: ['I baked a candy in my belly! One bite and a hero catches up.', 'Hot from the boiler. Give it to whoever is lagging.', 'Too many candies again. Here, before I pop.'],
    idle: 'Hiss. That means happy.',
  },
  {
    id: 'staticrab',
    name: 'Staticrab',
    gift: 'box',
    home: 'stormCoast',
    hello: 'Snip snap! You won the Coast, so I scuttled after you. I live here now.',
    lines: ['Washed up on the beach. I grabbed it before the gulls did.', 'Salvage! Mostly sparkly. A bit fishy.', 'The storm dropped this. My claws are too small to open it.'],
    idle: 'Snip. Snap. Zzzt.',
  },
  {
    id: 'peekaboo',
    name: 'Peekaboo',
    gift: 'box',
    home: 'blightedShrine',
    hello: "Boo! Sorry. You weren't scared of me at the Shrine, so I followed you.",
    lines: ['Take this box away, please. It keeps looking at me.', 'Found it in the dark. It rattles when nobody is watching.', 'I hid it from the Inkmaster. Open it before he notices.'],
    idle: '...peekaboo.',
  },
];

export const campVisitors: Record<string, CampVisitorDefinition> = Object.fromEntries(CAMP_VISITORS.map((v) => [v.id, v]));
