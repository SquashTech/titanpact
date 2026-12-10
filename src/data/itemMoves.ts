// The item catalog's rows (docs/item-catalog.md, docs/item-triggers.md): every item an object, a
// trigger, a tier and a payoff move fired on its own once the trigger fills. The object decides
// the stat a hitting payoff swings with: a blade Attack, a focus Intelligence. The payoff moves
// live in no pool: an item is their only source.

import type { ItemTrigger, MoveDefinition, StatKey, TargetMode, TypeId } from '../engine/content';
import type { EquipmentFamilyId, ItemTier } from '../run/equipment';
import {
  applies, burnsItself, finishingBlow, foeFalls, heals, hitsBothFoes, inflicts, landsHit, lowersFoe, raisesOwn, spendsMana, switchesIn, takesHit,
} from './itemTriggers';

/** A hitting payoff's power for a count of 2, by tier; a row may name its own. */
export const ITEM_POWER: Record<ItemTier, number> = { early: 60, mid: 80, late: 110 };

/** Which stat each object hits with. */
const CATEGORY_BY_KIND: Record<EquipmentFamilyId, MoveDefinition['category']> = {
  dagger: 'physical', sword: 'physical', spear: 'physical', bow: 'physical', greataxe: 'physical',
  boots: 'physical', leathers: 'physical', shield: 'physical', plate: 'physical',
  wand: 'magical', staff: 'magical', orb: 'magical', tome: 'magical', ring: 'magical', robe: 'magical', crest: 'magical',
};

type Extra = Partial<Omit<MoveDefinition, 'id' | 'name' | 'type' | 'target'>>;

export interface ActiveItemRow {
  itemId: string;
  name: string;
  tier: ItemTier;
  kind: EquipmentFamilyId;
  type: TypeId;
  trigger: ItemTrigger;
  moveName: string;
  target: TargetMode;
  extra?: Extra;
}

const E = 'early', M = 'mid', L = 'late';
const row = (type: TypeId, tier: ItemTier, itemId: string, name: string, kind: EquipmentFamilyId, trigger: ItemTrigger, moveName: string, target: TargetMode, extra?: Extra): ActiveItemRow =>
  ({ itemId, name, tier, kind, type, trigger, moveName, target, extra });

const rider = (statusId: string, chance?: number) => ({ statusId, target: 'moveTarget' as const, ...(chance ? { chance } : {}) });
const burn = (chance?: number) => ({ statusApplication: rider('Burn', chance) });
const bleed = { statusApplication: rider('Bleed') };
const conduct = { statusApplication: rider('Conduct') };
const daze = (chance?: number) => ({ statusApplication: rider('Daze', chance) });
const poison = { statusApplication: { statusId: 'Poison', magnitude: 10, duration: 3, target: 'moveTarget' as const } };
const down = (stat: StatKey, stages = 1) => ({ statDeltas: [{ stat, stages: -stages }] });
const power = (basePower: number) => ({ basePower });
const shield = (magnitude: number) => ({ kind: 'buff' as const, statusApplication: { statusId: 'Shield', magnitude, target: 'moveTarget' as const } });
const raise = (stat: StatKey, stages = 1) => ({ kind: 'buff' as const, statDeltas: [{ stat, stages }] });
const hex = (stat: StatKey, stages: number) => ({ kind: 'buff' as const, ...down(stat, stages) });
const heal = (healPower: number) => ({ kind: 'heal' as const, healPower });
const renewBoth = { kind: 'buff' as const, statusApplication: rider('Renew') };

