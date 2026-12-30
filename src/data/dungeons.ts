// Dungeons (docs/campaign.md §7): a Location run as a short line of floors, its Guardian and Rival
// at the end. A dungeon's ranks come from its place in the campaign, not the dungeon (§16):
// Wild's Edge opens the book, and the starter picks which dungeon takes the second slot's levels.

import type { StatKey, TypeId } from '../engine/content';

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
  paintPerFight: number;
  bossPaint: number;
  /** Essence of its own element each foe beaten pays, on a fight floor and on the boss's. */
  essencePerFoe: number;
  bossEssencePerFoe: number;
  /** The share of banked Paint a loss here costs. */
  lossShare: number;
  /** The Reader's hero, or Quill, stands beside the Guardian (docs/campaign.md §16): off where two or three heroes must win. */
  rival: boolean;
  /** The chapter's Doodles waiting on the boss's bench. */
  escorts?: number;
  /** More of them on the boss's bench that pay no XP or essence: there for the difficulty alone. */
  bench?: number;
  /** The interlude whose win opens this Rank III; one without it waits on the book's first ending. */
  opensAfter?: string;
}

export interface DungeonDefinition {
  id: string;
  locationId: string;
  floors: readonly FloorKind[];
  /** Its elements; the first is the one a starter must beat to open on it. */
  drops: readonly TypeId[];
  /** The heroes each rank can free, by element (§16b), a map's including some lost far from home: over the book, an element has at least as many spots as lost heroes. */
  rescues: Partial<Record<number, readonly TypeId[]>>;
  /** The Guardian's kit by rank, every one of them on the attack (§16, 2026-12-28); a rank not named fields the Guardian's own. */
  bossKits: Partial<Record<number, readonly string[]>>;
  /** Stats the Guardian stands over its own by rank, so a later one hits as hard for its level as Ember Savanna's (docs/campaign.md §7d). */
  bossGrants?: Partial<Record<number, Partial<Record<StatKey, number>>>>;
  /** The Guardian's own item by rank: it holds it in that fight and pays it on the rank's first clear. */
  bossItems?: Partial<Record<number, string>>;
  /** The two Doodles of the opening fight when the starter's road leads here: its element, so the starter hits hard. */
  tutorialDoodles: readonly string[];
  /** The Doodle that walks in on the first floor once one of those falls: the guide's element, which the starter is weak to. */
  tutorialArrival?: string;
  /** The book's first map, for every starter: its fights borrow the element the starter beats, its foes pay only its own essence, and no Reader follows. */
  opening?: boolean;
  /** The book's end: its fight floors hold the chapters' Guardians in pairs, its boss the Hands, and it is always last. */
  finale?: boolean;
}

/** A dungeon at its place in one campaign's order, holding that place's ranks. */
export interface Dungeon extends DungeonDefinition {
  ranks: readonly DungeonRank[];
}

/** The opening's: the Rest is the last stop, so the starter reaches the Guardian standing. */
const OPENING_LINE: readonly FloorKind[] = ['fight', 'fight', 'fight', 'fight', 'rest', 'boss'];
const SHORT_LINE: readonly FloorKind[] = ['fight', 'fight', 'rest', 'fight', 'fight', 'boss'];

