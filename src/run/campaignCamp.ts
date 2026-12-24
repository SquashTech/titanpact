import { CAMP_VISITORS, campVisitors } from '../data/campVisitors';
import { dungeons } from '../data/dungeons';
import { createRng, nextFloat } from '../engine/rng/seededRng';
import { isGuided, quillGone, rollBox, type CampaignState, type CampGift } from './campaign';
import { boxPerFoe } from './campaignShop';
import { essenceTypeOf } from './moveBoard';
import { rosterHeroes } from '../data/content';

/** First-pass gift sizes (docs/campaign.md §8b). */
export const GIFT_PAINT = 50;
export const GIFT_CANDY = 1;
/** Quill's one gift of the starter's own essence, ahead of the tree's lesson: its first new move and change. */
export const GIFT_ESSENCE = 100;
/** Kept with the lessons once he has given it. */
export const ESSENCE_GIFT_LESSON = 'essenceGift';

/** Owed on the first visit home, so the tree is the first thing camp teaches. */
function essenceGiftDue(state: CampaignState): boolean {
  return !isGuided(state) && !quillGone(state) && !state.lessons.includes(ESSENCE_GIFT_LESSON);
}

/** Residents living at camp: one a chapter whose Rank I has fallen. */
export function residents(state: CampaignState): string[] {
  return CAMP_VISITORS.filter((v) => v.home !== null && (state.cleared[v.home] ?? 0) > 0).map((v) => v.id);
}

function roll(seed: number): number {
  return nextFloat(createRng(seed)).value;
}

/** What one visitor brings this visit. */
export function giftFor(state: CampaignState, visitorId: string, seed: number): CampGift {
  const visitor = campVisitors[visitorId];
  switch (visitor.gift) {
    case 'box':
      return { kind: 'box', essence: rollBox(seed, boxPerFoe(state), visitor.home ? dungeons[visitor.home].drops : undefined) };
    case 'candy':
      return { kind: 'candy', count: GIFT_CANDY };
    case 'paint':
      return { kind: 'paint', count: GIFT_PAINT };
  }
}

/** Quill's gift of the starter's essence is out and not yet taken: which element, or null. */
export function essenceGiftWaiting(state: CampaignState): string | null {
  const { visitor, gift } = state.camp;
  return visitor === 'quill' && gift?.kind === 'box' ? Object.keys(gift.essence)[0] : null;
}

/** The party is home: someone comes to meet it with a gift. A gift left untapped last time is pocketed first. A resident new to camp comes first; otherwise anyone but the last visitor. */
export function welcomeHome(before: CampaignState): CampaignState {
  if (!before.camp.homecoming) return before;
  const state = takeGift(before);
  const camp = state.camp;
  if (essenceGiftDue(state)) {
    const essence = { [essenceTypeOf(rosterHeroes[state.roster[0].heroId])]: GIFT_ESSENCE };
    return { ...state, lessons: [...state.lessons, ESSENCE_GIFT_LESSON], camp: { ...camp, homecoming: false, visitor: 'quill', gift: { kind: 'box', essence }, hello: false, visits: camp.visits + 1 } };
  }
  const living = residents(state);
  const newcomer = living.find((id) => !camp.welcomed.includes(id)) ?? null;
  const seed = state.seed * 41 + camp.visits * 7919 + 11;
  let visitor = newcomer;
  if (!visitor) {
    const all = quillGone(state) ? living : ['quill', ...living];
    const pool = all.length > 1 ? all.filter((id) => id !== camp.visitor) : all;
    visitor = pool[Math.floor(roll(seed) * pool.length)];
  }
  return {
    ...state,
    camp: { homecoming: false, visitor, gift: giftFor(state, visitor, seed + 1), hello: newcomer !== null, welcomed: newcomer ? [...camp.welcomed, newcomer] : camp.welcomed, visits: camp.visits + 1 },
  };
}

/** The gift taken: banked at once, and the visitor stays to hang about. */
export function takeGift(state: CampaignState): CampaignState {
  const gift = state.camp.gift;
  if (!gift) return state;
  const camp = { ...state.camp, gift: null };
  switch (gift.kind) {
    case 'box': {
      const essence = { ...state.essence };
      for (const [type, n] of Object.entries(gift.essence)) essence[type] = (essence[type] ?? 0) + n;
      return { ...state, essence, camp };
    }
    case 'candy':
      return { ...state, candy: state.candy + gift.count, camp };
    case 'paint':
      return { ...state, paint: state.paint + gift.count, camp };
  }
}
