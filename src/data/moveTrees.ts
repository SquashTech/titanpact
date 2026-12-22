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
    spurs: ['psiBolt', 'glimmer'],
    roads: [
      ['siphon', 'refresh', 'torrent', 'oasis', 'engulf', 'deluge'],
      ['undertow', 'iceShard', 'crest', 'aquaSlice', 'shockBubble'],
    ],
    meet: [],
    crown: [['tsunami', 'highTide'], ['seawall', 'waveShred']],
  },
  valor: {
    trunk: ['ironFist', 'sharpen'],
    spurs: ['undertow', 'rockToss'],
    roads: [
      ['provoke', 'pinDown', 'reinforce', 'bastion', 'shieldBash'],
      ['heavyBlow', 'openingStrike', 'momentumSwing', 'serratedSlice', 'rendArmor'],
    ],
    meet: ['metallicBlade'],
    crown: [['swingingChain', 'deityBlade'], ['juggernaut', 'onslaught']],
  },
  kappa: {
    trunk: ['undertow', 'refresh'],
    spurs: ['ironFist', 'siphon'],
    roads: [
      ['tideGuard', 'rockToss', 'heavyBlow', 'aquaSlice', 'maul'],
      ['claw', 'engulf', 'lacerate', 'momentumSwing', 'rendArmor'],
    ],
    meet: ['drench'],
    crown: [['waveShred', 'onslaught'], ['eviscerate', 'rendingLeap']],
  },
};
