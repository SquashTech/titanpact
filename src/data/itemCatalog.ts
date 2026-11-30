// The item catalog (docs/seats-and-copies.md §10 phase 6): every item is one named thing at one
// rarity, spending its budget exactly (RARITY_BUDGET, test/equipment.test.ts). `kind` is the
// sprite it draws with; `look` tints it to an element. A typed item is offered only while a
// held hero fields its type.

import type { StatKey } from '../engine/content';
import type { TitanpactType } from './typechart';
import type { EnchantmentId, EquipmentDefinition, EquipmentFamilyId, EquipmentRarity } from '../run/equipment';
import { ENCHANTMENTS } from '../run/equipment';
import { fieldEffects } from './fieldEffects';

type Stats = Partial<Record<StatKey, number>>;

function item(id: string, name: string, rarity: EquipmentRarity, kind: EquipmentFamilyId, statGrants: Stats, passives?: readonly string[]): EquipmentDefinition {
  return { id, name, rarity, familyId: kind, statGrants, ...(passives ? { grantsPassiveIds: passives } : {}) };
}

const LOOK_FOR_TYPE = Object.fromEntries(Object.entries(ENCHANTMENTS).map(([look, type]) => [type, look])) as Record<string, EnchantmentId>;

const C = 'common', R = 'rare', E = 'epic', L = 'legendary', M = 'mythic';

// --- Common: a Banner's chunk on one hero ---
const commons = [
  item('ironSword', 'Iron Sword', C, 'sword', { attack: 30 }),
  item('huntingKnife', 'Hunting Knife', C, 'dagger', { attack: 15, speed: 15 }),
  item('woodaxe', "Woodcutter's Axe", C, 'greataxe', { attack: 15, hp: 45 }),
  item('pike', 'Pike', C, 'spear', { attack: 15, defense: 15 }),
  item('shortbow', 'Shortbow', C, 'bow', { attack: 15, wisdom: 15 }),
  item('oakStaff', 'Oak Staff', C, 'staff', { intelligence: 30 }),
  item('willowWand', 'Willow Wand', C, 'wand', { intelligence: 15, speed: 15 }),
  item('primer', 'Primer', C, 'tome', { intelligence: 15, wisdom: 15 }),
  item('glassOrb', 'Glass Orb', C, 'orb', { intelligence: 15, manaPool: 15 }),
  item('chainShirt', 'Chain Shirt', C, 'plate', { defense: 15, hp: 45 }),
  item('buckler', 'Buckler', C, 'shield', { defense: 30 }),
  item('hideVest', 'Hide Vest', C, 'leathers', { defense: 15, speed: 15 }),
  item('noviceRobe', 'Novice Robe', C, 'robe', { wisdom: 15, manaPool: 15 }),
  item('runningShoes', 'Running Shoes', C, 'boots', { speed: 30 }),
  item('copperRing', 'Copper Ring', C, 'ring', { manaPool: 15, mpRegen: 5 }),
  item('tinBadge', 'Tin Badge', C, 'crest', { attack: 5, defense: 5, intelligence: 5, wisdom: 5, speed: 5, hp: 15 }),
  item('heavyCoat', 'Heavy Coat', C, 'plate', { hp: 90 }),
  item('prayerBeads', 'Prayer Beads', C, 'ring', { wisdom: 30 }),
  item('manaStone', 'Mana Stone', C, 'orb', { manaPool: 30 }),
];

// --- Common, typed: an element's Force, worn by a hero that fields it ---
const CHARM_FORCE = 15;
const CHARMS: Partial<Record<TitanpactType, [id: string, name: string]>> = {
  Fire: ['kindledHeart', 'Kindled Heart'],
  Water: ['deepcurrent', 'Deepcurrent'],
  Frost: ['frostbrand', 'Frostbrand'],
  Storm: ['stormcallersFocus', "Stormcaller's Focus"],
  Stone: ['stonebreaker', 'Stonebreaker'],
  Nature: ['greenwrath', 'Greenwrath'],
  Light: ['radiantZeal', 'Radiant Zeal'],
  Shadow: ['shadowfang', 'Shadowfang'],
  Arcane: ['runebrand', 'Runebrand'],
  Mind: ['psionicEdge', 'Psionic Edge'],
  Spirit: ['soulbrand', 'Soulbrand'],
  Iron: ['forgebrand', 'Forgebrand'],
  Mech: ['overdrive', 'Overdrive'],
  Beast: ['feralInstinct', 'Feral Instinct'],
};
const charms = (Object.entries(CHARMS) as [string, [string, string]][]).map(([type, [id, name]]): EquipmentDefinition => ({
  ...item(id, name, C, 'ring', {}),
  grantsStatusIds: [{ statusId: `${type}Force`, magnitude: CHARM_FORCE }],
  look: LOOK_FOR_TYPE[type],
  requiresType: type as TitanpactType,
}));

