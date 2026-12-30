// Rescues (docs/campaign.md §16b): heroes the ink has taken, fought on the trail and kept on a clear.
// A rank's spots each name an element; who stands there is rolled from that element's heroes not yet held.

import type { HeroDefinition, TypeId } from '../engine/content';
import { dungeons } from '../data/dungeons';
import { QUILL_HERO_ID } from '../data/apprentice';
import { isReaderHero } from '../data/readerHeroes';
import type { Encounter } from './enemyGen';
import { currentStops, quillGone, STARTER_IDS, type CampaignState, type Stop } from './campaign';

/** Who can join after the opening fight: the player picks one, never of the starter's own element. */
export const OPENING_HERO_IDS: readonly string[] = ['crimson', 'kappa', 'mordax'];

/** The opening holds Fang until he is freed: its one spot, for him alone. */
export const FIRST_RESCUE_ID = 'packAlpha';

/** A taken hero stands this many levels over the floor, with this many times its HP; on the guided walk it stands alone, at the floor's level. First-pass. */
export const RESCUE_LEVEL_BONUS = 2;
export const RESCUE_HP = 1.75;
export const GUIDED_RESCUE_HP = 1.5;

export const RESCUE_ROSTER_ID = 'rescue';

type Heroes = Record<string, HeroDefinition>;

export const rankKey = (dungeonId: string, rank: number) => `${dungeonId}:${rank}`;

/** In the roster, or freed and waiting to be cleaned. */
export function holdsHero(state: CampaignState, heroId: string): boolean {
  return state.roster.some((e) => e.heroId === heroId) || state.inked.some((h) => h.heroId === heroId);
}

/** Heroes of an element still lost to the ink. */
export function lostHeroes(state: CampaignState, heroes: Heroes, type: TypeId): string[] {
  return Object.values(heroes)
    .filter((h) => h.types[0] === type && !holdsHero(state, h.id) && !STARTER_IDS.includes(h.id) && h.id !== FIRST_RESCUE_ID && h.id !== QUILL_HERO_ID && !isReaderHero(h.id))
    .map((h) => h.id);
}

const fangHeld = (state: CampaignState) => holdsHero(state, FIRST_RESCUE_ID);

function firstRescueAt(state: CampaignState, dungeonId: string): boolean {
  return !!dungeons[dungeonId].opening && !fangHeld(state);
}

/** The elements a rank can still give, an element with nobody left to free dropped. */
export function openSpots(state: CampaignState, heroes: Heroes, dungeonId: string, rank: number): TypeId[] {
  const spots = [...(dungeons[dungeonId].rescues[rank] ?? [])];
  for (const type of state.rescues[rankKey(dungeonId, rank)] ?? []) {
    const i = spots.indexOf(type);
    if (i >= 0) spots.splice(i, 1);
  }
  const left: Record<string, number> = {};
  return spots.filter((type) => (left[type] = (left[type] ?? lostHeroes(state, heroes, type).length) - 1) >= 0);
}

/** How many a rank has given and still holds. */
export function rescueTally(state: CampaignState, heroes: Heroes, dungeonId: string, rank: number): { freed: number; lost: number } {
  if (dungeons[dungeonId].opening) return fangHeld(state) ? { freed: 1, lost: 0 } : { freed: 0, lost: 1 };
  return {
    freed: (state.rescues[rankKey(dungeonId, rank)] ?? []).length,
    lost: openSpots(state, heroes, dungeonId, rank).length,
  };
}

/** The two the ink holds on this walk, one to be freed: of two elements while the rank has them, fewer once hardly anyone is left. */
export function drawRescues(state: CampaignState, heroes: Heroes, dungeonId: string, rank: number, random: () => number): string[] {
  if (firstRescueAt(state, dungeonId)) return [FIRST_RESCUE_ID];
  const spots = openSpots(state, heroes, dungeonId, rank);
  const drawn: string[] = [];
  const elements: TypeId[] = [];
  for (let i = 0; i < 2 && spots.length > 0; i++) {
    const fresh = spots.filter((type) => !elements.includes(type));
    const types = fresh.length > 0 ? fresh : spots;
    const type = types[Math.floor(random() * types.length)];
    const pool = lostHeroes(state, heroes, type).filter((id) => !drawn.includes(id));
    if (pool.length === 0) break;
    drawn.push(pool[Math.floor(random() * pool.length)]);
    elements.push(type);
  }
  return drawn;
}

/** Quill's word on what a rescue is, kept with the lessons once he has said it. */
export const RESCUE_LESSON = 'rescue';

/** The first hero met in the ink, while Quill has yet to explain it. */
export function rescueLesson(state: CampaignState, stops: readonly Stop[] = currentStops(state)): string | null {
  if (!state.expedition || state.lessons.includes(RESCUE_LESSON) || quillGone(state)) return null;
  return stops.find((s) => s.kind === 'rescue')?.heroId ?? null;
}

/** Quill's word on the first fork with a hero either side. */
export const CHOICE_LESSON = 'rescueChoice';

/** The two waiting at that fork, or null once he has said it. */
export function choiceLesson(state: CampaignState): string[] | null {
  if (!state.expedition || state.lessons.includes(CHOICE_LESSON) || quillGone(state)) return null;
  const held = currentStops(state).flatMap((s) => (s.kind === 'rescue' && s.heroId ? [s.heroId] : []));
  return held.length > 1 ? held : null;
}

/** A rescue made good: its element's spot at that rank is spent. */
export function spendSpot(state: CampaignState, heroes: Heroes, dungeonId: string, rank: number, heroId: string): CampaignState {
  const rescued = state.rescued + 1;
  if (heroId === FIRST_RESCUE_ID) return { ...state, rescued };
  const key = rankKey(dungeonId, rank);
  return { ...state, rescued, rescues: { ...state.rescues, [key]: [...(state.rescues[key] ?? []), heroes[heroId].types[0]] } };
}

/** The ink's work on the hero it took: a boss's worth of HP. */
export function inked(encounter: Encounter, heroes: Heroes, scale: number): Encounter {
  const roster = encounter.run.roster.map((entry) => {
    if (entry.rosterId !== RESCUE_ROSTER_ID) return entry;
    const hp = heroes[entry.heroId].baseStats.hp + (entry.growthStatGrants.hp ?? 0);
    return { ...entry, bonusStatGrants: { ...entry.bonusStatGrants, hp: (entry.bonusStatGrants.hp ?? 0) + Math.round(hp * (scale - 1)) } };
  });
  return { ...encounter, run: { ...encounter.run, roster } };
}
