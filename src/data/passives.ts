// Passive catalog, grouped by where a passive comes from. `passives` is the single lookup every
// screen and resolveRound import.

import type { PassiveDefinition } from '../engine/content';
import { pathPassives } from './evolutionPassives';
import { TYPES, WHEEL_ELEMENTS, type TitanpactType } from './typechart';
import { fieldEffects } from './fieldEffects';

// --- Evolution-granted, outside the per-hero tables ---
const fixturePassives: Record<string, PassiveDefinition> = {
  sanguine: {
    id: 'sanguine',
    name: 'Sanguine',
    description: 'When an enemy takes Bleed damage, this hero heals for twice that amount.',
    // Once a round (the round rule) however many foes bleed, so the one firing pays double.
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Bleed', kind: 'damage' } },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 2 } },
    },
  },
};

// --- Equipment-granted (equipment.ts grantsPassiveIds) ---
const equipmentPassives: Record<string, PassiveDefinition> = {
  bloodthirst: {
    id: 'bloodthirst',
    name: 'Bloodthirst',
    description: "When this hero's side deals damage to an enemy, heal this hero for 15% of that damage.",
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'enemy' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 0.15 } },
    },
  },
  wardensVigil: {
    id: 'wardensVigil',
    name: "Warden's Vigil",
    description: 'Heals 10% of the damage taken.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 0.1 } },
    },
  },
  vengefulEmblem: {
    id: 'vengefulEmblem',
    name: 'Vengeful Emblem',
    description: 'Gains ATK ▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },

  // --- 2026-09-06: six more, for the Epic+ effect floor (docs/progression.md "The effect
  // floor"). All six are ordinary data over the existing hooks — no engine change — and
  // passiveIcons.tsx derives their glyphs, so none needs a table entry to look like itself.

  sunder: {
    id: 'sunder',
    name: 'Sunder',
    // subjectRole 'source' + relativeTo 'self' = "this hero dealt it"; 'triggerTarget' is then
    // the defender, which is the only way a source-role passive reaches who it just hit.
    description: 'Target loses DEF ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'defense', stages: -1 },
    },
  },
  secondSkin: {
    id: 'secondSkin',
    name: 'Second Skin',
    // Vengeful Emblem's shape turned inward — that one pays an attacker for being hit, this
    // one pays a wall for holding. One statDelta per stat, sharing the amount.
    description: 'Gains DEF ▲ and WIS ▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: ['defense', 'wisdom'], stages: 1 },
    },
  },
  arcaneReservoir: {
    id: 'arcaneReservoir',
    name: 'Arcane Reservoir',
    // manaGrant is UNCAPPED (docs/mana.md "Overflow"), so this is the bench-cycling engine
    // paying out in the one currency that can exceed its pool. Every arrival, the opening
    // lead included — a pivot out and back re-seeds it.
    description: 'Gains 30 Mana, past its pool.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 30 } },
    },
  },
  rallyingStandard: {
    id: 'rallyingStandard',
    name: 'Rallying Standard',
    // 'ally' is the ACTIVE partner and never the owner, so this grants nothing while the
    // hero stands alone — the one entry passive that wants a full field.
    description: 'Partner gains ATK ▲ and INT ▲.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'ally', stat: ['attack', 'intelligence'], stages: 1 },
    },
  },
  purifyingWard: {
    id: 'purifyingWard',
    name: 'Purifying Ward',
    // `cleanse` with no count strips every non-positive status, same rules as a move's.
    // Pivoting out of a Burn and back in to shed it is the intended play.
    description: 'Sheds every negative status.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'cleanse', target: 'self' },
    },
  },
  quickening: {
    id: 'quickening',
    name: 'Quickening',
    description: 'Gains SPD ▲.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'speed', stages: 1 },
    },
  },

  // --- 2026-09-07: the six family Awakenings the item rework needed (docs/equipment.md §2).
  // All flat — the tier buys stats, the family buys the effect — so none of them needs the
  // per-item passive magnitude an earlier draft proposed, and grantsPassiveIds stays a plain
  // string array. Poison rather than Bleed in both DoT entries because Bleed is `shape:
  // 'boolean'` and carries no magnitude to author.

  impale: {
    id: 'impale',
    name: 'Impale',
    // The Spear's Awakening. Sunder's trigger with a DoT payload instead of a debuff, so the two
    // Attack families that both fire on landing a hit still read differently.
    description: 'Target is Poisoned.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Poison' },
    },
  },
  marksman: {
    id: 'marksman',
    name: 'Marksman',
    // The Bow's. Unconditional because PassiveDamageModifier is evaluated against { moveType }
    // alone — there is no damage-CATEGORY condition, so "bonus with physical moves" is unsayable.
    // 10% is half the typed passives' 20%, which is what buys the loss of the type restriction.
    description: '+10% damage.',
    damageModifier: { amount: 0.1 },
  },
  overchannel: {
    id: 'overchannel',
    name: 'Overchannel',
    // The Staff's. manaGrant is UNCAPPED (docs/mana.md "Overflow"), so a hero that keeps swinging
    // banks past its pool — the Int family's answer to mana being the primary balance lever.
    description: 'Gains 10 Mana, past its pool.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 10 } },
    },
  },
  barbs: {
    id: 'barbs',
    name: 'Barbs',
    // The Leathers'. A true counter-attack is not expressible — there is no `damage` effect, and a
    // target-role DamageDealt cannot reach its attacker (triggerTarget is the DEFENDER whatever the
    // condition read) — so this hits activeEnemies instead. Impale's 5, on both.
    description: 'Both foes are Poisoned.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Poison' },
    },
  },
  manaWard: {
    id: 'manaWard',
    name: 'Mana Ward',
    // The Robe's. Warden's Vigil's shape paid in mana instead of HP, which is why the Robe and the
    // Plate can share a trigger without sharing an identity.
    description: 'Gains Mana equal to 15% of it, past its pool.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 0.15 } },
    },
  },
  attunement: {
    id: 'attunement',
    name: 'Attunement',
    // The Ring's. Arcane Reservoir pointed at the partner instead of the owner — 'ally' is the
    // ACTIVE partner and never the owner, so this grants nothing while the hero stands alone.
    description: 'Partner gains 20 Mana, past its pool.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'manaGrant', target: 'ally', amount: { kind: 'flat', value: 20 } },
    },
  },
  // The two lockets are the potions as triggers: the same rescue, never a tap.
  rally: {
    id: 'rally',
    name: 'Rally',
    description: 'Once a fight, when this hero falls under 50% HP, it heals 20% HP.',
    reactive: {
      oncePerFight: true,
      hook: 'HpChanged',
      condition: { relativeTo: 'self', crossesHpBelow: 0.5 },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.2 } },
    },
  },
  moonrise: {
    id: 'moonrise',
    name: 'Moonrise',
    description: 'Under 25% Mana, it regains 40% Mana. {also} Here too — once a fight in all.',
    reactive: {
      oncePerFight: true,
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self', ownerManaBelow: 0.25 },
      effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'percentMaxMana', value: 0.4 }, capped: true },
    },
    alsoReactive: {
      oncePerFight: true,
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', ownerManaBelow: 0.25 },
      effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'percentMaxMana', value: 0.4 }, capped: true },
    },
  },
  // The item catalog's own cards (docs/seats-and-copies.md §10 phase 6): verbs no innate owns.
  oakenGuard: {
    id: 'oakenGuard',
    name: 'Oaken Guard',
    description: 'Gains Shield 15.',
    reactive: { hook: 'DamageDealt', condition: { relativeTo: 'self' }, effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 15 } },
  },
  trophy: {
    id: 'trophy',
    name: 'Trophy',
    description: 'Heals 20% HP.',
    reactive: { hook: 'DamageDealt', condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true }, effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.2 } } },
  },
  emberTouch: {
    id: 'emberTouch',
    name: 'Ember Touch',
    description: 'Sets the target Burning, once a foe.',
    reactive: { hook: 'DamageDealt', condition: { relativeTo: 'self', subjectRole: 'source' }, effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Burn', onlyIfAbsent: true }, oncePerTarget: true },
  },
  rimeNeedle: {
    id: 'rimeNeedle',
    name: 'Rime Needle',
    description: 'Target loses SPD ▼.',
    reactive: { hook: 'DamageDealt', condition: { relativeTo: 'self', subjectRole: 'source' }, effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'speed', stages: -1 } },
  },
  bedroll: {
    id: 'bedroll',
    name: 'Bedroll',
    description: 'Heals 20% HP.',
    reactive: { hook: 'Rested', condition: { relativeTo: 'self' }, effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.2 } } },
  },
  sentryHorn: {
    id: 'sentryHorn',
    name: 'Sentry Horn',
    description: 'Partner gains DEF ▲ and WIS ▲.',
    reactive: { hook: 'SwitchedIn', condition: { relativeTo: 'self' }, effect: { kind: 'statDelta', target: 'ally', stat: ['defense', 'wisdom'], stages: 1 } },
  },
  fieldDressing: {
    id: 'fieldDressing',
    name: 'Field Dressing',
    description: 'Heals 20% HP.',
    reactive: { hook: 'SwitchedOut', condition: { relativeTo: 'self' }, effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.2 } } },
  },
  mirrorShard: {
    id: 'mirrorShard',
    name: 'Mirror Shard',
    description: 'The attacker loses ATK ▼ and INT ▼.',
    reactive: { hook: 'DamageDealt', condition: { relativeTo: 'enemy', subjectRole: 'source', targetsOwner: true }, effect: { kind: 'statDelta', target: 'triggerSubject', stat: ['attack', 'intelligence'], stages: -1 } },
  },
  executioner: {
    id: 'executioner',
    name: 'Executioner',
    description: 'Gains ATK ▲, INT ▲ and SPD ▲.',
    reactive: { hook: 'DamageDealt', condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true }, effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'intelligence', 'speed'], stages: 1 } },
  },
  reaper: {
    id: 'reaper',
    name: 'Reaper',
    description: 'Refills its Mana and gains SPD ▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'restoreMana', target: 'self' },
      alsoEffect: { kind: 'statDelta', target: 'self', stat: 'speed', stages: 1 },
    },
  },
  phoenixFeather: {
    id: 'phoenixFeather',
    name: 'Phoenix Feather',
    description: 'Once a fight, when this hero falls under 25% HP, it heals 50% HP.',
    reactive: { oncePerFight: true, hook: 'HpChanged', condition: { relativeTo: 'self', crossesHpBelow: 0.25 }, effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.5 } } },
  },
  lastLight: {
    id: 'lastLight',
    name: 'Last Light',
    description: 'The first time this hero would be knocked out each fight, it stands at 1 HP instead.',
    enduresOnce: true,
  },
  breaker: {
    id: 'breaker',
    name: 'Breaker',
    description: "This hero's hits go straight to HP, past any Shield.",
    piercesShield: true,
  },
  anchored: {
    id: 'anchored',
    name: 'Anchored',
    description: "This hero's stats can't be lowered.",
    refusesStatDrops: true,
  },
  purified: {
    id: 'purified',
    name: 'Purified',
    description: "No foe can lay a negative status on this hero.",
    refusesAfflictions: true,
  },
  dragonscale: {
    id: 'dragonscale',
    name: 'Dragonscale',
    description: 'At full HP, this hero takes 25% less damage.',
    damageTakenModifier: { whileFullHp: true, amount: -0.25 },
  },
  outrun: {
    id: 'outrun',
    name: 'Outrun',
    description: 'While this hero is the fastest on the field, +20 ATK and +20 INT.',
    conditionalStatGrants: { requiresFastest: true, statGrants: { attack: 20, intelligence: 20 } },
  },
  butcher: {
    id: 'butcher',
    name: 'Butcher',
    description: 'Hits on a Bleeding foe deal 25% more.',
    damageModifier: { requiresTargetStatuses: ['Bleed'], amount: 0.25 },
  },
  kindler: {
    id: 'kindler',
    name: 'Kindler',
    description: 'Hits on a Burning foe deal 25% more.',
    damageModifier: { requiresTargetStatuses: ['Burn'], amount: 0.25 },
  },
  plagueMask: {
    id: 'plagueMask',
    name: 'Plague Mask',
    description: "While this hero stands, neither it nor its partner can be Poisoned or made to Bleed.",
    sideRefusesStatuses: ['Poison', 'Bleed'],
  },
  warDrum: {
    id: 'warDrum',
    name: 'Drumbeat',
    description: 'Both foes lose 4% of their max HP.',
    reactive: { hook: 'RoundEnded', condition: { relativeTo: 'self' }, effect: { kind: 'damage', target: 'activeEnemies', percentMaxHp: 0.04 } },
  },
  satchel: {
    id: 'satchel',
    name: 'Satchel',
    description: 'Partner heals 5% of its max HP.',
    reactive: { hook: 'RoundEnded', condition: { relativeTo: 'self' }, effect: { kind: 'heal', target: 'ally', amount: { kind: 'percentMaxHp', value: 0.05 } } },
  },
  everfull: {
    id: 'everfull',
    name: 'Everfull',
    description: 'Gains 10 Mana.',
    reactive: { hook: 'RoundEnded', condition: { relativeTo: 'self' }, effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 10 }, capped: true } },
  },
};

// --- Event-granted (events.ts grantPassive) ---
const eventPassives: Record<string, PassiveDefinition> = {
  imposingPresence: {
    id: 'imposingPresence',
    name: 'Imposing Presence',
    description: 'Both foes lose ATK ▼.',
    // SwitchedIn's subject is the INCOMING combatant, so relativeTo 'self' = this hero arriving.
    // Fires on every arrival, the opening lead included — unbounded within a fight by design.
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: 'attack', stages: -1 },
    },
  },
};

