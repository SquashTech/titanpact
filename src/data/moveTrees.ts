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
    trunk: ['singe', 'setAlight', 'sear'],
    spurs: ['serratedSlice'],
    roads: [
      ['kindle', 'moltenLash', 'blazingRetreat', 'firebrand'],
      ['ironFist', 'heavyBlow', 'openingStrike', 'momentumSwing'],
    ],
    meet: ['pinDown', 'rendArmor', 'metallicBlade'],
    crown: [['volcanicSurge'], ['swingingChain', 'onslaught']],
  },
  kitsu: {
    trunk: ['flameDart', 'stokeTheFlames', 'ember'],
    spurs: [],
    roads: [
      ['leafDart', 'toxicSpores', 'corrode', 'rockfall'],
      ['wisp', 'torment', 'soulRend', 'vengeance'],
    ],
    meet: ['sparkFlash', 'immolate', 'backdraft', 'scorch'],
    crown: [['forceOfNature', 'inferno'], ['seance', 'lastRites']],
  },
  tidecaller: {
    trunk: ['splash', 'tideGuard', 'iceShard'],
    spurs: ['psiBolt'],
    roads: [
      ['refresh', 'torrent', 'oasis', 'engulf', 'crest'],
      ['undertow', 'singe', 'aquaSlice', 'blazingRetreat', 'moltenLash'],
    ],
    meet: ['siphon'],
    crown: [['tsunami', 'highTide'], ['waveShred', 'volcanicSurge']],
  },
  packAlpha: {
    trunk: ['claw', 'howl', 'pounce'],
    spurs: ['fadeStrike', 'singe'],
    roads: [
      ['maul', 'lacerate', 'packHunt', 'thrash'],
      ['provoke', 'rocketPod', 'kickstart', 'gore'],
    ],
    meet: ['bloodTrail'],
    crown: [['eviscerate'], ['apexPredator', 'packLeader', 'salvo']],
  },
  ursa: {
    trunk: ['claw', 'provoke', 'pounce'],
    spurs: ['venomBite', 'rockToss'],
    roads: [
      ['howl', 'heavyBlow', 'gash', 'rampage'],
      ['maul', 'lacerate', 'aquaSlice', 'iceShell'],
    ],
    meet: ['gore', 'thrash'],
    crown: [['eviscerate'], ['apexPredator', 'packLeader', 'iceShatter']],
  },
  valor: {
    trunk: ['ironFist', 'sharpen', 'provoke'],
    spurs: [],
    roads: [
      ['holyStrike', 'pinDown', 'bastion', 'holySlice', 'shieldBash'],
      ['heavyBlow', 'singe', 'momentumSwing', 'moltenLash', 'serratedSlice'],
    ],
    meet: ['openingStrike', 'metallicBlade'],
    crown: [['deityBlade', 'juggernaut'], ['volcanicSurge', 'onslaught']],
  },
  kappa: {
    trunk: ['undertow', 'refresh', 'claw'],
    spurs: ['siphon'],
    roads: [
      ['tideGuard', 'rockToss', 'aquaSlice', 'rubbleRush'],
      ['phantomStrike', 'lacerate', 'spookySlice', 'maul'],
    ],
    meet: ['heavyBlow', 'rendArmor'],
    crown: [['waveShred', 'titanicCrush'], ['wailingFlight', 'eviscerate']],
  },
};
