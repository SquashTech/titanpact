// Dungeons (docs/campaign.md §7): a Location run as a short line of floors, its Guardian and Rival
// at the end. A dungeon's ranks come from its place in the campaign, not the dungeon (§16): the
// first dungeon is whichever the starter beats, and it takes the first slot's levels.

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
  /** Essence of its own element each foe beaten pays, on a fight floor and on the boss's. */
  essencePerFoe: number;
  bossEssencePerFoe: number;
  /** The share of banked coins a loss here costs. */
  lossShare: number;
  /** The Rival stands beside the Guardian (docs/campaign.md §16): off where two heroes must win. */
  rival: boolean;
}

export interface DungeonDefinition {
  id: string;
  locationId: string;
  floors: readonly FloorKind[];
  /** The elements its boss drops a sigil of, in turn (docs/campaign.md §9); the first is the one a starter must beat to open on it. */
  drops: readonly TypeId[];
  /** The Guardian's kit by rank, gentle at the bottom (§16); a rank not named fields the Guardian's own. */
  bossKits: Partial<Record<number, readonly string[]>>;
  /** The two Doodles of the opening fight when this dungeon comes first: its element, so the starter hits hard. */
  tutorialDoodles: readonly string[];
  /** The Doodle that walks in on the first floor once one of those falls: the guide's element, which the starter is weak to. */
  tutorialArrival?: string;
  /** The book's end: its fight floors hold the chapters' Guardians in pairs, its boss the Hands, and it is always last. */
  finale?: boolean;
}

/** A dungeon at its place in one campaign's order, holding that place's ranks. */
export interface Dungeon extends DungeonDefinition {
  ranks: readonly DungeonRank[];
}

const SHORT_LINE: readonly FloorKind[] = ['fight', 'fight', 'rest', 'fight', 'fight', 'boss'];

export const dungeons: Record<string, DungeonDefinition> = {
  forbiddenForest: {
    id: 'forbiddenForest',
    locationId: 'forbiddenForest',
    floors: SHORT_LINE,
    drops: ['Nature', 'Light'],
    bossKits: { 1: ['wardingSigil', 'abide', 'vineLash', 'seedShot'] },
    tutorialDoodles: ['seedsower', 'brambleback'],
    tutorialArrival: 'raincaller',
  },
  moltenFoundry: {
    id: 'moltenFoundry',
    locationId: 'moltenFoundry',
    floors: SHORT_LINE,
    drops: ['Fire', 'Steel'],
    bossKits: { 1: ['wardingSigil', 'abide', 'singe', 'ember'] },
    tutorialDoodles: ['kindler', 'kindler'],
    tutorialArrival: 'seedsower',
  },
  stormCoast: {
    id: 'stormCoast',
    locationId: 'stormCoast',
    floors: SHORT_LINE,
    drops: ['Water', 'Arcane'],
    bossKits: { 1: ['wardingSigil', 'abide', 'undertow', 'splash'] },
    tutorialDoodles: ['raincaller', 'tidekin'],
    tutorialArrival: 'kindler',
  },
  blightedShrine: {
    id: 'blightedShrine',
    locationId: 'blightedShrine',
    floors: SHORT_LINE,
    drops: ['Shadow', 'Spirit'],
    bossKits: { 1: ['wardingSigil', 'abide', 'shadowSlice', 'umbralBeam'] },
    tutorialDoodles: ['gloomcap', 'peekaboo'],
  },
  necropolis: {
    id: 'necropolis',
    locationId: 'necropolis',
    floors: SHORT_LINE,
    drops: ['Spirit', 'Water'],
    bossKits: { 1: ['wardingSigil', 'abide', 'spookySlice', 'soulRend'] },
    tutorialDoodles: ['stopclock', 'wailette'],
  },
  holySanctum: {
    id: 'holySanctum',
    locationId: 'holySanctum',
    floors: SHORT_LINE,
    drops: ['Light', 'Spirit'],
    bossKits: { 1: ['wardingSigil', 'abide', 'holySlice', 'radiantBeam'] },
    tutorialDoodles: ['chimelet', 'haloward'],
  },
  thunderAerie: {
    id: 'thunderAerie',
    locationId: 'thunderAerie',
    floors: SHORT_LINE,
    drops: ['Arcane', 'Nature'],
    bossKits: { 1: ['wardingSigil', 'abide', 'shockSlice', 'stunningBolt'] },
    tutorialDoodles: ['glyphstone', 'runepuff'],
  },
  clockworkVault: {
    id: 'clockworkVault',
    locationId: 'clockworkVault',
    floors: SHORT_LINE,
    drops: ['Steel', 'Shadow'],
    bossKits: { 1: ['wardingSigil', 'abide', 'metallicBlade', 'cogSlam'] },
    tutorialDoodles: ['lockjaw', 'tocklet'],
  },
  emberSavanna: {
    id: 'emberSavanna',
    locationId: 'emberSavanna',
    floors: SHORT_LINE,
    drops: ['Fire', 'Light'],
    bossKits: { 1: ['wardingSigil', 'abide', 'sear', 'flareUp'] },
    tutorialDoodles: ['cinderhog', 'cackle'],
  },
  inkmastersLibrary: {
    id: 'inkmastersLibrary',
    locationId: 'inkmastersLibrary',
    floors: SHORT_LINE,
    drops: [],
    bossKits: {},
    tutorialDoodles: [],
    finale: true,
  },
};