// --- Boon-granted, type-locked (the `passiveReward` node, src/run/boons.ts) ---
//
// One per type, +20% damage with that type's moves — the shape four of the deleted passive relics
// carried, restored 2026-09-07 now that a passive lands on ONE hero the player chooses rather
// than on all four at once. Generated from a name table rather than authored one by one: the
// effect is identical across the fourteen and only the type differs, so a hand-written block
// would be fourteen chances to typo a moveType. `passiveIcons.tsx` derives the glyph from
// `damageModifier.eventFieldEquals.moveType`, so each wears its own element with no table entry.
//
// **Ink deliberately has none**, the same call the Ink Force relic made: no hero is
// Ink-typed and no hero can reach an Ink move, so it would be a grant nobody can use.
export const TYPE_DAMAGE_BONUS = 0.2;

const TYPE_PASSIVE_NAMES: Partial<Record<TitanpactType, { id: string; name: string }>> = {
  Fire: { id: 'emberheart', name: 'Emberheart' },
  Water: { id: 'deepcurrent', name: 'Deepcurrent' },
  Nature: { id: 'greenwrath', name: 'Greenwrath' },
  Light: { id: 'radiantZeal', name: 'Radiant Zeal' },
  Shadow: { id: 'shadowfang', name: 'Shadowfang' },
  Arcane: { id: 'runebrand', name: 'Runebrand' },
  Spirit: { id: 'soulbrand', name: 'Soulbrand' },
  Steel: { id: 'forgebrand', name: 'Forgebrand' },
};

const typeDamagePassives: Record<string, PassiveDefinition> = Object.fromEntries(
  Object.entries(TYPE_PASSIVE_NAMES).map(([type, { id, name }]) => [
    id,
    {
      id,
      name,
      description: `+${Math.round(TYPE_DAMAGE_BONUS * 100)}% damage on ${type} moves.`,
      damageModifier: { eventFieldEquals: { moveType: type }, amount: TYPE_DAMAGE_BONUS },
    } satisfies PassiveDefinition,
  ])
);

/** Type -> the one Boon that rewards it, for the roster filter in `src/run/boons.ts`. */
export const typeDamagePassiveFor: Partial<Record<TitanpactType, string>> = Object.fromEntries(
  Object.entries(TYPE_PASSIVE_NAMES).map(([type, { id }]) => [type, id])
);

/** Every type that has one, in TYPES order — the order any surface listing them uses. */
export const TYPE_DAMAGE_PASSIVE_TYPES: readonly TitanpactType[] = TYPES.filter((type) => !!typeDamagePassiveFor[type]);

// --- Boon-granted, the field Heralds (docs/field-effects.md "Heralds") ---
//
// One per Field Effect: when this hero enters the battlefield, set it. The Drizzle shape — a field
// that is the consequence of a pick and costs no turn — on the SwitchedIn hook Imposing Presence
// uses, every arrival, so a pivot out and back re-sets a field that has lapsed (re-setting the
// active one is a no-op and never refreshes the clock). Offered on the type Boons' gate — a roster
// hero fields the field's flavour type — but the HOLDER need not: a Stasis Herald belongs on the
// slowest hero on the team, whatever its type.
const FIELD_HERALD_NAMES: Record<string, { id: string; name: string }> = {
  surgingMagic: { id: 'heraldOfSurge', name: 'Herald of Surge' },
  scorchedLand: { id: 'heraldOfCinders', name: 'Herald of Cinders' },
  stasisBubble: { id: 'heraldOfStillness', name: 'Herald of Stillness' },
  sanctuary: { id: 'heraldOfDawn', name: 'Herald of Dawn' },
  verdantEarth: { id: 'heraldOfBloom', name: 'Herald of Bloom' },
  bloodMoon: { id: 'heraldOfTheHunt', name: 'Herald of the Hunt' },
  downpour: { id: 'heraldOfRain', name: 'Herald of Rain' },
  coldIron: { id: 'heraldOfIron', name: 'Herald of Iron' },
};

const fieldHeraldPassives: Record<string, PassiveDefinition> = Object.fromEntries(
  Object.entries(FIELD_HERALD_NAMES).map(([fieldEffectId, { id, name }]) => [
    id,
    {
      id,
      name,
      description: `Set ${fieldEffects[fieldEffectId].name}.`,
      reactive: {
        hook: 'SwitchedIn',
        condition: { relativeTo: 'self' },
        effect: { kind: 'setFieldEffect', fieldEffectId },
      },
    } satisfies PassiveDefinition,
  ])
);

/** Field -> its Herald; `src/run/boons.ts` offers it while a roster hero fields the field's flavour type. */
export const fieldHeraldPassiveFor: Record<string, string> = Object.fromEntries(
  Object.entries(FIELD_HERALD_NAMES).map(([fieldEffectId, { id }]) => [fieldEffectId, id])
);

// --- Retired from Evolution paths (docs/evolution-classes.md), kept for a later granter ---
export const evolutionPassives: Record<string, PassiveDefinition> = {
  firestarter: {
    id: 'firestarter',
    name: 'Firestarter',
    description: 'The first time this hero afflicts Burn during combat, set Scorched Land.',
    // subjectRole 'source' + relativeTo 'self' = "this hero applied the Burn" (plain 'self' would
    // read "I was burned"; 'enemy' would fire off the partner's Burns). oncePerFight keeps the
    // field a 5-round window rather than refreshing on every Burn.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Burn' } },
      effect: { kind: 'setFieldEffect', fieldEffectId: 'scorchedLand' },
      oncePerFight: true,
    },
  },
  overspill: {
    id: 'overspill',
    name: 'Overspill',
    description: 'Gains 50 Mana, past its pool.',
    // Mana overflow is a locked pillar (docs/mana.md) that only MOVES could reach until now.
    // It matters most here: Singularity costs 150 and Glyph's pool is 85, so its best move is
    // unreachable without overflow. Uncapped, survives switching, so the play is to pivot to the
    // bench, regen, come back 50 up — the bench-cycling engine pointed at one enormous cast.
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 50 } },
    },
  },
  communion: {
    id: 'communion',
    name: 'Communion',
    description: 'Partner is healed for the same amount.',
    // Target-role Healed: "I was healed". Revenant's Drain and Soul Rend are drainPercent riders,
    // which DO emit Healed, so every drain now sustains the pair. A passive heal runs applyHpDelta
    // and emits HpChanged rather than Healed, so this cannot bounce between the two of them.
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'ally', amount: { kind: 'matchTriggerAmount' } },
    },
  },
  tempering: {
    id: 'tempering',
    name: 'Tempering',
    description: 'Gains DEF ▲.',
    // Target-role DamageDealt: "I was hit". Steel worked by blows, a step a round to its cap (docs/stat-stages.md §6.3).
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'defense', stages: 1 },
    },
  },
  combustion: {
    id: 'combustion',
    name: 'Combustion',
    description: 'When this hero is Burned, it gains ATK ▲.',
    // Target-role StatusApplied: an enemy burning this hero is a mistake.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Burn' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  afterglow: {
    id: 'afterglow',
    name: 'Afterglow',
    description: 'When this hero heals an ally, that ally gains ATK ▲ and INT ▲.',
    // Source-role on the Healed hook: "I did the healing", landing on triggerTarget, the ally
    // who received it. BOTH offensive stats on purpose — Solace does not get to choose her
    // partner, so the buff has to be worth the same to a Crag as to a Glyph. It also means a
    // heal is never a wasted turn: at full HP the healing is nothing and the buff is everything.
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: ['attack', 'intelligence'], stages: 1 },
    },
  },
  // The mixed attacker's verb (Tempest's Forked, Reverie's Embodied, Nightshade's Blackout): a kit that swings both hands starts both raised.
  eitherHand: {
    id: 'eitherHand',
    name: 'Either Hand',
    description: 'If it holds both a physical and a magical attack, gains ATK ▲ and INT ▲.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self', requiresMixedKit: true },
      oncePerFight: true,
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'intelligence'], stages: 1 },
    },
  },
  restorativeToxin: {
    id: 'restorativeToxin',
    name: 'Restorative Toxin',
    description: 'When this hero applies Poison, it gains Renew.',
    // Firestarter's source-role shape. One heal an application (docs/status-ladders-and-fields.md §2): Poison
    // stacks, so every re-application pays again.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Poison' } },
      effect: {
        kind: 'applyStatus',
        target: 'self',
        statusId: 'Renew',
        magnitude: 1,
      },
    },
  },
  naturesPurification: {
    id: 'naturesPurification',
    name: "Nature's Purification",
    description: 'Partner is Cleansed.',
    // Imposing Presence's arrival shape aimed sideways. Cleanse spares `positive` statuses, so it
    // never strips the partner's own Renew. Alone on the field it resolves to nobody and is silent.
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'cleanse', target: 'ally' },
    },
  },
  bloodthirsty: {
    id: 'bloodthirsty',
    name: 'Bloodthirsty',
    description: 'This hero has +20 Attack and +20 Speed while an enemy on the field is Bleeding.',
    // A live conditional grant, not a reactive statDelta: it switches off when the Bleeder
    // switches out, faints, is cleansed or expires. Reads ACTIVE enemies only.
    conditionalStatGrants: {
      requiresEnemyStatus: 'Bleed',
      statGrants: { attack: 20, speed: 20 },
    },
  },
  // --- The recruit-only slate (2026-09-05) ---
  cinderguard: {
    id: 'cinderguard',
    name: 'Cinderguard',
    description: 'A random enemy is set Burning, unless it already is.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'randomEnemy', statusId: 'Burn', onlyIfAbsent: true },
    },
  },
  ashfeast: {
    id: 'ashfeast',
    name: 'Ashfeast',
    description: 'When an enemy takes Burn damage, this hero heals for the same amount.',
    // Sanguine's exact shape moved off Bleed onto Burn — and Burn is a magnitude status Brimstone
    // stacks itself, so unlike Sanguine this one does not need a partner to arm it.
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Burn', kind: 'damage' } },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount' } },
    },
  },
  killingFrost: {
    id: 'killingFrost',
    name: 'Killing Frost',
    description: 'When this hero Freezes an enemy, it gains INT ▲.',
    // Feedback Loop's shape on Freeze. Freeze is stacking 'none', so re-freezing an already
    // frozen foe emits nothing and pays nothing; the ramp costs fresh targets, and Permafrost
    // and Avalanche reaching both foes at once is the two-for-one that makes it worth a path.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Freeze' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  coldForge: {
    id: 'coldForge',
    name: 'Cold Forge',
    description: "When this hero's Defense rises, it gains ATK ▲.",
    // Pack Ice's trigger with an inward payout: eventFieldPositive is what makes this "rises"
    // and not "changes". Floe's own Frost Armor and a partner's Bastion or Frost Wall all arm it,
    // which is the whole build — the wall it puts up is the weapon it swings.
    reactive: {
      hook: 'StatChanged',
      condition: { relativeTo: 'self', eventFieldEquals: { stat: 'defense' }, eventFieldPositive: 'delta' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  plunder: {
    id: 'plunder',
    name: 'Plunder',
    description: 'Gains 10 Mana.',
    // Overspill's uncapped grant metered out a hit at a time instead of an arrival at a time
    // (docs/mana.md "Overflow"). Scallywag's late column is expensive and its Attack is not, so
    // the aggression funds itself — and the overflow is what reaches Overwrite without a Rest.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 10 } },
    },
  },
  thornrot: {
    id: 'thornrot',
    name: 'Thornrot',
    description: 'When this hero applies Poison, it gains ATK ▲ and SPD ▲.',
    // Restorative Toxin's trigger paying a stat line instead of a HoT — Sylva turns Poison into
    // sustain, Mordrax turns it into pressure. Poison stacks, so every re-application pays again.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Poison' } },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'speed'], stages: 1 },
    },
  },
  heartwood: {
    id: 'heartwood',
    name: 'Heartwood',
    description: "When this hero's Renew heals it, it gains ATK ▲ and DEF ▲.",
    // Read off the TICK, not the Healed hook: a HoT tick emits StatusTicked (kind 'heal'), never
    // Healed, so Communion's shape would never fire here. Renew heals on landing and twice more, and each
    // heal banks the stats, which is what turns Hollowbark's own Second Wind into a three-round ramp.
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Renew', kind: 'heal' } },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'defense'], stages: 1 },
    },
  },
  shieldbearer: {
    id: 'shieldbearer',
    name: 'Shieldbearer',
    description: 'Partner gains DEF ▲▲ and WIS ▲▲.',
    // Nature's Purification's arrival shape paying a stat line sideways. BOTH defensive stats
    // because Aegis does not pick its partner: the grant has to be worth the same to a Crag as
    // to a Glyph. Alone on the field it resolves to nobody and is silent.
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'ally', stat: ['defense', 'wisdom'], stages: 2 },
    },
  },
  puppetStrings: {
    id: 'puppetStrings',
    name: 'Puppet Strings',
    description: "When an enemy's Intelligence drops, this hero gains INT ▲.",
    // Entanglement's trigger on the other magical stat, paying the owner rather than marking the
    // foe. Trance's slate is an Intelligence shredder (Lull, Disorient, Break Will), and Disorient
    // reaching both foes is two firings. ATTRIBUTION: StatChanged carries no source, so a Mind
    // PARTNER's debuff arms it too — the same deliberate looseness Entanglement has.
    reactive: {
      hook: 'StatChanged',
      condition: { relativeTo: 'enemy', eventFieldEquals: { stat: 'intelligence' }, eventFieldNegative: 'delta' },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  grief: {
    id: 'grief',
    name: 'Grief',
    description: 'Gains Renew.',
    // Once a fight (docs/timed-statuses.md §6): every hit would otherwise reset it, a standing 10% a round.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Renew' },
      oncePerFight: true,
    },
  },
  sentry: {
    id: 'sentry',
    name: 'Sentry',
    description: 'Becomes Provoked — single-target enemy moves aimed at either ally are redirected onto it this round.',
    // The doubles anchor made passive: the Stone move Provoke, on arrival, without Warden having
    // to be Stone or spend the turn. Duration 1 ticking at END of round means exactly the round
    // it arrived in, so the redirect is a pivot's payload and not a standing tax.
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Provoke', duration: 1 },
    },
  },
  cavalryCharge: {
    id: 'cavalryCharge',
    name: 'Cavalry Charge',
    description: 'Gains ATK ▲▲.',
    // The charge, literally: the arrival IS the payload, so the bench-cycling engine becomes
    // Gallant's damage curve. Unbounded within a fight, and priced in the turn each pivot costs.
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 2 },
    },
  },
  runawayPressure: {
    id: 'runawayPressure',
    name: 'Runaway Pressure',
    description: 'Gains ATK ▲.',
    // Squall Line's shape at double the figure on one axis, because Bellows at 5 Speed acts last
    // in nearly every exchange — the ramp is what it is paid for never getting to go first.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  widowsKiss: {
    id: 'widowsKiss',
    name: "Widow's Kiss",
    description: 'When this hero applies Bleed, that target is also Poisoned.',
    // Source-role StatusApplied landing on triggerTarget — the hero that RECEIVED the Bleed,
    // which is the only way a source-role passive reaches it. Widow's two damage-over-time
    // columns collapse into one: every Bleed is also a Poison, and Toxic Fangs is both twice.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Bleed' } },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Poison' },
    },
  },
  snare: {
    id: 'snare',
    name: 'Snare',
    description: 'Both foes lose SPD ▼▼.',
    // Imposing Presence pointed at Speed instead of Attack. On the joint-fastest hero in the
    // roster this is not a defensive read — it buys the turn order outright, and holds it
    // through the pivot back in.
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: 'speed', stages: -2 },
    },
  },
  constrict: {
    id: 'constrict',
    name: 'Constrict',
    description: 'Target loses WIS ▼.',
    // Coil's slate is magical end to end, so every cast loosens the next; Coil never raises its own
    // Intelligence, so this is one axis of the ratio, not Scrawl's two.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { category: 'magical' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'wisdom', stages: -1 },
    },
  },
  // --- The third-of-each-type six (2026-09-17) ---
  aftershock: {
    id: 'aftershock',
    name: 'Aftershock',
    description: 'Target loses DEF ▼.',
    // Constrict's shape aimed at Defense: the mixed line's two halves feed each other, since
    // Stone's magical column is all spread — one Rockfall softens both foes for the staff.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { category: 'magical' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'defense', stages: -1 },
    },
  },
  rampant: {
    id: 'rampant',
    name: 'Rampant',
    description: 'Gains ATK ▲.',
    // Tempering's trigger paying the offensive stat, on the body least interested in defending.
    // Every hit it eats is a bigger bite back; the Pact Clock is what brackets it.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  omen: {
    id: 'omen',
    name: 'Omen',
    description: 'When this hero Haunts a foe, both active enemies are Haunted.',
    // One curse binds two, but the curse costs a turn (2026-10-04): an entry Haunt on both foes put
    // Nightmare's clock on the field for nothing. Haunt is stacking 'none', so the partner's Haunt
    // re-fires this onto two already-Haunted foes, which emits nothing — no loop.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Haunt' } },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Haunt' },
    },
  },
  sunblind: {
    id: 'sunblind',
    name: 'Sunblind',
    description: 'When this hero Dazes a foe, that foe loses WIS ▼.',
    // Widow's Kiss on the Daze rider: a flash that lands before the foe acts costs them the
    // turn, and now the follow-up burns through them too. Only pays on a hero fast enough to
    // land the Daze first, which is the whole line.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Daze' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'wisdom', stages: -1 },
    },
  },
  thickHide: {
    id: 'thickHide',
    name: 'Thick Hide',
    description: 'Gains Shield 20.',
    // Grief's trigger paying a Shield pool instead of a HoT: flat, since a passive has no move to
    // scale off, additive up to max HP, and taken only by the next hit — on a hero whose kit
    // draws the hits (Provoke), each one it eats is the next one it half-eats.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 20 },
    },
  },
  chargedAir: {
    id: 'chargedAir',
    name: 'Charged Air',
    description: 'This hero has +20 Intelligence and +20 Speed while an enemy on the field is Runed.',
    // Bloodthirsty's shape on Rune: Argus plants the mark (Rune Dart, Rune Scatter, Binding Bolt,
    // Runebolt, Piercing Gaze) and is a bigger, faster caster for as long as it holds. A live grant,
    // so it switches off when the marked foe is detonated, switches out or faints.
    conditionalStatGrants: {
      requiresEnemyStatus: 'Rune',
      statGrants: { intelligence: 20, speed: 20 },
    },
  },
  // --- The Free Company (docs/constellation.md §11 phase 6) ---
  bloodmeal: {
    id: 'bloodmeal',
    name: 'Bloodmeal',
    description: 'When this hero applies Bleed, it gains Renew.',
    // Restorative Toxin's trigger on Bleed, flat since Bleed carries no magnitude: the bat feeds
    // on what it opens, and a 170-HP body that keeps cutting keeps standing.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Bleed' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Renew' },
    },
  },
  // --- From the Tall Grass ---
  hoard: {
    id: 'hoard',
    name: 'Hoard',
    description: 'Heals for the Mana it recovered.',
    // A flat heal off the Rest's own number, outside the heal formula: a Rest that recovers nothing heals nothing.
    reactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', field: 'manaRestored' } },
    },
  },
  deepgrip: {
    id: 'deepgrip',
    name: 'Deepgrip',
    description: 'Every move its target holds costs 5 more Mana for the rest of the fight, up to 20.',
    // Holds on where a hold cannot matter — the enemy never switches — so the grip is priced in the
    // lever every move already answers to. Capped so a long fight tightens it without a lockout.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Water' } },
      effect: { kind: 'manaSurcharge', target: 'triggerTarget', amount: 5, max: 20 },
    },
  },
  lure: {
    id: 'lure',
    name: 'Lure',
    description: 'Gains Ambush 20.',
    // The orchid mantis: struck because it looks like a flower, and the next cut is the answer.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 20 },
    },
  },
  magmaHide: {
    id: 'magmaHide',
    name: 'Magma Hide',
    description: 'Gains Fire Force 10. Up to 3 times a fight.',
    reactive: {
      maxFiresPerFight: 3,
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'FireForce', magnitude: 10 },
    },
  },
};

