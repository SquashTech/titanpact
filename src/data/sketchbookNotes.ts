// The Sketchbook's notes (docs/campaign.md §8c): a goal met anywhere in the campaign, paid once from the Sketchbook. First-pass, flagged.

export type NoteGoal =
  | { kind: 'sketches'; at: number }
  | { kind: 'hires'; at: number }
  | { kind: 'party'; at: number }
  | { kind: 'level'; at: number }
  | { kind: 'forms'; at: number }
  | { kind: 'rank'; at: number }
  | { kind: 'interlude'; id: string }
  | { kind: 'palette' }
  | { kind: 'armed' };

export type NoteReward = { kind: 'paint' | 'candy' | 'eraser' | 'box' | 'bookmark'; count: number };

export interface SketchbookNote {
  id: string;
  name: string;
  /** What to do, said as the deed. */
  goal: string;
  when: NoteGoal;
  reward: NoteReward;
}

export const sketchbookNotes: readonly SketchbookNote[] = [
  { id: 'firstHire',    name: 'Company',          goal: 'Hire a hero',                             when: { kind: 'hires', at: 1 },     reward: { kind: 'candy', count: 1 } },
  { id: 'tenSketches',  name: 'Doodler',          goal: 'Sketch 10 Doodles',                       when: { kind: 'sketches', at: 10 }, reward: { kind: 'paint', count: 10 } },
  { id: 'fullParty',    name: 'Full Party',       goal: 'Fill the party to six heroes',            when: { kind: 'party', at: 6 },     reward: { kind: 'box', count: 1 } },
  { id: 'firstForm',    name: 'New Form',         goal: 'Evolve a hero',                           when: { kind: 'forms', at: 1 },     reward: { kind: 'box', count: 1 } },
  { id: 'armed',        name: 'Well Equipped',    goal: 'Give every hero in the party an item',    when: { kind: 'armed' },            reward: { kind: 'candy', count: 2 } },
  { id: 'challenge',    name: 'Quill Bested',     goal: "Win Quill's challenge",                   when: { kind: 'interlude', id: 'quillsChallenge' }, reward: { kind: 'bookmark', count: 2 } },
  { id: 'fiveHires',    name: 'Growing Company',  goal: 'Hire five heroes',                        when: { kind: 'hires', at: 5 },     reward: { kind: 'candy', count: 3 } },
  { id: 'level20',      name: 'Seasoned',         goal: 'Raise a hero to level 20',                when: { kind: 'level', at: 20 },    reward: { kind: 'candy', count: 2 } },
  { id: 'palette',      name: 'Fresh Coat',       goal: 'Dress a hero in a Palette',               when: { kind: 'palette' },          reward: { kind: 'candy', count: 1 } },
  { id: 'rankTwo',      name: 'Second Reading',   goal: 'Clear a chapter at Rank II',              when: { kind: 'rank', at: 2 },      reward: { kind: 'bookmark', count: 1 } },
  { id: 'thirtySketches', name: 'Sketch Artist',  goal: 'Sketch 30 Doodles',                       when: { kind: 'sketches', at: 30 }, reward: { kind: 'paint', count: 20 } },
  { id: 'level30',      name: 'Veteran',          goal: 'Raise a hero to level 30',                when: { kind: 'level', at: 30 },    reward: { kind: 'candy', count: 3 } },
  { id: 'bothForms',    name: 'Two Faces',        goal: "Open both of a hero's forms",             when: { kind: 'forms', at: 2 },     reward: { kind: 'paint', count: 20 } },
  { id: 'rematch',      name: 'Quill Bested Again', goal: "Win Quill's rematch",                   when: { kind: 'interlude', id: 'quillsRematch' }, reward: { kind: 'bookmark', count: 2 } },
  { id: 'tenHires',     name: 'Guild',            goal: 'Hire ten heroes',                         when: { kind: 'hires', at: 10 },    reward: { kind: 'paint', count: 20 } },
  { id: 'level50',      name: 'Legend',           goal: 'Raise a hero to level 50',                when: { kind: 'level', at: 50 },    reward: { kind: 'paint', count: 30 } },
  { id: 'lastChallenge', name: 'Quill Bested at Last', goal: "Win Quill's last challenge",            when: { kind: 'interlude', id: 'quillsLastChallenge' }, reward: { kind: 'box', count: 2 } },
];
