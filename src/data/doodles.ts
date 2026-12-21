// The role Doodles (docs/doodles.md §1): a fixed kit and a role, drawn only by the authored
// encounters (data/doodleEncounters.ts). One sprite a line; the act's tier picks the stat line and
// the kit, on the Titanspawn's enemy convention (combat total 200 / 400 / 600, mana outside it).

import type { DoodleRole, GrowthStatKey, HeroDefinition, StatLine, TypeId } from '../engine/content';
import type { GrowthGrade } from '../run/growth';
import { SPAWN_TIERS, spawnId, spawnPosition, type SpawnTier } from './titanspawn';

export interface DoodleLine {
  /** The Early's id, and the sprite's name: art/heroes/doodles/<id>.png. */
  id: string;
  name: string;
  type: TypeId;
  role: DoodleRole;
  passiveIds: readonly string[];
  stats: Record<SpawnTier, StatLine>;
  moveIds: Record<SpawnTier, readonly string[]>;
  growthGrades: Record<GrowthStatKey, GrowthGrade>;
}

const st = (hp: number, attack: number, defense: number, intelligence: number, wisdom: number, speed: number, manaPool: number, mpRegen: number): StatLine =>
  ({ hp, attack, defense, intelligence, wisdom, speed, manaPool, mpRegen });

const tiers = <T>(early: T, mid: T, late: T): Record<SpawnTier, T> => ({ early, mid, late });