/** The order before the starter moves its dungeon to the front; an old save keeps it. */
export const DUNGEON_ORDER: readonly string[] = ['forbiddenForest', 'moltenFoundry', 'stormCoast', 'emberSavanna', 'necropolis', 'holySanctum', 'thunderAerie', 'clockworkVault', 'blightedShrine', 'inkmastersLibrary'];

/** Ranks by place in the campaign: the first dungeon walked takes the first row, whichever it is. */
export const DUNGEON_SLOTS: readonly (readonly DungeonRank[])[] = [
  [
    { rank: 1, act: 1, fightLevels: [4, 5, 6, 7], bossLevel: 6, recommendedLevel: 5, coinsPerFight: 10, bossCoins: 40, essencePerFoe: 3, bossEssencePerFoe: 12, lossShare: 0.1, rival: false },
    { rank: 2, act: 3, fightLevels: [14, 15, 16, 17], bossLevel: 16, recommendedLevel: 15, coinsPerFight: 25, bossCoins: 100, essencePerFoe: 6, bossEssencePerFoe: 24, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 2, fightLevels: [8, 9, 10, 11], bossLevel: 10, recommendedLevel: 9, coinsPerFight: 15, bossCoins: 60, essencePerFoe: 4, bossEssencePerFoe: 16, lossShare: 0.1, rival: true },
    { rank: 2, act: 4, fightLevels: [18, 19, 20, 21], bossLevel: 20, recommendedLevel: 19, coinsPerFight: 30, bossCoins: 120, essencePerFoe: 7, bossEssencePerFoe: 28, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 2, fightLevels: [11, 12, 13, 14], bossLevel: 13, recommendedLevel: 12, coinsPerFight: 20, bossCoins: 80, essencePerFoe: 5, bossEssencePerFoe: 20, lossShare: 0.1, rival: true },
    { rank: 2, act: 4, fightLevels: [21, 22, 23, 24], bossLevel: 23, recommendedLevel: 22, coinsPerFight: 35, bossCoins: 140, essencePerFoe: 8, bossEssencePerFoe: 32, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 3, fightLevels: [15, 16, 17, 18], bossLevel: 17, recommendedLevel: 16, coinsPerFight: 25, bossCoins: 100, essencePerFoe: 6, bossEssencePerFoe: 24, lossShare: 0.1, rival: true },
    { rank: 2, act: 4, fightLevels: [24, 25, 26, 27], bossLevel: 26, recommendedLevel: 25, coinsPerFight: 40, bossCoins: 160, essencePerFoe: 9, bossEssencePerFoe: 36, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 4, fightLevels: [31, 32, 33, 34], bossLevel: 33, recommendedLevel: 32, coinsPerFight: 30, bossCoins: 120, essencePerFoe: 7, bossEssencePerFoe: 28, lossShare: 0.1, rival: true },
    { rank: 2, act: 5, fightLevels: [41, 42, 43, 44], bossLevel: 43, recommendedLevel: 42, coinsPerFight: 45, bossCoins: 180, essencePerFoe: 10, bossEssencePerFoe: 40, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 4, fightLevels: [35, 36, 37, 38], bossLevel: 37, recommendedLevel: 36, coinsPerFight: 35, bossCoins: 140, essencePerFoe: 8, bossEssencePerFoe: 32, lossShare: 0.1, rival: true },
    { rank: 2, act: 5, fightLevels: [45, 46, 47, 48], bossLevel: 47, recommendedLevel: 46, coinsPerFight: 50, bossCoins: 200, essencePerFoe: 11, bossEssencePerFoe: 44, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 4, fightLevels: [39, 40, 41, 42], bossLevel: 41, recommendedLevel: 40, coinsPerFight: 40, bossCoins: 160, essencePerFoe: 9, bossEssencePerFoe: 36, lossShare: 0.1, rival: true },
    { rank: 2, act: 5, fightLevels: [49, 50, 51, 52], bossLevel: 51, recommendedLevel: 50, coinsPerFight: 55, bossCoins: 220, essencePerFoe: 12, bossEssencePerFoe: 48, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 5, fightLevels: [43, 44, 45, 46], bossLevel: 45, recommendedLevel: 44, coinsPerFight: 45, bossCoins: 180, essencePerFoe: 10, bossEssencePerFoe: 40, lossShare: 0.1, rival: true },
    { rank: 2, act: 5, fightLevels: [53, 54, 55, 56], bossLevel: 55, recommendedLevel: 54, coinsPerFight: 60, bossCoins: 240, essencePerFoe: 13, bossEssencePerFoe: 52, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 5, fightLevels: [47, 48, 49, 50], bossLevel: 49, recommendedLevel: 48, coinsPerFight: 50, bossCoins: 200, essencePerFoe: 11, bossEssencePerFoe: 44, lossShare: 0.1, rival: true },
    { rank: 2, act: 5, fightLevels: [57, 58, 59, 60], bossLevel: 59, recommendedLevel: 58, coinsPerFight: 65, bossCoins: 260, essencePerFoe: 14, bossEssencePerFoe: 56, lossShare: 0.15, rival: true },
  ],
  [
    { rank: 1, act: 5, fightLevels: [61, 62, 63, 64], bossLevel: 65, recommendedLevel: 63, coinsPerFight: 80, bossCoins: 320, essencePerFoe: 16, bossEssencePerFoe: 64, lossShare: 0.15, rival: true },
    { rank: 2, act: 5, fightLevels: [100, 100, 100, 100], bossLevel: 100, recommendedLevel: 100, coinsPerFight: 100, bossCoins: 400, essencePerFoe: 20, bossEssencePerFoe: 80, lossShare: 0.15, rival: true },
  ],
];
