// Sable's first meeting (docs/second-rival.md §4): three heroes in the road home from the opening, one of them the player's to take.

import type { TypeId } from '../engine/content';
import { rosterHeroes } from '../data/content';
import { QUILL_HERO_ID } from '../data/apprentice';
import { isReaderHero } from '../data/readerHeroes';
import { awardXp, bookEnded, campaignHero, guideEntry, joinHero, OPENING_DUNGEON_ID, partyEntries, PARTY_SIZE, quillGone, seeded, STARTER_IDS, STARTERS_FREED_BY, type CampaignContent, type CampaignState, type FloorEncounter, type HeroGrowth } from './campaign';
import { FIRST_RESCUE_ID, holdsHero } from './campaignRescue';
import type { Encounter } from './enemyGen';
import { levelOf } from './growth';
import { openingSquad } from './squad';
import { createRunState } from './state';

/** Kept with the interludes once the fight is won. */
export const SABLE_ROAD_ID = 'sablesRoad';
/** Kept with the lessons once Sable has been met. */
export const SABLE_LESSON = 'sable';

/** One an element. A file that already holds one meets the next. */
const PICKS: readonly { type: TypeId; heroIds: readonly string[] }[] = [
  { type: 'Steel', heroIds: ['ironWarden', 'gallant', 'sentinel'] },
  { type: 'Arcane', heroIds: ['folio', 'raiju'] },
  { type: 'Spirit', heroIds: ['totem', 'sorrow', 'dread'] },
];

/** First pass (docs/second-rival.md §4). */
export const SABLE_LEVEL = 5;
/** Their share of a hero's HP: an introduction, not a wall. */
export const SABLE_HP = 0.7;

const roadWon = (state: CampaignState) => state.interludes.includes(SABLE_ROAD_ID);

/** The three to be met, or null where one of the elements has nobody left to stand for it. */
function roadTeam(state: CampaignState): string[] | null {
  const free = (id: string) => !holdsHero(state, id);
  const team = PICKS.map(({ type, heroIds }) => {
    const rest = Object.values(rosterHeroes).filter((h) => h.types[0] === type && !STARTER_IDS.includes(h.id) && h.id !== FIRST_RESCUE_ID && h.id !== QUILL_HERO_ID && !isReaderHero(h.id));
    return heroIds.find(free) ?? rest.find((h) => free(h.id))?.id;
  });
  return team.every((id) => id !== undefined) ? (team as string[]) : null;
}

/** The meeting can still happen: not yet won, and Quill's last challenge, which frees everyone, still ahead. */
const roadAhead = (state: CampaignState) => !roadWon(state) && !state.interludes.includes(STARTERS_FREED_BY) && !bookEnded(state);

/** Everyone standing with Sable, or run from them: nobody else may field them, and no rescue spot holds them. */
export function sablesHeroes(state: CampaignState): string[] {
  return roadAhead(state) ? roadTeam(state) ?? [] : state.sable;
}

/** What waits in the road: the fight, then who to take from it. */
export function sableStep(state: CampaignState): 'fight' | 'take' | null {
  if (state.expedition || state.tutorial || (state.cleared[OPENING_DUNGEON_ID] ?? 0) < 1) return null;
  if (state.sable.length === PICKS.length) return 'take';
  return roadAhead(state) && roadTeam(state) ? 'fight' : null;
}

/** A file already past the second chapter when Sable arrived. */
export function sableIsLate(state: CampaignState): boolean {
  return Object.entries(state.cleared).some(([id, rank]) => id !== OPENING_DUNGEON_ID && rank > 0);
}

export function sableLevel(state: CampaignState): number {
  if (!sableIsLate(state)) return SABLE_LEVEL;
  const levels = partyEntries(state).map(levelOf);
  return Math.max(SABLE_LEVEL, Math.round(levels.reduce((a, b) => a + b, 0) / levels.length));
}

/** The party and Quill, one last time, against the three. */
export function sableEncounter(state: CampaignState, content: CampaignContent): FloorEncounter {
  const party = partyEntries(state);
  const roster = party.length < PARTY_SIZE && !quillGone(state) ? [...party, guideEntry(state, content, state.seed + 51)] : party;
  const random = seeded(state.seed + 53);
  const team = (roadTeam(state) ?? []).map((id) => {
    const entry = campaignHero(content, id, id, sableLevel(state), random);
    const hp = content.heroes[id].baseStats.hp + (entry.growthStatGrants.hp ?? 0);
    return { ...entry, bonusStatGrants: { ...entry.bonusStatGrants, hp: (entry.bonusStatGrants.hp ?? 0) - Math.round(hp * (1 - SABLE_HP)) } };
  });
  const ai: Encounter = { run: { ...createRunState(), roster: team }, squad: { activeIds: [team[0].rosterId, team[1].rosterId], benchIds: team.slice(2).map((e) => e.rosterId) } };
  return { player: { run: { ...createRunState(), roster }, squad: openingSquad(roster) }, ai, boss: true };
}

/** Won: boss XP, and the three left lying in the road. A loss costs nothing. */
export function winSable(state: CampaignState, content: CampaignContent, fight: FloorEncounter): { state: CampaignState; report: HeroGrowth[] } {
  const team = fight.ai.run.roster;
  const { state: grown, report } = awardXp(state, content, team.map(levelOf), true, state.seed + 57);
  return { state: { ...grown, interludes: [...grown.interludes, SABLE_ROAD_ID], sable: team.map((e) => e.heroId) }, report };
}

/** The one the player takes joins as they are; the other two run, to be met by chance (campaignMap.ts runawayAt). */
export function takeFromSable(state: CampaignState, content: CampaignContent, heroId: string): CampaignState {
  if (sableStep(state) !== 'take' || !state.sable.includes(heroId)) return state;
  const joined = joinHero(state, content, heroId, sableLevel(state), state.seed + 59);
  return { ...joined, sable: state.sable.filter((id) => id !== heroId) };
}