// --- Rare ---
const rares = [
  item('heartLocket', 'Heart Locket', R, 'ring', { hp: 45, defense: 15 }, ['rally']),
  item('moonLocket', 'Moon Locket', R, 'ring', { manaPool: 30 }, ['moonrise']),
  item('thornVest', 'Thorn Vest', R, 'leathers', { defense: 30 }, ['barbs']),
  item('leechFang', 'Leech Fang', R, 'dagger', { attack: 30 }, ['bloodthirst']),
  item('wardensLantern', "Warden's Lantern", R, 'ring', { hp: 90 }, ['wardensVigil']),
  item('sunderingMaul', 'Sundering Maul', R, 'greataxe', { attack: 30 }, ['sunder']),
  item('venomSpear', 'Venom Spear', R, 'spear', { attack: 15, defense: 15 }, ['impale']),
  item('siphonStaff', 'Siphon Staff', R, 'staff', { intelligence: 30 }, ['overchannel']),
  item('wingedBoots', 'Winged Boots', R, 'boots', { speed: 30 }, ['quickening']),
  item('censer', 'Cleansing Censer', R, 'orb', { wisdom: 30 }, ['purifyingWard']),
  item('grudgeTotem', 'Grudge Totem', R, 'greataxe', { hp: 45, attack: 15 }, ['vengefulEmblem']),
  item('turtleShell', 'Turtle Shell', R, 'shield', { defense: 15, wisdom: 15 }, ['secondSkin']),
  item('wardedRobe', 'Warded Robe', R, 'robe', { wisdom: 15, manaPool: 15 }, ['manaWard']),
  item('twinRing', 'Twin Ring', R, 'ring', { manaPool: 30 }, ['attunement']),
  item('warHorn', 'War Horn', R, 'crest', { attack: 15, intelligence: 15 }, ['rallyingStandard']),
  item('brimmingOrb', 'Brimming Orb', R, 'orb', { intelligence: 15, manaPool: 15 }, ['arcaneReservoir']),
  item('dreadHelm', 'Dread Helm', R, 'plate', { defense: 30 }, ['imposingPresence']),
  item('keenScope', 'Keen Scope', R, 'bow', { speed: 30 }, ['marksman']),
  item('oakenBracer', 'Oaken Bracer', R, 'shield', { defense: 30 }, ['oakenGuard']),
  item('trophyCollar', 'Trophy Collar', R, 'dagger', { attack: 15, speed: 15 }, ['trophy']),
  item('tinderbox', 'Tinderbox', R, 'wand', { attack: 15, intelligence: 15 }, ['emberTouch']),
  item('frostNeedle', 'Frost Needle', R, 'wand', { intelligence: 15, speed: 15 }, ['rimeNeedle']),
  item('travelersBedroll', "Traveler's Bedroll", R, 'robe', { hp: 60, wisdom: 10 }, ['bedroll']),
  item('watchHorn', 'Watch Horn', R, 'crest', { defense: 15, wisdom: 15 }, ['sentryHorn']),
  item('fieldKit', 'Field Kit', R, 'leathers', { hp: 45, defense: 15 }, ['fieldDressing']),
  item('mirrorBuckler', 'Mirror Buckler', R, 'shield', { wisdom: 30 }, ['mirrorShard']),
  item('steelLongsword', 'Steel Longsword', R, 'sword', { attack: 50 }),
  item('arcanistsStaff', "Arcanist's Staff", R, 'staff', { intelligence: 50 }),
  item('towerShield', 'Tower Shield', R, 'shield', { defense: 35, hp: 45 }),
  item('sagesMantle', "Sage's Mantle", R, 'robe', { wisdom: 35, hp: 45 }),
  item('fleetCloak', 'Fleet Cloak', R, 'boots', { speed: 30, hp: 60 }),
  item('silverRing', 'Silver Ring', R, 'ring', { manaPool: 35, mpRegen: 5 }),
  item('commandersCrest', "Commander's Crest", R, 'crest', { attack: 10, defense: 10, intelligence: 10, wisdom: 10, speed: 10 }),
  item('bulwarkBanner', 'Bulwark Banner', R, 'crest', { defense: 15, wisdom: 15, mpRegen: 5, hp: 15 }),
  item('wellspringBanner', 'Wellspring Banner', R, 'crest', { hp: 45, manaPool: 20, mpRegen: 5 }),
];

