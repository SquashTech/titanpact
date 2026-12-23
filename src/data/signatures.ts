// The signature moves (docs/mastery.md §5): one authored move per hero, a GUARANTEED learn at the
// hero's own `schedule.signatureLevel` (2026-09-24, per user direction — it was the tenth Mastery
// pip's, which most heroes never reached) — the move that says what the hero IS in one button. Riptide's Lizard Rush is the template:
// a solid hit plus the thing the hero does, never a bare nuke. Authored at the hero's innate
// primary type, so STAB is guaranteed without `typeFollowsUser`, and priced Late (45+, most 55;
// a second target or a second rider pays 60).
//
// The exclusivity rule, the Class-move rule's sibling (test/mastery.test.ts): a signature is in no
// type pool, no Mentor or Tutor pool, no graft's learnableMoveIds and no path's unlocksMoveIds —
// and carries no `tier`, since a tier gates rolled offers and a signature is never rolled. `signatureMoves`
// fold into data/moves.ts; `HeroDefinition.signatureMoveId` is the pointer.
//
// DRAFT (2026-09-14, Mastery phase 4): every entry but Lizard Rush is a first pass for review.
// The rule each one was written to: the hit is sized like the type's Late moves, the verb is the
// hero's own — the thing its Evolution paths keep circling — and no two signatures share a verb.

import type { MoveDefinition } from '../engine/content';

