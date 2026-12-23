// What Paint buys at camp: the Shop's rotating Palettes, the buffs owning them brings, and Essence Boxes (docs/campaign.md §8d).

import type { StatKey } from '../engine/content';
import { looks, PALETTE_BUFFS } from '../data/looks';
import { campaignDungeon, palettesLeft, restock, rollBox, type CampaignState, type PaletteOffer } from './campaign';

/** First-pass prices, flagged in docs/campaign.md §8d for the designer; a Palette's own is on its row in data/looks.ts. */
export const BOX_PRICE = 100;
/** A reroll costs this, and this much more for each one bought since the party last came home. */
export const REROLL_PRICE = 25;
export const REROLL_STEP = 25;

/** The Shop opens with the first clear. */
export function shopOpen(state: CampaignState): boolean {
  return Object.keys(state.cleared).length > 0;
}

const owns = (state: CampaignState, offer: PaletteOffer) => !!state.looks[offer.heroId]?.includes(offer.lookId);

export function rerollPrice(state: CampaignState): number {
  return REROLL_PRICE + REROLL_STEP * state.shop.rerolls;
}

export function rerollShop(state: CampaignState): CampaignState {
  const price = rerollPrice(state);
  if (state.paint < price || palettesLeft(state).length === 0) return state;
  return restock({ ...state, paint: state.paint - price }, true);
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
  if (!shopOpen(state) || state.paint < BOX_PRICE) return { state, essence: {} };
  const essence = rollBox(state.seed * 13 + state.shop.boxes * 7907 + 1, boxPerFoe(state));
  const banked = { ...state.essence };
  for (const [type, n] of Object.entries(essence)) banked[type] = (banked[type] ?? 0) + n;
  return { state: { ...state, paint: state.paint - BOX_PRICE, essence: banked, shop: { ...state.shop, boxes: state.shop.boxes + 1 } }, essence };
}

/** What this many Palettes grant their hero, whichever colours they are. */
export function paletteStatGrants(owned: number): Partial<Record<StatKey, number>> {
  const out: Partial<Record<StatKey, number>> = {};
  for (const { stat, amount } of PALETTE_BUFFS.slice(0, owned)) out[stat] = (out[stat] ?? 0) + amount;
  return out;
}

/** The buff the hero's next Palette brings, or null once every one is held. */
export function nextPaletteBuff(state: CampaignState, heroId: string): (typeof PALETTE_BUFFS)[number] | null {
  return PALETTE_BUFFS[state.looks[heroId]?.length ?? 0] ?? null;
}

/** Every hero carrying what its owned Palettes grant. */
export function withPaletteBuffs(state: CampaignState): CampaignState {
  return { ...state, roster: state.roster.map((e) => (state.looks[e.heroId]?.length ? { ...e, paletteStatGrants: paletteStatGrants(state.looks[e.heroId].length) } : e)) };
}

/** Buys a Palette off the shelf: the hero is stronger for good, and wears it only if told to (`wearLook`). */
export function buyPalette(state: CampaignState, offer: PaletteOffer): CampaignState {
  const look = looks[offer.lookId];
  const onShelf = state.shop.stock.some((o) => o.heroId === offer.heroId && o.lookId === offer.lookId);
  if (!look || !onShelf || owns(state, offer) || state.paint < look.price) return state;
  return withPaletteBuffs({
    ...state,
    paint: state.paint - look.price,
    looks: { ...state.looks, [offer.heroId]: [...(state.looks[offer.heroId] ?? []), offer.lookId] },
    shop: { ...state.shop, stock: state.shop.stock.filter((o) => o.heroId !== offer.heroId || o.lookId !== offer.lookId) },
  });
}

/** Puts on an owned look, or null for the hero's own colours. */
export function wearLook(state: CampaignState, heroId: string, lookId: string | null): CampaignState {
  const wearing = { ...state.wearing };
  if (lookId === null) delete wearing[heroId];
  else if (state.looks[heroId]?.includes(lookId)) wearing[heroId] = lookId;
  else return state;
  return { ...state, wearing };
}