// --- Innate (HeroDefinition.passiveIds, docs/innate-passives.md) ---
//
// One a hero, held from birth, live from the first fight on either side of the field. A verb
// never a number: a card here is a reaction, an entry grant or a rider, never `statGrants`
// alone (test/roster pins it). In no pool — an innate that is ALSO an equipment card (Impale on
// Mordrax, Sunder on Gallant) reaches the Boon pool as the equipment card it is, and stacks.
// The band is deliberately narrow: an entry grant, a 5-point reaction, a rider on a typed hit,
// a trickle. Sibling pairs across a type (Fault Line / Aftershock, Live Wire / Static Field) and
// innate → Evolution chains (Impale → Thornrot) are what the seats are for.
/** Broadside's magazine: cannonballs Scallywag can hold; and what one deals, as a share of each enemy's max HP. */
export const BROADSIDE_MAGAZINE = 4;
export const BROADSIDE_SHOT = 0.05;
/** Broadside+'s magazine — Broadside mastered (docs/mastery.md §5b). */
export const BROADSIDE_MAGAZINE_MASTERED = 6;

const innatePassives: Record<string, PassiveDefinition> = {
  // Gallant's own Sunder at half (2026-09-29, per user direction): the enemy never switches, so the
  // shred sat on a target all fight and lifted the whole team. Swords and the Boon keep Sunder at 10.
  breach: {
    id: 'breach',
    name: 'Breach',
    description: 'Target loses DEF ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'defense', stages: -1 },
    },
  },
  // Re-authored 2026-09-29 (per user direction, sim pass 14).
  // Carillon's bell (2026-10-12, per user direction).
  bellTolls: {
    id: 'bellTolls',
    name: 'The Bell Tolls',
    description: "Set Sanctuary and fully restore this hero's Mana.",
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', everyNRounds: 3 },
      effect: { kind: 'restoreMana', target: 'self' },
      alsoEffect: { kind: 'setFieldEffect', fieldEffectId: 'sanctuary' },
    },
  },
  dawnlight: {
    id: 'dawnlight',
    name: 'Dawnlight',
    description: 'Gains Grace 10. Up to 3 times a fight.',
    reactive: {
      maxFiresPerFight: 3,
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Grace', magnitude: 10 },
    },
  },
  surgingIntellect: {
    id: 'surgingIntellect',
    name: 'Surging Intellect',
    description: 'When this hero gains Mana from a move, a passive or a Rest, it gains INT ▲.',
    // A grant or a Rest — never regen — a step a round (2026-10-12, per user direction).
    reactive: {
      hook: 'ManaGranted',
      condition: { relativeTo: 'self', eventFieldPositive: 'manaGained' },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
    alsoReactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self', eventFieldPositive: 'manaGained' },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  manaChime: {
    id: 'manaChime',
    name: 'Mana Chime',
    description: "While this hero is on the field, its partner has +10 MP Regen.",
    partnerStatGrants: { mpRegen: 10 },
  },
  frostbite: {
    id: 'frostbite',
    name: 'Frostbite',
    description: 'When an enemy is Frozen, it loses 10% of its max HP.',
    // On the freeze, by anyone's hand, while Flurry stands on the field. Freeze cannot be laid on a
    // Frozen foe, so each bite costs a fresh freeze.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Freeze' } },
      effect: { kind: 'damage', target: 'triggerSubject', percentMaxHp: 0.1 },
    },
  },
  // Kite: the speed race is the whole game, and the whole side is paid for winning it.
  outpace: {
    id: 'outpace',
    name: 'Outpace',
    description: 'If both active allies move before both active enemies, both gain ATK ▲ and INT ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', sideOutspeeds: true },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'intelligence'], stages: 1 },
      alsoEffect: { kind: 'statDelta', target: 'ally', stat: ['attack', 'intelligence'], stages: 1 },
    },
  },
  upkeep: {
    id: 'upkeep',
    name: 'Upkeep',
    description: "Partner recovers a little HP (12 healing power, scaled by this hero's Wisdom).",
    // Leftovers for the partner: ~6-8% of a partner's max HP a round across the run, on the heal formula's Wisdom term.
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'ally', amount: { kind: 'flat', value: 12 }, scaledBy: 'wisdom' },
    },
  },
  sporefall: {
    id: 'sporefall',
    name: 'Sporefall',
    description: 'Both foes are Poisoned.',
    // Poison's timer does not reset on reapply, so a standing Morel loads a 15% burst every three rounds on both.
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Poison' },
    },
  },
  // Argus: a frail body kept alive by the mark it is watching on the far side.
  stormveil: {
    id: 'stormveil',
    name: 'Watchful',
    description: 'If an enemy is Runed, this hero gains Shield 20.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', anyEnemyHasStatus: 'Rune' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 20 },
    },
  },
  // The starters' one shared rule, each in its element (docs/campaign.md §13).
  lastEmber: {
    id: 'lastEmber',
    name: 'Last Ember',
    description: 'Once a fight, when this hero falls under 50% HP, it gains Fire Force 20.',
    reactive: {
      oncePerFight: true,
      hook: 'HpChanged',
      condition: { relativeTo: 'self', crossesHpBelow: 0.5 },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'FireForce', magnitude: 20 },
    },
  },
  lastWave: {
    id: 'lastWave',
    name: 'Last Wave',
    description: 'Once a fight, when this hero falls under 50% HP, it gains Water Force 20.',
    reactive: {
      oncePerFight: true,
      hook: 'HpChanged',
      condition: { relativeTo: 'self', crossesHpBelow: 0.5 },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'WaterForce', magnitude: 20 },
    },
  },
  lastBloom: {
    id: 'lastBloom',
    name: 'Last Bloom',
    description: 'Once a fight, when this hero falls under 50% HP, it gains Nature Force 20.',
    reactive: {
      oncePerFight: true,
      hook: 'HpChanged',
      condition: { relativeTo: 'self', crossesHpBelow: 0.5 },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'NatureForce', magnitude: 20 },
    },
  },
  lastEmberPlus: {
    id: 'lastEmberPlus',
    name: 'Last Ember+',
    description: 'Once a fight, when this hero falls under 50% HP, it gains Fire Force 40.',
    reactive: {
      oncePerFight: true,
      hook: 'HpChanged',
      condition: { relativeTo: 'self', crossesHpBelow: 0.5 },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'FireForce', magnitude: 40 },
    },
  },
  lastWavePlus: {
    id: 'lastWavePlus',
    name: 'Last Wave+',
    description: 'Once a fight, when this hero falls under 50% HP, it gains Water Force 40.',
    reactive: {
      oncePerFight: true,
      hook: 'HpChanged',
      condition: { relativeTo: 'self', crossesHpBelow: 0.5 },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'WaterForce', magnitude: 40 },
    },
  },
  lastBloomPlus: {
    id: 'lastBloomPlus',
    name: 'Last Bloom+',
    description: 'Once a fight, when this hero falls under 50% HP, it gains Nature Force 40.',
    reactive: {
      oncePerFight: true,
      hook: 'HpChanged',
      condition: { relativeTo: 'self', crossesHpBelow: 0.5 },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'NatureForce', magnitude: 40 },
    },
  },
  stoke: {
    id: 'stoke',
    name: 'Stoke',
    description: 'When an enemy takes Burn damage, this hero gains INT ▲.',
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Burn', kind: 'damage' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  slumber: {
    id: 'slumber',
    name: 'Slumber',
    description: 'Gains Ambush 45.',
    // Drake's pool runs dry every few turns, so the Rest the rules force is the breath it draws.
    reactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 45 },
    },
  },
  // Tixwick's: a Slice is any move tagged 'slice' (the blade family across types), so the innate
  // reads the family, never the element.
  twinScythes: {
    id: 'twinScythes',
    name: 'Twin Scythes',
    description: 'A Slice leaves its target Poisoned.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', moveTag: 'slice' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Poison' },
    },
  },
  sulphur: {
    id: 'sulphur',
    name: 'Sulphur',
    description: 'A random enemy is set Burning.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'randomEnemy', statusId: 'Burn' },
    },
  },
  ink: {
    id: 'ink',
    name: 'Ink',
    description: 'Both foes lose ATK ▼ and INT ▼.',
    reactive: {
      hook: 'SwitchedOut',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: ['attack', 'intelligence'], stages: -1 },
    },
  },
  carapace: {
    id: 'carapace',
    name: 'Carapace',
    description: 'Gains Shield 30.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 30 },
    },
  },
  coldSnap: {
    id: 'coldSnap',
    name: 'Bitter Cold',
    description: 'Against a Frozen foe, it gains ATK ▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventTargetHasStatus: 'Freeze' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  absoluteZero: {
    id: 'absoluteZero',
    name: 'Pack Ice',
    description: "When this hero's Defense rises, a random enemy is Frozen.",
    reactive: {
      hook: 'StatChanged',
      condition: { relativeTo: 'self', eventFieldEquals: { stat: 'defense' }, eventFieldPositive: 'delta' },
      effect: { kind: 'applyStatus', target: 'randomEnemy', statusId: 'Freeze' },
    },
  },
  retrieve: {
    id: 'retrieve',
    name: 'Retrieve',
    description: 'If an Arrow did it, that Arrow gets its Charge back.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true, moveTag: 'arrow' },
      effect: { kind: 'restoreCharge', target: 'self', amount: 1, triggeringMove: true },
    },
  },
  liveWire: {
    id: 'liveWire',
    name: 'Live Wire',
    description: "When this hero's Rune goes off, it gains Shield 20.",
    // Rising Runes plants the mark and Rune Dart cashes it: the starting kit fires this on its own.
    reactive: {
      hook: 'StatusDetonated',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Rune' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 20 },
    },
  },
  // Crag: the rock does not budge — no debuff moves it, whoever casts it, its own costs included.
  unshakeable: {
    id: 'unshakeable',
    name: 'Unshakeable',
    description: "This hero's stats can't be lowered.",
    refusesStatDrops: true,
  },
  // Sentinel: the wall goes up every time it calls the blows onto itself.
  stoneWall: {
    id: 'stoneWall',
    name: 'Iron Wall',
    description: 'When this hero becomes Provoking, its partner gains Shield 20.',
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Provoke' } },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Shield', magnitude: 20 },
    },
  },
  faultLine: {
    id: 'faultLine',
    name: 'Tempered',
    description: 'Gains Shield 10.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Fire' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 10 },
    },
  },
  verdurous: {
    id: 'verdurous',
    name: 'Verdurous',
    description: 'When this hero grants Renew, a random enemy is Poisoned.',
    // Per GRANT, not per cast (2026-09-20, per user direction): Regrowth on both allies is two
    // StatusApplied events and so two rolls, which may land on one enemy and stack. It replaced
    // Verdure ("whenever this hero heals an ally"), which no move in Sylva's starting kit could fire.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Renew' } },
      effect: { kind: 'applyStatus', target: 'randomEnemy', statusId: 'Poison' },
    },
  },
  anointed: {
    id: 'anointed',
    name: 'Anointed',
    description: 'Gains DEF ▲ and WIS ▲.',
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: ['defense', 'wisdom'], stages: 1 },
    },
  },
  halo: {
    id: 'halo',
    name: 'Halo',
    description: 'Partner is healed 10.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'ally', amount: { kind: 'flat', value: 10 } },
    },
  },
  lethalBite: {
    id: 'lethalBite',
    name: 'Lethal Bite',
    description: 'Deals double damage to an enemy that is both Bleeding and Poisoned.',
    // Read per hit against the live target (collectPassiveDamageModifiers); Venomfang's Widow's
    // Kiss (Bleed applied → Poison) is the path that sets the table for it.
    damageModifier: { requiresTargetStatuses: ['Bleed', 'Poison'], amount: 1.0 },
  },
  necrosis: {
    id: 'necrosis',
    name: 'Necrosis',
    description: 'When an enemy takes Bleed damage, this hero heals for the same amount.',
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Bleed', kind: 'damage' } },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount' } },
    },
  },
  shadowmeld: {
    id: 'shadowmeld',
    name: 'Shadowmeld',
    description: 'Gains Ambush 10.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 10 },
    },
  },
  neuroplastic: {
    id: 'neuroplastic',
    name: 'Neuroplastic',
    description: "When an enemy's Wisdom is lowered, this hero's Wisdom rises as many steps.",
    // The drop is read off the StatChanged that landed (negative delta → the same figure, positive).
    reactive: {
      hook: 'StatChanged',
      condition: { relativeTo: 'enemy', eventFieldEquals: { stat: 'wisdom' }, eventFieldNegative: 'delta' },
      effect: { kind: 'statDelta', target: 'self', stat: 'wisdom', amount: { kind: 'matchTriggerAmount', field: 'delta', multiplier: -1 } },
    },
  },
  hunger: {
    id: 'hunger',
    name: 'Hunger',
    description: 'Heals for 20% of the damage dealt.',
    // The vampire's verb, a drain — and Sanguine (its Evolution) feeds off the Bleeds it goes on to open.
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Shadow' } },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 0.2 } },
    },
  },
  lullaby: {
    id: 'lullaby',
    name: 'Lullaby',
    description: 'Both foes lose SPD ▼.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: 'speed', stages: -1 },
    },
  },
  lament: {
    id: 'lament',
    name: 'Lament',
    description: 'Hits on a Haunted foe heal this hero for half the damage.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventTargetHasStatus: 'Haunt' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 0.5 } },
    },
  },
  nightmare: {
    id: 'nightmare',
    name: 'Nightmare',
    description: 'Every Haunted enemy loses 6% of its max HP.',
    // Direct loss on the Clock's terms — no Shield, no chart — and only while Dread stands on the field.
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'damage', target: 'activeEnemies', percentMaxHp: 0.06, onlyWithStatus: 'Haunt' },
    },
  },
  rivet: {
    id: 'rivet',
    name: 'Rivet',
    description: 'Partner gains DEF ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'ally', stat: 'defense', stages: 1 },
    },
  },
  // Clockwork's: a slow tank that grows on a clock, reset by a switch.
  windUp: {
    id: 'windUp',
    name: 'Wind-Up',
    description: 'At the end of every second round this hero stands on the field, it gains ATK ▲ and DEF ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', everyNRoundsOnField: 2 },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'defense'], stages: 1 },
    },
  },
  tyrantsDue: {
    id: 'tyrantsDue',
    name: "Tyrant's Due",
    description: 'Gains ATK ▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  feast: {
    id: 'feast',
    name: 'Feast',
    description: 'Heals 33% HP.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.33 } },
    },
  },
  broadside: {
    id: 'broadside',
    name: 'Broadside',
    description: 'On the bench, this hero loads a cannonball each round (up to 4). On entering the battlefield, it fires them all: each deals 5% of max HP to both enemies.',
    // The load from the bench and the firing on entry, one card; the Cannonball status is the magazine (data/statuses.ts).
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Cannonball', magnitude: 1, maxMagnitude: BROADSIDE_MAGAZINE },
      whileBenched: true,
    },
    alsoReactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'damage', target: 'activeEnemies', percentMaxHp: BROADSIDE_SHOT, perHeldStatus: 'Cannonball' },
    },
  },
  packHunter: {
    id: 'packHunter',
    name: 'Pack Hunter',
    description: 'When an enemy drops below half its HP, this hero gains ATK ▲ and INT ▲.',
    // The pack smells blood (2026-10-12, per user direction): a wounded foe, not every partner swing. Both columns, so Warhowl's rewire keeps it live.
    reactive: {
      hook: 'HpChanged',
      condition: { relativeTo: 'enemy', crossesHpBelow: 0.5 },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'intelligence'], stages: 1 },
    },
  },
  serpentsEye: {
    id: 'serpentsEye',
    name: "Serpent's Eye",
    description: 'Both foes lose INT ▼.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: 'intelligence', stages: -1 },
    },
  },
  // Tarry: a foe still waiting its turn is off guard, so a field that lets the slow go first is its whole plan.
  noHurry: {
    id: 'noHurry',
    name: 'No Hurry',
    description: "This hero deals 30% more damage to a foe that hasn't moved yet this round.",
    damageModifier: { requiresTargetNotActed: true, amount: 0.3 },
  },
  timeToSpare: {
    id: 'timeToSpare',
    name: 'Time to Spare',
    description: "This hero deals 60% more damage to a foe that hasn't moved yet this round.",
    damageModifier: { requiresTargetNotActed: true, amount: 0.6 },
  },
  // Sunup: whoever it mends wakes up swinging, and Sanctuary sends the mending first.
  riseAndShine: {
    id: 'riseAndShine',
    name: 'Rise and Shine',
    description: 'When this hero heals an ally or itself, that hero gains Ambush 20.',
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Ambush', magnitude: 20 },
    },
  },
  crackOfDawn: {
    id: 'crackOfDawn',
    name: 'Crack of Dawn',
    description: 'When this hero heals an ally or itself, that hero gains Ambush 40.',
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Ambush', magnitude: 40 },
    },
  },
  // Dozer: nothing hits harder than a plain, honest weight, so Cold Iron before a stat moves is its whole plan.
  trueWeight: {
    id: 'trueWeight',
    name: 'True Weight',
    description: 'This hero deals 25% more damage to a foe with no stats raised or lowered.',
    damageModifier: { requiresTargetUnstaged: true, amount: 0.25 },
  },
  deadWeight: {
    id: 'deadWeight',
    name: 'Dead Weight',
    description: 'This hero deals 50% more damage to a foe with no stats raised or lowered.',
    damageModifier: { requiresTargetUnstaged: true, amount: 0.5 },
  },
  // Taper: one candle lights the next.
  catchingFire: {
    id: 'catchingFire',
    name: 'Catching Fire',
    description: 'When an enemy takes Burn damage, its partner is set Burning if it isn’t already.',
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Burn', kind: 'damage' } },
      effect: { kind: 'applyStatus', target: 'triggerTargetPartner', statusId: 'Burn', onlyIfAbsent: true },
    },
  },
  candleToCandle: {
    id: 'candleToCandle',
    name: 'Candle to Candle',
    description: 'When an enemy takes Burn damage, its partner is set Burning if it isn’t already, and this hero gains 10 Mana.',
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Burn', kind: 'damage' } },
      effect: { kind: 'applyStatus', target: 'triggerTargetPartner', statusId: 'Burn', onlyIfAbsent: true },
      alsoEffect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 10 } },
    },
  },
  // Mizzle: nobody comes in out of the rain dry, and Downpour won't let them switch it off.
  coldWelcome: {
    id: 'coldWelcome',
    name: 'Cold Welcome',
    description: 'When an enemy enters the field, it is Frozen.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'enemy' },
      effect: { kind: 'applyStatus', target: 'triggerSubject', statusId: 'Freeze' },
    },
  },
  bitterWelcome: {
    id: 'bitterWelcome',
    name: 'Bitter Welcome',
    description: 'When an enemy enters the field, it is Frozen and loses DEF ▼ and WIS ▼.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'enemy' },
      effect: { kind: 'applyStatus', target: 'triggerSubject', statusId: 'Freeze' },
      alsoEffect: { kind: 'statDelta', target: 'triggerSubject', stat: ['defense', 'wisdom'], stages: -1 },
    },
  },
  // Pilfer: a foe looking at its wounds isn't watching its pockets.
  lightFingers: {
    id: 'lightFingers',
    name: 'Light Fingers',
    description: 'Steals 15 Mana from a Bleeding foe.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventTargetHasStatus: 'Bleed' },
      effect: { kind: 'loseMana', target: 'triggerTarget', amount: 15 },
      alsoEffect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 15 } },
    },
  },
  emptyPockets: {
    id: 'emptyPockets',
    name: 'Empty Pockets',
    description: 'Steals 30 Mana from a Bleeding foe.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventTargetHasStatus: 'Bleed' },
      effect: { kind: 'loseMana', target: 'triggerTarget', amount: 30 },
      alsoEffect: { kind: 'manaGrant', target: 'self', amount: { kind: 'flat', value: 30 } },
    },
  },
  // Bumble: it works, and whoever stands beside it blooms.
  pollinate: {
    id: 'pollinate',
    name: 'Pollinate',
    description: 'Partner gains Renew.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Renew' },
    },
  },
  inFullFlower: {
    id: 'inFullFlower',
    name: 'In Full Flower',
    description: 'This hero and its partner gain Renew.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'bothAllies', statusId: 'Renew' },
    },
  },
  // Potluck: a bowl for whoever stands beside the pot, regen included, which Magical Surge doubles.
  seconds: {
    id: 'seconds',
    name: 'Seconds',
    description: 'When this hero gains Mana, its partner gains half as much.',
    reactive: {
      hook: 'ManaGained',
      condition: { relativeTo: 'self', eventFieldPositive: 'manaGained' },
      effect: { kind: 'manaGrant', target: 'ally', amount: { kind: 'matchTriggerAmount', field: 'manaGained', multiplier: 0.5 } },
    },
  },
  bottomlessPot: {
    id: 'bottomlessPot',
    name: 'Bottomless Pot',
    description: 'When this hero gains Mana, its partner gains as much.',
    reactive: {
      hook: 'ManaGained',
      condition: { relativeTo: 'self', eventFieldPositive: 'manaGained' },
      effect: { kind: 'manaGrant', target: 'ally', amount: { kind: 'matchTriggerAmount', field: 'manaGained' } },
    },
  },
  ghostlight: {
    id: 'ghostlight',
    name: 'Ghostlight',
    description: "This hero's Spirit moves deal 25% more damage to a Haunted foe.",
    // Torment in the starting kit Haunts on its own; Wail (Sorrow) and Omen (Dread) feed it too.
    damageModifier: { eventFieldEquals: { moveType: 'Spirit' }, requiresTargetStatuses: ['Haunt'], amount: 0.25 },
  },
  arcaneRepose: {
    id: 'arcaneRepose',
    name: 'Arcane Repose',
    description: 'Gains Shield equal to the Mana it recovered.',
    // A Rest that recovers nothing (a full or overflowing pool) grants nothing.
    reactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: { kind: 'matchTriggerAmount', field: 'manaRestored' } },
    },
  },
  // The Burden (docs/innate-passives.md §4): a cost, and the hero born with it comes in
  // BURDEN_SURPLUS over the 550. Bellows and Leviathan carry one.
  ironbound: {
    id: 'ironbound',
    name: 'Ironbound',
    // Boiler Pressure (2026-09-29, per user direction): the lock alone cost nothing — a tank the
    // whole roster fields never wants to leave. The drain lands after regen, so it nets −5 a round
    // before a cast, and with no bench to cycle to, the answer is a Rest: a turn the colossus stands still.
    description: 'This hero cannot switch, not even by a move that would switch it out. {trigger} Its boiler vents 15 Mana.',
    cannotSwitchOut: true,
    burden: true,
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'loseMana', target: 'self', amount: 15 },
    },
  },
  // Leviathan's Burden: the old one wakes slowly. It never loses a turn — it acts groggy, and the
  // steps it gets back are the two rounds the enemy has to kill it before the 610 pays out.
  slumbering: {
    id: 'slumbering',
    name: 'Slumbering',
    description: 'Loses INT ▼▼ and SPD ▼▼. {also} Wins back INT ▲ and SPD ▲, twice a fight.',
    burden: true,
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      oncePerFight: true,
      effect: { kind: 'statDelta', target: 'self', stat: ['intelligence', 'speed'], stages: -2 },
    },
    alsoReactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: ['intelligence', 'speed'], stages: 1 },
      maxFiresPerFight: 2,
    },
  },
  // --- Starfall ---
  nettle: {
    id: 'nettle',
    name: 'Drowsy',
    description: 'Target loses ATK ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'attack', stages: -1 },
    },
  },
  shelter: {
    id: 'shelter',
    name: 'Shelter',
    description: "When this hero's partner is hit, the partner gains Shield 25.",
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'ally' },
      effect: { kind: 'applyStatus', target: 'triggerSubject', statusId: 'Shield', magnitude: 25 },
    },
  },
  hallowedStep: {
    id: 'hallowedStep',
    name: 'Hallowed Step',
    description: 'Partner gains Renew.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Renew' },
    },
  },
  smoulder: {
    id: 'smoulder',
    name: 'Smoulder',
    description: 'The first time this hero would be knocked out each fight, it stands at 1 HP instead.',
    enduresOnce: true,
  },
  brimming: {
    id: 'brimming',
    name: 'Brimming',
    description: 'Renew counts too. Gains ATK ▲.',
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
    alsoReactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Renew', kind: 'heal' }, eventFieldPositive: 'amount' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  stampede: {
    id: 'stampede',
    name: 'Stampede',
    description: 'Speed doubles, with no limit.',
    // Starts the slowest thing on the field and ends the fastest. Speed only orders turns, so it is
    // the one stat uncapped (2026-10-08, per user direction).
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'speed', amount: { kind: 'targetStat', stat: 'speed' }, uncapped: true },
    },
  },
  // docs/wild-innates-and-events.md §1: Metronome, shown before you commit. The verb is the move
  // (motleysTrick, `metamorphic` + `permanent`); this card is what holds it in the kit and says so.
  motleysTrick: {
    id: 'motleysTrick',
    name: "Motley's Trick",
    description: "Motley always carries Motley's Trick, and nothing can replace it. Each round it becomes a random move from anywhere in the game — its type, cost and effects — shown before you choose.",
    metamorphicFaces: 1,
  },
  inscribe: {
    id: 'inscribe',
    name: 'Inscribe',
    description: 'Target loses WIS ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'wisdom', stages: -1 },
    },
  },
  iaido: {
    id: 'iaido',
    name: 'Iaido',
    description: 'Its next Slice goes at +1 priority.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'DrawnBlade' },
    },
  },
  chestBeat: {
    id: 'chestBeat',
    name: 'Chest Beat',
    description: 'Both foes lose ATK ▼.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: 'attack', stages: -1 },
    },
  },
  curl: {
    id: 'curl',
    name: 'Curl',
    description: 'Gains DEF ▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'defense', stages: 1 },
    },
  },
  // The Werewolf's Turn (docs/wild-innates-and-events.md §3.3): what the tenth pip pays a bitten
  // hero instead of its own upgrade. Run-scoped, by an event — never a HeroDefinition's, in no pool.
  lycanthrope: {
    id: 'lycanthrope',
    name: 'Lycanthrope',
    description: 'Heals 20% HP.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.2 } },
    },
  },
  lycanthropeMastered: {
    id: 'lycanthropeMastered',
    name: 'Lycanthrope+',
    description: 'Heals two fifths of its max HP.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.4 } },
    },
  },
  // Aurum's (2026-10-12, per user direction, replacing the gold read, which did nothing in the Trials or the Gauntlet).
  gildedMane: {
    id: 'gildedMane',
    name: 'Gilded Mane',
    description: 'While this hero is at full HP, it takes 30% less damage.',
    damageTakenModifier: { whileFullHp: true, amount: -0.3 },
  },
  badLuck: {
    id: 'badLuck',
    name: 'Bad Luck',
    description: 'A random enemy loses ATK ▼ and INT ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'randomEnemy', stat: ['attack', 'intelligence'], stages: -1 },
    },
  },
  foxfire: {
    id: 'foxfire',
    name: 'Foxfire',
    description: "A foe that isn't Burning, it is set Burning.",
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Burn', onlyIfAbsent: true },
    },
  },
  fireBreather: {
    id: 'fireBreather',
    name: 'Fire-Breather',
    description: 'A random enemy is Burned.',
    reactive: {
      hook: 'SwitchedOut',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'randomEnemy', statusId: 'Burn' },
    },
  },
  // Kiln: the clay wall, hot to the touch.
  bankedCoals: {
    id: 'bankedCoals',
    name: 'Banked Coals',
    description: 'A foe that hits it with a physical move is Burned.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'enemy', subjectRole: 'source', targetsOwner: true, eventFieldEquals: { category: 'physical' } },
      effect: { kind: 'applyStatus', target: 'triggerSubject', statusId: 'Burn' },
    },
  },
  // Flicker: the lynx is already moving when the fight starts.
  firstSpark: {
    id: 'firstSpark',
    name: 'First Spark',
    description: 'Its first attack of the fight goes at +1 priority.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Poised' },
      oncePerFight: true,
    },
  },
  saltTears: {
    id: 'saltTears',
    name: 'Salt Tears',
    description: 'When this hero grants Renew, whoever receives it gains INT ▲ and WIS ▲.',
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Renew' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: ['intelligence', 'wisdom'], stages: 1 },
    },
  },
  silentWings: {
    id: 'silentWings',
    name: 'Silent Wings',
    description: 'When this hero Freezes an enemy, it gains Water Force 10. Up to 3 times a fight.',
    reactive: {
      maxFiresPerFight: 3,
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Freeze' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'WaterForce', magnitude: 10 },
    },
  },
  unfurl: {
    id: 'unfurl',
    name: 'Unfurl',
    description: "Each time this hero's Renew heals it, it gains INT ▲.",
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Renew', kind: 'heal' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  anvilCloud: {
    id: 'anvilCloud',
    name: 'First Drops',
    description: 'Set Downpour.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      oncePerFight: true,
      effect: { kind: 'setFieldEffect', fieldEffectId: 'downpour' },
    },
  },
  staticWake: {
    id: 'staticWake',
    name: 'Sleight of Paw',
    description: 'A random enemy is Runed.',
    reactive: {
      hook: 'SwitchedOut',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'randomEnemy', statusId: 'Rune' },
    },
  },
  undermine: {
    id: 'undermine',
    name: 'Undermine',
    description: 'Target loses DEF ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Nature' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'defense', stages: -1 },
    },
  },
  waystone: {
    id: 'waystone',
    name: 'Waystone',
    description: 'Partner gains Shield 10.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Shield', magnitude: 10 },
    },
  },
  bogblood: {
    id: 'bogblood',
    name: 'Bogblood',
    description: 'Heals 5% of its max HP.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.05 } },
    },
  },
  peckingCrow: {
    id: 'peckingCrow',
    name: 'Pecking Crow',
    description: 'When this hero uses a move that deals no damage, a random enemy loses 5% of its max HP.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'self', eventFieldEquals: { damaging: 'false' } },
      effect: { kind: 'damage', target: 'randomEnemy', percentMaxHp: 0.05 },
    },
  },
  foresight: {
    id: 'foresight',
    name: 'Foresight',
    description: 'Its next attack goes at +1 priority.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Poised' },
    },
  },
  etchedRunes: {
    id: 'etchedRunes',
    name: 'Etched Runes',
    description: 'When this hero uses a move that deals no damage, it gains Ambush 20.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'self', eventFieldEquals: { damaging: 'false' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 20 },
    },
  },
  glitteringHoard: {
    id: 'glitteringHoard',
    name: 'Glittering Hoard',
    description: 'Every move both foes hold costs 5 more Mana for the rest of the fight, up to 15.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'manaSurcharge', target: 'activeEnemies', amount: 5, max: 15 },
    },
  },
  ancestralGuidance: {
    id: 'ancestralGuidance',
    name: 'Ancestral Guidance',
    description: 'Partner gains Ambush 15.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Ambush', magnitude: 15 },
    },
  },
  deathWail: {
    id: 'deathWail',
    name: 'Death Wail',
    description: 'Target loses ATK ▼ and INT ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Spirit' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: ['attack', 'intelligence'], stages: -1 },
    },
  },
  lodestone: {
    id: 'lodestone',
    name: 'Lodestone',
    description: 'Both foes are Sundered.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Sunder' },
    },
  },
  tally: {
    id: 'tally',
    name: 'Tally',
    description: 'When an enemy attacks, this hero gains INT ▲.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'enemy', eventFieldEquals: { damaging: 'true' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  flit: {
    id: 'flit',
    name: 'Flit',
    description: 'When this hero attacks, it gains Ambush 10 for the next one.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'self', eventFieldEquals: { damaging: 'true' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 10 },
    },
  },
  unbothered: {
    id: 'unbothered',
    name: 'Unbothered',
    description: 'When an enemy lands a physical hit, that enemy loses ATK ▼. A magical hit, INT ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'enemy', subjectRole: 'source', eventFieldEquals: { category: 'physical' } },
      effect: { kind: 'statDelta', target: 'triggerSubject', stat: 'attack', stages: -1 },
    },
    alsoReactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'enemy', subjectRole: 'source', eventFieldEquals: { category: 'magical' } },
      effect: { kind: 'statDelta', target: 'triggerSubject', stat: 'intelligence', stages: -1 },
    },
  },
};