export const ACTIVE_ITEM_ROWS: readonly ActiveItemRow[] = [
  // --- Fire ---
  row('Fire', E, 'emberKnife', 'Ember Knife', 'dagger', landsHit('physical', 2), 'Cinder Slash', 'singleEnemy', burn()),
  row('Fire', E, 'tinderWand', 'Tinder Wand', 'wand', inflicts('Burn', 2), 'Flare', 'singleEnemy'),
  row('Fire', M, 'ashenBrazier', 'Ashen Brazier', 'orb', hitsBothFoes(1), 'Firestorm', 'bothEnemies', { ...power(50), ...burn(0.3) }),
  // --- Water ---
  row('Water', E, 'tideRing', 'Tide Ring', 'ring', heals(2), 'Tide Blessing', 'bothAllies', renewBoth),
  row('Water', E, 'coralSpear', 'Coral Spear', 'spear', landsHit('physical', 2), 'Riptide', 'singleEnemy', down('speed')),
  row('Water', M, 'tidecallerStaff', 'Tidecaller Staff', 'staff', spendsMana(60), 'Tidal Surge', 'bothEnemies', power(55)),
  row('Water', L, 'abyssalPearl', 'Abyssal Pearl', 'ring', takesHit(3), 'Pearl Ward', 'self', shield(60)),
  // --- Frost ---
  row('Frost', E, 'rimeDagger', 'Rime Dagger', 'dagger', landsHit('physical', 2), 'Frostbite', 'singleEnemy', down('speed')),
  row('Frost', E, 'snowglobe', 'Snowglobe', 'orb', inflicts('Freeze', 1), 'Shatter', 'singleEnemy'),
  row('Frost', M, 'glacierPlate', 'Glacier Plate', 'plate', takesHit(2), 'Ice Shell', 'self', {
    kind: 'buff',
    statusApplication: [{ statusId: 'Shield', magnitude: 50, target: 'moveTarget' }, rider('IceShell')],
  }),
  row('Frost', L, 'wintersCrown', "Winter's Crown", 'crest', inflicts('Freeze', 1), 'Absolute', 'singleEnemy'),
  // --- Storm ---
  row('Storm', E, 'sparkWand', 'Spark Wand', 'wand', inflicts('Conduct', 1), 'Static Snap', 'singleEnemy'),
  row('Storm', E, 'galeBoots', 'Gale Boots', 'boots', switchesIn(1), 'Tailwind', 'singleAlly', raise('speed')),
  row('Storm', M, 'thunderSpear', 'Thunder Spear', 'spear', landsHit('physical', 2), 'Bolt Thrust', 'singleEnemy', conduct),
  row('Storm', L, 'skyHammer', 'Sky Hammer', 'greataxe', landsHit('physical', 3), 'Skybreaker', 'singleEnemy', power(120)),
  // --- Stone ---
  row('Stone', E, 'pebbleSling', 'Pebble Sling', 'bow', hitsBothFoes(1), 'Rockslide', 'bothEnemies', power(40)),
  row('Stone', E, 'bedrockBuckler', 'Bedrock Buckler', 'shield', applies(['Shield', 'Provoke'], 1), 'Bedrock Ward', 'singleAlly', shield(25)),
  row('Stone', M, 'quarryMaul', 'Quarry Maul', 'greataxe', takesHit(2), 'Rebound', 'singleEnemy'),
  row('Stone', L, 'mountainHeart', 'Mountain Heart', 'ring', raisesOwn('defense', 2), "Mountain's Heart", 'bothAllies', shield(60)),
  // --- Nature ---
  row('Nature', E, 'thornwhip', 'Thornwhip', 'spear', inflicts('Poison', 2), 'Thornlash', 'singleEnemy', poison),
  row('Nature', E, 'seedPouch', 'Seed Pouch', 'ring', applies(['Renew'], 2), 'Bloom', 'singleAlly', heal(40)),
  row('Nature', M, 'verdantStaff', 'Verdant Staff', 'staff', heals(2), 'Verdant Lash', 'singleEnemy'),
  row('Nature', L, 'worldroot', 'Worldroot', 'ring', applies(['Renew'], 3), 'Worldroot', 'bothAllies', { ...renewBoth, fieldEffectApplication: 'verdantEarth' }),
  // --- Light ---
  row('Light', E, 'dawnBlade', 'Dawn Blade', 'sword', landsHit('physical', 2), 'Radiant Cut', 'singleEnemy', daze(0.3)),
  row('Light', M, 'haloStaff', 'Halo Staff', 'staff', inflicts('Daze', 1), 'Sunlance', 'singleEnemy'),
  row('Light', L, 'sunfireCrown', 'Sunfire Crown', 'crest', heals(3), 'Solar Flare', 'bothEnemies', power(75)),
  // --- Shadow ---
  row('Shadow', E, 'nightKnife', 'Night Knife', 'dagger', inflicts('Bleed', 1), 'Cutthroat', 'singleEnemy'),
  row('Shadow', E, 'hexDoll', 'Hex Doll', 'ring', lowersFoe(2), 'Hex', 'singleEnemy', hex('defense', 2)),
  row('Shadow', M, 'umbralOrb', 'Umbral Orb', 'orb', landsHit('magical', 2), 'Umbral Beam', 'singleEnemy', poison),
  row('Shadow', L, 'eclipseBlade', 'Eclipse Blade', 'sword', finishingBlow(1), 'Eclipse', 'singleEnemy'),
  // --- Arcane ---
  row('Arcane', E, 'manaPrism', 'Mana Prism', 'orb', spendsMana(50), 'Arcane Bolt', 'singleEnemy'),
  row('Arcane', M, 'runedTome', 'Runed Tome', 'tome', raisesOwn('intelligence', 1), 'Arc Pulse', 'bothEnemies', power(55)),
  row('Arcane', L, 'archonsStaff', "Archon's Staff", 'staff', spendsMana(100), 'Archon Blast', 'singleEnemy', power(120)),
  // --- Mind ---
  row('Mind', E, 'focusRing', 'Focus Ring', 'wand', lowersFoe(2, 'wisdom'), 'Psyshock', 'singleEnemy'),
  row('Mind', E, 'mesmerPendulum', 'Mesmer Pendulum', 'ring', lowersFoe(1), 'Mesmerise', 'singleEnemy', { kind: 'buff', ...daze() }),
  row('Mind', M, 'psiBlade', 'Psi Blade', 'sword', landsHit('physical', 2), 'Mind Cleave', 'singleEnemy', down('wisdom')),
  row('Mind', L, 'crownOfThought', 'Crown of Thought', 'crest', landsHit('magical', 3), 'Psychokinesis', 'singleEnemy', power(120)),
  // --- Spirit ---
  row('Spirit', E, 'ghostLantern', 'Ghost Lantern', 'orb', inflicts('Haunt', 1), 'Lantern Light', 'singleEnemy'),
  row('Spirit', E, 'spiritBell', 'Spirit Bell', 'ring', switchesIn(1), 'Toll', 'singleAlly', raise('speed')),
  row('Spirit', M, 'graveScythe', 'Grave Scythe', 'greataxe', foeFalls(1), 'Reap', 'self', heal(50)),
  row('Spirit', L, 'wraithVeil', 'Wraith Veil', 'robe', takesHit(3), 'Wraith Veil', 'self', { kind: 'buff', statusApplication: rider('Barrier') }),
  // --- Iron ---
  row('Iron', E, 'ironGauntlet', 'Iron Gauntlet', 'greataxe', raisesOwn('attack', 1), 'Iron Fist', 'singleEnemy'),
  row('Iron', E, 'kiteShield', 'Kite Shield', 'shield', takesHit(2), 'Brace', 'self', shield(30)),
  row('Iron', M, 'rendingAxe', 'Rending Axe', 'greataxe', lowersFoe(1, 'defense'), 'Rend', 'singleEnemy'),
  row('Iron', L, 'juggernautPlate', 'Juggernaut Plate', 'plate', raisesOwn('defense', 2), 'Juggernaut', 'self', raise('attack', 2)),
  // --- Mech ---
  row('Mech', E, 'cogWrench', 'Cog Wrench', 'sword', hitsBothFoes(1), 'Cog Spin', 'bothEnemies', power(40)),
  row('Mech', E, 'coolantFlask', 'Coolant Flask', 'ring', burnsItself(1), 'Coolant', 'self', { ...heal(30), cleanses: true }),
  row('Mech', M, 'teslaCoil', 'Tesla Coil', 'orb', inflicts('Conduct', 1), 'Overload', 'singleEnemy'),
  row('Mech', L, 'railCannon', 'Rail Cannon', 'bow', spendsMana(80), 'Railgun', 'singleEnemy', power(120)),
  // --- Beast ---
  row('Beast', E, 'wolfFang', 'Wolf Fang', 'dagger', landsHit('physical', 2), 'Fang', 'singleEnemy', bleed),
  row('Beast', E, 'warDrum', 'War Drum', 'crest', raisesOwn('attack', 1), 'War Beat', 'singleAlly', raise('attack')),
  row('Beast', M, 'huntersBow', "Hunter's Bow", 'bow', inflicts('Bleed', 1), 'Piercing Shot', 'singleEnemy'),
  row('Beast', L, 'bloodMoonIdol', 'Blood Moon Idol', 'crest', finishingBlow(1), 'Blood Moon Rite', 'self', { ...heal(50), fieldEffectApplication: 'bloodMoon' }),
];

export const itemMoveIdFor = (itemId: string) => `item${itemId[0].toUpperCase()}${itemId.slice(1)}`;

function moveFor(row: ActiveItemRow): MoveDefinition {
  const kind = row.extra?.kind ?? 'damage';
  return {
    id: itemMoveIdFor(row.itemId),
    name: row.moveName,
    type: row.type,
    category: CATEGORY_BY_KIND[row.kind],
    kind,
    ...(kind === 'damage' ? { basePower: ITEM_POWER[row.tier] } : {}),
    manaCost: 0,
    priority: 0,
    target: row.target,
    ...row.extra,
  };
}

export const itemMoves: Record<string, MoveDefinition> = Object.fromEntries(ACTIVE_ITEM_ROWS.map((r) => [itemMoveIdFor(r.itemId), moveFor(r)]));
