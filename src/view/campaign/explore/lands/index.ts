import type { Land } from '../land';
import { forbiddenForestLand } from './forbiddenForest';
import { stormCoastLand } from './stormCoast';
import { moltenFoundryLand } from './moltenFoundry';
import { wildsEdgeLand } from './wildsEdge';

/** How each mapped chapter is drawn, by dungeon id. Every map in data/maps needs one. */
export const lands: Record<string, Land | undefined> = {
  wildsEdge: wildsEdgeLand,
  forbiddenForest: forbiddenForestLand,
  stormCoast: stormCoastLand,
  moltenFoundry: moltenFoundryLand,
};
