import type { LocationMap } from './types';
import { forbiddenForestMap } from './forbiddenForest';
import { moltenFoundryMap } from './moltenFoundry';
import { wildsEdgeMap } from './wildsEdge';
import { necropolisMap } from './necropolis';
import { blightedShrineMap } from './blightedShrine';
import { emberSavannaMap } from './emberSavanna';
import { thunderAerieMap } from './thunderAerie';
import { stormCoastMap } from './stormCoast';
import { clockworkVaultMap } from './clockworkVault';
import { holySanctumMap } from './holySanctum';

/** The chapters walked as a map, by dungeon id. One not here yet is still the straight trail. */
export const maps: Record<string, LocationMap | undefined> = {
  wildsEdge: wildsEdgeMap,
  necropolis: necropolisMap,
  blightedShrine: blightedShrineMap,
  emberSavanna: emberSavannaMap,
  thunderAerie: thunderAerieMap,
  forbiddenForest: forbiddenForestMap,
  moltenFoundry: moltenFoundryMap,
  stormCoast: stormCoastMap,
  clockworkVault: clockworkVaultMap,
  holySanctum: holySanctumMap,
};
