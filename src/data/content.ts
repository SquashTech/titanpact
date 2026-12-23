// Every combatant that can appear on a battlefield: heroes plus enemies. Use `heroes` for
// anything roster/recruitment/progression-facing — isRecruitable checks `heroes`, not this.

import type { HeroDefinition } from '../engine/content';
import { heroes } from './heroes';
import { enemies, titanEyes, libraryHands, unsealedChampions } from './enemies';
import { titanspawn } from './titanspawn';
import { doodles } from './doodles';
import { apprentices, quillHero, QUILL_HERO_ID, QUILL_POOL } from './apprentice';
import { readerHeroes, readerHeroPools } from './readerHeroes';
import { progressionTable } from './progression';
import { campaignPoolChanges } from './campaignPools';
import type { ProgressionTable } from '../run/progression';

// The unsealed champions and the Titanspawn are battlefield-only content (docs/lore.md §6,
// docs/titanspawn-overhaul.md) — they belong here, where rendering and resolution look ids up,
// and nowhere the run pools draw from.
export const allCombatants: Record<string, HeroDefinition> = { ...heroes, ...enemies, ...unsealedChampions, ...titanEyes, ...libraryHands, ...titanspawn, ...doodles, ...apprentices, [QUILL_HERO_ID]: quillHero, ...readerHeroes };

/** Everything a ROSTER entry may name — the recruitable pool, now that no spawn joins one. */
export const rosterHeroes: Record<string, HeroDefinition> = { ...heroes, [QUILL_HERO_ID]: quillHero, ...readerHeroes };

const campaignPools = Object.fromEntries(
  Object.entries(progressionTable.moveTiers).map(([id, pool]) => {
    const change = campaignPoolChanges[id];
    return [id, change ? [...pool.filter((m) => !change.drop.includes(m)), ...change.add] : pool];
  }),
);

/** The campaign's learnsets: the roguelike's pools with the campaign's changes, and those of Quill and the Readers' heroes, which no roguelike pool may hold. */
export const campaignProgression: ProgressionTable = { ...progressionTable, moveTiers: { ...campaignPools, [QUILL_HERO_ID]: [...QUILL_POOL], ...readerHeroPools } };