// --- Rare, typed: a field's Herald, set on entering ---
const HERALDS: readonly [id: string, name: string, kind: EquipmentFamilyId, fieldId: string, herald: string, stats: Stats][] = [
  ['leyLodestone', 'Ley Lodestone', 'orb', 'surgingMagic', 'heraldOfSurge', { intelligence: 15, manaPool: 15 }],
  ['ashenBrazier', 'Ashen Brazier', 'orb', 'scorchedLand', 'heraldOfCinders', { attack: 15, intelligence: 15 }],
  ['stillHourglass', 'Still Hourglass', 'tome', 'stasisBubble', 'heraldOfStillness', { hp: 45, defense: 15 }],
  ['dawnbell', 'Dawnbell', 'crest', 'sanctuary', 'heraldOfDawn', { wisdom: 30 }],
  ['seedOfSpring', 'Seed of Spring', 'orb', 'verdantEarth', 'heraldOfBloom', { hp: 45, wisdom: 15 }],
  ['bloodMoonIdol', 'Blood Moon Idol', 'crest', 'bloodMoon', 'heraldOfTheHunt', { attack: 30 }],
  ['rainChime', 'Rain Chime', 'wand', 'downpour', 'heraldOfRain', { intelligence: 15, wisdom: 15 }],
  ['bedrockIdol', 'Bedrock Idol', 'shield', 'bedrock', 'heraldOfStone', { defense: 30 }],
];
const heralds = HERALDS.map(([id, name, kind, fieldId, herald, stats]): EquipmentDefinition => {
  const type = fieldEffects[fieldId].flavorType as TitanpactType;
  return { ...item(id, name, R, kind, stats, [herald]), look: LOOK_FOR_TYPE[type], requiresType: type };
});

// --- Epic ---
const epics = [
  item('undyingEmber', 'Undying Ember', E, 'ring', { hp: 90 }, ['lastLight']),
  item('headsmansAxe', "Headsman's Axe", E, 'greataxe', { attack: 50 }, ['executioner']),
  item('phoenixPlume', 'Phoenix Plume', E, 'robe', { wisdom: 30 }, ['phoenixFeather']),
  item('breakerMaul', 'Breaker Maul', E, 'greataxe', { attack: 50 }, ['breaker']),
  item('anchorStone', 'Anchor Stone', E, 'shield', { defense: 30 }, ['anchored']),
  item('dragonscaleMail', 'Dragonscale Mail', E, 'plate', { hp: 90 }, ['dragonscale']),
  item('sanguineChalice', 'Sanguine Chalice', E, 'orb', { attack: 15, defense: 15 }, ['bloodthirst', 'wardensVigil']),
  item('racersScarf', "Racer's Scarf", E, 'boots', { speed: 50 }, ['outrun']),
  item('butchersHook', "Butcher's Hook", E, 'dagger', { attack: 50 }, ['butcher']),
  item('kindlersBrand', "Kindler's Brand", E, 'staff', { intelligence: 50 }, ['kindler']),
  item('plagueDoctorsMask', "Plague Doctor's Mask", E, 'leathers', { wisdom: 15, defense: 15 }, ['plagueMask']),
  item('warDrum', 'War Drum', E, 'crest', { hp: 45, speed: 15 }, ['warDrum']),
  item('healersSatchel', "Healer's Satchel", E, 'robe', { wisdom: 50 }, ['satchel']),
  item('everfullCup', 'Everfull Cup', E, 'orb', { manaPool: 35, mpRegen: 5 }, ['everfull']),
  item('greatsword', 'Greatsword', E, 'sword', { attack: 70 }),
  item('archmagesStaff', "Archmage's Staff", E, 'staff', { intelligence: 70 }),
  item('fortressPlate', 'Fortress Plate', E, 'plate', { defense: 35, hp: 105 }),
  item('oracleRobe', 'Oracle Robe', E, 'robe', { wisdom: 35, manaPool: 35 }),
  item('shadowstepBoots', 'Shadowstep Boots', E, 'boots', { speed: 40, attack: 15, intelligence: 15 }),
  item('goldCrest', 'Gold Crest', E, 'crest', { attack: 10, defense: 10, intelligence: 10, wisdom: 10, speed: 10, hp: 60 }),
  item('warcryBanner', 'Warcry Banner', E, 'crest', { attack: 30, intelligence: 30, speed: 10 }),
];