export const dungeons: Record<string, DungeonDefinition> = {
  wildsEdge: {
    id: 'wildsEdge',
    locationId: 'wildsEdge',
    floors: OPENING_LINE,
    drops: ['Basic'],
    rescues: {},
    bossKits: { 1: ['claw', 'pounce', 'venomBite', 'smudge'] },
    tutorialDoodles: [],
    opening: true,
  },
  forbiddenForest: {
    id: 'forbiddenForest',
    locationId: 'forbiddenForest',
    floors: SHORT_LINE,
    drops: ['Nature', 'Light'],
    rescues: { 1: ['Nature', 'Light', 'Steel'], 2: ['Nature', 'Shadow', 'Fire'], 3: ['Nature', 'Light', 'Arcane'] },
    bossKits: { 1: ['vineLash', 'tremor', 'toxicSpores', 'corrode'], 2: ['branchSlam', 'rockfall', 'corrode', 'tremor'], 3: ['forceOfNature', 'titanicCrush', 'branchSlam', 'corrode'] },
    bossItems: { 3: 'heartwood' },
    tutorialDoodles: ['seedsower', 'brambleback'],
    tutorialArrival: 'raincaller',
  },
  moltenFoundry: {
    id: 'moltenFoundry',
    locationId: 'moltenFoundry',
    floors: SHORT_LINE,
    drops: ['Fire', 'Steel'],
    rescues: { 1: ['Fire', 'Steel', 'Water'], 2: ['Steel', 'Spirit', 'Fire'], 3: ['Fire', 'Steel', 'Shadow'] },
    bossKits: { 1: ['singe', 'flareUp', 'sparkFlash', 'moltenLash'], 3: ['moltenLash', 'firestorm', 'volcanicSurge', 'inferno'] },
    bossItems: { 3: 'dragonheart' },
    tutorialDoodles: ['kindler', 'kindler'],
    tutorialArrival: 'seedsower',
  },
  stormCoast: {
    id: 'stormCoast',
    locationId: 'stormCoast',
    floors: SHORT_LINE,
    drops: ['Water', 'Arcane'],
    rescues: { 1: ['Water', 'Nature', 'Arcane'], 2: ['Water', 'Fire', 'Arcane'], 3: ['Water', 'Spirit', 'Arcane'] },
    bossKits: { 1: ['undertow', 'splash', 'rimeWind', 'engulf'], 3: ['maelstrom', 'tsunami', 'absoluteZero', 'engulf'] },
    bossItems: { 3: 'deepcoil' },
    tutorialDoodles: ['raincaller', 'tidekin'],
    tutorialArrival: 'kindler',
  },
  blightedShrine: {
    id: 'blightedShrine',
    locationId: 'blightedShrine',
    floors: SHORT_LINE,
    drops: ['Shadow', 'Arcane', 'Spirit', 'Steel'],
    rescues: { 1: ['Shadow', 'Steel', 'Arcane'], 2: ['Shadow', 'Steel', 'Arcane'], 3: ['Shadow', 'Steel', 'Arcane'] },
    bossKits: { 1: ['eclipse', 'umbralBeam', 'duskBlade', 'gash'], 2: ['eclipse', 'umbralWave', 'duskBlade', 'umbralBeam'], 3: ['eclipse', 'umbralWave', 'duskBlade', 'umbralBeam'] },
    bossGrants: { 1: { attack: 120, intelligence: 120, hp: 300 }, 2: { attack: 120, intelligence: 120, hp: 300 }, 3: { attack: 150, intelligence: 150, hp: 300 } },
    bossItems: { 3: 'voidMaw' },
    tutorialDoodles: ['gloomcap', 'peekaboo'],
  },
  necropolis: {
    id: 'necropolis',
    locationId: 'necropolis',
    floors: SHORT_LINE,
    drops: ['Spirit', 'Water'],
    rescues: { 1: ['Spirit', 'Shadow', 'Water'], 2: ['Spirit', 'Shadow', 'Water'], 3: ['Spirit', 'Shadow', 'Water'] },
    bossKits: { 1: ['phantomStrike', 'poltergeist', 'spookySlice', 'psiPulse'], 3: ['requiem', 'lastRites', 'psionicWave', 'wailingFlight'] },
    bossGrants: { 3: { attack: 60, intelligence: 60, hp: 100 } },
    bossItems: { 3: 'boneCrown' },
    tutorialDoodles: ['stopclock', 'wailette'],
  },
  holySanctum: {
    id: 'holySanctum',
    locationId: 'holySanctum',
    floors: SHORT_LINE,
    drops: ['Light', 'Spirit'],
    rescues: { 1: ['Light', 'Spirit', 'Steel'], 2: ['Light', 'Spirit', 'Steel'], 3: ['Light', 'Spirit', 'Steel'] },
    bossKits: { 1: ['holySlice', 'radiantBeam', 'smite', 'blindingFlash'], 2: ['holySlice', 'smite', 'sunlance', 'blindingFlash'], 3: ['holySlice', 'judgment', 'solarFlare', 'radiantBeam'] },
    bossGrants: { 1: { attack: 30, intelligence: 30 }, 2: { attack: 100, intelligence: 100, hp: 250 }, 3: { attack: 150, intelligence: 150, hp: 250 } },
    bossItems: { 3: 'seraphHalo' },
    tutorialDoodles: ['chimelet', 'haloward'],
  },
  thunderAerie: {
    id: 'thunderAerie',
    locationId: 'thunderAerie',
    floors: SHORT_LINE,
    drops: ['Arcane', 'Nature'],
    rescues: { 1: ['Arcane', 'Nature', 'Spirit'], 2: ['Arcane', 'Nature', 'Spirit'], 3: ['Arcane', 'Light', 'Water'] },
    bossKits: { 1: ['shockSlice', 'stunningBolt', 'ionize', 'arcPulse'], 3: ['skyfall', 'stormpiercer', 'cataclysm', 'shockSlice'] },
    bossGrants: { 1: { attack: 40, intelligence: 40, hp: 50 }, 2: { attack: 100, intelligence: 100, hp: 150 } },
    bossItems: { 3: 'rocTalon' },
    tutorialDoodles: ['glyphstone', 'runepuff'],
  },
  clockworkVault: {
    id: 'clockworkVault',
    locationId: 'clockworkVault',
    floors: SHORT_LINE,
    drops: ['Steel', 'Shadow'],
    rescues: { 1: ['Steel', 'Fire', 'Arcane'], 2: ['Steel', 'Fire', 'Basic'], 3: ['Steel', 'Water', 'Spirit'] },
    bossKits: { 1: ['heavyBlow', 'shrapnel', 'rendArmor', 'whirlingBlades'], 3: ['juggernaut', 'onslaught', 'salvo', 'rendArmor'] },
    bossGrants: { 1: { attack: 30, intelligence: 30, hp: 60 } },
    bossItems: { 3: 'mainspring' },
    tutorialDoodles: ['lockjaw', 'tocklet'],
  },
  emberSavanna: {
    id: 'emberSavanna',
    locationId: 'emberSavanna',
    floors: SHORT_LINE,
    drops: ['Basic', 'Fire', 'Water', 'Nature'],
    rescues: { 1: ['Basic', 'Fire', 'Water', 'Nature'], 2: ['Basic', 'Fire', 'Water', 'Nature'], 3: ['Basic', 'Fire', 'Water', 'Nature'] },
    bossKits: { 1: ['claw', 'pounce', 'scaleRake', 'gore'], 2: ['howl', 'maul', 'thrash', 'gore'], 3: ['maul', 'eviscerate', 'rendingLeap', 'thrash'] },
    bossItems: { 3: 'sunFang' },
    tutorialDoodles: ['cinderhog', 'cackle'],
  },
  inkmastersLibrary: {
    id: 'inkmastersLibrary',
    locationId: 'inkmastersLibrary',
    floors: SHORT_LINE,
    drops: [],
    rescues: {},
    bossKits: {},
    tutorialDoodles: [],
    finale: true,
  },
};

