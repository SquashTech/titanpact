// What coins buy at camp: the Shop's rotating shelf, Essence Boxes and supplies, and a hero's looks (docs/campaign.md §8, §14).

import { looks } from '../data/looks';
import { campaignDungeon, ERASER_PRICE, erasersOnSale, restock, rollBox, shopItems, type CampaignState } from './campaign';

export { shopItems } from './campaign';

/** First-pass prices, flagged in docs/campaign.md §8 for the designer. */
export const ITEM_PRICE = 150;
/** In Paint Drops, never coins. */
export const PALETTE_PRICE = 30;
export const BOX_PRICE = 100;
export const CANDY_PRICE = 60;
/** A reroll costs this, and this much more for each one bought since the party last came home. */
export const REROLL_PRICE = 25;
export const REROLL_STEP = 25;

/** The Shop opens with the first clear: Essence Boxes are always on its counter. */
export function shopOpen(state: CampaignState): boolean {
  return erasersOnSale(state) || Object.keys(state.cleared).length > 0;
}

/** The shelf as it stands, anything since held elsewhere left off. */
export function shopStock(state: CampaignState): string[] {
  return state.shop.stock.filter((id) => shopItems(state).includes(id));
}

export function rerollPrice(state: CampaignState): number {
  return REROLL_PRICE + REROLL_STEP * state.shop.rerolls;
}

export function rerollShop(state: CampaignState): CampaignState {
  const price = rerollPrice(state);
  if (state.coins < price || shopItems(state).length === 0) return state;
  return restock({ ...state, coins: state.coins - price }, true);
}

/** A box's essence per pile-foe: the richest rank cleared so far, so a box keeps pace with the campaign. */
export function boxPerFoe(state: CampaignState): number {
  let best = 0;
  for (const [id, rank] of Object.entries(state.cleared)) {
    for (const r of campaignDungeon(state, id).ranks) if (r.rank <= rank) best = Math.max(best, r.essencePerFoe);
  }
  return Math.max(best, 1);
}

/** An Essence Box bought and opened on the spot: its draw is banked, and returned so it can be shown spilling out. */
export function buyBox(state: CampaignState): { state: CampaignState; essence: Record<string, number> } {
  if (!shopOpen(state) || state.coins < BOX_PRICE) return { state, essence: {} };
  const essence = rollBox(state.seed * 13 + state.shop.boxes * 7907 + 1, boxPerFoe(state));
  const banked = { ...state.essence };
  for (const [type, n] of Object.entries(essence)) banked[type] = (banked[type] ?? 0) + n;
  return { state: { ...state, coins: state.coins - BOX_PRICE, essence: banked, shop: { ...state.shop, boxes: state.shop.boxes + 1 } }, essence };
}

export function buyEraser(state: CampaignState): CampaignState {
  if (!erasersOnSale(state) || state.coins < ERASER_PRICE) return state;
  return { ...state, coins: state.coins - ERASER_PRICE, erasers: state.erasers + 1 };
}

/** Exp. Candy, on the counter whenever the Shop is open. */
export function buyCandy(state: CampaignState): CampaignState {
  if (!shopOpen(state) || state.coins < CANDY_PRICE) return state;
  return { ...state, coins: state.coins - CANDY_PRICE, candy: state.candy + 1 };
}

export function buyItem(state: CampaignState, itemId: string): CampaignState {
  if (!shopStock(state).includes(itemId) || state.coins < ITEM_PRICE) return state;
  return { ...state, coins: state.coins - ITEM_PRICE, items: [...state.items, itemId], shop: { ...state.shop, stock: state.shop.stock.filter((id) => id !== itemId) } };
}

const holds = (state: CampaignState, heroId: string) => state.roster.some((e) => e.heroId === heroId);

/** Buys a Palette for a hero the player holds, with Paint Drops, and puts it on. */
export function buyPalette(state: CampaignState, heroId: string, lookId: string): CampaignState {
  const owned = state.looks[heroId] ?? [];
  if (!looks[lookId] || !holds(state, heroId) || owned.includes(lookId) || state.paint < PALETTE_PRICE) return state;
  return { ...state, paint: state.paint - PALETTE_PRICE, looks: { ...state.looks, [heroId]: [...owned, lookId] }, wearing: { ...state.wearing, [heroId]: lookId } };
}

/** Puts on an owned look, or null for the hero's own colours. */
export function wearLook(state: CampaignState, heroId: string, lookId: string | null): CampaignState {
  const wearing = { ...state.wearing };
  if (lookId === null) delete wearing[heroId];
  else if (state.looks[heroId]?.includes(lookId)) wearing[heroId] = lookId;
  else return state;
  return { ...state, wearing };
}
