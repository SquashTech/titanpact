// The Sketchbook's notes (docs/campaign.md §8c): a goal met anywhere in the campaign, paid once from the Sketchbook. First-pass, flagged.

export type NoteGoal =
  | { kind: 'sketches'; at: number }
  | { kind: 'rescues'; at: number }
  | { kind: 'party'; at: number }
  | { kind: 'level'; at: number }
  | { kind: 'forms'; at: number }
  | { kind: 'rank'; at: number }
  | { kind: 'interlude'; id: string }
  | { kind: 'palette' }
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
