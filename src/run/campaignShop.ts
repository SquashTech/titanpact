// What coins buy at camp: the Shop's supplies and items, and a hero's looks (docs/campaign.md §8, §14).

import { dungeons } from '../data/dungeons';
import { looks } from '../data/looks';
import { ERASER_PRICE, erasersOnSale, itemPool, type CampaignState } from './campaign';

/** First-pass prices, flagged in docs/campaign.md §8 for the designer. */
export const ITEM_PRICE = 150;
export const LOOK_PRICE = 300;

/** Early items of every dungeon walked to a clear, none the player holds yet. */
export function shopItems(state: CampaignState): string[] {
  const ids = Object.keys(state.cleared).flatMap((id) => itemPool(state, dungeons[id]));
  return [...new Set(ids)];
}

export function shopOpen(state: CampaignState): boolean {
  return erasersOnSale(state) || shopItems(state).length > 0;
}

export function buyEraser(state: CampaignState): CampaignState {
  if (!erasersOnSale(state) || state.coins < ERASER_PRICE) return state;
  return { ...state, coins: state.coins - ERASER_PRICE, erasers: state.erasers + 1 };
}

export function buyItem(state: CampaignState, itemId: string): CampaignState {
  if (!shopItems(state).includes(itemId) || state.coins < ITEM_PRICE) return state;
  return { ...state, coins: state.coins - ITEM_PRICE, items: [...state.items, itemId] };
}

const holds = (state: CampaignState, heroId: string) => state.roster.some((e) => e.heroId === heroId);

/** Buys a look for a hero the player holds, and puts it on. */
export function buyLook(state: CampaignState, heroId: string, lookId: string): CampaignState {
  const owned = state.looks[heroId] ?? [];
  if (!looks[lookId] || !holds(state, heroId) || owned.includes(lookId) || state.coins < LOOK_PRICE) return state;
  return { ...state, coins: state.coins - LOOK_PRICE, looks: { ...state.looks, [heroId]: [...owned, lookId] }, wearing: { ...state.wearing, [heroId]: lookId } };
}

/** Puts on an owned look, or null for the hero's own colours. */
export function wearLook(state: CampaignState, heroId: string, lookId: string | null): CampaignState {
  const wearing = { ...state.wearing };
  if (lookId === null) delete wearing[heroId];
  else if (state.looks[heroId]?.includes(lookId)) wearing[heroId] = lookId;
  else return state;
  return { ...state, wearing };
}
