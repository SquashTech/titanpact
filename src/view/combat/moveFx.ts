import type { MoveDefinition } from '../../engine/content';

/**
 * How a move travels from its caster to what it lands on (MoveFxLayer.tsx). Presentation only,
 * read off the move's target, category and type, with an authored override per move id beside it
 * the way PASSIVE_FX keys a passive's picture. The type's own burst (TypeFx) still plays on landing.
 */
export type Delivery =
  // one target
  | 'orb' // a ball of the element on an arc
  | 'shot' // a fast straight projectile: arrows, thrown stones
  | 'dash' // the caster's body: it lunges in and slashes
  | 'beam' // a line from caster to target
  | 'smite' // a strike from the sky onto the target
  | 'erupt' // the ground bursts under the target
  | 'fall' // something heavy drops onto the target
  // a whole side
  | 'wall' // a band of the element sweeps across the row
  | 'wave' // a breaking wave rolls across the row
  | 'chain' // a bolt jumps from target to target
  | 'rain' // pieces of the element pour down across the row
  | 'quake' // the ground splits under the row
  | 'pulse' // a ring spreads from the caster across the row
  | 'sweep' // one great slash crosses the row
  // the caster's own side
  | 'rise' // a column of light lifts from under one figure
  | 'ring' // one ring across the row, motes rising
  // a signature's own, played on every target it names
  | 'meteor' // a blazing body falls out of the sky
  | 'pillar' // a towering column bursts from the ground
  | 'vortex' // the element spirals in and closes
  | 'barrage' // a rapid volley of shots
  | 'maw' // jaws close on the target
  | 'gaze' // an eye opens over the target and stares it down
  | 'shockwave' // the caster slams the ground and the ripple runs out
  | 'blades' // a cross of two cuts
  | 'charge' // the caster runs straight through, trailing afterimages
  | 'bloom' // petals burst open
  | 'nova' // a gathered star explodes
  | 'halo'; // a crown of light settles over each ally

/** A delivery that plays on each target it is given, so it serves one figure or a whole side alike. */
const EACH: ReadonlySet<Delivery> = new Set(['meteor', 'pillar', 'vortex', 'barrage', 'maw', 'gaze', 'shockwave', 'blades', 'charge', 'bloom', 'nova', 'halo']);
const ROW: ReadonlySet<Delivery> = new Set(['wall', 'wave', 'chain', 'rain', 'quake', 'pulse', 'sweep', 'ring']);

export function spansRow(d: Delivery): boolean {
  return ROW.has(d);
}

export function playsOnEach(d: Delivery): boolean {
  return EACH.has(d);
}

/** How much louder than an ordinary cast: a signature stops the field, a Late move lands harder. */
export type Grandeur = 'signature' | 'late';

export interface MoveFx {
  delivery: Delivery;
  type: string;
  grand?: Grandeur;
}

/** Every signature move's own picture, keyed by base id. */
const SIGNATURE_FX: Record<string, Delivery> = {
  fairyRing: 'bloom',
  erasure: 'nova',
  runeVolley: 'barrage',
  culmination: 'nova',
  runebreaker: 'blades',
  mimicsMaw: 'maw',
  stranglehold: 'vortex',
  allAboard: 'halo',
  packCall: 'charge',
  overbear: 'maw',
  exsanguinate: 'maw',
  hearthfire: 'nova',
  flashover: 'vortex',
  wyrmfire: 'wall',
  hammerbrand: 'charge',
  hoarfrost: 'pillar',
  silentDescent: 'meteor',
  coldMass: 'meteor',
  whiteout: 'vortex',
  ferrousCrush: 'maw',
  fullTilt: 'charge',
  wallStrike: 'shockwave',
  drawCut: 'blades',
  broadside: 'barrage',
  oathstrike: 'blades',
  daybreak: 'halo',
  antlerCrown: 'halo',
  bulwarkStrike: 'charge',
  solarPounce: 'charge',
  overhaul: 'halo',
  foregoneConclusion: 'gaze',
  overwind: 'charge',
  devour: 'maw',
  boilerBlow: 'nova',
  wingbeatBarrage: 'barrage',
  stingingBloom: 'vortex',
  tragicomedy: 'gaze',
  hollowing: 'vortex',
  mindlink: 'gaze',
  sandman: 'bloom',
  foreseenBlow: 'blades',
  blightbloom: 'bloom',
  petalfall: 'bloom',
  tailbloom: 'bloom',
  deathdrink: 'vortex',
  evilEye: 'gaze',
  crossedPath: 'blades',
  bogslam: 'shockwave',
  nightfall: 'blades',
  widowbite: 'maw',
  ancestorsRise: 'halo',
  lastKeen: 'shockwave',
  lanternHour: 'nova',
  cockcrow: 'halo',
  coldPress: 'shockwave',
  boilOver: 'nova',
  longBurn: 'pillar',
  rainCheck: 'vortex',
  moonlightRobbery: 'blades',
  honeyflow: 'halo',
  nevermore: 'halo',
  soulTithe: 'vortex',
  dirgeOfAsh: 'shockwave',
  upheaval: 'pillar',
  roostGuard: 'halo',
  groundsplit: 'shockwave',
  rollout: 'charge',
  stormkite: 'vortex',
  twinbolt: 'chain',
  stoop: 'meteor',
  relayStrike: 'charge',
  inkBlast: 'nova',
  sealskinCloak: 'halo',
  deepsurge: 'pillar',
  vise: 'maw',
  lizardRush: 'charge',
  mammothCharge: 'charge',
  cloudburst: 'rain',
  galeVolley: 'barrage',
  sporestorm: 'bloom',
  grandFinale: 'nova',
  firing: 'shockwave',
  highTea: 'halo',
  wildfirePounce: 'charge',
  tailfireVolley: 'barrage',
  greatToll: 'shockwave',
  groundPound: 'shockwave',
  icefall: 'meteor',
  deadfall: 'meteor',
  guillotine: 'blades',
  sundive: 'meteor',
  risingPyre: 'pillar',
  raiseTheCairn: 'pillar',
  rootrend: 'pillar',
  sandbreach: 'vortex',
  pullUnder: 'vortex',
};