// --- The mastered innate (HeroDefinition.masteredPassiveIds, docs/mastery.md §5b) ---
//
// What the tenth Mastery pip turns a hero's innate INTO (2026-09-24, per user direction — the pip
// was the signature move's, which is a level's now). The same verb, the same trigger, a sizable
// step louder — "further emphasises what the hero relies on" — and it REPLACES the born card on
// that hero rather than stacking beside it (run/innate.ts innatePassiveIdsFor). Every figure is
// 2-3× its innate's, or the innate's figure with its reach widened (one enemy -> both, self ->
// the pair, a chance -> always). Where one reaction cannot carry the upgrade the upgrade is two
// cards, Broadside's shape: a hero's mastered set reads as ONE innate by its first card.
// In no pool, never granted by anything but the pip (test/mastery pins both). Passive-applied
// magnitudes stay flat.
const masteredInnatePassives: Record<string, PassiveDefinition> = {
  // Re-authored 2026-09-29 (per user direction, sim pass 14).
  bellTollsPlus: {
    id: 'bellTollsPlus',
    name: 'The Bell Tolls+',
    description: "Set Sanctuary and fully restore both allies' Mana.",
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', everyNRounds: 3 },
      effect: { kind: 'restoreMana', target: 'bothAllies' },
      alsoEffect: { kind: 'setFieldEffect', fieldEffectId: 'sanctuary' },
    },
  },
  dawnlightPlus: {
    id: 'dawnlightPlus',
    name: 'Dawnlight+',
    description: 'Gains Grace 20. Up to 3 times a fight.',
    reactive: {
      maxFiresPerFight: 3,
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Grace', magnitude: 20 },
    },
  },
  surgingIntellectPlus: {
    id: 'surgingIntellectPlus',
    name: 'Surging Intellect+',
    description: 'When this hero gains Mana from a move, a passive or a Rest, it gains INT ▲▲.',
    reactive: {
      hook: 'ManaGranted',
      condition: { relativeTo: 'self', eventFieldPositive: 'manaGained' },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 2 },
    },
    alsoReactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self', eventFieldPositive: 'manaGained' },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 2 },
    },
  },
  manaChimePlus: {
    id: 'manaChimePlus',
    name: 'Mana Chime+',
    description: 'While this hero is on the field, its partner has +10 MP Regen, and so does this hero.',
    partnerStatGrants: { mpRegen: 10 },
    statGrants: { mpRegen: 10 },
  },
  frostbitePlus: {
    id: 'frostbitePlus',
    name: 'Frostbite+',
    description: 'When an enemy is Frozen, it loses 20% of its max HP.',
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Freeze' } },
      effect: { kind: 'damage', target: 'triggerSubject', percentMaxHp: 0.2 },
    },
  },
  outpacePlus: {
    id: 'outpacePlus',
    name: 'Outpace+',
    description: 'If both active allies move before both active enemies, both gain ATK ▲▲ and INT ▲▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', sideOutspeeds: true },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'intelligence'], stages: 2 },
      alsoEffect: { kind: 'statDelta', target: 'ally', stat: ['attack', 'intelligence'], stages: 2 },
    },
  },
  upkeepPlus: {
    id: 'upkeepPlus',
    name: 'Upkeep+',
    description: "Partner recovers HP (24 healing power, scaled by this hero's Wisdom).",
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'ally', amount: { kind: 'flat', value: 24 }, scaledBy: 'wisdom' },
    },
  },
  sporefallPlus: {
    id: 'sporefallPlus',
    name: 'Sporefall+',
    description: 'Both foes are Poisoned and lose WIS ▼.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Poison' },
      alsoEffect: { kind: 'statDelta', target: 'activeEnemies', stat: 'wisdom', stages: -1 },
    },
  },
  stormveilPlus: {
    id: 'stormveilPlus',
    name: 'Watchful+',
    description: 'If an enemy is Runed, this hero gains Shield 40.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', anyEnemyHasStatus: 'Rune' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 40 },
    },
  },
  // --- Fire ---
  wildfire: {
    id: 'wildfire',
    name: 'Stoke+',
    description: 'When an enemy takes Burn damage, this hero gains INT ▲▲.',
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Burn', kind: 'damage' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 2 },
    },
  },
  hellmouth: {
    id: 'hellmouth',
    name: 'Sulphur+',
    description: 'Both foes are set Burning.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Burn' },
    },
  },

  // --- Water ---
  exoskeleton: {
    id: 'exoskeleton',
    name: 'Carapace+',
    description: 'Gains Shield 75.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 75 },
    },
  },
  // The one mastered card that sheds its Burden (per user direction): Leviathan arrives awake, and
  // the 610 it was priced for stays.
  leviathanWakes: {
    id: 'leviathanWakes',
    name: 'Slumbering+',
    description: 'This hero arrives awake. {trigger} Gains INT ▲.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      oncePerFight: true,
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },

  shatterpoint: {
    id: 'shatterpoint',
    name: 'Bitter Cold+',
    description: 'Against a Frozen foe, it gains ATK ▲▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventTargetHasStatus: 'Freeze' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 2 },
    },
  },
  zeroKelvin: {
    id: 'zeroKelvin',
    name: 'Pack Ice+',
    description: "When this hero's Defense rises, both active enemies are Frozen.",
    reactive: {
      hook: 'StatChanged',
      condition: { relativeTo: 'self', eventFieldEquals: { stat: 'defense' }, eventFieldPositive: 'delta' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Freeze' },
    },
  },

  // --- Storm ---
  // Restock rides on the same card: a Rest refills the whole quiver.
  retrievePlus: {
    id: 'retrievePlus',
    name: 'Retrieve+',
    description: 'If an Arrow did it, that Arrow gets 2 Charges back. {also} Every Arrow refills and it gains Aim 10.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true, moveTag: 'arrow' },
      effect: { kind: 'restoreCharge', target: 'self', amount: 2, triggeringMove: true },
    },
    alsoReactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self' },
      effect: { kind: 'restoreCharge', target: 'self', amount: 'all', moveTag: 'arrow' },
      alsoEffect: { kind: 'applyStatus', target: 'self', statusId: 'Aim', magnitude: 10 },
    },
  },
  thunderhead: {
    id: 'thunderhead',
    name: 'Live Wire+',
    description: "When this hero's Rune goes off, it gains Shield 50.",
    reactive: {
      hook: 'StatusDetonated',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Rune' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 50 },
    },
  },

  // --- Stone ---
  unshakeablePlus: {
    id: 'unshakeablePlus',
    name: 'Unshakeable+',
    description: "This hero's stats can't be lowered, and no enemy can afflict it with a negative status.",
    refusesStatDrops: true,
    refusesAfflictions: true,
  },
  fortress: {
    id: 'fortress',
    name: 'Iron Wall+',
    description: 'When this hero becomes Provoking, its partner gains Shield 60.',
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Provoke' } },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Shield', magnitude: 60 },
    },
  },
  tectonic: {
    id: 'tectonic',
    name: 'Tempered+',
    description: 'Gains Shield 30.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Fire' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: 30 },
    },
  },

  // --- Nature ---
  rampantBloom: {
    id: 'rampantBloom',
    name: 'Verdurous+',
    description: 'When this hero grants Renew, both active enemies are Poisoned.',
    // Verdurous's one random enemy at 5, widened to the whole far side and doubled.
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Renew' } },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Poison' },
    },
  },
  skewer: {
    id: 'skewer',
    name: 'Impale+',
    description: 'Target is Poisoned, starting at 8%.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Poison', magnitude: 8 },
    },
  },
  thornmail: {
    id: 'thornmail',
    name: 'Barbs+',
    description: 'Both foes are Poisoned. The same when its partner is hit.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Poison' },
    },
    alsoReactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'ally' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Poison' },
    },
  },

  sanctified: {
    id: 'sanctified',
    name: 'Anointed+',
    description: 'Gains DEF ▲▲ and WIS ▲▲.',
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: ['defense', 'wisdom'], stages: 2 },
    },
  },
  corona: {
    id: 'corona',
    name: 'Halo+',
    description: 'Partner is healed 30.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'ally', amount: { kind: 'flat', value: 30 } },
    },
  },

  // --- Shadow ---
  // Lethal Bite asked for both; the Black Widow is paid for either, and more for both — two
  // damage modifiers, multiplied (docs/combat.md): ×1.5 on one, ×2.25 on the pair.
  blackWidowBleed: {
    id: 'blackWidowBleed',
    name: 'Lethal Bite+',
    description: 'Deals 50% more damage to a Bleeding enemy.',
    damageModifier: { requiresTargetStatuses: ['Bleed'], amount: 0.5 },
  },
  blackWidowPoison: {
    id: 'blackWidowPoison',
    name: 'Venom Bite',
    description: 'Deals 50% more damage to a Poisoned enemy. With Lethal Bite+, 2.25× to an enemy that is both.',
    damageModifier: { requiresTargetStatuses: ['Poison'], amount: 0.5 },
  },
  lichsDraught: {
    id: 'lichsDraught',
    name: 'Necrosis+',
    description: 'When an enemy takes Bleed damage, this hero heals for twice that amount.',
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Bleed', kind: 'damage' } },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 2 } },
    },
  },
  umbralVeil: {
    id: 'umbralVeil',
    name: 'Shadowmeld+',
    description: 'Gains Ambush 30.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 30 },
    },
  },

  // --- Arcane ---
  arcaneBastion: {
    id: 'arcaneBastion',
    name: 'Arcane Repose+',
    description: 'Gains Shield equal to twice the Mana it recovered.',
    reactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: { kind: 'matchTriggerAmount', field: 'manaRestored', multiplier: 2 } },
    },
  },

  // --- Mind ---
  mindthief: {
    id: 'mindthief',
    name: 'Neuroplastic+',
    description: "When an enemy's Wisdom is lowered, this hero's Wisdom, Attack and Intelligence rise as many steps.",
    // Both hands, so Construct's rewire keeps it live (docs/evolution-simplification.md §5).
    reactive: {
      hook: 'StatChanged',
      condition: { relativeTo: 'enemy', eventFieldEquals: { stat: 'wisdom' }, eventFieldNegative: 'delta' },
      effect: { kind: 'statDelta', target: 'self', stat: ['wisdom', 'attack', 'intelligence'], amount: { kind: 'matchTriggerAmount', field: 'delta', multiplier: -1 } },
    },
  },
  insatiable: {
    id: 'insatiable',
    name: 'Hunger+',
    description: 'Heals for 50% of the damage dealt.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Shadow' } },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 0.5 } },
    },
  },
  deepSlumber: {
    id: 'deepSlumber',
    name: 'Lullaby+',
    description: 'Both foes lose SPD ▼▼.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: 'speed', stages: -2 },
    },
  },

  // --- Spirit ---
  wraithfire: {
    id: 'wraithfire',
    name: 'Ghostlight+',
    description: "This hero's Spirit moves deal 50% more damage to a Haunted foe.",
    damageModifier: { eventFieldEquals: { moveType: 'Spirit' }, requiresTargetStatuses: ['Haunt'], amount: 0.5 },
  },
  // Lament already heals the whole of it, so the mastered card shares it: the pair drinks.
  keening: {
    id: 'keening',
    name: 'Lament+',
    description: 'Hits on a Haunted foe heal this hero for the damage, and its partner for half of it.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventTargetHasStatus: 'Haunt' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount' } },
      alsoEffect: { kind: 'heal', target: 'ally', amount: { kind: 'matchTriggerAmount', multiplier: 0.5 } },
    },
  },
  nightTerror: {
    id: 'nightTerror',
    name: 'Nightmare+',
    description: 'Every Haunted enemy loses 12% of its max HP.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'damage', target: 'activeEnemies', percentMaxHp: 0.12, onlyWithStatus: 'Haunt' },
    },
  },

  // --- Iron ---
  rivetedLine: {
    id: 'rivetedLine',
    name: 'Rivet+',
    description: 'Partner gains DEF ▲▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'ally', stat: 'defense', stages: 2 },
    },
  },
  clarionCall: {
    id: 'clarionCall',
    name: 'Rallying Standard+',
    description: 'Partner gains ATK ▲▲ and INT ▲▲.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'ally', stat: ['attack', 'intelligence'], stages: 2 },
    },
  },
  shatterlance: {
    id: 'shatterlance',
    name: 'Breach+',
    description: 'Target loses DEF ▼▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'defense', stages: -2 },
    },
  },
  // Broadside mastered: two balls a round into a deeper magazine. The firing card is Broadside's
  // own (broadsideFire) — only the load is louder, so a full magazine is 30% of max HP, twice.
  grandBroadside: {
    id: 'grandBroadside',
    name: 'Broadside+',
    description: `On the bench, this hero loads two cannonballs each round (up to ${BROADSIDE_MAGAZINE_MASTERED}). On entering the battlefield, it fires them all: each deals ${BROADSIDE_SHOT * 100}% of max HP to both enemies.`,
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Cannonball', magnitude: 2, maxMagnitude: BROADSIDE_MAGAZINE_MASTERED },
      whileBenched: true,
    },
    alsoReactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'damage', target: 'activeEnemies', percentMaxHp: BROADSIDE_SHOT, perHeldStatus: 'Cannonball' },
    },
  },

  // --- Mech ---
  windUpPlus: {
    id: 'windUpPlus',
    name: 'Wind-Up+',
    description: 'At the end of every second round this hero stands on the field, it gains ATK ▲▲ and DEF ▲▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', everyNRoundsOnField: 2 },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'defense'], stages: 2 },
    },
  },
  // The Burden mastered: the cost stays (it is priced in the 610), and the hero that cannot
  // leave now grows for staying. Still a Burden, so it still tints as one.
  ironMountain: {
    id: 'ironMountain',
    name: 'Ironbound+',
    description: 'This hero cannot switch, not even by a move that would switch it out. {trigger} Gains ATK ▲ and DEF ▲, and its boiler vents 15 Mana.',
    cannotSwitchOut: true,
    burden: true,
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'defense'], stages: 1 },
      alsoEffect: { kind: 'loseMana', target: 'self', amount: 15 },
    },
  },
  // The mastered Burden is still a Burden: the vent rides beside Iron Mountain under one name.
  apexTyrant: {
    id: 'apexTyrant',
    name: "Tyrant's Due+",
    description: 'Gains ATK ▲▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 2 },
    },
  },

  // --- Beast ---
  alphasCall: {
    id: 'alphasCall',
    name: 'Pack Hunter+',
    description: 'When an enemy drops below half its HP, this hero gains ATK ▲▲ and INT ▲▲, and its partner ATK ▲.',
    reactive: {
      hook: 'HpChanged',
      condition: { relativeTo: 'enemy', crossesHpBelow: 0.5 },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'intelligence'], stages: 2 },
      alsoEffect: { kind: 'statDelta', target: 'ally', stat: 'attack', stages: 1 },
    },
  },
  glut: {
    id: 'glut',
    name: 'Feast+',
    description: 'Heals to full and gains ATK ▲▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 1 } },
      alsoEffect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 2 },
    },
  },
  petrifyingStare: {
    id: 'petrifyingStare',
    name: "Serpent's Eye+",
    description: 'Both foes lose INT ▼▼ and ATK ▼▼.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: ['intelligence', 'attack'], stages: -2 },
    },
  },
  hemophage: {
    id: 'hemophage',
    name: 'Sanguine+',
    description: 'When an enemy takes Bleed damage, this hero heals for three times that amount and gains ATK ▲.',
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'enemy', eventFieldEquals: { statusId: 'Bleed', kind: 'damage' } },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'matchTriggerAmount', multiplier: 3 } },
      alsoEffect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
  // --- From the Tall Grass (2026-09-26) ---
  dragonsDream: {
    id: 'dragonsDream',
    name: 'Slumber+',
    description: 'Gains Ambush 90.',
    // Slumber's 45, doubled: the Rest the rules force becomes the wind-up for the biggest swing in the run.
    reactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 90 },
    },
  },
  abyssalInk: {
    id: 'abyssalInk',
    name: 'Ink+',
    description: 'Both foes lose ATK ▼▼ and INT ▼▼.',
    reactive: {
      hook: 'SwitchedOut',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: ['attack', 'intelligence'], stages: -2 },
    },
  },
  twinScythesPlus: {
    id: 'twinScythesPlus',
    name: 'Twin Scythes+',
    description: 'A Slice leaves its target Poisoned, and every Slice strikes an extra time.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', moveTag: 'slice' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Poison' },
    },
    extraHits: { moveTag: 'slice', hits: 1 },
  },
  // --- Starfall ---
  nettlestorm: {
    id: 'nettlestorm',
    name: 'Drowsy+',
    description: 'Target loses ATK ▼▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'attack', stages: -2 },
    },
  },
  hearthwall: {
    id: 'hearthwall',
    name: 'Shelter+',
    description: "When this hero's partner is hit, the partner gains Shield 50.",
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'ally' },
      effect: { kind: 'applyStatus', target: 'triggerSubject', statusId: 'Shield', magnitude: 50 },
    },
  },
  springtide: {
    id: 'springtide',
    name: 'Hallowed Step+',
    description: 'Both allies gain Renew.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Renew' },
      alsoEffect: { kind: 'applyStatus', target: 'self', statusId: 'Renew' },
    },
  },
  rebirth: {
    id: 'rebirth',
    name: 'Smoulder+',
    description: 'The first time this hero would be knocked out each fight, it stands instead and rises from the ash with 50% HP.',
    enduresOnce: true,
    reactive: {
      hook: 'Endured',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.5 } },
    },
  },
  bottomlessDish: {
    id: 'bottomlessDish',
    name: 'Brimming+',
    description: 'Renew counts too. Gains ATK ▲▲.',
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 2 },
    },
    alsoReactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Renew', kind: 'heal' }, eventFieldPositive: 'amount' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 2 },
    },
  },
  glacialAdvance: {
    id: 'glacialAdvance',
    name: 'Stampede+',
    description: 'Speed triples, with no limit.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'speed', amount: { kind: 'targetStat', stat: 'speed', multiplier: 2 }, uncapped: true },
    },
  },
  // The figure doubled is the hand: two faces a round, Motley's pick.
  motleysTrickMastered: {
    id: 'motleysTrickMastered',
    name: "Motley's Trick+",
    description: "Motley's Trick shows two random moves each round instead of one, and Motley may use either.",
    metamorphicFaces: 2,
  },
  palimpsest: {
    id: 'palimpsest',
    name: 'Inscribe+',
    description: 'Target loses WIS ▼▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'wisdom', stages: -2 },
    },
  },
  // Poised carries no figure to double, so the mastered draw pays twice.
  iaijutsu: {
    id: 'iaijutsu',
    name: 'Iaido+',
    description: 'Its next Slice goes at +1 priority, and it gains Ambush 30.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'DrawnBlade' },
      alsoEffect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 30 },
    },
  },
  thunderchest: {
    id: 'thunderchest',
    name: 'Chest Beat+',
    description: 'Both foes lose ATK ▼▼.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'activeEnemies', stat: 'attack', stages: -2 },
    },
  },
  hardball: {
    id: 'hardball',
    name: 'Curl+',
    description: 'Gains DEF ▲▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'defense', stages: 2 },
    },
  },
  gildedManeMastered: {
    id: 'gildedManeMastered',
    name: 'Gilded Mane+',
    description: 'While this hero is at full HP, it takes 60% less damage.',
    damageTakenModifier: { whileFullHp: true, amount: -0.6 },
  },
  calamity: {
    id: 'calamity',
    name: 'Bad Luck+',
    description: 'A random enemy loses ATK ▼▼ and INT ▼▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'randomEnemy', stat: ['attack', 'intelligence'], stages: -2 },
    },
  },
  kitsunebi: {
    id: 'kitsunebi',
    name: 'Foxfire+',
    description: "Every active enemy that isn't Burning is set Burning.",
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Burn', onlyIfAbsent: true },
    },
  },
  showstopper: {
    id: 'showstopper',
    name: 'Fire-Breather+',
    description: 'Both foes are Burned.',
    reactive: {
      hook: 'SwitchedOut',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Burn' },
    },
  },
  bankedBlaze: {
    id: 'bankedBlaze',
    name: 'Banked Coals+',
    description: 'When a foe hits it with a physical move, both foes are Burned.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'enemy', subjectRole: 'source', targetsOwner: true, eventFieldEquals: { category: 'physical' } },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Burn' },
    },
  },
  steepedGlow: {
    id: 'steepedGlow',
    name: 'Afterglow+',
    description: 'When this hero heals an ally, that ally gains ATK ▲▲ and INT ▲▲.',
    reactive: {
      hook: 'Healed',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: ['attack', 'intelligence'], stages: 2 },
    },
  },
  everSpark: {
    id: 'everSpark',
    name: 'First Spark+',
    description: 'Its first attack each time it enters goes at +1 priority.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Poised' },
    },
  },
  seaOfTears: {
    id: 'seaOfTears',
    name: 'Salt Tears+',
    description: 'When this hero grants Renew, whoever receives it gains INT ▲▲ and WIS ▲▲.',
    reactive: {
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Renew' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: ['intelligence', 'wisdom'], stages: 2 },
    },
  },
  moonlessGlide: {
    id: 'moonlessGlide',
    name: 'Silent Wings+',
    description: 'When this hero Freezes an enemy, it gains Water Force 20. Up to 3 times a fight.',
    reactive: {
      maxFiresPerFight: 3,
      hook: 'StatusApplied',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { statusId: 'Freeze' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'WaterForce', magnitude: 20 },
    },
  },
  fullBloom: {
    id: 'fullBloom',
    name: 'Unfurl+',
    description: "Each time this hero's Renew heals it, it gains INT ▲▲.",
    reactive: {
      hook: 'StatusTicked',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Renew', kind: 'heal' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 2 },
    },
  },
  cumulonimbus: {
    id: 'cumulonimbus',
    name: 'First Drops+',
    description: 'Set Downpour, and both foes are Frozen.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      oncePerFight: true,
      effect: { kind: 'setFieldEffect', fieldEffectId: 'downpour' },
      alsoEffect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Freeze' },
    },
  },
  // Rune carries no figure to double, so the mastered wake widens its reach to both.
  ballLightning: {
    id: 'ballLightning',
    name: 'Sleight of Paw+',
    description: 'Both foes are Runed.',
    reactive: {
      hook: 'SwitchedOut',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Rune' },
    },
  },
  sinkhole: {
    id: 'sinkhole',
    name: 'Undermine+',
    description: 'Target loses DEF ▼▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Nature' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: 'defense', stages: -2 },
    },
  },
  standingStones: {
    id: 'standingStones',
    name: 'Waystone+',
    description: 'Partner gains Shield 20.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Shield', magnitude: 20 },
    },
  },
  peatHeart: {
    id: 'peatHeart',
    name: 'Bogblood+',
    description: 'Heals 10% of its max HP.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'heal', target: 'self', amount: { kind: 'percentMaxHp', value: 0.1 } },
    },
  },
  murderOfCrows: {
    id: 'murderOfCrows',
    name: 'Pecking Crow+',
    description: 'When this hero uses a move that deals no damage, a random enemy loses 10% of its max HP.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'self', eventFieldEquals: { damaging: 'false' } },
      effect: { kind: 'damage', target: 'randomEnemy', percentMaxHp: 0.1 },
    },
  },
  // Poised carries no figure to double, so the mastered read pays twice: the priority and an Ambush, one card.
  satori: {
    id: 'satori',
    name: 'Foresight+',
    description: 'Its next attack goes at +1 priority and gains Ambush 30.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Poised' },
      alsoEffect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 30 },
    },
  },
  runesAblaze: {
    id: 'runesAblaze',
    name: 'Etched Runes+',
    description: 'When this hero uses a move that deals no damage, it gains Ambush 40.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'self', eventFieldEquals: { damaging: 'false' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 40 },
    },
  },
  foolsGold: {
    id: 'foolsGold',
    name: 'Glittering Hoard+',
    description: 'Every move both foes hold costs 10 more Mana for the rest of the fight, up to 30.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'manaSurcharge', target: 'activeEnemies', amount: 10, max: 30 },
    },
  },
  councilOfElders: {
    id: 'councilOfElders',
    name: 'Ancestral Guidance+',
    description: 'Partner gains Ambush 30.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Ambush', magnitude: 30 },
    },
  },
  graveChorus: {
    id: 'graveChorus',
    name: 'Death Wail+',
    description: 'Target loses ATK ▼▼ and INT ▼▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', eventFieldEquals: { moveType: 'Spirit' } },
      effect: { kind: 'statDelta', target: 'triggerTarget', stat: ['attack', 'intelligence'], stages: -2 },
    },
  },
  lodestorm: {
    id: 'lodestorm',
    name: 'Lodestone+',
    description: 'Both foes are Sundered and lose DEF ▼.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Sunder' },
      alsoEffect: { kind: 'statDelta', target: 'activeEnemies', stat: 'defense', stages: -1 },
    },
  },
  calculus: {
    id: 'calculus',
    name: 'Tally+',
    description: 'When an enemy attacks, this hero gains INT ▲▲.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'enemy', eventFieldEquals: { damaging: 'true' } },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 2 },
    },
  },
  blur: {
    id: 'blur',
    name: 'Flit+',
    description: 'When this hero attacks, it gains Ambush 20 for the next one.',
    reactive: {
      hook: 'MoveUsed',
      condition: { relativeTo: 'self', eventFieldEquals: { damaging: 'true' } },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Ambush', magnitude: 20 },
    },
  },
  serene: {
    id: 'serene',
    name: 'Unbothered+',
    description: 'When an enemy lands a hit, that enemy loses ATK ▼ and INT ▼.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'enemy', subjectRole: 'source' },
      effect: { kind: 'statDelta', target: 'triggerSubject', stat: ['attack', 'intelligence'], stages: -1 },
    },
  },
};

