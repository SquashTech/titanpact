// What a hero does in a fight, read by the packs alone (docs/packs.md). A first pass, per user direction 2026-12-03.

export type HeroRole = 'fighter' | 'caster' | 'support' | 'tank';

export const HERO_ROLES: readonly HeroRole[] = ['fighter', 'caster', 'support', 'tank'];

export const heroRoles: Readonly<Record<string, HeroRole>> = {
  cinderKnight: 'fighter',
  crimson: 'caster',
  brimstone: 'caster',
  drake: 'fighter',
  ashwing: 'caster',
  tinder: 'caster',
  kiln: 'tank',
  kettle: 'support',
  flicker: 'fighter',

  tidecaller: 'support',
  pincer: 'tank',
  leviathan: 'caster',
  nautilus: 'support',
  kappa: 'fighter',
  selkie: 'support',

  glacialWarden: 'caster',
  rime: 'fighter',
  cube: 'tank',
  rimehold: 'tank',
  tusk: 'fighter',
  hush: 'caster',

  stormRanger: 'fighter',
  tempest: 'caster',
  skyshear: 'caster',
  nimbus: 'support',
  kite: 'support',
  raiju: 'fighter',

  crag: 'fighter',
  sentinel: 'tank',
  slate: 'fighter',
  scree: 'tank',
  dune: 'fighter',
  cairn: 'tank',

  wildOracle: 'support',
  mordax: 'fighter',
  hollowbark: 'tank',
  tixwick: 'fighter',
  morel: 'caster',
  lotus: 'caster',
  sprig: 'caster',

  dawnwarden: 'support',
  aegis: 'tank',
  empyrean: 'caster',
  carillon: 'tank',
  hart: 'support',
  aurum: 'fighter',

  widow: 'fighter',
  marrow: 'caster',
  nightshade: 'fighter',
  jinx: 'fighter',
  murk: 'fighter',
  rook: 'caster',

  runescribe: 'caster',
  zenith: 'caster',
  pixie: 'support',
  folio: 'caster',
  thane: 'fighter',
  trove: 'tank',

  mindweaver: 'support',
  lucius: 'caster',
  trance: 'caster',
  drift: 'caster',
  motley: 'caster',
  koan: 'fighter',

  revenant: 'caster',
  sorrow: 'fighter',
  dread: 'tank',
  kitsu: 'caster',
  totem: 'support',
  keen: 'caster',

  ironWarden: 'tank',
  valor: 'fighter',
  gallant: 'fighter',
  scallywag: 'fighter',
  ronin: 'fighter',
  ferra: 'caster',

  forgewright: 'fighter',
  steamColossus: 'tank',
  rex: 'fighter',
  patch: 'support',
  abacus: 'caster',
  whirr: 'fighter',

  packAlpha: 'fighter',
  ursa: 'fighter',
  coil: 'caster',
  vex: 'fighter',
  kong: 'fighter',
  mellow: 'support',
};
