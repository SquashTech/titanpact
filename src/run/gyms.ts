// A gym (docs/readers.md §3): one fight from camp at a chapter already walked, a loss costing nothing.
// Wins are kept beside Quill's in CampaignState.interludes, so the Sketchbook's notes read both alike.

import type { CampaignContent, CampaignState, FloorEncounter, HeroGrowth } from './campaign';
import { FIRST_CLEAR_PAINT, awardXp, campaignDungeon, campaignHero, goHome, joinHero, partyEntries, rankOf, seeded } from './campaign';
import { addSketches } from './sketches';
import { formsFor, wearForm } from './campaignForms';
import { openingSquad } from './squad';
import { createRunState, type RosterEntry } from './state';
import { levelOf } from './growth';
import { gyms, type Gym, type GymBout, type GymHero } from '../data/gyms';

/** How far a rematch stands over its chapter's last Guardian. */
const REMATCH_OVER_BOSS = 3;

export function gymAt(dungeonId: string): Gym | null {
  return gyms.find((g) => g.dungeonId === dungeonId) ?? null;
}

export function boutWon(state: CampaignState, bout: GymBout): boolean {
  return state.interludes.includes(bout.id);
}

export function boutOpen(state: CampaignState, gym: Gym, bout: GymBout): boolean {
  const at = gym.bouts.indexOf(bout);
  return (state.cleared[gym.dungeonId] ?? 0) >= bout.opensOnRank && gym.bouts.slice(0, at).every((b) => boutWon(state, b));
}

/** The bout to be fought now, if one is open. */
export function nextBout(state: CampaignState, gym: Gym): GymBout | null {
  return gym.bouts.find((b) => boutOpen(state, gym, b) && !boutWon(state, b)) ?? null;
}

/** The first sits halfway from the rank that opens it to the next one's; the rematch over the chapter's last Guardian. */
export function boutLevel(state: CampaignState, gym: Gym, bout: GymBout): number {
  const dungeon = campaignDungeon(state, gym.dungeonId);
  const opens = rankOf(dungeon, bout.opensOnRank);
  const next = dungeon.ranks.find((r) => r.rank === bout.opensOnRank + 1);
  return next ? Math.round((opens.bossLevel + next.recommendedLevel) / 2) : Math.min(100, opens.bossLevel + REMATCH_OVER_BOSS);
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
