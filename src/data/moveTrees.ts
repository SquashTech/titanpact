// Authored move trees (docs/campaign.md §15): which pool moves sit where. A hero with no row walks the one
// moveTree.ts derives from its pool and forms. Roads are in walking order; road 0 leads to the hero's first
// form (data/forms.ts), road 1 to its second. The signature follows the meeting on its own.

export interface MoveTreeRow {
  trunk: readonly string[];
  spurs: readonly string[];
  roads: readonly [readonly string[], readonly string[]];
  meet: readonly string[];
  crown: readonly [readonly string[], readonly string[]];
}

export const moveTrees: Record<string, MoveTreeRow> = {
  cinderKnight: {
    trunk: ['singe', 'setAlight'],
    spurs: ['serratedSlice'],
    roads: [
      ['sear', 'kindle', 'moltenLash', 'blazingRetreat', 'firebrand'],
      ['ironFist', 'heavyBlow', 'pinDown', 'openingStrike', 'rendArmor', 'momentumSwing'],
    ],
    meet: ['metallicBlade'],
    crown: [['volcanicSurge'], ['swingingChain', 'onslaught']],
  },
  tidecaller: {
    trunk: ['splash', 'tideGuard'],
    spurs: ['psiBolt'],
    roads: [
      ['siphon', 'refresh', 'torrent', 'oasis', 'engulf', 'crest'],
      ['undertow', 'iceShard', 'singe', 'aquaSlice', 'blazingRetreat', 'moltenLash'],
    ],
    meet: [],
    crown: [['tsunami', 'highTide'], ['waveShred', 'volcanicSurge']],
  },
  valor: {
    trunk: ['ironFist', 'sharpen'],
    spurs: [],
    roads: [
      ['provoke', 'holyStrike', 'pinDown', 'bastion', 'holySlice', 'shieldBash'],
      ['heavyBlow', 'singe', 'openingStrike', 'momentumSwing', 'moltenLash', 'serratedSlice'],
    ],
    meet: ['metallicBlade'],
    crown: [['deityBlade', 'juggernaut'], ['volcanicSurge', 'onslaught']],
  },
  kappa: {
    trunk: ['undertow', 'refresh'],
    spurs: ['siphon'],
    roads: [
      ['tideGuard', 'rockToss', 'heavyBlow', 'aquaSlice', 'rendArmor', 'rubbleRush'],
      ['claw', 'phantomStrike', 'lacerate', 'spookySlice', 'maul'],
    ],
    meet: [],
    crown: [['waveShred', 'titanicCrush'], ['wailingFlight', 'eviscerate']],
  },
};
