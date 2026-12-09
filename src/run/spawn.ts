// The mob layer (docs/titanspawn-overhaul.md §4): what a Location's Monsters nodes and its
// Guardian's escorts field, by act. Composition only — the tiers come from difficulty.ts, the
// bodies from data/titanspawn.ts, the draw from enemyGen.ts. Shared by App.tsx and the sim so
// the two cannot drift on the one rule that says who stands on the field.

import type { HeroLookup } from '../engine/state';
import type { StatKey } from '../engine/content';
import type { LocationDefinition } from '../data/locations';
import { spawnPool, titanspawn } from '../data/titanspawn';
import { doodleAtTier, doodles } from '../data/doodles';
import { doodleEncounters, type DoodleEncounterDefinition } from '../data/doodleEncounters';
import { createRng, nextInt } from '../engine/rng/seededRng';
import { generateFixedEncounter, generateSpawnEncounter, type Encounter } from './enemyGen';
import { HALLWAY_SIZE, hallwayTiersFor, spawnBodyFor, spawnTierFor, type ActScaling } from './difficulty';
import { COMBAT_BUDGET_STATS } from './statBudget';

/** Two bare spawn of the act's tier (difficulty.ts hallwayTiersFor): a hallway with nothing authored, and the Inkmaster's reinforcements. */
export function mobEncounter(location: LocationDefinition, actNumber: number, seed: number, scaling: ActScaling): Encounter {
  return withSpawnBodies(generateSpawnEncounter(seed, { types: location.spawnTypes, escortTiers: hallwayTiersFor(actNumber), scaling }), actNumber);
}

const spawnLookup: HeroLookup = { ...titanspawn, ...doodles };

/** Every spawn on the encounter's roster takes its chapter's body (difficulty.ts SPAWN_BODY_BY_ACT); anyone else is untouched. */
export function withSpawnBodies(encounter: Encounter, actNumber: number): Encounter {
  const scale = spawnBodyFor(actNumber);
  if (scale === 1) return encounter;
  const roster = encounter.run.roster.map((entry) => {
    const def = spawnLookup[entry.heroId];
    if (!def) return entry;
    const grants: Partial<Record<StatKey, number>> = { ...entry.bonusStatGrants };
    for (const stat of COMBAT_BUDGET_STATS) {
      const delta = Math.round(((def.baseStats[stat] ?? 0) + (entry.growthStatGrants[stat] ?? 0)) * (scale - 1));
      if (delta !== 0) grants[stat] = (grants[stat] ?? 0) + delta;
    }
    return { ...entry, bonusStatGrants: grants };
  });
  return { ...encounter, run: { ...encounter.run, roster } };
}

/**
 * The authored encounter a hallway node at `seed` fields (docs/doodles.md §2), or null where its
 * Location has none for the act. `fightIndex` counts the act's fights before this one: Act 1's first
 * fields the opener.
 */
export function doodleEncounterFor(
  location: LocationDefinition,
  actNumber: number,
  seed: number,
  fightIndex: number,
  table: Record<string, DoodleEncounterDefinition> = doodleEncounters
): DoodleEncounterDefinition | null {
  const opening = actNumber === 1 && fightIndex === 0;
  const all = Object.values(table).filter((e) => e.acts.includes(actNumber) && (e.locationId === null || e.locationId === location.id));
  const openers = opening ? all.filter((e) => e.opener) : [];
  const pool = openers.length > 0 ? openers : all.filter((e) => !e.opener);
  if (pool.length === 0) return null;
  return pool[nextInt(createRng(seed), 0, pool.length).value];
}

/** A hallway fight: its authored encounter, topped up with the Location's bare Doodles, or two bare Doodles where there is none. */
export function hallwayEncounter(
  location: LocationDefinition,
  actNumber: number,
  seed: number,
  fightIndex: number,
  scaling: ActScaling,
  table: Record<string, DoodleEncounterDefinition> = doodleEncounters
): Encounter {
  const authored = doodleEncounterFor(location, actNumber, seed, fightIndex, table);
  if (!authored) return mobEncounter(location, actNumber, seed, scaling);
  const tier = spawnTierFor(actNumber);
  const named = authored.doodleIds.map((id) => doodleAtTier(id, tier));
  const fill = mobEncounter(location, actNumber, seed, scaling).run.roster.map((entry) => entry.heroId);
  const ids = [...named, ...fill].slice(0, Math.max(named.length, HALLWAY_SIZE));
  return withSpawnBodies(generateFixedEncounter(seed, ids, spawnLookup, scaling), actNumber);
}

/** The Guardian's two escorts draw from here: the Location's lines at the act's tier. The champion still enters last from the bench. */
export function guardianEscortPool(location: LocationDefinition, actNumber: number): HeroLookup {
  return spawnPool(location.spawnTypes, spawnTierFor(actNumber));
}
