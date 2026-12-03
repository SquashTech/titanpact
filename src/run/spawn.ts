// The mob layer (docs/titanspawn-overhaul.md §4): what a Location's Monsters nodes and its
// Guardian's escorts field, by act. Composition only — the tiers come from difficulty.ts, the
// bodies from data/titanspawn.ts, the draw from enemyGen.ts. Shared by App.tsx and the sim so
// the two cannot drift on the one rule that says who stands on the field.

import type { HeroLookup } from '../engine/state';
import type { LocationDefinition } from '../data/locations';
import { spawnPool, titanspawn } from '../data/titanspawn';
import { doodleAtTier, doodles } from '../data/doodles';
import { doodleEncounters, type DoodleEncounterDefinition } from '../data/doodleEncounters';
import { createRng, nextInt } from '../engine/rng/seededRng';
import { generateFixedEncounter, generateSpawnEncounter, type Encounter } from './enemyGen';
import { hallwayTiersFor, spawnTierFor, type ActScaling } from './difficulty';

/** Two bare spawn of the act's tier (difficulty.ts hallwayTiersFor): a hallway with nothing authored, and the Inkmaster's reinforcements. */
export function mobEncounter(location: LocationDefinition, actNumber: number, seed: number, scaling: ActScaling): Encounter {
  return generateSpawnEncounter(seed, { types: location.spawnTypes, escortTiers: hallwayTiersFor(actNumber), scaling });
}

/** The authored encounter a hallway node at `seed` fields (docs/doodles.md §2), or null where its Location has none for the act. */
export function doodleEncounterFor(
  location: LocationDefinition,
  actNumber: number,
  seed: number,
  table: Record<string, DoodleEncounterDefinition> = doodleEncounters
): DoodleEncounterDefinition | null {
  const pool = Object.values(table).filter((e) => e.locationId === location.id && e.acts.includes(actNumber));
  if (pool.length === 0) return null;
  return pool[nextInt(createRng(seed), 0, pool.length).value];
}

/** A hallway fight: its authored encounter, or two bare Doodles where there is none. */
export function hallwayEncounter(
  location: LocationDefinition,
  actNumber: number,
  seed: number,
  scaling: ActScaling,
  table: Record<string, DoodleEncounterDefinition> = doodleEncounters
): Encounter {
  const authored = doodleEncounterFor(location, actNumber, seed, table);
  if (!authored) return mobEncounter(location, actNumber, seed, scaling);
  const tier = spawnTierFor(actNumber);
  return generateFixedEncounter(seed, authored.doodleIds.map((id) => doodleAtTier(id, tier)), { ...titanspawn, ...doodles }, scaling);
}

/** The Guardian's two escorts draw from here: the Location's lines at the act's tier. The champion still enters last from the bench. */
export function guardianEscortPool(location: LocationDefinition, actNumber: number): HeroLookup {
  return spawnPool(location.spawnTypes, spawnTierFor(actNumber));
}
