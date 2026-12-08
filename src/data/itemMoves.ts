// The active items (docs/active-items.md): every one a move, a Mana charge its holder fills each
// fight (docs/item-charge.md) and a Speed, and nothing else. Power and charge by rarity are
// first-pass tables; a spread hit costs more to fill. A hit swings with the stat its sprite does: a blade with Attack, a staff with Intelligence.
// The moves live in no pool: an item is their only source.

import type { MoveDefinition, TargetMode, TypeId } from '../engine/content';
import type { EquipmentFamilyId, EquipmentRarity } from '../run/equipment';

export const ITEM_POWER: Record<EquipmentRarity, number> = { common: 60, rare: 80, epic: 100, legendary: 130, mythic: 160 };
/** Mana the holder spends to fill the item, from empty at every fight's start. */
export const ITEM_CHARGE: Record<EquipmentRarity, number> = { common: 30, rare: 60, epic: 100, legendary: 140, mythic: 200 };
/** What a spread hit adds to its rarity's charge. */
export const SPREAD_CHARGE_MORE = 20;

/** Each sprite's Speed: a knife cuts in early, a maul lands last. */
const SPEED_BY_KIND: Record<EquipmentFamilyId, number> = {
  boots: 110, dagger: 100, wand: 90, bow: 85, leathers: 80, spear: 75, sword: 70, ring: 65,
  staff: 60, crest: 60, orb: 55, tome: 50, robe: 50, greataxe: 35, plate: 30, shield: 30,
};

/** Which stat each sprite hits with. */
const CATEGORY_BY_KIND: Record<EquipmentFamilyId, MoveDefinition['category']> = {
  dagger: 'physical', sword: 'physical', spear: 'physical', bow: 'physical', greataxe: 'physical',
  boots: 'physical', leathers: 'physical', shield: 'physical', plate: 'physical',
  wand: 'magical', staff: 'magical', orb: 'magical', tome: 'magical', ring: 'magical', robe: 'magical', crest: 'magical',
};

type Extra = Partial<Omit<MoveDefinition, 'id' | 'name' | 'type' | 'target'>>;

export interface ActiveItemRow {
  itemId: string;
  name: string;
  rarity: EquipmentRarity;
  kind: EquipmentFamilyId;
  type: TypeId;
  moveName: string;
  target: TargetMode;
  extra?: Extra;
  /** Its own charge, off the rarity table. */
  charge?: number;
}

const C = 'common', R = 'rare', E = 'epic', L = 'legendary', M = 'mythic';
const row = (type: TypeId, rarity: EquipmentRarity, itemId: string, name: string, kind: EquipmentFamilyId, moveName: string, target: TargetMode, extra?: Extra): ActiveItemRow =>
  ({ itemId, name, rarity, kind, type, moveName, target, extra });

const burn = (chance?: number) => ({ statusApplication: { statusId: 'Burn', target: 'moveTarget' as const, ...(chance ? { chance } : {}) } });
const bleed = (chance?: number) => ({ statusApplication: { statusId: 'Bleed', target: 'moveTarget' as const, ...(chance ? { chance } : {}) } });
const freeze = (chance: number) => ({ statusApplication: { statusId: 'Freeze', target: 'moveTarget' as const, chance } });
const daze = (chance?: number) => ({ statusApplication: { statusId: 'Daze', target: 'moveTarget' as const, ...(chance ? { chance } : {}) } });
const poison = { statusApplication: { statusId: 'Poison', magnitude: 10, duration: 3, target: 'moveTarget' as const } };
const down = (stat: 'attack' | 'defense' | 'wisdom' | 'speed') => ({ statDeltas: [{ stat, stages: -1 }] });
const shield = (magnitude: number) => ({ kind: 'buff' as const, statusApplication: { statusId: 'Shield', magnitude, target: 'moveTarget' as const } });
const heal = (healPower: number) => ({ kind: 'heal' as const, healPower });

