import type { LocationMap } from './types';
import { forbiddenForestMap } from './forbiddenForest';
import { moltenFoundryMap } from './moltenFoundry';
import { stormCoastMap } from './stormCoast';

/** The chapters walked as a map, by dungeon id. One not here yet is still the straight trail. */
export const maps: Record<string, LocationMap | undefined> = {
  forbiddenForest: forbiddenForestMap,
  moltenFoundry: moltenFoundryMap,
  stormCoast: stormCoastMap,
};
