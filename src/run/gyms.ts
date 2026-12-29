// A gym (docs/readers.md §3): a Reader's fight the next chapter waits on, and a rematch after the book's first ending. A loss costs nothing.
// Wins are kept beside Quill's in CampaignState.interludes, so the Sketchbook's notes read both alike.

import type { CampaignContent, CampaignState, FloorEncounter, HeroGrowth } from './campaign';
import { FIRST_CLEAR_PAINT, awardXp, bookEnded, campaignHero, goHome, joinHero, partyEntries, quillGone, seeded } from './campaign';
import { addSketches } from './sketches';
import { formsFor, wearForm } from './campaignForms';
import { openingSquad } from './squad';
import { createRunState, type RosterEntry } from './state';
import { levelOf } from './growth';
import { dungeons } from '../data/dungeons';
import { maps } from '../data/maps';
import { GYM_LEVELS, REMATCH_LEVELS, gyms, type Gym, type GymBout, type GymHero } from '../data/gyms';

export function gymAt(dungeonId: string): Gym | null {
  return gyms.find((g) => g.dungeonId === dungeonId) ?? null;
}

export function boutWon(state: CampaignState, bout: GymBout): boolean {
  return state.interludes.includes(bout.id);
}

/** The first on its chapter's Rank I; the rematch once the first is won and the book has ended. */
export function boutOpen(state: CampaignState, gym: Gym, bout: GymBout): boolean {
  if (bout === gym.bouts[1]) return boutWon(state, gym.bouts[0]) && bookEnded(state);
  return (state.cleared[gym.dungeonId] ?? 0) >= 1;
}

/** The bout to be fought now, if one is open. */
export function nextBout(state: CampaignState, gym: Gym): GymBout | null {
  return gym.bouts.find((b) => boutOpen(state, gym, b) && !boutWon(state, b)) ?? null;
}

/** Its place among the gyms: the opening, first in the order, has none. */
function placeOf(state: CampaignState, gym: Gym): number {
  return Math.max(0, state.order.indexOf(gym.dungeonId) - 1);
}

/** Quill's word on what a Reader is, kept with the lessons once he has said it. */
export const READER_LESSON = 'reader';

/** The first Reader in the way, while Quill has yet to explain them. */
export function readerLesson(state: CampaignState): Gym | null {
  if (state.lessons.includes(READER_LESSON) || quillGone(state) || gyms.some((g) => boutWon(state, g.bouts[0]))) return null;
  return gyms.find((g) => boutOpen(state, g, g.bouts[0])) ?? null;
}

/** The Reader's own hero as the ink holds it beside the Guardian: nobody's yet, so no worn look is covered. */
export function heldInInk(state: CampaignState, dungeonId: string): string | undefined {
  const id = gymAt(dungeonId)?.signatureHeroId;
  return state.roster.some((e) => e.heroId === id) ? undefined : id;
}

/** Kept with the lessons once a Reader has been met at their fire. */
export const metReader = (gym: Gym) => `met:${gym.id}`;

/** The Reader already sitting at the Rest the party has reached: once each, on the first walk through their chapter. */
export function readerAtFire(state: CampaignState): Gym | null {
  const walk = state.expedition;
  const resting = walk?.walk ? maps[walk.dungeonId]?.spots[walk.walk.at]?.kind === 'rest' : walk && dungeons[walk.dungeonId]?.floors[walk.floor] === 'rest';
  if (!walk || !resting) return null;
  const gym = gymAt(walk.dungeonId);
  if (!gym || state.lessons.includes(metReader(gym)) || (state.cleared[walk.dungeonId] ?? 0) >= 1) return null;
  return gym;
}

/** The fire left: this Reader met, and what a Reader is explained with the first of them. */
export function meetReader(state: CampaignState, gym: Gym): CampaignState {
  return { ...state, lessons: [...new Set([...state.lessons, metReader(gym), READER_LESSON])] };
}

export function boutLevel(state: CampaignState, gym: Gym, bout: GymBout): number {
  const levels = bout === gym.bouts[1] ? REMATCH_LEVELS : GYM_LEVELS;
  return levels[Math.min(placeOf(state, gym), levels.length - 1)];
}

function gymEntry(content: CampaignContent, hero: GymHero, level: number, random: () => number): RosterEntry {
  const grown = campaignHero(content, hero.heroId, hero.heroId, level, random);
  const armed = { ...grown, unlockedMoveIds: [...hero.moveIds], spareMoveIds: [], equipment: hero.item ? [hero.item] : [] };
  return hero.form === undefined ? armed : wearForm(armed, formsFor(hero.heroId)[hero.form]);
}

export function gymEncounter(state: CampaignState, content: CampaignContent, gym: Gym, bout: GymBout): FloorEncounter {
  const party = partyEntries(state);
  const random = seeded(state.seed + 61);
  const level = boutLevel(state, gym, bout);
  const roster = bout.team.map((hero) => gymEntry(content, hero, level, random));
  const ids = roster.map((e) => e.rosterId);
  return {
    player: { run: { ...createRunState(), roster: party }, squad: openingSquad(party) },
    ai: { run: { ...createRunState(), roster }, squad: { activeIds: [ids[0], ids[1]], benchIds: ids.slice(2) } },
    boss: true,
  };
}

/** A bout won, once: boss XP and Paint, and from the rematch the Reader's own hero, home for good. */
export function winBout(state: CampaignState, content: CampaignContent, gym: Gym, bout: GymBout, fight: FloorEncounter): { state: CampaignState; report: HeroGrowth[]; paint: number; joined: string[] } {
  const roster = fight.ai.run.roster;
  const { state: grown, report } = awardXp(addSketches(state, roster.map((e) => e.heroId)), content, roster.map(levelOf), true, state.seed + 67);
  const rematch = bout === gym.bouts[1];
  const home = rematch ? joinHero(grown, content, gym.signatureHeroId, boutLevel(state, gym, bout), state.seed + 71) : grown;
  const won = { ...home, paint: home.paint + FIRST_CLEAR_PAINT, interludes: [...home.interludes, bout.id] };
  return { state: goHome(won), report, paint: FIRST_CLEAR_PAINT, joined: rematch ? [gym.signatureHeroId] : [] };
}
