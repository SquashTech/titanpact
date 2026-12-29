// Evolution forms (docs/campaign.md §9a): two a hero, each a look (an Evolution path's sprite), a
// typing with the innate primary first, and +50 stat points. Rows: [look, name, types, grants].

import type { StatKey, TypeId } from '../engine/content';

export interface FormDefinition {
  /** The Evolution path id whose sprite it wears, `heroId-look`. */
  id: string;
  name: string;
  types: readonly TypeId[];
  statGrants: Partial<Record<StatKey, number>>;
}

type FormRow = readonly [look: string, name: string, types: readonly TypeId[], grants: Partial<Record<StatKey, number>>];

const formRows: Record<string, readonly [FormRow, FormRow]> = {
  // Fire
  cinderKnight: [['explosive', 'Explosive', ['Fire'], { attack: 30, speed: 20 }], ['ironclad', 'Ironclad', ['Fire', 'Steel'], { defense: 30, wisdom: 20 }]],
  crimson: [['pyroclasm', 'Pyroclasm', ['Fire'], { intelligence: 35, manaPool: 15 }], ['emberweave', 'Emberweave', ['Fire', 'Arcane'], { wisdom: 25, speed: 25 }]],
  brimstone: [['rotflame', 'Rotflame', ['Fire', 'Shadow'], { intelligence: 30, speed: 20 }], ['hexfume', 'Hexfume', ['Fire', 'Nature'], { defense: 20, wisdom: 30 }]],
  drake: [['hoardwyrm', 'Hoardwyrm', ['Fire'], { attack: 20, defense: 30 }], ['wyvern', 'Wyvern', ['Fire', 'Arcane'], { attack: 15, speed: 35 }]],
  ashwing: [['firebird', 'Firebird', ['Fire'], { intelligence: 30, speed: 20 }], ['sunbird', 'Sunbird', ['Fire', 'Light'], { wisdom: 35, manaPool: 15 }]],
  kitsu: [['maplefox', 'Maplefox', ['Fire', 'Nature'], { hp: 20, intelligence: 30 }], ['trickster', 'Trickster', ['Fire', 'Spirit'], { wisdom: 30, speed: 20 }]],
  tinder: [['sparkler', 'Sparkler', ['Fire', 'Arcane'], { intelligence: 30, manaPool: 20 }], ['limelight', 'Limelight', ['Fire', 'Light'], { wisdom: 25, speed: 25 }]],
  kiln: [['stoneware', 'Stoneware', ['Fire', 'Nature'], { hp: 30, wisdom: 20 }], ['furnace', 'Furnace', ['Fire'], { attack: 40, speed: 10 }]],
  kettle: [['teahouse', 'Teahouse', ['Fire', 'Light'], { hp: 20, wisdom: 30 }], ['spiced', 'Spiced', ['Fire'], { intelligence: 40, speed: 10 }]],
  flicker: [['wildcat', 'Wildcat', ['Fire', 'Basic'], { attack: 25, defense: 25 }], ['duskstalker', 'Duskstalker', ['Fire', 'Shadow'], { attack: 30, speed: 20 }]],
  // Water
  tidecaller: [['tidecaller', 'Tidecaller', ['Water'], { intelligence: 30, manaPool: 20 }], ['salamander', 'Salamander', ['Water', 'Fire'], { attack: 30, speed: 20 }]],
  pincer: [['tideclaw', 'Tideclaw', ['Water'], { attack: 35, speed: 15 }], ['ironshell', 'Ironshell', ['Water', 'Steel'], { hp: 20, defense: 30 }]],
  leviathan: [['tidebreaker', 'Tidebreaker', ['Water'], { intelligence: 25, wisdom: 25 }], ['stormwyrm', 'Stormwyrm', ['Water', 'Arcane'], { intelligence: 20, speed: 30 }]],
  nautilus: [['deepgrip', 'Deepgrip', ['Water'], { defense: 20, wisdom: 30 }], ['mimic', 'Mimic', ['Water', 'Shadow'], { intelligence: 30, speed: 20 }]],
  glacialWarden: [['blizzard', 'Blizzard', ['Water', 'Arcane'], { intelligence: 30, manaPool: 20 }], ['snowSpirit', 'Snow Spirit', ['Water', 'Spirit'], { wisdom: 30, speed: 20 }]],
  rime: [['snowbound', 'Snowbound', ['Water'], { attack: 30, speed: 20 }], ['hoarsteel', 'Hoarsteel', ['Water', 'Steel'], { attack: 20, defense: 30 }]],
  cube: [['shatterframe', 'Shatterframe', ['Water'], { hp: 30, defense: 20 }], ['icebreaker', 'Icebreaker', ['Water', 'Steel'], { attack: 40, speed: 10 }]],
  rimehold: [['snowfort', 'Snowfort', ['Water'], { defense: 30, wisdom: 20 }], ['hearthglow', 'Hearthglow', ['Water', 'Fire'], { hp: 30, wisdom: 20 }]],
  kappa: [['snapper', 'Snapper', ['Water', 'Nature'], { attack: 30, defense: 20 }], ['yokai', 'Yokai', ['Water', 'Spirit'], { attack: 20, speed: 30 }]],
  tusk: [['iceAge', 'Ice Age', ['Water'], { hp: 20, defense: 30 }], ['matriarch', 'Matriarch', ['Water', 'Basic'], { attack: 30, speed: 20 }]],
  selkie: [['tidewife', 'Tidewife', ['Water'], { wisdom: 35, manaPool: 15 }], ['roane', 'Roane', ['Water', 'Arcane'], { intelligence: 40, speed: 10 }]],
  hush: [['nightOwl', 'Night Owl', ['Water', 'Shadow'], { intelligence: 30, speed: 20 }], ['athene', 'Athene', ['Water', 'Spirit'], { wisdom: 30, manaPool: 20 }]],
  // Nature
  crag: [['stonebreaker', 'Stonebreaker', ['Nature'], { hp: 20, attack: 30 }], ['snowcap', 'Snowcap', ['Nature', 'Water'], { defense: 25, wisdom: 25 }]],
  slate: [['magma', 'Magma', ['Fire'], { hp: 20, attack: 30 }], ['runestone', 'Runestone', ['Fire', 'Arcane'], { intelligence: 35, manaPool: 15 }]],
  wildOracle: [['apothecary', 'Apothecary', ['Nature'], { wisdom: 35, manaPool: 15 }], ['lightsage', 'Lightsage', ['Nature', 'Light'], { intelligence: 35, speed: 15 }]],
  mordax: [['ironbark', 'Ironbark', ['Nature', 'Steel'], { hp: 20, defense: 30 }], ['wildfire', 'Wildfire', ['Nature', 'Fire'], { attack: 30, speed: 20 }]],
  hollowbark: [['rootstone', 'Rootstone', ['Nature'], { hp: 20, defense: 30 }], ['rimewood', 'Rimewood', ['Nature', 'Water'], { wisdom: 25, speed: 25 }]],
  tixwick: [['thresher', 'Thresher', ['Nature', 'Steel'], { attack: 30, defense: 20 }], ['ghostMantis', 'Ghost Mantis', ['Nature', 'Spirit'], { attack: 15, speed: 35 }]],
  packAlpha: [['bloodhunt', 'Bloodhunt', ['Basic'], { attack: 30, speed: 20 }], ['ironhide', 'Ironhide', ['Basic', 'Steel'], { hp: 20, defense: 30 }]],
  ursa: [['grizzly', 'Grizzly', ['Basic'], { attack: 30, speed: 20 }], ['polar', 'Polar', ['Basic', 'Water'], { hp: 20, defense: 15, wisdom: 15 }]],
  kong: [['silverback', 'Silverback', ['Basic'], { attack: 25, defense: 25 }], ['hanuman', 'Hanuman', ['Basic', 'Light'], { attack: 20, speed: 30 }]],
  morel: [['toadstool', 'Toadstool', ['Nature'], { hp: 20, wisdom: 30 }], ['deathcap', 'Deathcap', ['Nature', 'Shadow'], { intelligence: 35, manaPool: 15 }]],
  scree: [['tor', 'Tor', ['Basic', 'Nature'], { hp: 30, wisdom: 20 }], ['ironscale', 'Ironscale', ['Basic', 'Steel'], { attack: 30, speed: 20 }]],
  lotus: [['enlightened', 'Enlightened', ['Nature', 'Spirit'], { intelligence: 30, manaPool: 20 }], ['moonpond', 'Moonpond', ['Nature', 'Water'], { hp: 20, wisdom: 30 }]],
  sprig: [['blossom', 'Blossom', ['Nature'], { intelligence: 30, manaPool: 20 }], ['sunleaf', 'Sunleaf', ['Nature', 'Light'], { wisdom: 30, speed: 20 }]],
  dune: [['worldworm', 'Worldworm', ['Nature'], { hp: 25, attack: 25 }], ['sandstorm', 'Sandstorm', ['Nature', 'Arcane'], { attack: 20, speed: 30 }]],
  cairn: [['riverbed', 'Riverbed', ['Nature', 'Water'], { defense: 25, wisdom: 25 }], ['barrow', 'Barrow', ['Nature', 'Spirit'], { intelligence: 35, speed: 15 }]],
  mellow: [['meadow', 'Meadow', ['Basic', 'Nature'], { hp: 20, wisdom: 30 }], ['hotSpring', 'Hot Spring', ['Basic', 'Water'], { hp: 20, intelligence: 30 }]],
  // Arcane
  stormRanger: [['windshear', 'Runebow', ['Arcane'], { attack: 30, speed: 20 }], ['turbine', 'Steelstring', ['Arcane', 'Steel'], { hp: 10, attack: 15, defense: 25 }]],
  tempest: [['ionosphere', 'Ionosphere', ['Arcane'], { intelligence: 30, manaPool: 20 }], ['lightningRod', 'Lightning Rod', ['Arcane', 'Steel'], { defense: 30, wisdom: 20 }]],
  skyshear: [['stormeye', 'Hundred Eyes', ['Arcane'], { intelligence: 30, speed: 20 }], ['rimewing', 'Frostfan', ['Arcane', 'Water'], { hp: 25, wisdom: 25 }]],
  runescribe: [['thaumaturge', 'Thaumaturge', ['Arcane'], { intelligence: 35, manaPool: 15 }], ['blackletter', 'Blackletter', ['Arcane', 'Shadow'], { wisdom: 25, speed: 25 }]],
  zenith: [['corona', 'Corona', ['Arcane', 'Fire'], { intelligence: 35, speed: 15 }], ['oracle', 'Oracle', ['Arcane', 'Spirit'], { wisdom: 30, manaPool: 20 }]],
  pixie: [['glamour', 'Glamour', ['Arcane', 'Nature'], { hp: 20, wisdom: 30 }], ['stardust', 'Stardust', ['Arcane'], { intelligence: 35, speed: 15 }]],
  folio: [['magnumOpus', 'Magnum Opus', ['Arcane'], { intelligence: 30, manaPool: 20 }], ['illuminated', 'Illuminated', ['Arcane', 'Light'], { defense: 20, wisdom: 30 }]],
  nimbus: [['anvilhead', 'Anvilhead', ['Water', 'Arcane'], { intelligence: 30, speed: 20 }], ['sunshower', 'Sunshower', ['Water', 'Light'], { hp: 20, wisdom: 30 }]],
  kite: [['highflyer', 'Highflyer', ['Arcane'], { intelligence: 30, speed: 20 }], ['seedwind', 'Seedwind', ['Arcane', 'Nature'], { defense: 20, wisdom: 30 }]],
  raiju: [['kaminari', 'Showstopper', ['Arcane'], { attack: 20, speed: 30 }], ['heatLightning', 'Firecracker', ['Arcane', 'Fire'], { hp: 25, defense: 25 }]],
  thane: [['spellsword', 'Spellsword', ['Arcane'], { attack: 30, intelligence: 20 }], ['rimesworn', 'Rimesworn', ['Arcane', 'Water'], { hp: 20, defense: 30 }]],
  trove: [['strongbox', 'Strongbox', ['Arcane', 'Steel'], { defense: 30, wisdom: 20 }], ['mimic', 'Mimic', ['Arcane', 'Basic'], { attack: 35, speed: 15 }]],
  // Spirit
  mindweaver: [['construct', 'Construct', ['Spirit', 'Steel'], { attack: 30, defense: 20 }], ['dustwing', 'Dustwing', ['Spirit', 'Nature'], { intelligence: 30, speed: 20 }]],
  trance: [['puppeteer', 'Puppeteer', ['Spirit'], { intelligence: 30, manaPool: 20 }], ['ringmaster', 'Ringmaster', ['Spirit', 'Fire'], { hp: 20, speed: 30 }]],
  revenant: [['soulbinder', 'Soulbinder', ['Spirit', 'Arcane'], { intelligence: 30, speed: 20 }], ['drowned', 'Drowned', ['Spirit', 'Water'], { hp: 20, wisdom: 30 }]],
  sorrow: [['banshee', 'Banshee', ['Spirit'], { attack: 25, speed: 25 }], ['gravestone', 'Gravestone', ['Spirit', 'Nature'], { hp: 20, defense: 30 }]],
  dread: [['ironfeather', 'Ironfeather', ['Spirit', 'Steel'], { hp: 25, defense: 25 }], ['gallows', 'Gallows', ['Spirit', 'Shadow'], { attack: 35, speed: 15 }]],
  coil: [['mesmer', 'Mesmer', ['Spirit'], { intelligence: 35, manaPool: 15 }], ['quetzal', 'Quetzal', ['Spirit', 'Arcane'], { hp: 15, speed: 35 }]],
  drift: [['deepbloom', 'Moontide', ['Spirit', 'Water'], { hp: 20, wisdom: 30 }], ['stinger', 'Dream Eater', ['Spirit'], { intelligence: 35, speed: 15 }]],
  motley: [['conjurer', 'Conjurer', ['Spirit', 'Arcane'], { intelligence: 30, manaPool: 20 }], ['ironMask', 'Iron Mask', ['Spirit', 'Steel'], { hp: 25, defense: 25 }]],
  koan: [['thirdEye', 'Third Eye', ['Spirit'], { attack: 30, speed: 20 }], ['bodhi', 'Bodhi', ['Spirit', 'Light'], { hp: 20, wisdom: 30 }]],
  totem: [['oldGrowth', 'Old Growth', ['Spirit', 'Nature'], { hp: 20, wisdom: 30 }], ['spiritAnimal', 'Spirit Animal', ['Spirit', 'Basic'], { attack: 35, speed: 15 }]],
  keen: [['harbinger', 'Harbinger', ['Spirit'], { intelligence: 30, speed: 20 }], ['wintermourn', 'Wintermourn', ['Spirit', 'Water'], { defense: 25, wisdom: 25 }]],
  // Steel
  sentinel: [['cathedral', 'Cathedral', ['Steel', 'Light'], { hp: 20, wisdom: 30 }], ['gloomwatch', 'Gloomwatch', ['Steel', 'Shadow'], { attack: 35, speed: 15 }]],
  ironWarden: [['bulwark', 'Bulwark', ['Steel'], { hp: 25, defense: 25 }], ['rootbreaker', 'Rootbreaker', ['Steel', 'Nature'], { hp: 15, attack: 35 }]],
  valor: [['paladin', 'Paladin', ['Steel', 'Light'], { attack: 25, wisdom: 25 }], ['forgeheart', 'Forgeheart', ['Steel', 'Fire'], { attack: 30, speed: 20 }]],
  gallant: [['dullahan', 'Dullahan', ['Steel', 'Spirit'], { hp: 30, defense: 20 }], ['destrier', 'Destrier', ['Steel', 'Basic'], { attack: 20, speed: 30 }]],
  scallywag: [['corsair', 'Corsair', ['Steel'], { attack: 25, defense: 25 }], ['stormrunner', 'Stormrunner', ['Steel', 'Arcane'], { attack: 20, speed: 30 }]],
  forgewright: [['furnace', 'Furnace', ['Steel', 'Fire'], { attack: 25, intelligence: 25 }], ['cryogenics', 'Cryogenics', ['Steel', 'Water'], { defense: 25, wisdom: 25 }]],
  steamColossus: [['redline', 'Redline', ['Steel'], { hp: 20, attack: 30 }], ['ghostShip', 'Ghost Ship', ['Steel', 'Spirit'], { wisdom: 20, speed: 30 }]],
  rex: [['tyrant', 'Tyrant', ['Steel'], { hp: 15, attack: 35 }], ['fossil', 'Fossil', ['Steel', 'Nature'], { hp: 20, defense: 30 }]],
  patch: [['coolant', 'Coolant', ['Steel', 'Water'], { wisdom: 30, manaPool: 20 }], ['triage', 'Triage', ['Steel'], { intelligence: 35, speed: 15 }]],
  ronin: [['kensei', 'Kensei', ['Steel'], { attack: 35, defense: 15 }], ['shinobi', 'Shinobi', ['Steel', 'Shadow'], { attack: 20, speed: 30 }]],
  ferra: [['railgun', 'Railgun', ['Steel'], { intelligence: 35, speed: 15 }], ['polarity', 'Polarity', ['Steel', 'Arcane'], { attack: 40, defense: 10 }]],
  abacus: [['arithmancer', 'Arithmancer', ['Steel', 'Arcane'], { intelligence: 30, manaPool: 20 }], ['prognosticator', 'Prognosticator', ['Steel', 'Spirit'], { wisdom: 25, speed: 25 }]],
  whirr: [['gyre', 'Gyre', ['Steel'], { attack: 35, speed: 15 }], ['nectarwing', 'Nectarwing', ['Steel', 'Nature'], { hp: 30, defense: 20 }]],
  // Light
  dawnwarden: [['dewfall', 'Dewfall', ['Light', 'Water'], { wisdom: 30, manaPool: 20 }], ['dawnherald', 'Dawnherald', ['Light'], { intelligence: 35, speed: 15 }]],
  aegis: [['cornerstone', 'Cornerstone', ['Light', 'Nature'], { hp: 30, defense: 20 }], ['vanguard', 'Vanguard', ['Light'], { attack: 35, speed: 15 }]],
  empyrean: [['sunborne', 'Sunborne', ['Light'], { intelligence: 35, manaPool: 15 }], ['seraph', 'Seraph', ['Light', 'Arcane'], { hp: 20, wisdom: 30 }]],
  carillon: [['greatBell', 'Great Bell', ['Light'], { hp: 20, wisdom: 30 }], ['bellfounder', 'Bellfounder', ['Light', 'Steel'], { attack: 30, defense: 20 }]],
  hart: [['greenwood', 'Greenwood', ['Light', 'Nature'], { hp: 20, wisdom: 30 }], ['dreamStag', 'Dream Stag', ['Light', 'Spirit'], { intelligence: 35, speed: 15 }]],
  aurum: [['sunlord', 'Sunlord', ['Light'], { hp: 30, defense: 20 }], ['sunfire', 'Sunfire', ['Light', 'Fire'], { attack: 30, speed: 20 }]],
  // Shadow
  widow: [['venomfang', 'Venomfang', ['Shadow'], { attack: 30, speed: 20 }], ['carapace', 'Carapace', ['Shadow', 'Basic'], { hp: 20, defense: 30 }]],
  marrow: [['ashenwell', 'Ashenwell', ['Shadow', 'Fire'], { intelligence: 35, manaPool: 15 }], ['ossuary', 'Ossuary', ['Shadow', 'Nature'], { defense: 25, wisdom: 25 }]],
  nightshade: [['penumbra', 'Penumbra', ['Shadow'], { attack: 30, speed: 20 }], ['hemlock', 'Hemlock', ['Shadow', 'Nature'], { intelligence: 30, wisdom: 20 }]],
  lucius: [['voidcaller', 'Voidcaller', ['Shadow'], { intelligence: 30, manaPool: 20 }], ['sanguine', 'Sanguine', ['Shadow', 'Spirit'], { hp: 30, wisdom: 20 }]],
  vex: [['vampyr', 'Vampyr', ['Shadow'], { attack: 25, speed: 25 }], ['sonar', 'Sonar', ['Shadow', 'Steel'], { hp: 20, defense: 30 }]],
  jinx: [['blackCat', 'Black Cat', ['Shadow'], { attack: 30, speed: 20 }], ['luckyCat', 'Lucky Cat', ['Shadow', 'Steel'], { defense: 25, wisdom: 25 }]],
  murk: [['lurker', 'Lurker', ['Shadow'], { attack: 20, speed: 30 }], ['bogIron', 'Bog Iron', ['Shadow', 'Steel'], { hp: 20, defense: 30 }]],
  rook: [['coven', 'Coven', ['Shadow'], { intelligence: 30, speed: 20 }], ['augur', 'Augur', ['Shadow', 'Spirit'], { wisdom: 30, manaPool: 20 }]],

  sunup: [['highNoon', 'High Noon', ['Light'], { intelligence: 30, manaPool: 20 }], ['weathervane', 'Weathervane', ['Light', 'Steel'], { defense: 30, wisdom: 20 }]],
  dozer: [['bullion', 'Bullion', ['Steel'], { defense: 20, wisdom: 30 }], ['crucible', 'Crucible', ['Steel', 'Fire'], { attack: 40, speed: 10 }]],
  potluck: [['fullBoil', 'Full Boil', ['Arcane'], { intelligence: 30, manaPool: 20 }], ['witchsBrew', "Witch's Brew", ['Arcane', 'Shadow'], { intelligence: 20, speed: 30 }]],
  tarry: [['lighthouse', 'Lighthouse', ['Spirit', 'Light'], { hp: 20, wisdom: 30 }], ['mausoleum', 'Mausoleum', ['Spirit'], { intelligence: 30, defense: 20 }]],
  taper: [['bonfire', 'Bonfire', ['Fire'], { intelligence: 30, manaPool: 20 }], ['candlelight', 'Candlelight', ['Fire', 'Light'], { wisdom: 30, speed: 20 }]],
  mizzle: [['commodore', 'Commodore', ['Water'], { hp: 20, intelligence: 30 }], ['thunderhead', 'Thunderhead', ['Water', 'Arcane'], { intelligence: 20, speed: 30 }]],
  pilfer: [['mastermind', 'Mastermind', ['Shadow'], { attack: 30, manaPool: 20 }], ['safecracker', 'Safecracker', ['Shadow', 'Steel'], { attack: 20, defense: 30 }]],
  bumble: [['queenBee', 'Queen Bee', ['Nature'], { defense: 20, wisdom: 30 }], ['honeycomb', 'Honeycomb', ['Nature', 'Light'], { attack: 30, hp: 20 }]],
};

export const FORM_POINTS = 50;

/** A form a hero no longer has, and the one that took its road. */
export const REPLACED_FORMS: Record<string, string> = {
  'crimson-cinderveil': 'crimson-emberweave',
  'kitsu-ninetails': 'kitsu-maplefox',
};

export const forms: Record<string, readonly [FormDefinition, FormDefinition]> = Object.fromEntries(
  Object.entries(formRows).map(([heroId, rows]) => [heroId, rows.map(([look, name, types, statGrants]) => ({ id: `${heroId}-${look}`, name, types, statGrants })) as unknown as readonly [FormDefinition, FormDefinition]])
);
