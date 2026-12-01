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
  | 'ring'; // one ring across the row, motes rising

const ROW: ReadonlySet<Delivery> = new Set(['wall', 'wave', 'chain', 'rain', 'quake', 'pulse', 'sweep', 'ring']);

export function spansRow(d: Delivery): boolean {
  return ROW.has(d);
}

const MAGICAL_SINGLE: Record<string, Delivery> = {
  Fire: 'orb',
  Water: 'orb',
  Frost: 'orb',
  Storm: 'smite',
  Stone: 'fall',
  Nature: 'erupt',
  Light: 'smite',
  Shadow: 'orb',
  Arcane: 'orb',
  Mind: 'beam',
  Spirit: 'orb',
  Iron: 'orb',
  Mech: 'beam',
  Beast: 'orb',
  Ancient: 'beam',
};

const SPREAD: Record<string, Delivery> = {
  Fire: 'wall',
  Water: 'wave',
  Frost: 'rain',
  Storm: 'chain',
  Stone: 'quake',
  Nature: 'quake',
  Light: 'rain',
  Shadow: 'wall',
  Arcane: 'pulse',
  Mind: 'pulse',
  Spirit: 'wall',
  Iron: 'sweep',
  Mech: 'rain',
  Beast: 'sweep',
  Ancient: 'pulse',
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
  itemWinterCrown: 'rain',
  mammothCharge: 'sweep',
  cloudburst: 'rain',
  galeVolley: 'rain',
  arrowStorm: 'rain',
  volley: 'rain',
  sporestorm: 'wall',
  knifeFan: 'rain',
  shadowsweep: 'sweep',
  steamVent: 'wall',
  meltdown: 'wall',
  whirlingBlades: 'sweep',
  itemTeslaCoil: 'chain',
  shrapnel: 'rain',
  itemMagnetCore: 'rain',
  gravelSpray: 'rain',
  grandFinale: 'rain',
  cataclysm: 'rain',
  prismBurst: 'rain',
  tailfireVolley: 'rain',
  willOWisp: 'rain',
  solarFlare: 'wall',
  blindingFlash: 'pulse',
  greatToll: 'pulse',
  itemGraveBell: 'pulse',
  requiem: 'pulse',
  groundPound: 'quake',
  weightOfAges: 'quake',
  // one target
  huntersArrow: 'shot',
  ironArrow: 'shot',
  itemRimebow: 'shot',
  stormArrow: 'shot',
  pinningShot: 'shot',
  itemBoltCaster: 'shot',
  itemHarpoon: 'shot',
  rockToss: 'shot',
  itemSling: 'shot',
  mudBall: 'shot',
  snowball: 'shot',
  iceShard: 'shot',
  itemIcicleShiv: 'shot',
  seedShot: 'shot',
  icefall: 'fall',
  deadfall: 'fall',
  guillotine: 'fall',
  itemMountainPlate: 'fall',
  itemWorldbreaker: 'fall',
  boulderSlam: 'fall',
  sundive: 'fall',
  skyfall: 'smite',
  itemSkyHammer: 'smite',
  thunderclap: 'smite',
  judgment: 'smite',
  flareUp: 'erupt',
  risingPyre: 'erupt',
  volcanicSurge: 'erupt',
  raiseTheCairn: 'erupt',
  faultLine: 'erupt',
  tectonicSlam: 'erupt',
  rootrend: 'erupt',
  ivySpike: 'erupt',
  sandbreach: 'erupt',
  spireClaw: 'erupt',
  pullUnder: 'erupt',
  undertow: 'erupt',
  glaciate: 'erupt',
  absoluteZero: 'erupt',
  radiantBeam: 'beam',
  umbralBeam: 'beam',
  arcaneLance: 'beam',
  itemArchonsStaff: 'beam',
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
  if (move.kind !== 'damage') return row ? 'pulse' : type === 'Mind' ? 'beam' : 'orb';
  if (row) {
    const spread = SPREAD[type] ?? 'pulse';
    return move.category === 'physical' && (spread === 'pulse' || spread === 'chain') ? 'sweep' : spread;
  }
  if (move.category === 'physical') return 'dash';
  return MAGICAL_SINGLE[type] ?? 'orb';
}
