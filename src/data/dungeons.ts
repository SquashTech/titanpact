// Dungeons (docs/campaign.md §7): a Location run as a short line of floors, its Guardian and Rival
// at the end. A rank sets the Doodles' tier (through the chapter it reads as) and every level.

import type { TypeId } from '../engine/content';

export type FloorKind = 'fight' | 'rest' | 'boss';

export interface DungeonRank {
  rank: number;
  /** The roguelike chapter whose Doodle tier and body this rank fields. */
  act: number;
  /** Enemy level on each fight floor, in order. */
  fightLevels: readonly number[];
  /** The Guardian and the Rival stand this level plus CHAMPION_LEVEL_BONUS. */
  bossLevel: number;
  recommendedLevel: number;
  coinsPerFight: number;
  bossCoins: number;
  /** The share of banked coins a loss here costs. */
  lossShare: number;
  /** The Rival stands beside the Guardian (docs/campaign.md §16): off where two heroes must win. */
  rival: boolean;
}

export interface DungeonDefinition {
  id: string;
  locationId: string;
  floors: readonly FloorKind[];
  /** The elements its boss drops a sigil of, in turn (docs/campaign.md §9). */
  drops: readonly TypeId[];
  ranks: readonly DungeonRank[];
}

const SHORT_LINE: readonly FloorKind[] = ['fight', 'fight', 'rest', 'fight', 'fight', 'boss'];

export const dungeons: Record<string, DungeonDefinition> = {
  forbiddenForest: {
    id: 'forbiddenForest',
    locationId: 'forbiddenForest',
    floors: SHORT_LINE,
    drops: ['Nature', 'Light'],
    ranks: [
      { rank: 1, act: 1, fightLevels: [4, 5, 6, 7], bossLevel: 6, recommendedLevel: 5, coinsPerFight: 10, bossCoins: 40, lossShare: 0.1, rival: false },
      { rank: 2, act: 3, fightLevels: [14, 15, 16, 17], bossLevel: 16, recommendedLevel: 15, coinsPerFight: 25, bossCoins: 100, lossShare: 0.15, rival: true },
    ],
  },
  moltenFoundry: {
    id: 'moltenFoundry',
    locationId: 'moltenFoundry',
    floors: SHORT_LINE,
    drops: ['Fire', 'Steel'],
    ranks: [
      { rank: 1, act: 2, fightLevels: [8, 9, 10, 11], bossLevel: 10, recommendedLevel: 9, coinsPerFight: 15, bossCoins: 60, lossShare: 0.1, rival: true },
      { rank: 2, act: 4, fightLevels: [18, 19, 20, 21], bossLevel: 20, recommendedLevel: 19, coinsPerFight: 30, bossCoins: 120, lossShare: 0.15, rival: true },
    ],
  },
  stormCoast: {
    id: 'stormCoast',
    locationId: 'stormCoast',
    floors: SHORT_LINE,
    drops: ['Water', 'Arcane'],
    ranks: [
      { rank: 1, act: 2, fightLevels: [11, 12, 13, 14], bossLevel: 13, recommendedLevel: 12, coinsPerFight: 20, bossCoins: 80, lossShare: 0.1, rival: true },
      { rank: 2, act: 4, fightLevels: [21, 22, 23, 24], bossLevel: 23, recommendedLevel: 22, coinsPerFight: 35, bossCoins: 140, lossShare: 0.15, rival: true },
    ],
  },
};

/** Campaign order: each dungeon opens once the one before it has a Rank I clear. */
export const DUNGEON_ORDER: readonly string[] = ['forbiddenForest', 'moltenFoundry', 'stormCoast'];
