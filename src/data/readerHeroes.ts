// A Reader's signature hero (docs/readers.md §3a): one a gym, joining for good when its rematch is won.
// In no roguelike pool and never rescued, so §16b's count of 84 stands without them.

import type { HeroDefinition } from '../engine/content';

export const readerHeroes: Record<string, HeroDefinition> = {
  // The first three sign at level 7, since their gyms can be the first fought (docs/readers.md §3).
  // Dawn's: a rooster whose mending wakes the mended up swinging.
  sunup: {
    id: 'sunup',
    name: 'Sunup',
    types: ['Light'],
    baseStats: { hp: 200, attack: 25, defense: 55, intelligence: 75, wisdom: 85, speed: 55, manaPool: 55, mpRegen: 10 },
    moveIds: ['glimmer', 'mend'],
    growthGrades: { hp: 'B', attack: 'F', defense: 'C', intelligence: 'S', wisdom: 'S', speed: 'B', manaPool: 'A' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 3 },
    signatureMoveId: 'cockcrow',
    passiveIds: ['riseAndShine'],
    masteredPassiveIds: ['crackOfDawn'],
  },
  // Greta's: a rhino of plain iron, who hits hardest when nobody's stats have moved.
  dozer: {
    id: 'dozer',
    name: 'Dozer',
    types: ['Steel'],
    baseStats: { hp: 215, attack: 85, defense: 100, intelligence: 20, wisdom: 55, speed: 25, manaPool: 50, mpRegen: 10 },
    moveIds: ['heavyBlow', 'ironSkin'],
    growthGrades: { hp: 'A', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'B', speed: 'D', manaPool: 'S' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 3 },
    signatureMoveId: 'coldPress',
    passiveIds: ['trueWeight'],
    masteredPassiveIds: ['deadWeight'],
  },
  // Fitz's: a toad with a cauldron on its back, and a bowl for whoever stands beside it.
  potluck: {
    id: 'potluck',
    name: 'Potluck',
    types: ['Arcane'],
    baseStats: { hp: 225, attack: 20, defense: 60, intelligence: 80, wisdom: 70, speed: 25, manaPool: 70, mpRegen: 10 },
    moveIds: ['magicBolt', 'infuse'],
    growthGrades: { hp: 'A', attack: 'F', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'C', manaPool: 'S' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 3 },
    signatureMoveId: 'boilOver',
    passiveIds: ['seconds'],
    masteredPassiveIds: ['bottomlessPot'],
  },
  // Brand's: a giraffe with a candle's patience, whose fire never stays on one foe.
  taper: {
    id: 'taper',
    name: 'Taper',
    types: ['Fire'],
    baseStats: { hp: 220, attack: 20, defense: 55, intelligence: 90, wisdom: 60, speed: 45, manaPool: 60, mpRegen: 10 },
    moveIds: ['ember', 'sparkFlash'],
    growthGrades: { hp: 'A', attack: 'F', defense: 'C', intelligence: 'S', wisdom: 'A', speed: 'B', manaPool: 'A' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 8 },
    signatureMoveId: 'longBurn',
    passiveIds: ['catchingFire'],
    masteredPassiveIds: ['candleToCandle'],
  },
  // Barnaby's: a penguin with its own weather, waiting at the door.
  mizzle: {
    id: 'mizzle',
    name: 'Mizzle',
    types: ['Water'],
    baseStats: { hp: 205, attack: 20, defense: 65, intelligence: 75, wisdom: 75, speed: 55, manaPool: 55, mpRegen: 10 },
    moveIds: ['splash', 'refresh'],
    growthGrades: { hp: 'B', attack: 'F', defense: 'A', intelligence: 'A', wisdom: 'S', speed: 'C', manaPool: 'A' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 8 },
    signatureMoveId: 'rainCheck',
    passiveIds: ['coldWelcome'],
    masteredPassiveIds: ['bitterWelcome'],
  },
  // Corvin's: a raccoon who lives off what the wounded drop.
  pilfer: {
    id: 'pilfer',
    name: 'Pilfer',
    types: ['Shadow'],
    baseStats: { hp: 190, attack: 90, defense: 45, intelligence: 20, wisdom: 50, speed: 100, manaPool: 55, mpRegen: 10 },
    moveIds: ['backstab', 'lieInWait'],
    growthGrades: { hp: 'B', attack: 'S', defense: 'C', intelligence: 'F', wisdom: 'B', speed: 'S', manaPool: 'A' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 12 },
    signatureMoveId: 'moonlightRobbery',
    passiveIds: ['lightFingers'],
    masteredPassiveIds: ['emptyPockets'],
  },
  // Fern's: a bumblebee whose every sting does somebody good.
  bumble: {
    id: 'bumble',
    name: 'Bumble',
    types: ['Nature'],
    baseStats: { hp: 235, attack: 75, defense: 80, intelligence: 20, wisdom: 55, speed: 35, manaPool: 50, mpRegen: 10 },
    moveIds: ['venomBite', 'toughenUp'],
    growthGrades: { hp: 'A', attack: 'A', defense: 'A', intelligence: 'F', wisdom: 'B', speed: 'B', manaPool: 'A' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 16 },
    signatureMoveId: 'honeyflow',
    passiveIds: ['pollinate'],
    masteredPassiveIds: ['inFullFlower'],
  },
  // Edith's: the slowest hero in the book, who strikes hardest at a foe still waiting its turn.
  tarry: {
    id: 'tarry',
    name: 'Tarry',
    types: ['Spirit'],
    baseStats: { hp: 240, attack: 20, defense: 70, intelligence: 90, wisdom: 65, speed: 10, manaPool: 55, mpRegen: 10 },
    moveIds: ['wisp', 'secondWind'],
    growthGrades: { hp: 'A', attack: 'F', defense: 'A', intelligence: 'S', wisdom: 'S', speed: 'F', manaPool: 'S' },
    schedule: { offerLevels: [5, 9, 11, 17, 21], midLevel: 10, lateLevel: 20, signatureLevel: 16 },
    signatureMoveId: 'lanternHour',
    passiveIds: ['noHurry'],
    masteredPassiveIds: ['timeToSpare'],
  },
};