/** Whether a passive is a Burden — a cost the hero was born with, priced in its stat line. */
export function isBurden(passiveId: string): boolean {
  return passives[passiveId]?.burden === true;
}

// --- The Titan's Mark (every Titanspawn, docs/innate-passives.md §3) ---
//
// One a type, identical in shape: at each round end the spawn stands on the field it gains
// TITANS_MARK_FORCE of its own type's Force. The Force statuses are additive, never decay and
// survive a switch, so the stack climbs for as long as the creature stands — the Titan's clock in
// miniature, and the reason a Skirmish against spawn is a fight to end rather than to cycle.
// Active only (RoundEnded fires for owners on the field), the Pact Clock's shape since the bench
// came off it. Generated like the type Boons; Ink has none, the Titan does not mark itself.
// The spawn alone carry it, never a Guardian: measured (docs/innate-passives.md §8), a Marked
// champion in a 14-round fight took the Act 1 Guardian 92 -> 76% and the act 68 -> 56%, and
// leaving the champion bare put both back exactly — the seal is what keeps the Mark off it.
export const TITANS_MARK_FORCE = 5;

const MARK_TYPES: readonly TitanpactType[] = WHEEL_ELEMENTS;

const titansMarkPassives: Record<string, PassiveDefinition> = Object.fromEntries(
  MARK_TYPES.map((type) => {
    const id = `markOf${type}`;
    return [
      id,
      {
        id,
        name: `Ink Mark (${type})`,
        description: `Gains ${type} Force ${TITANS_MARK_FORCE}.`,
        reactive: {
          hook: 'RoundEnded',
          condition: { relativeTo: 'self' },
          effect: { kind: 'applyStatus', target: 'self', statusId: `${type}Force`, magnitude: TITANS_MARK_FORCE },
        },
      } satisfies PassiveDefinition,
    ];
  })
);