// --- Legendary ---
const legendaries = [
  item('puritySeal', 'Purity Seal', L, 'ring', { wisdom: 50 }, ['purified']),
  item('titansGirdle', "Titan's Girdle", L, 'plate', { hp: 120, defense: 30 }, ['secondSkin']),
  item('reapersScythe', "Reaper's Scythe", L, 'greataxe', { attack: 35, intelligence: 35 }, ['reaper']),
  item('aegisOfDawn', 'Aegis of Dawn', L, 'shield', { defense: 30 }, ['lastLight', 'rally']),
  item('archonsMantle', "Archon's Mantle", L, 'robe', { intelligence: 50 }, ['arcaneReservoir', 'overchannel']),
  item('crownOfBlood', 'Crown of Blood', L, 'crest', { attack: 50, speed: 20 }, ['bloodthirst']),
  item('galeTreads', 'Gale Treads', L, 'boots', { speed: 50 }, ['quickening', 'outrun']),
  item('mirrorAegis', 'Mirror Aegis', L, 'shield', { defense: 50 }, ['mirrorShard', 'barbs']),
  item('sagesCirclet', "Sage's Circlet", L, 'crest', { wisdom: 50 }, ['purifyingWard', 'satchel']),
  item('stormcrown', 'Stormcrown', L, 'staff', { intelligence: 70 }, ['marksman']),
  item('dragonheart', 'Dragonheart', L, 'plate', { hp: 90, defense: 20 }, ['dragonscale']),
  item('kingsblade', 'Kingsblade', L, 'sword', { attack: 90 }),
  item('starstaff', 'Starstaff', L, 'staff', { intelligence: 90 }),
  item('emberRegalia', 'Ember Regalia', L, 'wand', { intelligence: 50 }, ['emberTouch', 'kindler']),
  item('warlordsDrum', "Warlord's Drum", L, 'crest', { attack: 15, intelligence: 15 }, ['warDrum', 'imposingPresence']),
];

// --- Mythic: an effect is what makes one ---
const mythics: EquipmentDefinition[] = [
  { id: 'worldbreaker', name: 'Worldbreaker', rarity: M, statGrants: { attack: 50, hp: 60 }, grantsStatusIds: [{ statusId: 'IronForce', magnitude: 20 }] },
  { id: 'guardianPlate', name: 'Guardian Plate', rarity: M, statGrants: { hp: 105, defense: 55 }, grantsPassiveIds: ['secondSkin'] },
  { id: 'aegisEternal', name: 'Aegis Eternal', rarity: M, statGrants: { hp: 90, defense: 40 }, grantsPassiveIds: ['wardensVigil', 'purifyingWard'] },
  { id: 'archonsStaff', name: "Archon's Staff", rarity: M, statGrants: { intelligence: 70, manaPool: 20 }, grantsPassiveIds: ['arcaneReservoir'] },
  { id: 'duskreaverScythe', name: 'Duskreaver Scythe', rarity: M, statGrants: { attack: 55, speed: 35 }, grantsPassiveIds: ['bloodthirst'] },
  { id: 'crownOfTheAncients', name: 'Crown of the Ancients', rarity: M, statGrants: { hp: 90, attack: 15, defense: 15, intelligence: 15, wisdom: 15 }, grantsPassiveIds: ['rallyingStandard'] },
  item('phylactery', 'Phylactery', M, 'ring', { hp: 150 }, ['lastLight', 'rally']),
  item('infinityOrb', 'Infinity Orb', M, 'orb', { manaPool: 40, mpRegen: 10 }, ['overchannel', 'arcaneReservoir']),
  item('bladestorm', 'Bladestorm', M, 'sword', { attack: 70 }, ['breaker', 'sunder']),
  item('crownOfThorns', 'Crown of Thorns', M, 'crest', { hp: 90, defense: 20 }, ['barbs', 'mirrorShard', 'oakenGuard']),
  item('heartwoodStaff', 'Heartwood Staff', M, 'staff', { wisdom: 50 }, ['satchel', 'phoenixFeather']),
  item('deathsHead', "Death's Head", M, 'greataxe', { attack: 50 }, ['executioner', 'reaper', 'trophy']),
];

/** The catalog in rarity order: what every map faucet and every enemy seat draws from. */
export const ITEM_CATALOG: readonly EquipmentDefinition[] = [...commons, ...charms, ...rares, ...heralds, ...epics, ...legendaries, ...mythics];
