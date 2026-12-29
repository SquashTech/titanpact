import type { Land } from '../land';
import { forbiddenForestLand } from './forbiddenForest';

/** How each mapped chapter is drawn, by dungeon id. Every map in data/maps needs one. */
export const lands: Record<string, Land | undefined> = {
  forbiddenForest: forbiddenForestLand,
};
