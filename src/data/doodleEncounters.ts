// The hallway fights, authored per Location (docs/doodles.md §2): a hallway node draws one of its
// Location's encounters for the act, by name, and the tap card shows it. A Location with none
// for the act draws two bare Doodles as before.

export interface DoodleEncounterDefinition {
  id: string;
  name: string;
  locationId: string;
  acts: readonly number[];
  /** Fielded in this order, leads first, each by its Early id: the act's tier picks the body (doodleAtTier). */
  doodleIds: readonly string[];
}

const ALL_ACTS = [1, 2, 3, 4] as const;

export const doodleEncounters: Record<string, DoodleEncounterDefinition> = {
  // The Molten Foundry (docs/doodles.md "The Molten Foundry slice").
  tinderPack:   { id: 'tinderPack',   name: 'Tinder Pack',   locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['kindler', 'emberling'] },
  rivetedLine:  { id: 'rivetedLine',  name: 'Riveted Line',  locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['rivetWarden', 'boilerpop'] },
  shortFuse:    { id: 'shortFuse',    name: 'Short Fuse',    locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['boilerpop', 'boilerpop'] },
  furnaceHeart: { id: 'furnaceHeart', name: 'Furnace Heart', locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['anvil', 'tinker'] },
  marginNotes:  { id: 'marginNotes',  name: 'Margin Notes',  locationId: 'moltenFoundry', acts: [2, 3, 4], doodleIds: ['scribble', 'kindler'] },
  forgeWatch:   { id: 'forgeWatch',   name: 'Forge Watch',   locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['rivetWarden', 'anvil'] },
};