/** Type -> its Mark. A Titanspawn line carries the one for its type (titanspawn.ts); a Guardian does not — its seal keeps it off (enemies.ts). */
export const titansMarkFor: Partial<Record<TitanpactType, string>> = Object.fromEntries(MARK_TYPES.map((type) => [type, `markOf${type}`]));

/** Whether a passive is a Mark — the scouted chip and the nameplate read it as the Titan's, not the creature's. */
export function isTitansMark(passiveId: string): boolean {
  return passiveId in titansMarkPassives;
}

// --- The Elite's affixes (docs/guild-hall-overhaul.md §4): enemy-side only, in no pool ---
export const ELITE_WARD_SHARE = 0.2;

const eliteAffixPassives: Record<string, PassiveDefinition> = {
  eliteWarded: {
    id: 'eliteWarded',
    name: 'Warded',
    description: 'Gains Shield worth 20% HP.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Shield', magnitude: { kind: 'percentMaxHp', value: ELITE_WARD_SHARE } },
      oncePerFight: true,
    },
  },
  eliteSwift: {
    id: 'eliteSwift',
    name: 'Swift',
    description: 'Gains SPD ▲.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'speed', stages: 1 },
      oncePerFight: true,
    },
  },
  eliteVengeful: {
    id: 'eliteVengeful',
    name: 'Vengeful',
    description: 'Gains ATK ▲ INT ▲.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'ally', finishingBlow: true },
      effect: { kind: 'statDelta', target: 'self', stat: ['attack', 'intelligence'], stages: 1 },
    },
  },
};