export const ACTIVE_ITEM_ROWS: readonly ActiveItemRow[] = [
  // --- Fire ---
  row('Fire', C, 'emberKnife', 'Ember Knife', 'dagger', 'Cinder Slash', 'singleEnemy', burn(0.3)),
  row('Fire', R, 'flameBrand', 'Flame Brand', 'sword', 'Searing Cut', 'singleEnemy', burn()),
  row('Fire', E, 'ashenBrazier', 'Ashen Brazier', 'orb', 'Firestorm', 'bothEnemies', burn(0.3)),
  row('Fire', L, 'sunfireStaff', 'Sunfire Staff', 'staff', 'Solar Flare', 'singleEnemy', { fieldEffectApplication: 'scorchedLand' }),
  // --- Water ---
  row('Water', C, 'tideShell', 'Tide Shell', 'shield', 'Tide Guard', 'bothAllies', shield(30)),
  row('Water', R, 'harpoon', 'Harpoon', 'spear', 'Riptide Lance', 'singleEnemy', down('speed')),
  row('Water', E, 'rainChime', 'Rain Chime', 'wand', 'Rain Hymn', 'bothAllies', { ...heal(50), fieldEffectApplication: 'downpour' }),
  row('Water', M, 'maelstromOrb', 'Maelstrom Orb', 'orb', 'Whirlpool Surge', 'bothEnemies', down('speed')),
  // --- Frost ---
  row('Frost', C, 'icicleShiv', 'Icicle Shiv', 'dagger', 'Ice Shard', 'singleEnemy', { priority: 1 }),
  row('Frost', R, 'rimebow', 'Rimebow', 'bow', 'Frost Arrow', 'singleEnemy', freeze(0.2)),
  row('Frost', E, 'glacierShield', 'Glacier Shield', 'shield', 'Glacier Wall', 'singleAlly', {
    kind: 'buff',
    statusApplication: [
      { statusId: 'Shield', magnitude: 70, target: 'moveTarget' },
      { statusId: 'IceShell', target: 'moveTarget' },
    ],
  }),
  row('Frost', L, 'winterCrown', 'Winter Crown', 'crest', 'Blizzard', 'bothEnemies', freeze(0.2)),
  // --- Storm ---
  row('Storm', C, 'sparkWand', 'Spark Wand', 'wand', 'Static Snap', 'singleEnemy', daze(0.3)),
  row('Storm', R, 'thunderBoots', 'Thunder Boots', 'boots', 'Thunderstep', 'singleEnemy', { statDeltas: [{ stat: 'speed', stages: 1 }], statDeltaTarget: 'self' }),
  row('Storm', E, 'lightningRod', 'Lightning Rod', 'staff', 'Chain Lightning', 'bothEnemies'),
  row('Storm', M, 'skyHammer', 'Sky Hammer', 'greataxe', "Heaven's Hammer", 'singleEnemy', daze()),
  // --- Stone ---
  row('Stone', C, 'sling', 'Sling', 'bow', 'Rock Throw', 'singleEnemy'),
  row('Stone', R, 'bastionShield', 'Bastion Shield', 'shield', 'Bastion', 'bothAllies', shield(45)),
  row('Stone', E, 'tremorTotem', 'Tremor Totem', 'crest', 'Earthquake', 'bothEnemies'),
  row('Stone', L, 'mountainPlate', 'Mountain Plate', 'plate', 'Avalanche', 'singleEnemy', down('defense')),
  // --- Nature ---
  row('Nature', C, 'thornWhip', 'Thorn Whip', 'wand', 'Thorn Lash', 'singleEnemy', poison),
  row('Nature', R, 'seedOfSpring', 'Seed of Spring', 'orb', 'Bloom', 'bothAllies', {
    kind: 'buff',
    statusApplication: { statusId: 'Renew', target: 'moveTarget' },
    fieldEffectApplication: 'verdantEarth',
  }),
  row('Nature', E, 'briarSpear', 'Briar Spear', 'spear', 'Bramble Spear', 'singleEnemy', bleed(0.5)),
  row('Nature', M, 'worldrootStaff', 'Worldroot Staff', 'staff', 'Wrath of the Wild', 'bothEnemies', poison),
  // --- Light ---
  row('Light', C, 'dawnbell', 'Dawnbell', 'crest', 'Morning Chime', 'singleAlly', heal(40)),
  row('Light', R, 'sunblade', 'Sunblade', 'sword', 'Dawn Strike', 'singleEnemy'),
  row('Light', E, 'radiantAegis', 'Radiant Aegis', 'shield', 'Sanctify', 'bothAllies', { ...heal(50), fieldEffectApplication: 'sanctuary' }),
  row('Light', L, 'haloOfJudgement', 'Halo of Judgement', 'crest', 'Judgement', 'bothEnemies'),
  // --- Shadow ---
  row('Shadow', C, 'nightKnife', 'Night Knife', 'dagger', 'Backstab', 'singleEnemy', { critChance: 0.3 }),
  row('Shadow', R, 'shadowCloak', 'Shadow Cloak', 'leathers', 'Gloom Strike', 'singleEnemy', down('attack')),
  row('Shadow', E, 'voidOrb', 'Void Orb', 'orb', 'Umbral Wave', 'bothEnemies'),
  row('Shadow', M, 'duskreaverScythe', 'Duskreaver Scythe', 'greataxe', 'Reap', 'singleEnemy', { drainPercent: 0.5 }),
  // --- Arcane ---
  row('Arcane', C, 'runeWand', 'Rune Wand', 'wand', 'Arcane Bolt', 'singleEnemy'),
  row('Arcane', R, 'manaPrism', 'Mana Prism', 'orb', 'Mana Font', 'bothAllies', { kind: 'buff', manaGrant: 30 }),
  row('Arcane', E, 'spellblade', 'Spellblade', 'sword', 'Runic Cleave', 'bothEnemies'),
  row('Arcane', L, 'archonsStaff', "Archon's Staff", 'staff', 'Astral Lance', 'singleEnemy', { fieldEffectApplication: 'surgingMagic' }),
  // --- Mind ---
  row('Mind', C, 'focusCrystal', 'Focus Crystal', 'orb', 'Mind Spike', 'singleEnemy'),
  row('Mind', R, 'mesmerRing', 'Mesmer Ring', 'ring', 'Bewilder', 'singleEnemy', { kind: 'buff', ...daze(), ...down('speed') }),
  row('Mind', E, 'psiBlade', 'Psi Blade', 'sword', 'Psyblade', 'singleEnemy', down('wisdom')),
  row('Mind', M, 'crownOfThought', 'Crown of Thought', 'crest', 'Mind Crush', 'bothEnemies', daze(0.3)),
  // --- Spirit ---
  row('Spirit', C, 'spiritLantern', 'Spirit Lantern', 'ring', 'Wisp', 'singleEnemy', { statusApplication: { statusId: 'Haunt', target: 'moveTarget' } }),
  row('Spirit', R, 'graveBell', 'Grave Bell', 'crest', 'Soul Toll', 'bothEnemies'),
  row('Spirit', E, 'ghostRobe', 'Ghost Robe', 'robe', 'Soul Mend', 'singleAlly', { ...heal(70), cleanses: true }),
  row('Spirit', L, 'wraithBlade', 'Wraith Blade', 'sword', 'Soul Rend', 'singleEnemy', { drainPercent: 0.3 }),
  // --- Iron ---
  row('Iron', C, 'ironSword', 'Iron Sword', 'sword', 'Iron Cut', 'singleEnemy'),
  row('Iron', R, 'towerShield', 'Tower Shield', 'shield', 'Iron Wall', 'bothAllies', shield(40)),
  row('Iron', E, 'magnetCore', 'Magnet Core', 'orb', 'Shrapnel Storm', 'bothEnemies'),
  row('Iron', M, 'worldbreaker', 'Worldbreaker', 'greataxe', 'Worldbreaker', 'singleEnemy', down('defense')),
  // --- Mech ---
  row('Mech', C, 'boltCaster', 'Bolt Caster', 'bow', 'Rivet Shot', 'singleEnemy'),
  row('Mech', R, 'repairKit', 'Repair Kit', 'leathers', 'Patch Up', 'singleAlly', heal(60)),
  row('Mech', E, 'teslaCoil', 'Tesla Coil', 'orb', 'Arc Discharge', 'bothEnemies'),
  row('Mech', L, 'drillLance', 'Drill Lance', 'spear', 'Piercing Drill', 'singleEnemy', down('defense')),
  // --- Beast ---
  row('Beast', C, 'wolfFang', 'Wolf Fang', 'dagger', 'Fang', 'singleEnemy', bleed(0.3)),
  row('Beast', R, 'warHorn', 'War Horn', 'crest', 'Howl', 'bothAllies', { kind: 'buff', statDeltas: [{ stat: 'attack', stages: 1 }, { stat: 'intelligence', stages: 1 }] }),
  row('Beast', E, 'bearClaws', 'Bear Claws', 'greataxe', 'Maul', 'singleEnemy', bleed()),
  row('Beast', M, 'bloodMoonIdol', 'Blood Moon Idol', 'crest', 'Blood Moon Rite', 'bothEnemies', { fieldEffectApplication: 'bloodMoon' }),
];

