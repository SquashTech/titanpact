// The Sketchbook's notes (docs/campaign.md §8c): a goal met anywhere in the campaign, paid once from the Sketchbook. First-pass, flagged.

import { gyms } from './gyms';

export type NoteGoal =
  | { kind: 'sketches'; at: number }
  | { kind: 'rescues'; at: number }
  | { kind: 'party'; at: number }
  | { kind: 'level'; at: number }
  | { kind: 'forms'; at: number }
  | { kind: 'rank'; at: number }
  | { kind: 'interlude'; id: string }
  | { kind: 'palette' }
  | { kind: 'chapters'; at: number }
  | { kind: 'elements'; at: number }
  | { kind: 'tree' }
  | { kind: 'armed' };

export type NoteReward = { kind: 'paint' | 'candy' | 'box'; count: number };

export interface SketchbookNote {
  id: string;
  name: string;
  /** What to do, said as the deed. */
  goal: string;
  when: NoteGoal;
  reward: NoteReward;
}

export const sketchbookNotes: readonly SketchbookNote[] = [
  { id: 'firstHire',    name: 'Company',          goal: 'Rescue a hero',                           when: { kind: 'rescues', at: 1 },     reward: { kind: 'candy', count: 1 } },
  { id: 'threeChapters', name: 'Page Turner',     goal: 'Clear three chapters',                    when: { kind: 'chapters', at: 3 },  reward: { kind: 'paint', count: 50 } },
  { id: 'sixChapters',  name: 'Bookworm',         goal: 'Clear six chapters',                      when: { kind: 'chapters', at: 6 },  reward: { kind: 'box', count: 1 } },
  { id: 'tenChapters',  name: 'Cover to Cover',   goal: 'Clear ten chapters',                      when: { kind: 'chapters', at: 10 }, reward: { kind: 'paint', count: 150 } },
  { id: 'fourElements', name: 'Mixed Company',    goal: 'Bring home heroes of four elements',      when: { kind: 'elements', at: 4 },  reward: { kind: 'candy', count: 2 } },
  { id: 'allElements',  name: 'Every Colour',     goal: 'Bring home heroes of all eight elements', when: { kind: 'elements', at: 8 },  reward: { kind: 'box', count: 2 } },
  { id: 'wholeTree',    name: 'Fully Grown',      goal: "Buy everything on a hero's Essence tree", when: { kind: 'tree' },             reward: { kind: 'box', count: 2 } },
  { id: 'rankThree',    name: 'Third Reading',    goal: 'Clear a chapter at Rank III',             when: { kind: 'rank', at: 3 },      reward: { kind: 'box', count: 2 } },
  { id: 'tenSketches',  name: 'Doodler',          goal: 'Sketch 10 Doodles',                       when: { kind: 'sketches', at: 10 }, reward: { kind: 'paint', count: 50 } },
  { id: 'fullParty',    name: 'Full Party',       goal: 'Fill the party to six heroes',            when: { kind: 'party', at: 6 },     reward: { kind: 'box', count: 1 } },
  { id: 'firstForm',    name: 'New Form',         goal: 'Evolve a hero',                           when: { kind: 'forms', at: 1 },     reward: { kind: 'box', count: 1 } },
  { id: 'armed',        name: 'Well Equipped',    goal: 'Give every hero in the party an item',    when: { kind: 'armed' },            reward: { kind: 'candy', count: 2 } },
  { id: 'challenge',    name: 'Quill Bested',     goal: "Win Quill's challenge",                   when: { kind: 'interlude', id: 'quillsChallenge' }, reward: { kind: 'box', count: 1 } },
  { id: 'fiveHires',    name: 'Growing Company',  goal: 'Rescue five heroes',                      when: { kind: 'rescues', at: 5 },     reward: { kind: 'candy', count: 3 } },
  { id: 'level20',      name: 'Seasoned',         goal: 'Raise a hero to level 20',                when: { kind: 'level', at: 20 },    reward: { kind: 'candy', count: 2 } },
  { id: 'palette',      name: 'Fresh Coat',       goal: 'Dress a hero in a Palette',               when: { kind: 'palette' },          reward: { kind: 'candy', count: 1 } },
  { id: 'rankTwo',      name: 'Second Reading',   goal: 'Clear a chapter at Rank II',              when: { kind: 'rank', at: 2 },      reward: { kind: 'paint', count: 75 } },
  { id: 'thirtySketches', name: 'Sketch Artist',  goal: 'Sketch 30 Doodles',                       when: { kind: 'sketches', at: 30 }, reward: { kind: 'paint', count: 100 } },
  { id: 'level30',      name: 'Veteran',          goal: 'Raise a hero to level 30',                when: { kind: 'level', at: 30 },    reward: { kind: 'candy', count: 3 } },
  { id: 'bothForms',    name: 'Two Faces',        goal: "Open both of a hero's forms",             when: { kind: 'forms', at: 2 },     reward: { kind: 'paint', count: 100 } },
  { id: 'rematch',      name: 'Quill Bested Again', goal: "Win Quill's rematch",                   when: { kind: 'interlude', id: 'quillsRematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'tenHires',     name: 'Guild',            goal: 'Rescue ten heroes',                       when: { kind: 'rescues', at: 10 },    reward: { kind: 'paint', count: 100 } },
  { id: 'gymLight', name: "Up and at Them", goal: 'Beat Dawn, Reader of Light', when: { kind: 'interlude', id: 'gym:light' }, reward: { kind: 'box', count: 1 } },
  { id: 'gymSteel', name: "Solid Work", goal: 'Beat Greta, Reader of Steel', when: { kind: 'interlude', id: 'gym:steel' }, reward: { kind: 'box', count: 1 } },
  { id: 'gymArcane', name: "All Spent", goal: 'Beat Fitz, Reader of Arcane', when: { kind: 'interlude', id: 'gym:arcane' }, reward: { kind: 'box', count: 1 } },
  { id: 'gymFire', name: "Put Out", goal: 'Beat Brand, Reader of Fire', when: { kind: 'interlude', id: 'gym:fire' }, reward: { kind: 'box', count: 1 } },
  { id: 'gymWater', name: "Well Sailed", goal: 'Beat Barnaby, Reader of Water', when: { kind: 'interlude', id: 'gym:water' }, reward: { kind: 'box', count: 1 } },
  { id: 'gymShadow', name: "Counted Exits", goal: 'Beat Corvin, Reader of Shadow', when: { kind: 'interlude', id: 'gym:shadow' }, reward: { kind: 'box', count: 1 } },
  { id: 'gymNature', name: "Down to the Roots", goal: 'Beat Fern, Reader of Nature', when: { kind: 'interlude', id: 'gym:nature' }, reward: { kind: 'box', count: 1 } },
  { id: 'gymSpirit',    name: 'No Rush',          goal: 'Beat Edith, Reader of Spirit',            when: { kind: 'interlude', id: 'gym:spirit' }, reward: { kind: 'box', count: 1 } },
  { id: 'level50',      name: 'Legend',           goal: 'Raise a hero to level 50',                when: { kind: 'level', at: 50 },    reward: { kind: 'paint', count: 150 } },
  { id: 'lastChallenge', name: 'Quill Bested at Last', goal: "Win Quill's last challenge",            when: { kind: 'interlude', id: 'quillsLastChallenge' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymLightAgain', name: "Evening at Last", goal: 'Beat Dawn once the book has rewritten her', when: { kind: 'interlude', id: 'gym:light:rematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymSteelAgain', name: "A Dent", goal: 'Beat Greta once the book has rewritten her', when: { kind: 'interlude', id: 'gym:steel:rematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymArcaneAgain', name: "Quiet, Finally", goal: 'Beat Fitz once the book has rewritten him', when: { kind: 'interlude', id: 'gym:arcane:rematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymFireAgain', name: "Cool Air", goal: 'Beat Brand once the book has rewritten him', when: { kind: 'interlude', id: 'gym:fire:rematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymWaterAgain', name: "Dry Land", goal: 'Beat Barnaby once the book has rewritten him', when: { kind: 'interlude', id: 'gym:water:rematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymShadowAgain', name: "Count Your Spoons", goal: 'Beat Corvin once the book has rewritten him', when: { kind: 'interlude', id: 'gym:shadow:rematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymNatureAgain', name: "Two Feet", goal: 'Beat Fern once the book has rewritten her', when: { kind: 'interlude', id: 'gym:nature:rematch' }, reward: { kind: 'box', count: 2 } },
  { id: 'gymSpiritAgain', name: 'The Green Door',  goal: 'Beat Edith once the book has rewritten her', when: { kind: 'interlude', id: 'gym:spirit:rematch' }, reward: { kind: 'box', count: 2 } },
];

/** A medal's picture: a hero, an icon, the player's strongest hero, or its starter in the form it could take. */
export type MedalFace = { hero: string } | { icon: string } | { reader: string } | 'strongest' | 'evolved';

/** Notes in a series, shown as one medal: the first unpaid is the one it asks for. */
export interface SketchbookMedal {
  id: string;
  /** The element whose colour it wears. */
  tint: string;
  face: MedalFace;
  noteIds: readonly string[];
}

/** Rows of four, every row full (docs/campaign.md §8c). */
export const MEDALS_PER_ROW = 4;

export const goalMedals: readonly SketchbookMedal[] = [
  { id: 'chapters', tint: 'Water',  face: { icon: 'tabExpeditions' }, noteIds: ['threeChapters', 'sixChapters', 'tenChapters'] },
  { id: 'rescues',  tint: 'Nature', face: { hero: 'packAlpha' },      noteIds: ['firstHire', 'fiveHires', 'tenHires'] },
  { id: 'levels',   tint: 'Light',  face: 'strongest',                noteIds: ['level20', 'level30', 'level50'] },
  { id: 'party',    tint: 'Steel',  face: { icon: 'tabParty' },       noteIds: ['fullParty'] },
  { id: 'forms',    tint: 'Arcane', face: 'evolved',                  noteIds: ['firstForm', 'bothForms'] },
  { id: 'armed',    tint: 'Fire',   face: { icon: 'tabItems' },       noteIds: ['armed'] },
  { id: 'sketches', tint: 'Spirit', face: { hero: 'scribble' },       noteIds: ['tenSketches', 'thirtySketches'] },
  { id: 'quill',    tint: 'Shadow', face: { hero: 'quill' },          noteIds: ['challenge', 'rematch', 'lastChallenge'] },
  { id: 'elements', tint: 'Arcane', face: { icon: 'tabEssence' },     noteIds: ['fourElements', 'allElements'] },
  { id: 'palette',  tint: 'Light',  face: { icon: 'paint' },          noteIds: ['palette'] },
  { id: 'ranks',    tint: 'Fire',   face: { icon: 'boss' },           noteIds: ['rankTwo', 'rankThree'] },
  { id: 'tree',     tint: 'Nature', face: { icon: 'board' },          noteIds: ['wholeTree'] },
];

export const readerMedals: readonly SketchbookMedal[] = gyms.map((gym) => ({
  id: `reader:${gym.id}`,
  tint: gym.element,
  face: { reader: gym.id },
  noteIds: [`gym${gym.element}`, `gym${gym.element}Again`],
}));
