import type { CampaignContent, CampaignState } from '../../src/run/campaign';
import { canClean, cleanHero } from '../../src/run/campaignCleaning';

/** Everyone the Paint to hand can clean, in the order they were freed. */
export function cleanAll(state: CampaignState, content: CampaignContent): CampaignState {
  while (canClean(state)) state = cleanHero(state, content, state.inked[0].heroId);
  return state;
}
