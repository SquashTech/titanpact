import type { Land } from '../land';
import { forbiddenForestLand } from './forbiddenForest';
import { stormCoastLand } from './stormCoast';
import { moltenFoundryLand } from './moltenFoundry';
import { wildsEdgeLand } from './wildsEdge';
import { necropolisLand } from './necropolis';
import { blightedShrineLand } from './blightedShrine';
import { emberSavannaLand } from './emberSavanna';
import { thunderAerieLand } from './thunderAerie';
import { clockworkVaultLand } from './clockworkVault';
import { holySanctumLand } from './holySanctum';

/** How each mapped chapter is drawn, by dungeon id. Every map in data/maps needs one. */
export const lands: Record<string, Land | undefined> = {
  wildsEdge: wildsEdgeLand,
  necropolis: necropolisLand,
  blightedShrine: blightedShrineLand,
  emberSavanna: emberSavannaLand,
  thunderAerie: thunderAerieLand,
  forbiddenForest: forbiddenForestLand,
  stormCoast: stormCoastLand,
  moltenFoundry: moltenFoundryLand,
  clockworkVault: clockworkVaultLand,
  holySanctum: holySanctumLand,
};