export const doodleLines: readonly DoodleLine[] = [
  // --- The Molten Foundry (Fire, Mech, Iron) ---
  {
    id: 'kindler', name: 'Kindler', type: 'Fire', role: 'kindler', passiveIds: [],
    stats: tiers(st(60, 25, 35, 40, 40, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['spreadingBlaze', 'ember', 'ironSkin'], ['spreadingBlaze', 'scorch', 'ironSkin'], ['spreadingBlaze', 'inferno', 'ironSkin']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'rivetWarden', name: 'Rivet Warden', type: 'Steel', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'quench', 'ironFist'], ['provoke', 'quench', 'shieldBash', 'heavyBlow'], ['provoke', 'quench', 'shieldBash', 'momentumSwing']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'boilerpop', name: 'Boilerpop', type: 'Steel', role: 'popper', passiveIds: ['fuse'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['backfire', 'cogBop'], ['overheat', 'cogSlam'], ['meltdown', 'cogSlam']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },
  {
    id: 'tinker', name: 'Tinker', type: 'Steel', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['kickstart', 'cogBop', 'overclock'], ['kickstart', 'juryRig', 'cogBop'], ['kickstart', 'juryRig', 'cogSlam']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'anvil', name: 'Anvil', type: 'Steel', role: 'swelling', passiveIds: ['temper'],
    stats: tiers(st(76, 38, 45, 20, 32, 27, 50, 10), st(170, 85, 95, 20, 65, 50, 70, 12), st(260, 125, 140, 20, 100, 85, 100, 15)),
    moveIds: tiers(['heavyBlow', 'ironFist', 'ironSkin'], ['rendArmor', 'momentumSwing', 'ironSkin'], ['onslaught', 'momentumSwing', 'ironSkin']),
    growthGrades: { hp: 'A', attack: 'S', defense: 'S', intelligence: 'F', wisdom: 'B', speed: 'C', manaPool: 'B' },
  },

  // --- The Forbidden Forest (Nature, Beast, Light) ---
  {
    id: 'seedsower', name: 'Seedsower', type: 'Nature', role: 'kindler', passiveIds: [],
    stats: tiers(st(64, 22, 32, 42, 42, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['sow', 'seedShot', 'ivySpike'], ['magicGrowth', 'seedShot', 'corrode'], ['magicGrowth', 'leech', 'corrode']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'brambleback', name: 'Brambleback', type: 'Nature', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'ironSkin', 'vineLash'], ['provoke', 'ironSkin', 'thornWhip', 'leafSlice'], ['provoke', 'ironSkin', 'leafSlice', 'branchSlam']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'burrfox', name: 'Burrfox', type: 'Nature', role: 'hexer', passiveIds: ['barbed'],
    stats: tiers(st(50, 40, 25, 20, 30, 60, 50, 10), st(110, 85, 50, 20, 70, 120, 70, 12), st(170, 130, 80, 20, 105, 180, 100, 15)),
    moveIds: tiers(['toxicSpores', 'claw', 'pounce'], ['toxicSpores', 'lacerate', 'pounce'], ['rootbind', 'rendingLeap', 'lacerate']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'B', intelligence: 'F', wisdom: 'A', speed: 'S', manaPool: 'A' },
  },
  {
    id: 'lampkin', name: 'Lampkin', type: 'Light', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['mend', 'vigil', 'glimmer'], ['mend', 'consecrate', 'glimmer'], ['mend', 'divineGrace', 'radiantBeam']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'flashbug', name: 'Flashbug', type: 'Light', role: 'popper', passiveIds: ['flash'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['glimmer', 'radiantBlow'], ['radiantBeam', 'holySlice'], ['radiantBeam', 'sunlance']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },

  // --- The Storm Coast (Storm, Water, Stone) ---
  {
    id: 'raincaller', name: 'Raincaller', type: 'Water', role: 'kindler', passiveIds: [],
    stats: tiers(st(64, 22, 32, 42, 42, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['rainfall', 'splash', 'siphon'], ['rainfall', 'drench', 'torrent'], ['rainmaker', 'drench', 'tsunami']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'staticrab', name: 'Staticrab', type: 'Arcane', role: 'hexer', passiveIds: ['static'],
    stats: tiers(st(50, 20, 25, 40, 30, 60, 50, 10), st(110, 20, 50, 85, 70, 120, 70, 12), st(170, 20, 80, 130, 105, 180, 100, 15)),
    moveIds: tiers(['risingStatic', 'jolt', 'zap'], ['risingStatic', 'ionize', 'electricBurst'], ['risingStatic', 'ionCascade', 'thunderbolt']),
    growthGrades: { hp: 'C', attack: 'F', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'S', manaPool: 'A' },
  },
  {
    id: 'tidekin', name: 'Tidekin', type: 'Water', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['refresh', 'tideGuard', 'siphon'], ['washAway', 'oasis', 'splash'], ['highTide', 'oasis', 'torrent']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'cairnguard', name: 'Cairnguard', type: 'Nature', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'digIn', 'mudBall'], ['bodyguard', 'digIn', 'bodyBlow'], ['bodyguard', 'rampart', 'bodyCrush']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'sandkeep', name: 'Sandkeep', type: 'Nature', role: 'swelling', passiveIds: ['sediment'],
    stats: tiers(st(76, 38, 45, 20, 32, 27, 50, 10), st(170, 85, 95, 20, 65, 50, 70, 12), st(260, 125, 140, 20, 100, 85, 100, 15)),
    moveIds: tiers(['mudBall', 'rockToss', 'digIn'], ['bodyBlow', 'spireClaw', 'bastion'], ['bodyCrush', 'spireClaw', 'rampart']),
    growthGrades: { hp: 'A', attack: 'S', defense: 'S', intelligence: 'F', wisdom: 'B', speed: 'C', manaPool: 'B' },
  },

  // --- The Blighted Shrine (Shadow, Arcane, Mind) ---
  {
    id: 'candlewick', name: 'Candlewick', type: 'Arcane', role: 'kindler', passiveIds: [],
    stats: tiers(st(64, 22, 32, 42, 42, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['manaFont', 'resonantBolt', 'magicBolt'], ['magicCloak', 'overload', 'resonantBolt'], ['magicCloak', 'overload', 'cataclysm']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'gloomcap', name: 'Gloomcap', type: 'Shadow', role: 'hexer', passiveIds: ['taint'],
    stats: tiers(st(50, 20, 25, 40, 30, 60, 50, 10), st(110, 20, 50, 85, 70, 120, 70, 12), st(170, 20, 80, 130, 105, 180, 100, 15)),
    moveIds: tiers(['weaken', 'umbraBolt', 'psiBolt'], ['enfeeble', 'umbralBeam', 'mindLeech'], ['enfeeble', 'grimHarvest', 'umbralWave']),
    growthGrades: { hp: 'C', attack: 'F', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'S', manaPool: 'A' },
  },
  {
    id: 'hushowl', name: 'Hushowl', type: 'Spirit', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['dopamine', 'brainWard', 'psiBolt'], ['dopamine', 'mentalFortress', 'mindLeech'], ['dopamine', 'mentalFortress', 'mindShatter']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'gargoylet', name: 'Gargoylet', type: 'Arcane', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'barrier', 'runeslash'], ['provoke', 'barrier', 'wardblade'], ['provoke', 'barrier', 'wardblade', 'runeslash']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'peekaboo', name: 'Peekaboo', type: 'Shadow', role: 'popper', passiveIds: ['haunting'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['umbraBolt', 'fadeStrike'], ['umbralBeam', 'shadowstrike'], ['umbralWave', 'duskBlade']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },

  // --- The Necropolis (Spirit, Water) ---
  {
    id: 'stopclock', name: 'Stopclock', type: 'Spirit', role: 'kindler', passiveIds: [],
    stats: tiers(st(64, 22, 32, 42, 42, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['distort', 'psiBolt', 'wisp'], ['stasis', 'hindsight', 'flicker'], ['stasis', 'hindsight', 'mindShatter']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'frostbones', name: 'Frostbones', type: 'Water', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'rimeCoat', 'iceShard'], ['provoke', 'iceShell', 'icicleThrust'], ['provoke', 'frostWall', 'iceShatter']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'wailette', name: 'Wailette', type: 'Spirit', role: 'hexer', passiveIds: ['wail'],
    stats: tiers(st(50, 20, 25, 40, 30, 60, 50, 10), st(110, 20, 50, 85, 70, 120, 70, 12), st(170, 20, 80, 130, 105, 180, 100, 15)),
    moveIds: tiers(['lull', 'wisp', 'psiBolt'], ['disorient', 'poltergeist', 'soulRend'], ['breakWill', 'seance', 'banish']),
    growthGrades: { hp: 'C', attack: 'F', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'S', manaPool: 'A' },
  },
  {
    id: 'sorrowdrop', name: 'Sorrowdrop', type: 'Water', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['refresh', 'tideGuard', 'frostBolt'], ['washAway', 'oasis', 'drench'], ['highTide', 'oasis', 'glaciate']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'shivers', name: 'Shivers', type: 'Water', role: 'popper', passiveIds: ['shiver'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['frostBolt', 'iceShard'], ['shockBubble', 'icicleThrust'], ['glaciate', 'iceShatter']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },

  // --- The Holy Sanctum (Light, Spirit) ---
  {
    id: 'chimelet', name: 'Chimelet', type: 'Light', role: 'kindler', passiveIds: [],
    stats: tiers(st(64, 22, 32, 42, 42, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['hallow', 'glimmer', 'bless'], ['consecrate', 'smite', 'radiantBeam'], ['consecrate', 'smite', 'dawnsong']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'haloward', name: 'Haloward', type: 'Light', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'vigil', 'holyStrike'], ['provoke', 'benediction', 'holySlice'], ['provoke', 'benediction', 'deityBlade']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'psalter', name: 'Psalter', type: 'Light', role: 'swelling', passiveIds: ['chorus'],
    stats: tiers(st(76, 20, 32, 38, 45, 27, 50, 10), st(170, 20, 65, 85, 95, 50, 70, 12), st(260, 20, 100, 125, 140, 85, 100, 15)),
    moveIds: tiers(['glimmer', 'vigil', 'bless'], ['radiantBeam', 'benediction', 'radiance'], ['solarFlare', 'benediction', 'dawnsong']),
    growthGrades: { hp: 'A', attack: 'F', defense: 'B', intelligence: 'S', wisdom: 'S', speed: 'C', manaPool: 'B' },
  },
  {
    id: 'hymnet', name: 'Hymnet', type: 'Spirit', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['dopamine', 'brainWard', 'wisp'], ['dopamine', 'mentalFortress', 'soulRend'], ['divineGrace', 'mentalFortress', 'seance']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'mothlight', name: 'Mothlight', type: 'Spirit', role: 'popper', passiveIds: ['martyr'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['wisp', 'phantomStrike'], ['psyshock', 'spookySlice'], ['mindShatter', 'wailingFlight']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },

  // --- Runepeak (Arcane, Nature) ---
  {
    id: 'glyphstone', name: 'Glyphstone', type: 'Arcane', role: 'kindler', passiveIds: [],
    stats: tiers(st(64, 22, 32, 42, 42, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['manaFont', 'resonantBolt', 'zap'], ['magicCloak', 'overload', 'arcPulse'], ['magicCloak', 'overload', 'twinCast']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'menhir', name: 'Menhir', type: 'Nature', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'digIn', 'rockToss'], ['provoke', 'bastion', 'faultLine'], ['provoke', 'rampart', 'boulderSlam']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'rocklet', name: 'Rocklet', type: 'Arcane', role: 'swelling', passiveIds: ['thermal'],
    stats: tiers(st(76, 38, 45, 20, 32, 27, 50, 10), st(170, 85, 95, 20, 65, 50, 70, 12), st(260, 125, 140, 20, 100, 85, 100, 15)),
    moveIds: tiers(['runeslash', 'thunderclap', 'charge'], ['stormLash', 'wardblade', 'shockSlice'], ['stormpiercer', 'wardblade', 'overcharge']),
    growthGrades: { hp: 'A', attack: 'S', defense: 'S', intelligence: 'F', wisdom: 'B', speed: 'C', manaPool: 'B' },
  },
  {
    id: 'edelweiss', name: 'Edelweiss', type: 'Nature', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['mend', 'regrowth', 'seedShot'], ['fullBloom', 'wildBloom', 'corrode'], ['greenwood', 'overgrowth', 'leech']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'runepuff', name: 'Runepuff', type: 'Arcane', role: 'popper', passiveIds: ['runeburst'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['jolt', 'zap'], ['stunningBolt', 'shockSlice'], ['thunderbolt', 'overcharge']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },

  // --- The Clockwork Vault (Steel, Shadow) ---
  {
    id: 'keyhole', name: 'Keyhole', type: 'Shadow', role: 'kindler', passiveIds: [],
    stats: tiers(st(64, 22, 32, 42, 42, 30, 60, 10), st(140, 40, 70, 90, 80, 50, 90, 12), st(220, 50, 110, 140, 120, 70, 120, 15)),
    moveIds: tiers(['gash', 'umbraBolt', 'weaken'], ['gash', 'umbralBeam', 'bloodFrenzy'], ['gash', 'eclipse', 'bloodFrenzy']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'A', wisdom: 'A', speed: 'B', manaPool: 'A' },
  },
  {
    id: 'lockjaw', name: 'Lockjaw', type: 'Steel', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'ironSkin', 'pistonPunch'], ['provoke', 'livingWall', 'shieldBash'], ['provoke', 'livingWall', 'metallicBlade']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'tocklet', name: 'Tocklet', type: 'Steel', role: 'swelling', passiveIds: ['woundUp'],
    stats: tiers(st(76, 20, 45, 38, 32, 27, 50, 10), st(170, 20, 95, 85, 65, 50, 70, 12), st(260, 20, 140, 125, 100, 85, 100, 15)),
    moveIds: tiers(['backfire', 'jumperCable', 'ironSkin'], ['malfunction', 'overheat', 'ironSkin'], ['meltdown', 'conjuredSword', 'ironSkin']),
    growthGrades: { hp: 'A', attack: 'F', defense: 'S', intelligence: 'S', wisdom: 'B', speed: 'C', manaPool: 'B' },
  },
  {
    id: 'nibbit', name: 'Nibbit', type: 'Shadow', role: 'hexer', passiveIds: ['barbed'],
    stats: tiers(st(50, 40, 25, 20, 30, 60, 50, 10), st(110, 85, 50, 20, 70, 120, 70, 12), st(170, 130, 80, 20, 105, 180, 100, 15)),
    moveIds: tiers(['weaken', 'backstab', 'hamstring'], ['smokeBomb', 'cutthroat', 'shadowstrike'], ['enfeeble', 'thousandCuts', 'duskBlade']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'B', intelligence: 'F', wisdom: 'A', speed: 'S', manaPool: 'A' },
  },
  {
    id: 'gloomspring', name: 'Gloomspring', type: 'Shadow', role: 'popper', passiveIds: ['jumpscare'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['fadeStrike', 'umbraBolt'], ['shadowSlice', 'umbralBeam'], ['duskBlade', 'eclipse']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },

  // --- The Ember Savanna (Basic, Fire, Water, Nature) ---
  {
    id: 'cackle', name: 'Cackle', type: 'Fire', role: 'hexer', passiveIds: ['barbed'],
    stats: tiers(st(50, 40, 25, 20, 30, 60, 50, 10), st(110, 85, 50, 20, 70, 120, 70, 12), st(170, 130, 80, 20, 105, 180, 100, 15)),
    moveIds: tiers(['setAlight', 'sear', 'singe'], ['heatHaze', 'moltenLash', 'blazingRetreat'], ['heatHaze', 'firebrand', 'blazingRetreat']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'B', intelligence: 'F', wisdom: 'A', speed: 'S', manaPool: 'A' },
  },
  {
    id: 'cinderhog', name: 'Cinderhog', type: 'Fire', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'ironSkin', 'singe'], ['provoke', 'ironSkin', 'blazingRetreat'], ['provoke', 'ironSkin', 'volcanicSurge']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'kilnmound', name: 'Kilnmound', type: 'Fire', role: 'swelling', passiveIds: ['temper'],
    stats: tiers(st(76, 38, 45, 20, 32, 27, 50, 10), st(170, 85, 95, 20, 65, 50, 70, 12), st(260, 125, 140, 20, 100, 85, 100, 15)),
    moveIds: tiers(['singe', 'sear', 'ironSkin'], ['moltenLash', 'firebrand', 'ironSkin'], ['volcanicSurge', 'firebrand', 'ironSkin']),
    growthGrades: { hp: 'A', attack: 'S', defense: 'S', intelligence: 'F', wisdom: 'B', speed: 'C', manaPool: 'B' },
  },
  {
    id: 'flarekat', name: 'Flarekat', type: 'Fire', role: 'popper', passiveIds: ['fuse'],
    stats: tiers(st(50, 38, 25, 42, 25, 45, 50, 10), st(110, 80, 50, 90, 50, 75, 70, 12), st(170, 120, 80, 135, 80, 100, 100, 15)),
    moveIds: tiers(['ember', 'sparkFlash'], ['flashpoint', 'backdraft'], ['inferno', 'firestorm']),
    growthGrades: { hp: 'C', attack: 'A', defense: 'C', intelligence: 'A', wisdom: 'C', speed: 'A', manaPool: 'B' },
  },
  {
    id: 'scarabright', name: 'Scarabright', type: 'Light', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['mend', 'bless', 'glimmer'], ['benediction', 'radiance', 'radiantBeam'], ['divineGrace', 'benediction', 'dawnsong']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },
  {
    id: 'gnubble', name: 'Gnubble', type: 'Basic', role: 'bodyguard', passiveIds: ['rivet'],
    stats: tiers(st(90, 32, 50, 20, 35, 18, 60, 10), st(200, 60, 110, 20, 80, 30, 90, 12), st(300, 90, 170, 20, 120, 50, 120, 15)),
    moveIds: tiers(['provoke', 'ironSkin', 'claw'], ['provoke', 'ironSkin', 'thrash'], ['provoke', 'ironSkin', 'rampage']),
    growthGrades: { hp: 'S', attack: 'A', defense: 'S', intelligence: 'F', wisdom: 'A', speed: 'D', manaPool: 'B' },
  },
  {
    id: 'hornlet', name: 'Hornlet', type: 'Basic', role: 'swelling', passiveIds: ['temper'],
    stats: tiers(st(76, 38, 45, 20, 32, 27, 50, 10), st(170, 85, 95, 20, 65, 50, 70, 12), st(260, 125, 140, 20, 100, 85, 100, 15)),
    moveIds: tiers(['claw', 'pounce', 'ironSkin'], ['gore', 'maul', 'ironSkin'], ['rampage', 'eviscerate', 'ironSkin']),
    growthGrades: { hp: 'A', attack: 'S', defense: 'S', intelligence: 'F', wisdom: 'B', speed: 'C', manaPool: 'B' },
  },
  {
    id: 'pecklet', name: 'Pecklet', type: 'Basic', role: 'mender', passiveIds: ['upkeep'],
    stats: tiers(st(44, 28, 24, 30, 58, 38, 60, 12), st(100, 50, 50, 60, 130, 60, 90, 14), st(150, 70, 80, 90, 200, 85, 120, 16)),
    moveIds: tiers(['mend', 'bless', 'pounce'], ['benediction', 'radiance', 'lacerate'], ['divineGrace', 'benediction', 'rendingLeap']),
    growthGrades: { hp: 'C', attack: 'C', defense: 'C', intelligence: 'C', wisdom: 'S', speed: 'A', manaPool: 'A' },
  },

  // --- The Inkmaster's sketches, in every Location ---
  {
    id: 'scribble', name: 'Scribble', type: 'Ink', role: 'scribble', passiveIds: [],
    stats: tiers(st(56, 25, 30, 45, 32, 40, 60, 10), st(120, 40, 65, 100, 70, 65, 90, 12), st(180, 55, 100, 150, 110, 95, 120, 15)),
    moveIds: tiers(['squiggle', 'crossOut', 'smudge'], ['squiggle', 'crossOut', 'smudge'], ['squiggle', 'crossOut', 'smudge']),
    growthGrades: { hp: 'B', attack: 'E', defense: 'B', intelligence: 'S', wisdom: 'B', speed: 'A', manaPool: 'B' },
  },
];

/** `kindler`, `kindlerMid`, `kindlerLate`. */
export function doodleId(line: DoodleLine, tier: SpawnTier): string {
  return tier === 'early' ? line.id : `${line.id}${tier === 'mid' ? 'Mid' : 'Late'}`;
}

const lineById = new Map<string, DoodleLine>(doodleLines.flatMap((line) => SPAWN_TIERS.map((tier) => [doodleId(line, tier), line] as const)));

export const doodles: Record<string, HeroDefinition> = Object.fromEntries(
  doodleLines.flatMap((line) =>
    SPAWN_TIERS.map((tier) => {
      const id = doodleId(line, tier);
      const definition: HeroDefinition = {
        id,
        name: line.name,
        types: [line.type],
        role: line.role,
        baseStats: line.stats[tier],
        moveIds: line.moveIds[tier],
        growthGrades: line.growthGrades,
        passiveIds: line.passiveIds,
      };
      return [id, definition];
    })
  )
);

export function doodleLineOf(id: string): DoodleLine | undefined {
  return lineById.get(id);
}

/** An encounter names a line by its Early id; the act's tier picks the body. A Titanspawn resolves along its own line. */
export function doodleAtTier(id: string, tier: SpawnTier): string {
  const line = lineById.get(id);
  if (line) return doodleId(line, tier);
  const spawn = spawnPosition(id);
  return spawn ? spawnId(spawn.line, tier) : id;
}
