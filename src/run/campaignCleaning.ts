// Cleaning a freed hero (docs/campaign.md §16d): the win stops the ink, and Paint takes it off. Until then
// they wait, held but no use to anyone.

import { joinHero, STARTING_LEVEL, type CampaignContent, type CampaignState } from './campaign';
import { FIRST_RESCUE_ID } from './campaignRescue';

/** The first hero costs a step and each one after a step more, up to the cap: a plain Palette's price. */
export const CLEAN_STEP = 15;
export const CLEAN_CAP = 150;

export function cleanPrice(state: CampaignState): number {
  const cleaned = Math.max(0, state.rescued - state.inked.length);
  return Math.min(CLEAN_CAP, CLEAN_STEP * (cleaned + 1));
}

/** Paint to hand: the bank, and what this walk has found. */
export function paintHeld(state: CampaignState): number {
  return state.paint + (state.expedition?.unsecuredPaint ?? 0);
}

export function canClean(state: CampaignState): boolean {
  return state.inked.length > 0 && paintHeld(state) >= cleanPrice(state);
}

/** Cleaned and joined, at the level they were freed at. The walk's Paint goes first, since a fall would spill it. */
export function cleanHero(state: CampaignState, content: CampaignContent, heroId: string): CampaignState {
  const hero = state.inked.find((h) => h.heroId === heroId);
  if (!hero || !canClean(state)) return state;
  const price = cleanPrice(state);
  const found = Math.min(price, state.expedition?.unsecuredPaint ?? 0);
  const paid: CampaignState = {
    ...state,
    paint: state.paint - (price - found),
    expedition: state.expedition && { ...state.expedition, unsecuredPaint: state.expedition.unsecuredPaint - found },
    inked: state.inked.filter((h) => h !== hero),
  };
  return joinHero(paid, content, heroId, hero.level, state.seed * 3 + state.rescued * 101 + hero.level);
}

/** Fang, caught by the ink but not yet its fighter: he takes no beating, only the Paint. */
export function meetFang(state: CampaignState): CampaignState {
  return { ...state, rescued: state.rescued + 1, inked: [...state.inked, { heroId: FIRST_RESCUE_ID, level: STARTING_LEVEL }] };
}
