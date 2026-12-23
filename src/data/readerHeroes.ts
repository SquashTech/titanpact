// A Reader's signature hero (docs/readers.md §3a): one a gym, joining for good when its rematch is won.
// In no roguelike pool and never rescued, so §16b's count of 84 stands without them.

import type { HeroDefinition } from '../engine/content';

export const readerHeroes: Record<string, HeroDefinition> = {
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
  tarry: [
    'psiBolt', 'glimmer', 'torment', 'vigil', 'brainWard', 'bless',
    'soulRend', 'lanternLight', 'radiantBeam', 'psyshock', 'mentalFortress', 'benediction', 'poltergeist',
    'banish', 'dawnsong', 'mindShatter', 'seance',
  ],
};

export function isReaderHero(heroId: string): boolean {
  return heroId in readerHeroes;
}
