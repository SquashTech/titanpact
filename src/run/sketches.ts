// What the Sketchbook has drawn (docs/campaign.md §8c): kept apart from sketchbook.ts so the campaign can record a fight without importing the book.

import { doodleLineOf } from '../data/doodles';
import { spawnId, spawnPosition } from '../data/titanspawn';
import type { CampaignState } from './campaign';

/** The id a foe is sketched under: a Doodle or spawn by its line, so every tier fills one sketch. */
export function sketchId(heroId: string): string {
  const line = doodleLineOf(heroId);
  if (line) return line.id;
  const spawn = spawnPosition(heroId);
  return spawn ? spawnId(spawn.line, 'early') : heroId;
}

export function addSketches(state: CampaignState, heroIds: readonly string[]): CampaignState {
  const fresh = heroIds.map(sketchId).filter((id) => !state.sketched.includes(id));
  return fresh.length === 0 ? state : { ...state, sketched: [...state.sketched, ...new Set(fresh)] };
}