const SPREAD: readonly TargetMode[] = ['bothEnemies', 'allOthers'];

export const itemMoveIdFor = (itemId: string) => `item${itemId[0].toUpperCase()}${itemId.slice(1)}`;

/** The row's own charge if it names one, else its rarity's, a spread hit more. */
export function chargeFor(row: ActiveItemRow): number {
  if (row.charge !== undefined) return row.charge;
  const kind = row.extra?.kind ?? 'damage';
  return ITEM_CHARGE[row.rarity] + (kind === 'damage' && SPREAD.includes(row.target) ? SPREAD_CHARGE_MORE : 0);
}

export const speedFor = (row: ActiveItemRow) => SPEED_BY_KIND[row.kind];

function moveFor(row: ActiveItemRow): MoveDefinition {
  const kind = row.extra?.kind ?? 'damage';
  return {
    id: itemMoveIdFor(row.itemId),
    name: row.moveName,
    type: row.type,
    category: CATEGORY_BY_KIND[row.kind],
    kind,
    ...(kind === 'damage' ? { basePower: ITEM_POWER[row.rarity] } : {}),
    manaCost: 0,
    priority: 0,
    target: row.target,
    ...row.extra,
  };
}

export const itemMoves: Record<string, MoveDefinition> = Object.fromEntries(ACTIVE_ITEM_ROWS.map((r) => [itemMoveIdFor(r.itemId), moveFor(r)]));