/** The order before the starter moves its dungeon up behind the opening; an old save keeps it. */
export const DUNGEON_ORDER: readonly string[] = ['wildsEdge', 'forbiddenForest', 'moltenFoundry', 'stormCoast', 'emberSavanna', 'necropolis', 'clockworkVault', 'holySanctum', 'thunderAerie', 'blightedShrine', 'inkmastersLibrary'];

/** Ranks by place in the campaign, the opening's one rank first. */
export const DUNGEON_SLOTS: readonly (readonly DungeonRank[])[] = [
  [
    { rank: 1, act: 1, fightLevels: [4, 5, 6, 7], bossLevel: 6, recommendedLevel: 5, paintPerFight: 10, bossPaint: 40, essencePerFoe: 3, bossEssencePerFoe: 20, lossShare: 0.1, rival: false },
  ],
  [
    { rank: 1, act: 2, fightLevels: [7, 8, 9, 10], bossLevel: 9, recommendedLevel: 8, paintPerFight: 10, bossPaint: 40, essencePerFoe: 3, bossEssencePerFoe: 12, lossShare: 0.1, rival: false },
    { rank: 2, act: 3, fightLevels: [14, 15, 16, 17], bossLevel: 16, recommendedLevel: 15, paintPerFight: 25, bossPaint: 100, essencePerFoe: 6, bossEssencePerFoe: 24, lossShare: 0.15, rival: true },
    { rank: 3, act: 4, fightLevels: [36, 37, 38, 39], bossLevel: 38, recommendedLevel: 37, paintPerFight: 40, bossPaint: 160, essencePerFoe: 9, bossEssencePerFoe: 36, lossShare: 0.2, rival: true, bench: 1, opensAfter: 'quillsRematch' },
  ],
  [
    { rank: 1, act: 2, fightLevels: [9, 10, 11, 12], bossLevel: 11, recommendedLevel: 10, paintPerFight: 15, bossPaint: 60, essencePerFoe: 4, bossEssencePerFoe: 16, lossShare: 0.1, rival: true },
    { rank: 2, act: 4, fightLevels: [18, 19, 20, 21], bossLevel: 20, recommendedLevel: 19, paintPerFight: 30, bossPaint: 120, essencePerFoe: 7, bossEssencePerFoe: 28, lossShare: 0.15, rival: true },
    { rank: 3, act: 5, fightLevels: [42, 43, 44, 45], bossLevel: 44, recommendedLevel: 43, paintPerFight: 45, bossPaint: 180, essencePerFoe: 10, bossEssencePerFoe: 40, lossShare: 0.2, rival: true, bench: 1, opensAfter: 'quillsRematch' },
  ],
  [
    { rank: 1, act: 2, fightLevels: [11, 12, 13, 14], bossLevel: 13, recommendedLevel: 12, paintPerFight: 20, bossPaint: 80, essencePerFoe: 5, bossEssencePerFoe: 20, lossShare: 0.1, rival: true },
    { rank: 2, act: 4, fightLevels: [21, 22, 23, 24], bossLevel: 23, recommendedLevel: 22, paintPerFight: 35, bossPaint: 140, essencePerFoe: 8, bossEssencePerFoe: 32, lossShare: 0.15, rival: true, bench: 2 },
    { rank: 3, act: 5, fightLevels: [49, 50, 51, 52], bossLevel: 51, recommendedLevel: 50, paintPerFight: 55, bossPaint: 220, essencePerFoe: 12, bossEssencePerFoe: 48, lossShare: 0.2, rival: true, bench: 2, opensAfter: 'quillsRematch' },
  ],
  [
    { rank: 1, act: 3, fightLevels: [15, 16, 17, 18], bossLevel: 17, recommendedLevel: 16, paintPerFight: 25, bossPaint: 100, essencePerFoe: 6, bossEssencePerFoe: 24, lossShare: 0.1, rival: true },
    { rank: 2, act: 4, fightLevels: [23, 24, 25, 26], bossLevel: 25, recommendedLevel: 24, paintPerFight: 35, bossPaint: 140, essencePerFoe: 8, bossEssencePerFoe: 32, lossShare: 0.15, rival: true },
    { rank: 3, act: 5, fightLevels: [65, 66, 67, 68], bossLevel: 67, recommendedLevel: 66, paintPerFight: 80, bossPaint: 320, essencePerFoe: 16, bossEssencePerFoe: 64, lossShare: 0.2, rival: true, escorts: 2 },
  ],
  [
    { rank: 1, act: 3, fightLevels: [19, 20, 21, 22], bossLevel: 21, recommendedLevel: 20, paintPerFight: 30, bossPaint: 120, essencePerFoe: 7, bossEssencePerFoe: 28, lossShare: 0.1, rival: true, bench: 2 },
    { rank: 2, act: 4, fightLevels: [25, 26, 27, 28], bossLevel: 27, recommendedLevel: 26, paintPerFight: 40, bossPaint: 160, essencePerFoe: 9, bossEssencePerFoe: 36, lossShare: 0.15, rival: true, bench: 2 },
    { rank: 3, act: 5, fightLevels: [70, 71, 72, 73], bossLevel: 72, recommendedLevel: 71, paintPerFight: 84, bossPaint: 336, essencePerFoe: 17, bossEssencePerFoe: 68, lossShare: 0.2, rival: true, escorts: 2 },
  ],
  [
    { rank: 1, act: 3, fightLevels: [22, 23, 24, 25], bossLevel: 24, recommendedLevel: 23, paintPerFight: 35, bossPaint: 140, essencePerFoe: 8, bossEssencePerFoe: 32, lossShare: 0.1, rival: true, bench: 2 },
    { rank: 2, act: 4, fightLevels: [26, 27, 28, 29], bossLevel: 28, recommendedLevel: 27, paintPerFight: 40, bossPaint: 160, essencePerFoe: 9, bossEssencePerFoe: 36, lossShare: 0.15, rival: true },
    { rank: 3, act: 5, fightLevels: [76, 77, 78, 79], bossLevel: 78, recommendedLevel: 77, paintPerFight: 88, bossPaint: 352, essencePerFoe: 18, bossEssencePerFoe: 72, lossShare: 0.2, rival: true, escorts: 2 },
  ],
  [
    { rank: 1, act: 4, fightLevels: [32, 33, 34, 35], bossLevel: 34, recommendedLevel: 33, paintPerFight: 35, bossPaint: 140, essencePerFoe: 8, bossEssencePerFoe: 32, lossShare: 0.1, rival: true, bench: 2 },
    { rank: 2, act: 5, fightLevels: [45, 46, 47, 48], bossLevel: 47, recommendedLevel: 46, paintPerFight: 50, bossPaint: 200, essencePerFoe: 11, bossEssencePerFoe: 44, lossShare: 0.15, rival: true, bench: 2 },
    { rank: 3, act: 5, fightLevels: [85, 86, 87, 88], bossLevel: 87, recommendedLevel: 86, paintPerFight: 93, bossPaint: 372, essencePerFoe: 19, bossEssencePerFoe: 76, lossShare: 0.2, rival: true, escorts: 2 },
  ],
  [
    { rank: 1, act: 4, fightLevels: [39, 40, 41, 42], bossLevel: 41, recommendedLevel: 40, paintPerFight: 40, bossPaint: 160, essencePerFoe: 9, bossEssencePerFoe: 36, lossShare: 0.1, rival: true, bench: 2 },
    { rank: 2, act: 5, fightLevels: [53, 54, 55, 56], bossLevel: 55, recommendedLevel: 54, paintPerFight: 60, bossPaint: 240, essencePerFoe: 13, bossEssencePerFoe: 52, lossShare: 0.15, rival: true, bench: 2 },
    { rank: 3, act: 5, fightLevels: [89, 90, 91, 92], bossLevel: 91, recommendedLevel: 90, paintPerFight: 97, bossPaint: 388, essencePerFoe: 19, bossEssencePerFoe: 76, lossShare: 0.2, rival: true, escorts: 2 },
  ],
  [
    { rank: 1, act: 5, fightLevels: [47, 48, 49, 50], bossLevel: 49, recommendedLevel: 48, paintPerFight: 50, bossPaint: 200, essencePerFoe: 11, bossEssencePerFoe: 44, lossShare: 0.1, rival: true, bench: 2 },
    { rank: 2, act: 5, fightLevels: [57, 58, 59, 60], bossLevel: 59, recommendedLevel: 58, paintPerFight: 65, bossPaint: 260, essencePerFoe: 14, bossEssencePerFoe: 56, lossShare: 0.15, rival: true, bench: 2 },
    { rank: 3, act: 5, fightLevels: [93, 94, 95, 96], bossLevel: 95, recommendedLevel: 94, paintPerFight: 100, bossPaint: 400, essencePerFoe: 20, bossEssencePerFoe: 80, lossShare: 0.2, rival: true, escorts: 2 },
  ],
  [
    { rank: 1, act: 5, fightLevels: [61, 62, 63, 64], bossLevel: 65, recommendedLevel: 63, paintPerFight: 80, bossPaint: 320, essencePerFoe: 16, bossEssencePerFoe: 64, lossShare: 0.15, rival: true },
    { rank: 2, act: 5, fightLevels: [81, 82, 83, 84], bossLevel: 83, recommendedLevel: 82, paintPerFight: 90, bossPaint: 360, essencePerFoe: 18, bossEssencePerFoe: 72, lossShare: 0.15, rival: true },
    { rank: 3, act: 5, fightLevels: [100, 100, 100, 100], bossLevel: 100, recommendedLevel: 100, paintPerFight: 100, bossPaint: 400, essencePerFoe: 20, bossEssencePerFoe: 80, lossShare: 0.2, rival: true },
  ],
];
