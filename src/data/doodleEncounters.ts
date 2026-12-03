// The hallway fights, authored per Location (docs/doodles.md §2): a hallway node draws one of its
// Location's encounters for the act, by name, and the tap card shows it. A Location with none
// for the act draws two bare Doodles as before.

export interface DoodleEncounterDefinition {
  id: string;
  name: string;
  locationId: string;
  acts: readonly number[];
  /** Fielded in this order, leads first: role Doodles (data/doodles.ts) or Titanspawn. */
  doodleIds: readonly string[];
}

export const doodleEncounters: Record<string, DoodleEncounterDefinition> = {};