/** A Doodle's role, where the role is a passive (docs/doodles.md §1). */
const rolePassives: Record<string, PassiveDefinition> = {
  fuse: {
    id: 'fuse',
    name: 'Fuse',
    description: 'Burns both foes.',
    reactive: {
      hook: 'Fainted',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Burn' },
    },
  },
  // The Forest's Popper: whoever lands the knockout loses the round.
  flash: {
    id: 'flash',
    name: 'Flash',
    description: 'Dazes both foes.',
    reactive: {
      hook: 'Fainted',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Daze' },
    },
  },
  // The Hexer's: every hit leaves a Bleed for its partner to read.
  barbed: {
    id: 'barbed',
    name: 'Barbed',
    description: 'Target Bleeds.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Bleed' },
    },
  },
  // The Storm Coast's Hexer: Barbed's shape with the Coast's mark.
  static: {
    id: 'static',
    name: 'Static',
    description: 'Target is Runed.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Rune' },
    },
  },
  // The Blighted Shrine's Hexer: its mark is Poison, for Grim Harvest to read.
  taint: {
    id: 'taint',
    name: 'Taint',
    description: 'Target is Poisoned.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Poison' },
    },
  },
  // The Blighted Shrine's Popper: its fall leaves both foes open to a Mind partner's spread.
  haunting: {
    id: 'haunting',
    name: 'Haunting',
    description: 'Haunts both foes.',
    reactive: {
      hook: 'Fainted',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Haunt' },
    },
  },
  // The Necropolis's Hexer: every hit Haunts, for its own Séance and a Spirit partner's spread.
  wail: {
    id: 'wail',
    name: 'Wail',
    description: 'Target is Haunted.',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source' },
      effect: { kind: 'applyStatus', target: 'triggerTarget', statusId: 'Haunt' },
    },
  },
  // The Necropolis's Popper: its fall leaves both foes Frozen for its partner's Glaciate.
  shiver: {
    id: 'shiver',
    name: 'Shiver',
    description: 'Freezes both foes.',
    reactive: {
      hook: 'Fainted',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Freeze' },
    },
  },
  // The Holy Sanctum's Swelling: its hymn builds, and every Light cast swings with it.
  chorus: {
    id: 'chorus',
    name: 'Chorus',
    description: 'Gains INT ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  // The Holy Sanctum's Popper: its fall Renews the partner it leaves behind.
  martyr: {
    id: 'martyr',
    name: 'Martyr',
    description: 'Partner is Renewed.',
    reactive: {
      hook: 'Fainted',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'ally', statusId: 'Renew' },
    },
  },
  // Runepeak's Swelling: it rides the peak's wind, and is first to act the longer it stands.
  thermal: {
    id: 'thermal',
    name: 'Thermal',
    description: 'Gains SPD ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'speed', stages: 1 },
    },
  },
  // Runepeak's Popper: its fall writes a Rune on both foes, for its partner's Overwrite.
  runeburst: {
    id: 'runeburst',
    name: 'Runeburst',
    description: 'Both foes are Runed.',
    reactive: {
      hook: 'Fainted',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Rune' },
    },
  },
  // The Clockwork Vault's Swelling: a magical one, wound tighter every round.
  woundUp: {
    id: 'woundUp',
    name: 'Wound Up',
    description: 'Gains INT ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'intelligence', stages: 1 },
    },
  },
  // The Clockwork Vault's Popper: its fall scares both foes out of every raise they held.
  jumpscare: {
    id: 'jumpscare',
    name: 'Jumpscare',
    description: 'Both foes are Sundered.',
    reactive: {
      hook: 'Fainted',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'activeEnemies', statusId: 'Sunder' },
    },
  },
  // The Storm Coast's Swelling: its walls rise, and Body Blow swings with them.
  sediment: {
    id: 'sediment',
    name: 'Sediment',
    description: 'Gains DEF ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'defense', stages: 1 },
    },
  },
  // The Swelling's: it outgrows whoever stalls.
  temper: {
    id: 'temper',
    name: 'Temper',
    description: 'Gains ATK ▲.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self' },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', stages: 1 },
    },
  },
};