const authoredSignatures: Record<string, MoveDefinition> = {
  // --- Fire ---
  // Cinder: the salamander. Drives the spear in white-hot; what it hits catches, and the shield
  // comes up harder.
  hammerbrand: {
    id: 'hammerbrand',
    name: 'Emberlance',
    type: 'Fire',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    statusApplication: { statusId: 'Burn', target: 'moveTarget' },
    statDeltas: [{ stat: 'defense', stages: 1 }],
    statDeltaTarget: 'self',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Crimson: the fire-setter. Everything she lit, at once.
  flashover: {
    id: 'flashover',
    name: 'Flashover',
    type: 'Fire',
    category: 'magical',
    kind: 'damage',
    basePower: 70,
    conditionalPower: { requiresTargetStatus: 'Burn', multiplier: 2, consumesStatus: true },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Brimstone: the caster that stays. Burns them and warms itself on it.
  hearthfire: {
    id: 'hearthfire',
    name: 'Hearthfire',
    type: 'Fire',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    drainPercent: 0.5,
    statusApplication: { statusId: 'Burn', target: 'moveTarget' },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Drake: the breath it woke up holding. The only physical Fire move that takes both foes, so an
  // Ambush from Slumber lands on each of them.
  wyrmfire: {
    id: 'wyrmfire',
    name: 'Wyrmfire',
    type: 'Fire',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    statusApplication: { statusId: 'Burn', target: 'moveTarget' },
    manaCost: 70,
    priority: 0,
    target: 'bothEnemies',
  },

  // --- Water ---
  // Riptide. It was Tidecaller's clause-5 grant and a Water pool move until 2026-09-14 (Mastery
  // phase 3, per user direction); Tidecaller grants Maelstrom now, and every Riptide learns this
  // at its signatureLevel.
  lizardRush: {
    id: 'lizardRush',
    name: 'Lizard Rush',
    type: 'Water',
    category: 'physical',
    kind: 'damage',
    basePower: 75,
    statusApplication: { statusId: 'Renew', target: 'bothAllies' },
    manaCost: 45,
    priority: 0,
    target: 'singleEnemy',
  },
  // Pincer: the slow crab. Closes, and does not open.
  vise: {
    id: 'vise',
    name: 'Vise',
    type: 'Water',
    category: 'physical',
    kind: 'damage',
    basePower: 85,
    statDeltas: [{ stat: 'speed', stages: -1 }],
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Leviathan: the whole deep comes up behind the strike, and stays up.
  deepsurge: {
    id: 'deepsurge',
    name: 'Deepsurge',
    type: 'Water',
    category: 'magical',
    kind: 'damage',
    basePower: 85,
    statusApplication: { statusId: 'WaterForce', magnitude: 25, target: 'self' },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Nautilus: the whole ink sac at once, then gone behind it. Both foes flinch; the retreat fires
  // Ink on the way out. Gated three ways because a double flinch is a free turn: the round it comes
  // in, once a fight, and every drop of Mana it holds.
  inkBlast: {
    id: 'inkBlast',
    name: 'Ink Blast',
    type: 'Water',
    category: 'magical',
    kind: 'buff',
    statDeltas: [],
    statusApplication: { statusId: 'Freeze', target: 'moveTarget' },
    manaCost: 45,
    manaCostAll: true,
    chargesPerFight: 1,
    firstTurnOnly: true,
    switchesUserOut: true,
    priority: 2,
    target: 'bothEnemies',
  },

  // --- Frost ---
  // Flurry: cold that does not wait to be let in.
  hoarfrost: {
    id: 'hoarfrost',
    name: 'Hoarfrost',
    type: 'Water',
    category: 'magical',
    kind: 'damage',
    basePower: 70,
    statusApplication: { statusId: 'Freeze', target: 'moveTarget' },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Rime: the thrower. Two throws, no pause between them.
  icefall: {
    id: 'icefall',
    name: 'Icefall',
    type: 'Water',
    category: 'physical',
    kind: 'damage',
    basePower: 45,
    hitCount: 2,
    statusApplication: { statusId: 'Freeze', target: 'moveTarget', chance: 0.25 },
    manaCost: 50,
    priority: 0,
    target: 'singleEnemy',
  },
  // Floe: everything it is, arriving slowly.
  coldMass: {
    id: 'coldMass',
    name: 'Cold Mass',
    type: 'Water',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    offStatOverride: 'defense',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },

  // --- Storm ---
  // Squall: the ranger. Arrives before the weather does, on both of them.
  galeVolley: {
    id: 'galeVolley',
    name: 'Gale Volley',
    type: 'Arcane',
    category: 'physical',
    kind: 'damage',
    basePower: 55,
    manaCost: 60,
    priority: 1,
    target: 'bothEnemies',
  },
  // Tempest: one bolt, both of them, and the charge stays in.
  twinbolt: {
    id: 'twinbolt',
    name: 'Twinbolt',
    type: 'Arcane',
    category: 'magical',
    kind: 'damage',
    basePower: 60,
    statusApplication: { statusId: 'Rune', target: 'moveTarget' },
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Skyshear: the hunting dive — down out of the sky before they have looked up.
  stoop: {
    id: 'stoop',
    name: 'Stoop',
    type: 'Arcane',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    statusApplication: { statusId: 'Rune', target: 'moveTarget' },
    manaCost: 60,
    priority: 1,
    target: 'singleEnemy',
  },

  // --- Stone ---
  // Crag: the ground goes out from under both of them.
  groundsplit: {
    id: 'groundsplit',
    name: 'Groundsplit',
    type: 'Nature',
    category: 'physical',
    kind: 'damage',
    basePower: 60,
    statDeltas: [{ stat: 'speed', stages: -1 }],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Sentinel: stands in front of both, and says so.
  roostGuard: {
    id: 'roostGuard',
    name: 'Roost Guard',
    type: 'Steel',
    category: 'physical',
    kind: 'buff',
    statDeltas: [{ stat: 'defense', stages: 2 }],
    statDeltaTarget: 'bothAllies',
    statusApplication: { statusId: 'Provoke', duration: 1, target: 'self' },
    manaCost: 55,
    chargesPerFight: 5,
    priority: 0,
    target: 'bothAllies',
  },
  // Petra: throws the ground up under both of them, and what comes down is in reach of the staff.
  upheaval: {
    id: 'upheaval',
    name: 'Upheaval',
    type: 'Nature',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    statDeltas: [{ stat: 'attack', stages: 1 }],
    statDeltaTarget: 'self',
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },

  // --- Nature ---
  // Sylva: everything on the far side rots, everything on this side grows.
  blightbloom: {
    id: 'blightbloom',
    name: 'Blightbloom',
    type: 'Nature',
    category: 'magical',
    kind: 'damage',
    basePower: 50,
    statusApplication: [
      { statusId: 'Poison', target: 'moveTarget' },
      { statusId: 'Renew', target: 'bothAllies' },
    ],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Mordrax: opens them up and puts down roots in the gap.
  rootrend: {
    id: 'rootrend',
    name: 'Rootrend',
    type: 'Nature',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    statusApplication: [
      { statusId: 'Bleed', target: 'moveTarget' },
      { statusId: 'Renew', target: 'self' },
    ],
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Hollowbark: slow, heavy, and it does not stop coming.
  deadfall: {
    id: 'deadfall',
    name: 'Deadfall',
    type: 'Nature',
    category: 'physical',
    kind: 'damage',
    basePower: 100,
    manaCost: 50,
    priority: -1,
    target: 'singleEnemy',
  },
  // Tixwick: the strike the stance was for — first, and twice as hard on what is already failing.
  guillotine: {
    id: 'guillotine',
    name: 'Guillotine',
    type: 'Nature',
    category: 'physical',
    kind: 'damage',
    basePower: 60,
    statusApplication: { statusId: 'Bleed', target: 'moveTarget' },
    conditionalPower: { requiresTargetHpBelow: 0.5, multiplier: 2 },
    manaCost: 55,
    tags: ['slice'],
    priority: 1,
    target: 'singleEnemy',
  },

  // --- Light ---
  // Solace: morning for the whole side.
  daybreak: {
    id: 'daybreak',
    name: 'Daybreak',
    type: 'Light',
    category: 'magical',
    kind: 'heal',
    healPower: 60,
    cleanses: true,
    statusApplication: { statusId: 'Renew', target: 'bothAllies' },
    manaCost: 60,
    priority: 0,
    target: 'bothAllies',
  },
  // Aegis: strikes, and the shield goes up for both.
  bulwarkStrike: {
    id: 'bulwarkStrike',
    name: 'Bulwark Strike',
    type: 'Light',
    category: 'physical',
    kind: 'damage',
    basePower: 70,
    statDeltas: [{ stat: 'defense', stages: 1 }],
    statDeltaTarget: 'bothAllies',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Empyrean: comes down out of the noon sky, and the ground where it lands is holy.
  sundive: {
    id: 'sundive',
    name: 'Sundive',
    type: 'Light',
    category: 'magical',
    kind: 'damage',
    basePower: 80,
    fieldEffectApplication: 'sanctuary',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },

  // --- Shadow ---
  // Widow: one bite, two things in it.
  widowbite: {
    id: 'widowbite',
    name: 'Widowbite',
    type: 'Shadow',
    category: 'physical',
    kind: 'damage',
    basePower: 75,
    statusApplication: [
      { statusId: 'Bleed', target: 'moveTarget' },
      { statusId: 'Poison', target: 'moveTarget' },
    ],
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Marrow: takes the marrow out of them and keeps it.
  deathdrink: {
    id: 'deathdrink',
    name: 'Deathdrink',
    type: 'Shadow',
    category: 'magical',
    kind: 'damage',
    basePower: 75,
    drainPercent: 1,
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Nightshade: the one you do not see coming.
  nightfall: {
    id: 'nightfall',
    name: 'Nightfall',
    type: 'Shadow',
    category: 'physical',
    kind: 'damage',
    basePower: 85,
    critChance: 0.5,
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },

  // --- Arcane ---
  // Glyph: overwrites what both of them knew.
  erasure: {
    id: 'erasure',
    name: 'Erasure',
    type: 'Arcane',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    statDeltas: [{ stat: 'intelligence', stages: -1 }],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Zenith: each cast sets the figure higher for the next.
  culmination: {
    id: 'culmination',
    name: 'Culmination',
    type: 'Arcane',
    category: 'magical',
    kind: 'damage',
    basePower: 70,
    statDeltas: [{ stat: 'intelligence', stages: 1 }],
    statDeltaTarget: 'self',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Pixie: the whole side, faster and fuller, and the air singing. The support signature — the
  // one buff in the set — priced 60 for its second rider, as Roost Guard's shape is.
  fairyRing: {
    id: 'fairyRing',
    name: 'Fairy Ring',
    type: 'Arcane',
    category: 'magical',
    kind: 'buff',
    manaGrant: 50,
    statDeltas: [{ stat: 'speed', stages: 1 }],
    fieldEffectApplication: 'surgingMagic',
    manaCost: 60,
    priority: 0,
    target: 'bothAllies',
  },

  // --- Mind ---
  // Reverie: strikes, and the pair it threads together runs hotter on both axes — the mixed
  // attacker's verb. It was the buff alone at 50, which Oathstrike beat with a hit attached.
  mindlink: {
    id: 'mindlink',
    name: 'Mindlink',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 70,
    statDeltas: [
      { stat: 'attack', stages: 1 },
      { stat: 'intelligence', stages: 1 },
    ],
    statDeltaTarget: 'bothAllies',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Lucius: empties the room behind their eyes.
  hollowing: {
    id: 'hollowing',
    name: 'Hollowing',
    type: 'Shadow',
    category: 'magical',
    kind: 'damage',
    basePower: 80,
    statDeltas: [{ stat: 'wisdom', stages: -2 }],
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Trance: they were asleep before they knew they were tired.
  sandman: {
    id: 'sandman',
    name: 'Sandman',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    statusApplication: { statusId: 'Daze', target: 'moveTarget' },
    manaCost: 55,
    chargesPerFight: 2,
    priority: 1,
    target: 'singleEnemy',
  },

  // --- Spirit ---
  // Revenant: takes it back, and shares it.
  soulTithe: {
    id: 'soulTithe',
    name: 'Soul Tithe',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    drainPercent: 0.5,
    statusApplication: { statusId: 'Renew', target: 'bothAllies' },
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Sorrow: a wail that takes the strength out of both of them.
  dirgeOfAsh: {
    id: 'dirgeOfAsh',
    name: 'Dirge of Ash',
    type: 'Spirit',
    category: 'physical',
    kind: 'damage',
    basePower: 65,
    statDeltas: [{ stat: 'attack', stages: -1 }],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Dread: spreads its wings, and everything aimed at the pair finds feathers. The Shield reads
  // the caster's Defense (docs/shield.md), which is the one stat this line spiked.
  nevermore: {
    id: 'nevermore',
    name: 'Nevermore',
    type: 'Spirit',
    category: 'magical',
    kind: 'buff',
    statusApplication: [
      { statusId: 'Provoke', duration: 1, target: 'self' },
      { statusId: 'Shield', magnitude: 60, target: 'self' },
    ],
    manaCost: 55,
    chargesPerFight: 5,
    priority: 1,
    target: 'self',
  },

  // --- Iron ---
  // Warden: holds the line, and hits from it.
  wallStrike: {
    id: 'wallStrike',
    name: 'Wall Strike',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 75,
    statusApplication: { statusId: 'Provoke', duration: 1, target: 'self' },
    manaCost: 55,
    chargesPerFight: 5,
    priority: 0,
    target: 'singleEnemy',
  },
  // Valor: a blow the whole line follows.
  oathstrike: {
    id: 'oathstrike',
    name: 'Oathstrike',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 70,
    statDeltas: [{ stat: 'attack', stages: 1 }],
    statDeltaTarget: 'bothAllies',
    manaCost: 50,
    priority: 0,
    target: 'singleEnemy',
  },
  // Gallant: first in, hardest in, and it hurts to stop.
  fullTilt: {
    id: 'fullTilt',
    name: 'Full Tilt',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 95,
    recoilPercent: 0.25,
    manaCost: 60,
    priority: 1,
    target: 'singleEnemy',
  },
  // Scallywag: no quarter, no guard.
  broadside: {
    id: 'broadside',
    name: 'Broadside',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 95,
    statDeltas: [{ stat: 'defense', stages: -1 }],
    statDeltaTarget: 'self',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },

  // --- Mech ---
  // Clockwork: winds tighter every time.
  overwind: {
    id: 'overwind',
    name: 'Overwind',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 60,
    basePowerGainOnUse: { amount: 25, max: 140 },
    manaCost: 50,
    priority: 0,
    target: 'singleEnemy',
  },
  // Bellows: vents the whole boiler through the fist.
  boilerBlow: {
    id: 'boilerBlow',
    name: 'Boiler Blow',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 100,
    statusApplication: { statusId: 'Sunder', target: 'moveTarget' },
    recoilPercent: 0.33,
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Rex: bites down and keeps what it takes. Mech's first drain; the boiler runs on it.
  devour: {
    id: 'devour',
    name: 'Devour',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 90,
    drainPercent: 0.5,
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Patch: strips it down and builds it back.
  overhaul: {
    id: 'overhaul',
    name: 'Overhaul',
    type: 'Steel',
    category: 'magical',
    kind: 'heal',
    healPower: 75,
    statDeltas: [{ stat: 'defense', stages: 1 }],
    manaCost: 55,
    priority: 0,
    target: 'singleAlly',
  },

  // --- Beast ---
  // Fang: bites, and the pack comes in behind it.
  packCall: {
    id: 'packCall',
    name: 'Pack Call',
    type: 'Basic',
    category: 'physical',
    kind: 'damage',
    basePower: 65,
    statDeltas: [{ stat: 'speed', stages: 1 }],
    statDeltaTarget: 'bothAllies',
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Ursa: the whole weight of it, once.
  overbear: {
    id: 'overbear',
    name: 'Overbear',
    type: 'Basic',
    category: 'physical',
    kind: 'damage',
    basePower: 105,
    recoilPercent: 0.25,
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Coil: tightens until nothing about them works right.
  stranglehold: {
    id: 'stranglehold',
    name: 'Stranglehold',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 60,
    statDeltas: [
      { stat: 'speed', stages: -1 },
      { stat: 'defense', stages: -1 },
    ],
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Vex: opens them and drinks what comes out.
  exsanguinate: {
    id: 'exsanguinate',
    name: 'Exsanguinate',
    type: 'Shadow',
    category: 'physical',
    kind: 'damage',
    basePower: 70,
    drainPercent: 0.5,
    statusApplication: { statusId: 'Bleed', target: 'moveTarget' },
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },

  // --- Starfall ---
  // Drift: every tendril at once.
  stingingBloom: {
    id: 'stingingBloom',
    name: 'Stinging Bloom',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 60,
    statDeltas: [{ stat: 'attack', stages: -1 }],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Igloo: the whole house comes down, and the walls stay up.
  whiteout: {
    id: 'whiteout',
    name: 'Whiteout',
    type: 'Water',
    category: 'physical',
    kind: 'damage',
    basePower: 85,
    statusApplication: { statusId: 'Shield', magnitude: 40, target: 'self' },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Carillon: the great bell, swung.
  greatToll: {
    id: 'greatToll',
    name: 'Great Toll',
    type: 'Light',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    manaCost: 70,
    priority: 0,
    target: 'bothEnemies',
  },
  // Argent: the antlers lit.
  antlerCrown: {
    id: 'antlerCrown',
    name: 'Antler Crown',
    type: 'Light',
    category: 'magical',
    kind: 'heal',
    healPower: 45,
    statusApplication: { statusId: 'Renew', target: 'bothAllies' },
    manaCost: 55,
    priority: 0,
    target: 'bothAllies',
  },
  // Ashwing: the dive out of its own fire.
  risingPyre: {
    id: 'risingPyre',
    name: 'Rising Pyre',
    type: 'Fire',
    category: 'magical',
    kind: 'damage',
    basePower: 70,
    statusApplication: { statusId: 'Renew', target: 'self' },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Kappa: drags them under and drinks what the river gives back.
  pullUnder: {
    id: 'pullUnder',
    name: 'Pull Under',
    type: 'Water',
    category: 'physical',
    kind: 'damage',
    basePower: 75,
    drainPercent: 0.5,
    manaCost: 50,
    priority: 0,
    target: 'singleEnemy',
  },
  // Tusk: the whole herd's weight, through both of them.
  mammothCharge: {
    id: 'mammothCharge',
    name: 'Mammoth Charge',
    type: 'Water',
    category: 'physical',
    kind: 'damage',
    basePower: 90,
    manaCost: 75,
    priority: 0,
    target: 'bothEnemies',
  },
  // Motley: both faces of the mask at once.
  tragicomedy: {
    id: 'tragicomedy',
    name: 'Tragicomedy',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 55,
    statDeltas: [
      { stat: 'attack', stages: -1 },
      { stat: 'intelligence', stages: -1 },
    ],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Scrawl: every rune at once.
  runeVolley: {
    id: 'runeVolley',
    name: 'Rune Volley',
    type: 'Arcane',
    category: 'magical',
    kind: 'damage',
    basePower: 30,
    hitCount: 3,
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Ronin: the draw.
  drawCut: {
    id: 'drawCut',
    name: 'Draw Cut',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 75,
    manaCost: 55,
    tags: ['slice'],
    priority: 2,
    target: 'singleEnemy',
  },
  // Kong: both fists into the ground.
  groundPound: {
    id: 'groundPound',
    name: 'Ground Pound',
    type: 'Basic',
    category: 'physical',
    kind: 'damage',
    basePower: 65,
    statDeltas: [{ stat: 'attack', stages: -1 }],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Morel: the whole cap opens.
  sporestorm: {
    id: 'sporestorm',
    name: 'Sporestorm',
    type: 'Nature',
    category: 'magical',
    kind: 'damage',
    basePower: 55,
    statusApplication: { statusId: 'Poison', target: 'moveTarget' },
    statDeltas: [{ stat: 'speed', stages: -1 }],
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
  },
  // Scree: curled, and coming.
  rollout: {
    id: 'rollout',
    name: 'Rollout',
    type: 'Nature',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    offStatOverride: 'defense',
    statDeltas: [{ stat: 'defense', stages: 1 }],
    statDeltaTarget: 'self',
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Aurum: the noon sun, landing on one of them.
  solarPounce: {
    id: 'solarPounce',
    name: 'Solar Pounce',
    type: 'Light',
    category: 'physical',
    kind: 'damage',
    basePower: 85,
    statusApplication: { statusId: 'Daze', target: 'moveTarget' },
    manaCost: 55,
    chargesPerFight: 2,
    priority: 0,
    target: 'singleEnemy',
  },
  // Jinx: whatever it crosses, something goes wrong.
  crossedPath: {
    id: 'crossedPath',
    name: 'Crossed Path',
    type: 'Shadow',
    category: 'physical',
    kind: 'damage',
    basePower: 70,
    randomStatusApplication: [
      { statusId: 'Bleed', target: 'moveTarget' },
      { statusId: 'Poison', target: 'moveTarget' },
      { statusId: 'Daze', target: 'moveTarget' },
      { statusId: 'Haunt', target: 'moveTarget' },
    ],
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Kitsu: every tail at once.
  tailfireVolley: {
    id: 'tailfireVolley',
    name: 'Tailfire Volley',
    type: 'Fire',
    category: 'magical',
    kind: 'damage',
    basePower: 35,
    hitCount: 2,
    manaCost: 65,
    priority: 0,
    target: 'bothEnemies',
  },
  // Tinder: the last trick of the act, and the biggest breath.
  grandFinale: {
    id: 'grandFinale',
    name: 'Grand Finale',
    type: 'Fire',
    category: 'magical',
    kind: 'damage',
    basePower: 55,
    statusApplication: { statusId: 'Burn', target: 'moveTarget' },
    manaCost: 60,
    priority: 0,
    target: 'bothEnemies',
    switchesUserOut: true,
  },
  // Kiln: the firing, swung with the wall it is.
  firing: {
    id: 'firing',
    name: 'Firing',
    type: 'Fire',
    category: 'physical',
    kind: 'damage',
    basePower: 70,
    offStatOverride: 'defense',
    statusApplication: { statusId: 'Burn', target: 'moveTarget' },
    manaCost: 40,
    priority: 0,
    target: 'singleEnemy',
  },
  // Kettle: tea for two.
  highTea: {
    id: 'highTea',
    name: 'High Tea',
    type: 'Fire',
    category: 'magical',
    kind: 'heal',
    healPower: 55,
    statusApplication: { statusId: 'Renew', target: 'moveTarget' },
    manaCost: 60,
    priority: 0,
    target: 'bothAllies',
  },
  // Flicker: in and through before anyone has moved.
  wildfirePounce: {
    id: 'wildfirePounce',
    name: 'Wildfire Pounce',
    type: 'Fire',
    category: 'physical',
    kind: 'damage',
    basePower: 75,
    statusApplication: { statusId: 'Burn', target: 'moveTarget' },
    manaCost: 45,
    priority: 1,
    target: 'singleEnemy',
  },
  // Selkie: the pelt, thrown over someone else.
  sealskinCloak: {
    id: 'sealskinCloak',
    name: 'Sealskin Cloak',
    type: 'Water',
    category: 'magical',
    kind: 'heal',
    healPower: 70,
    statusApplication: { statusId: 'Renew', target: 'moveTarget' },
    manaCost: 50,
    priority: 0,
    target: 'singleAlly',
  },
  // Hush: down out of the dark without a sound.
  silentDescent: {
    id: 'silentDescent',
    name: 'Silent Descent',
    type: 'Water',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    statusApplication: { statusId: 'Freeze', chance: 0.5, target: 'moveTarget' },
    manaCost: 55,
    priority: 1,
    target: 'singleEnemy',
  },
  // Lotus: every petal at once.
  petalfall: {
    id: 'petalfall',
    name: 'Petalfall',
    type: 'Nature',
    category: 'magical',
    kind: 'damage',
    basePower: 90,
    statusApplication: { statusId: 'Renew', target: 'self' },
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Sprig: the bud on its tail bursts across their side, fuller while it grows.
  tailbloom: {
    id: 'tailbloom',
    name: 'Tailbloom',
    type: 'Nature',
    category: 'magical',
    kind: 'damage',
    basePower: 60,
    conditionalPower: { requiresUserStatus: 'Renew', multiplier: 1.5 },
    manaCost: 50,
    priority: 0,
    target: 'bothEnemies',
  },
  // Nimbus: the lightning falls on their side and the rain on its own.
  cloudburst: {
    id: 'cloudburst',
    name: 'Cloudburst',
    type: 'Arcane',
    category: 'magical',
    kind: 'damage',
    basePower: 55,
    statusApplication: [
      { statusId: 'Rune', target: 'moveTarget' },
      { statusId: 'Renew', target: 'bothAllies' },
    ],
    manaCost: 65,
    priority: 0,
    target: 'bothEnemies',
  },
  // Kite: flies the kite up into the storm and lets the string go.
  stormkite: {
    id: 'stormkite',
    name: 'Stormkite',
    type: 'Arcane',
    category: 'magical',
    kind: 'buff',
    statDeltas: [{ stat: 'speed', stages: -1 }],
    statusApplication: { statusId: 'Rune', target: 'moveTarget' },
    manaCost: 45,
    priority: 0,
    target: 'bothEnemies',
  },
  // Raiju: the strike, the mark, and the hand-off.
  relayStrike: {
    id: 'relayStrike',
    name: 'Relay Strike',
    type: 'Arcane',
    category: 'physical',
    kind: 'damage',
    basePower: 65,
    statusApplication: { statusId: 'Rune', target: 'moveTarget' },
    switchesUserOut: true,
    manaCost: 50,
    priority: 0,
    target: 'singleEnemy',
  },
  // Dune: up through the sand under one foe.
  sandbreach: {
    id: 'sandbreach',
    name: 'Sandbreach',
    type: 'Nature',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    manaCost: 60,
    priority: 1,
    target: 'singleEnemy',
  },
  // Cairn: the stone laid on the pile, and the pile standing over both of them.
  raiseTheCairn: {
    id: 'raiseTheCairn',
    name: 'Raise the Cairn',
    type: 'Nature',
    category: 'magical',
    kind: 'damage',
    basePower: 70,
    statusApplication: { statusId: 'Shield', magnitude: 40, target: 'bothAllies' },
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Murk: the whole bog, on top of one of them.
  bogslam: {
    id: 'bogslam',
    name: 'Bogslam',
    type: 'Shadow',
    category: 'physical',
    kind: 'damage',
    basePower: 90,
    statDeltas: [
      { stat: 'attack', stages: -1 },
      { stat: 'speed', stages: -1 },
    ],
    manaCost: 60,
    priority: 0,
    target: 'singleEnemy',
  },
  // Rook: the witch looks at you, and the crow does too.
  evilEye: {
    id: 'evilEye',
    name: 'Evil Eye',
    type: 'Shadow',
    category: 'magical',
    kind: 'damage',
    basePower: 60,
    statDeltas: [
      { stat: 'attack', stages: -1 },
      { stat: 'intelligence', stages: -1 },
    ],
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Koan: the blow already answered, and the guard already up.
  foreseenBlow: {
    id: 'foreseenBlow',
    name: 'Foreseen Blow',
    type: 'Spirit',
    category: 'physical',
    kind: 'damage',
    basePower: 70,
    statusApplication: { statusId: 'Shield', magnitude: 30, target: 'self' },
    manaCost: 60,
    priority: 1,
    target: 'singleEnemy',
  },
  // Thane: the rune that breaks the guard it lands on.
  runebreaker: {
    id: 'runebreaker',
    name: 'Runebreaker',
    type: 'Arcane',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    statDeltas: [{ stat: 'defense', stages: -1 }],
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Trove: the lid springs.
  mimicsMaw: {
    id: 'mimicsMaw',
    name: "Mimic's Maw",
    type: 'Arcane',
    category: 'physical',
    kind: 'damage',
    basePower: 80,
    drainPercent: 0.3,
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Totem: every face on the pole wakes at once.
  ancestorsRise: {
    id: 'ancestorsRise',
    name: 'Ancestors Rise',
    type: 'Spirit',
    category: 'magical',
    kind: 'buff',
    statDeltas: [
      { stat: 'attack', stages: 1 },
      { stat: 'intelligence', stages: 1 },
    ],
    statusApplication: { statusId: 'Renew', target: 'moveTarget' },
    manaCost: 60,
    priority: 0,
    target: 'bothAllies',
  },
  // Tarry: the lantern opens, and the hour it keeps is slower than anyone else's.
  lanternHour: {
    id: 'lanternHour',
    name: 'Lantern Hour',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 60,
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
    fieldEffectApplication: 'stasisBubble',
  },
  // Sunup: up before anyone, and loud about it.
  cockcrow: {
    id: 'cockcrow',
    name: 'Cockcrow',
    type: 'Light',
    category: 'magical',
    kind: 'damage',
    basePower: 45,
    manaCost: 40,
    priority: 1,
    target: 'singleEnemy',
    fieldEffectApplication: 'sanctuary',
  },
  // Dozer: a weight set down, and everything stays as it is.
  coldPress: {
    id: 'coldPress',
    name: 'Cold Press',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 50,
    offStatOverride: 'defense',
    manaCost: 40,
    priority: 0,
    target: 'singleEnemy',
    fieldEffectApplication: 'coldIron',
  },
  // Potluck: the pot goes over, and there is Mana all over the floor.
  boilOver: {
    id: 'boilOver',
    name: 'Boil Over',
    type: 'Arcane',
    category: 'magical',
    kind: 'damage',
    basePower: 35,
    manaCost: 45,
    priority: 0,
    target: 'bothEnemies',
    fieldEffectApplication: 'surgingMagic',
  },
  // Taper: the wick is long, and so is the fire.
  longBurn: {
    id: 'longBurn',
    name: 'Long Burn',
    type: 'Fire',
    category: 'magical',
    kind: 'damage',
    basePower: 50,
    statusApplication: { statusId: 'Burn', target: 'moveTarget' },
    manaCost: 45,
    priority: 0,
    target: 'singleEnemy',
    fieldEffectApplication: 'scorchedLand',
  },
  // Mizzle: the cloud it brought, let go.
  rainCheck: {
    id: 'rainCheck',
    name: 'Rain Check',
    type: 'Water',
    category: 'magical',
    kind: 'damage',
    basePower: 45,
    statusApplication: { statusId: 'Freeze', target: 'moveTarget' },
    manaCost: 45,
    priority: 0,
    target: 'singleEnemy',
    fieldEffectApplication: 'downpour',
  },
  // Pilfer: both pockets at once, by the light of a red moon.
  moonlightRobbery: {
    id: 'moonlightRobbery',
    name: 'Moonlight Robbery',
    type: 'Shadow',
    category: 'physical',
    kind: 'damage',
    basePower: 30,
    statusApplication: { statusId: 'Bleed', target: 'moveTarget' },
    manaCost: 50,
    priority: 0,
    target: 'bothEnemies',
    fieldEffectApplication: 'bloodMoon',
  },
  // Bumble: everything in flower, and its share of it.
  honeyflow: {
    id: 'honeyflow',
    name: 'Honeyflow',
    type: 'Nature',
    category: 'physical',
    kind: 'damage',
    basePower: 50,
    drainPercent: 0.5,
    manaCost: 50,
    priority: 0,
    target: 'singleEnemy',
    fieldEffectApplication: 'verdantEarth',
  },
  // Keen: the keen for the dead, sung over the living.
  lastKeen: {
    id: 'lastKeen',
    name: 'Last Keen',
    type: 'Spirit',
    category: 'magical',
    kind: 'damage',
    basePower: 65,
    statDeltas: [
      { stat: 'attack', stages: -1 },
      { stat: 'intelligence', stages: -1 },
    ],
    manaCost: 65,
    priority: 0,
    target: 'bothEnemies',
  },
  // Ferra: every scrap of metal on the foe, pulled in at once.
  ferrousCrush: {
    id: 'ferrousCrush',
    name: 'Ferrous Crush',
    type: 'Steel',
    category: 'magical',
    kind: 'damage',
    basePower: 80,
    conditionalPower: { requiresTargetStatus: 'Shield', multiplier: 2 },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Abacus: the answer, already on the page.
  foregoneConclusion: {
    id: 'foregoneConclusion',
    name: 'Foregone Conclusion',
    type: 'Steel',
    category: 'magical',
    kind: 'damage',
    basePower: 75,
    conditionalPower: { requiresTargetStatReduction: true, multiplier: 1.5 },
    manaCost: 55,
    priority: 0,
    target: 'singleEnemy',
  },
  // Whirr: too many wingbeats to count.
  wingbeatBarrage: {
    id: 'wingbeatBarrage',
    name: 'Wingbeat Barrage',
    type: 'Steel',
    category: 'physical',
    kind: 'damage',
    basePower: 25,
    hitCount: 3,
    manaCost: 55,
    priority: 1,
    target: 'singleEnemy',
  },
  // Mellow: everybody climbs on.
  allAboard: {
    id: 'allAboard',
    name: 'All Aboard',
    type: 'Basic',
    category: 'physical',
    kind: 'buff',
    statusApplication: [
      { statusId: 'Shield', magnitude: 35, target: 'moveTarget' },
      { statusId: 'Renew', target: 'moveTarget' },
    ],
    manaCost: 55,
    chargesPerFight: 3,
    priority: 0,
    target: 'bothAllies',
  },
};

/**
 * A rewire's signature (2026-10-05, per user direction, docs/mastery.md §5c): the same move on the
 * other column, so a hero that traded Attack and Intelligence still swings its signature with its
 * strong hand. Derived, never authored — same name, power and riders, the category flipped.
 */
export function rewiredSignatureId(signatureId: string): string {
  return `${signatureId}Rewired`;
}

const rewiredSignatures: Record<string, MoveDefinition> = Object.fromEntries(
  Object.values(authoredSignatures).map((move) => [
    rewiredSignatureId(move.id),
    { ...move, id: rewiredSignatureId(move.id), category: move.category === 'physical' ? 'magical' : 'physical' },
  ])
);

/** Every signature and its rewired twin; the twins fold into data/moves.ts with the rest. */
export const signatureMoves: Record<string, MoveDefinition> = { ...authoredSignatures, ...rewiredSignatures };

/** The twin's original, for a surface that tags a signature. */
export const rewiredSignatureOrigin: Readonly<Record<string, string>> = Object.fromEntries(Object.keys(authoredSignatures).map((id) => [rewiredSignatureId(id), id]));
