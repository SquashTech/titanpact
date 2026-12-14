// Trigger keywords: the nine trigger clauses passive text repeats most, each a badge read off
// the passive's own hook (src/run/keywords.ts). The meaning is what a tap on the passive shows.

export type TriggerKeywordId = 'enter' | 'leave' | 'hit' | 'struck' | 'takedown' | 'roundEnd' | 'rest' | 'healed' | 'fall';

export interface TriggerKeywordDefinition {
  id: TriggerKeywordId;
  name: string;
  meaning: string;
}

export const triggerKeywords: Record<TriggerKeywordId, TriggerKeywordDefinition> = {
  enter:    { id: 'enter',    name: 'Enter',     meaning: 'When this hero takes the field.' },
  leave:    { id: 'leave',    name: 'Leave',     meaning: 'When this hero switches out.' },
  hit:      { id: 'hit',      name: 'On Hit',    meaning: 'When this hero hits a foe with a move.' },
  struck:   { id: 'struck',   name: 'Struck',    meaning: 'When this hero is attacked.' },
  takedown: { id: 'takedown', name: 'Takedown',  meaning: 'When this hero knocks out a foe.' },
  roundEnd: { id: 'roundEnd', name: 'Round End', meaning: 'At the end of each round.' },
  rest:     { id: 'rest',     name: 'Rest',      meaning: 'When this hero Rests.' },
  healed:   { id: 'healed',   name: 'Healed',    meaning: 'When a move heals this hero.' },
  fall:     { id: 'fall',     name: 'Knocked Out', meaning: 'When this hero is knocked out.' },
};

// Move keywords: the properties the move dossier's effect rows repeat most, each a gold word
// heading its row, and what a tap on it says. Rarer properties stay sentences.
export type MoveKeywordId = 'charges' | 'drain' | 'slice' | 'pivot' | 'crit' | 'cleanse' | 'recoil';

export const moveKeywords: Record<MoveKeywordId, { name: string; meaning: string }> = {
  charges: { name: 'Charges', meaning: "Each use spends one. With none left, the move can't be used again this fight, even after a switch or a Rest." },
  drain:   { name: 'Drain',   meaning: 'The user heals a share of the damage this move deals.' },
  slice:   { name: 'Slice',   meaning: 'A cutting move, whatever its type. Some heroes and items do more with Slices.' },
  pivot:   { name: 'Pivot',   meaning: 'After the move, the user switches out for an ally from the bench.' },
  crit:    { name: 'Crit',    meaning: 'A chance for the hit to deal 1.5× damage.' },
  cleanse: { name: 'Cleanse', meaning: "Clears negative statuses from the move's target." },
  recoil:  { name: 'Recoil',  meaning: 'The user loses HP equal to a share of the damage this move deals.' },
};