export const readerHeroPools: Record<string, readonly string[]> = {
  sunup: [
    'hallow', 'vigil', 'blind', 'kickstart', 'bless', 'purify',
    'radiantBeam', 'smite', 'consecrate', 'benediction', 'radiance', 'blindingFlash', 'overheat',
    'divineGrace', 'exalt', 'solarFlare', 'meltdown',
  ],
  dozer: [
    'quench', 'rockToss', 'provoke', 'singe', 'ironFist', 'digIn',
    'coldSteel', 'bodyBlow', 'livingWall', 'shieldBash', 'firebrand', 'metallicBlade', 'bastion',
    'onslaught', 'bodyCrush', 'volcanicSurge', 'boulderSlam',
  ],
  potluck: [
    'manaFont', 'resonantBolt', 'manaTap', 'umbraBolt', 'barrier', 'focus',
    'arcaneBlast', 'arcPulse', 'empower', 'overload', 'magicCloak', 'study', 'umbralBeam',
    'cataclysm', 'conduit', 'eclipse', 'singularity',
  ],
  taper: [
    'setAlight', 'glimmer', 'stokeTheFlames', 'flareUp', 'magicBolt', 'bless',
    'flashpoint', 'scorch', 'spreadingBlaze', 'heatHaze', 'backdraft', 'radiantBeam', 'immolate',
    'inferno', 'firestorm', 'solarFlare', 'exalt',
  ],
  mizzle: [
    'frostBolt', 'inkCloud', 'tideGuard', 'rimeWind', 'siphon', 'jolt',
    'drench', 'torrent', 'quickFreeze', 'washAway', 'shockBubble', 'arcPulse', 'blindingSnow',
    'tsunami', 'highTide', 'avalanche', 'ionCascade',
  ],
  pilfer: [
    'fadeStrike', 'hamstring', 'hone', 'pinDown', 'claw', 'openingStrike',
    'shadowSlice', 'cutthroat', 'bloodFrenzy', 'rend', 'smokeBomb', 'serratedSlice', 'metallicBlade',
    'duskBlade', 'thousandCuts', 'shadowForm', 'onslaught',
  ],
  bumble: [
    'vineLash', 'sow', 'ivySpike', 'provoke', 'rockToss', 'holyStrike',
    'verdantLash', 'leafSlice', 'toxicFangs', 'bastion', 'bodyBlow', 'bodyguard', 'holySlice',
    'branchSlam', 'stoneheart', 'rampart', 'boulderSlam',
  ],
  tarry: [
    'psiBolt', 'glimmer', 'torment', 'vigil', 'brainWard', 'bless',
    'soulRend', 'lanternLight', 'radiantBeam', 'psyshock', 'mentalFortress', 'benediction', 'poltergeist',
    'banish', 'dawnsong', 'mindShatter', 'seance',
  ],
};

export function isReaderHero(heroId: string): boolean {
  return heroId in readerHeroes;
}