export function isSignatureMove(moveId: string): boolean {
  return baseId(moveId) in SIGNATURE_FX;
}

function baseId(moveId: string): string {
  return moveId.replace(/Rewired$/, '');
}

/** The whole picture of a cast: how it travels, in what colour, and how loud. */
export function moveFxFor(move: MoveDefinition, type: string = move.type): MoveFx {
  const signature = SIGNATURE_FX[baseId(move.id)];
  if (signature) return { delivery: signature, type, grand: 'signature' };
  return { delivery: deliveryFor(move, type), type, ...(move.tier === 'late' ? { grand: 'late' as const } : {}) };
}

const MAGICAL_SINGLE: Record<string, Delivery> = {
  Fire: 'orb',
  Water: 'orb',
  Nature: 'erupt',
  Light: 'smite',
  Shadow: 'orb',
  Arcane: 'orb',
  Spirit: 'orb',
  Steel: 'orb',
  Basic: 'orb',
  Ink: 'beam',
};

const SPREAD: Record<string, Delivery> = {
  Fire: 'wall',
  Water: 'wave',
  Nature: 'quake',
  Light: 'rain',
  Shadow: 'wall',
  Arcane: 'pulse',
  Spirit: 'wall',
  Steel: 'sweep',
  Basic: 'sweep',
  Ink: 'pulse',
};

/** Moves whose name asks for something other than their type's default. A rewired twin reads its base id's row. */
const MOVE_FX: Record<string, Delivery> = {
  // spreads
  rockfall: 'rain',
  landslide: 'wave',
  avalanche: 'wave',
  frigidAir: 'wall',
  rimeWind: 'wall',
  snowBlast: 'wall',
  itemPebbleSling: 'rain',
  itemSunfireCrown: 'wall',
  itemRunedTome: 'pulse',
  arrowStorm: 'rain',
  volley: 'rain',
  knifeFan: 'rain',
  shadowsweep: 'sweep',
  steamVent: 'wall',
  meltdown: 'wall',
  whirlingBlades: 'sweep',
  itemCogWrench: 'sweep',
  shrapnel: 'rain',
  gravelSpray: 'rain',
  cataclysm: 'rain',
  prismBurst: 'rain',
  willOWisp: 'rain',
  solarFlare: 'wall',
  blindingFlash: 'pulse',
  requiem: 'pulse',
  weightOfAges: 'quake',
  // one target
  huntersArrow: 'shot',
  ironArrow: 'shot',
  stormArrow: 'shot',
  pinningShot: 'shot',
  rockToss: 'shot',
  mudBall: 'shot',
  snowball: 'shot',
  iceShard: 'shot',
  seedShot: 'shot',
  boulderSlam: 'fall',
  skyfall: 'smite',
  itemSkyHammer: 'smite',
  itemQuarryMaul: 'fall',
  thunderclap: 'smite',
  judgment: 'smite',
  flareUp: 'erupt',
  volcanicSurge: 'erupt',
  faultLine: 'erupt',
  coldSteel: 'erupt',
  ivySpike: 'erupt',
  spireClaw: 'erupt',
  undertow: 'erupt',
  glaciate: 'erupt',
  absoluteZero: 'erupt',
  radiantBeam: 'beam',
  umbralBeam: 'beam',
  arcaneLance: 'beam',
  itemArchonsStaff: 'beam',
  itemRailCannon: 'beam',
  itemHaloStaff: 'beam',
  itemUmbralOrb: 'beam',
  itemWintersCrown: 'erupt',
  itemSnowglobe: 'erupt',
  itemHuntersBow: 'shot',
  itemTeslaCoil: 'orb',
  sunlance: 'beam',
  torrent: 'beam',
  electricBurst: 'orb',
  shockBubble: 'orb',
  psiBolt: 'orb',
};

export function deliveryFor(move: MoveDefinition, type: string = move.type): Delivery {
  const own = MOVE_FX[move.id] ?? MOVE_FX[move.id.replace(/Rewired$/, '')];
  if (own) return own;
  const row = move.target === 'bothEnemies' || move.target === 'allOthers';
  if (move.target === 'bothAllies') return 'ring';
  if (move.target === 'self' || move.target === 'singleAlly') return 'rise';
  if (move.kind !== 'damage') return row ? 'pulse' : type === 'Spirit' ? 'beam' : 'orb';
  if (row) {
    const spread = SPREAD[type] ?? 'pulse';
    return move.category === 'physical' && (spread === 'pulse' || spread === 'chain') ? 'sweep' : spread;
  }
  if (move.category === 'physical') return 'dash';
  return MAGICAL_SINGLE[type] ?? 'orb';
}