/** One a field: the Elite's lead sets it as the fight opens, and never again. */
const eliteFieldPassives: Record<string, PassiveDefinition> = Object.fromEntries(
  Object.values(fieldEffects)
    .filter((field) => field.id !== 'witheringGaze')
    .map((field) => {
      const id = `eliteOpens_${field.id}`;
      return [
        id,
        {
          id,
          name: field.name,
          description: `Set ${field.name}.`,
          reactive: { hook: 'SwitchedIn', condition: { relativeTo: 'self' }, effect: { kind: 'setFieldEffect', fieldEffectId: field.id }, oncePerFight: true },
        } satisfies PassiveDefinition,
      ];
    })
);

/** Field id -> the passive that opens an Elite on it. */
export const eliteOpeningFieldPassiveFor: Record<string, string> = Object.fromEntries(Object.keys(eliteFieldPassives).map((id) => [id.slice('eliteOpens_'.length), id]));

// --- The Titan's pieces (HeroDefinition.passiveIds, docs/titan-eyes.md §10) ---
//
// Innate to the Herald and the Eyes, in no pool: a piece of the Titan is the only thing that ever
// holds one. The Standard and the Ward hold a Guardian behind its company; the lines are the Hands'.
export const HERALDS_STANDARD_ID = 'heraldsStandard';
/** The Herald's ward on every Guardian in a Long Winter (docs/cycles.md §3, run/encounters.ts). */
export const TITANS_WARD_ID = 'titansWard';
export const LAID_BARE_ID = 'laidBare';
/** The Hands' lines (docs/the-last-page.md): the first as they rise, another every `INK_LINE_CADENCE` rounds. */
export const WRITES_THE_LINE_ID = 'writesTheLine';
export const WRITES_AGAIN_ID = 'writesAgain';
export const INK_LINE_CADENCE = 3;

const titanPassives: Record<string, PassiveDefinition> = {
  [WRITES_THE_LINE_ID]: {
    id: WRITES_THE_LINE_ID,
    name: 'Once Upon a Time',
    description: 'Write the first line: a chapter you crossed. His attacks take its type, and its field is set.',
    metamorphicFaces: 2,
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'writeLine' },
    },
  },

  [WRITES_AGAIN_ID]: {
    id: WRITES_AGAIN_ID,
    name: 'The Next Line',
    description: 'Write the next chapter: his attacks take its type, and its field is set.',
    reactive: {
      hook: 'RoundEnded',
      condition: { relativeTo: 'self', everyNRounds: INK_LINE_CADENCE },
      effect: { kind: 'writeLine' },
    },
  },

  [TITANS_WARD_ID]: {
    id: TITANS_WARD_ID,
    name: "The Titan's Ward",
    description: 'While any of its company still stands, every move aimed at this Guardian turns away and no affliction can touch it.',
    wardedWhileCompanyStands: true,
  },
  [HERALDS_STANDARD_ID]: {
    id: HERALDS_STANDARD_ID,
    name: "Herald's Standard",
    description: 'While any of its company still stands, every move aimed at the Herald turns away and no affliction can touch it.',
    wardedWhileCompanyStands: true,
  },
  [LAID_BARE_ID]: {
    id: LAID_BARE_ID,
    name: 'Red Pen',
    description: "Every raised stat on the other side, field and bench, falls back to normal.",
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'clearRaisedStages', target: 'everyEnemy' },
    },
  },
};

/**
 * Charge refills (docs/charges.md phase 4): Boons offered only while a roster hero holds a move
 * they can refill (src/run/boons.ts chargeBoonFits). First-pass figures.
 */
export const chargeBoonPassives: Record<string, PassiveDefinition> = {
  riposte: {
    id: 'riposte',
    name: 'Riposte',
    description: "When this hero's Barrier turns a move away, its guard gets a Charge back. Twice a fight.",
    reactive: {
      hook: 'MoveGuarded',
      condition: { relativeTo: 'self', eventFieldEquals: { statusId: 'Barrier' } },
      effect: { kind: 'restoreCharge', target: 'self', amount: 1, moveTag: 'guard' },
      maxFiresPerFight: 2,
    },
  },
  grimResolve: {
    id: 'grimResolve',
    name: 'Grim Resolve',
    description: "When this hero's partner is knocked out, every move of this hero's with Charges gets one back.",
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'ally', finishingBlow: true },
      effect: { kind: 'restoreCharge', target: 'self', amount: 1 },
    },
  },
  deepBreath: {
    id: 'deepBreath',
    name: 'Deep Breath',
    description: "Every move of this hero's with Charges gets one back.",
    reactive: {
      hook: 'Rested',
      condition: { relativeTo: 'self' },
      effect: { kind: 'restoreCharge', target: 'self', amount: 1 },
    },
  },
};

/**
 * Family Force Boons (docs/edge-and-aim.md): offered only while a roster hero holds a move of the
 * family they power (src/run/boons.ts familyBoonFits). First-pass figures.
 */
export const familyBoonPassives: Record<string, PassiveDefinition> = {
  whetstone: {
    id: 'whetstone',
    name: 'Whetstone',
    description: 'Gains Edge 10.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Edge', magnitude: 10 },
    },
  },
  votive: {
    id: 'votive',
    name: 'Votive',
    description: 'Gains Grace 10.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Grace', magnitude: 10 },
    },
  },
  fletching: {
    id: 'fletching',
    name: 'Fletching',
    description: 'Gains Aim 10.',
    reactive: {
      hook: 'SwitchedIn',
      condition: { relativeTo: 'self' },
      effect: { kind: 'applyStatus', target: 'self', statusId: 'Aim', magnitude: 10 },
    },
  },
};

export const passives: Record<string, PassiveDefinition> = {
  ...fixturePassives,
  ...chargeBoonPassives,
  ...familyBoonPassives,
  ...equipmentPassives,
  ...eventPassives,
  ...typeDamagePassives,
  ...fieldHeraldPassives,
  ...evolutionPassives,
  ...pathPassives,
  ...innatePassives,
  ...masteredInnatePassives,
  ...titansMarkPassives,
  ...titanPassives,
  ...eliteAffixPassives,
  ...eliteFieldPassives,
  ...rolePassives,
};

/**
 * The Boon node's pool (`src/run/boons.ts`). Equipment and event passives are the roster-agnostic
 * half — every one is live on any hero — and the type-locked half joins per run, filtered to the
 * types the roster actually fields. Evolution passives and Classes are deliberately absent: an
 * Evolution path's passive IS that path's identity, and a Class has its own node.
 */
export const boonPassives: Record<string, PassiveDefinition> = { ...equipmentPassives, ...eventPassives };

/**
 * What a passive costs when an ITEM grants it, in RARITY_BUDGET points (multiples of 5).
 * equipmentBudgetProblems fails on any equipment-granted passive missing here. Relics are
 * not priced through this. Anchor: 40 = a 20% type-locked damage multiplier.
 *
 * Roughly DOUBLED with the 2026-09-06 budget pass, and that is not just tracking inflation:
 * almost everything here is percentage-shaped or unbounded — a 20% multiplier, a share of
 * damage healed, a stack that grows all fight — so what it is worth rises with the stat line
 * around it, and the stat lines tripled. Left at the old figures a Mythic would clear the
 * effect floor for 18% of its budget and still be a stat stick.
 */
/**
 * What a granted passive costs an item's rarity budget. FLAT at AWAKENING_COST for every entry
 * (2026-09-07, per user direction): a family's Awakening has one magnitude (Mythic only since
 * 2026-10-15), so there is no per-tier magnitude to price and no reason for one passive to cost more
 * than another *as an item component*. It replaced a 30/50 spread.
 *
 * The magnitudes themselves were set under that old spread — Vengeful Emblem was priced at 50 and
 * Purifying Ward at 30, and they now cost the same — so they owe a balance sweep before playtest
 * (docs/equipment.md §2 "The inherited magnitudes owe a balance pass").
 *
 * Only ITEM-granted passives appear here. The type-locked damage passives left the item catalog
 * with the generated type gear (element is the enchantment axis now) and live on the Boon node,
 * which is a reward rather than a priced component.
 */
export const AWAKENING_COST = 20;

/** The strong item cards: a knockout refused, a whole class of harm refused, or a payout every round. */
const STRONG_ITEM_CARDS = ['phoenixFeather', 'lastLight', 'anchored', 'purified', 'dragonscale', 'plagueMask', 'warDrum'];

export const PASSIVE_ITEM_COST: Readonly<Record<string, number>> = Object.fromEntries([
  ...[
    'sunder',
    'bloodthirst',
    'vengefulEmblem',
    'impale',
    'marksman',
    'overchannel',
    'quickening',
    'purifyingWard',
    'arcaneReservoir',
    'wardensVigil',
    'secondSkin',
    'barbs',
    'manaWard',
    'attunement',
    'rallyingStandard',
    'rally',
    'moonrise',
    'imposingPresence',
    'oakenGuard',
    'trophy',
    'emberTouch',
    'rimeNeedle',
    'bedroll',
    'sentryHorn',
    'fieldDressing',
    'mirrorShard',
    'executioner',
    'reaper',
    'breaker',
    'outrun',
    'butcher',
    'kindler',
    'satchel',
    'everfull',
    ...Object.values(FIELD_HERALD_NAMES).map((herald) => herald.id),
  ].map((id) => [id, AWAKENING_COST] as const),
  ...STRONG_ITEM_CARDS.map((id) => [id, 2 * AWAKENING_COST] as const),
]);
