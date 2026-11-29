// The status vocabulary (docs/conditions.md) as data — statusEngine.ts reads these flags
// generically. Elemental Force is one persistent, positive magnitude status per type
// (`${Type}Force`), adding its magnitude as flat BasePower to that type's moves.

import type { StatusDefinition } from '../engine/content';
import { TYPES, type TitanpactType } from './typechart';

function elementalForceStatus(type: TitanpactType): StatusDefinition {
  return {
    id: `${type}Force`,
    name: `${type} Force`,
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'additive',
    clearsOnSwitch: false,
    positive: true,
    forceType: type,
    pipeline: 'basePower',
    description: `Adds its magnitude as flat Base Power to every ${type}-type move this hero uses.`,
  };
}

export const statuses: Record<string, StatusDefinition> = {
  Burn: {
    id: 'Burn',
    name: 'Burn',
    adjective: 'Burning',
    shape: 'duration',
    ticksAtEndOfRound: true,
    decay: 'none',
    // docs/timed-statuses.md: a fire that dies down over three rounds; a new Burn lights it again.
    stacking: 'none',
    clearsOnSwitch: true,
    clearsOnRest: true,
    pipeline: 'dot',
    fixedMagnitude: true,
    timed: { tickPercents: [15, 8, 4] },
    description:
      'Burns for 15% of max HP at the end of the round, then 8%, then 4%, and goes out. Another Burn lights it again at 15%. Rest, Cleanse or switching puts it out.',
  },
  Bleed: {
    id: 'Bleed',
    name: 'Bleed',
    adjective: 'Bleeding',
    shape: 'boolean',
    ticksAtEndOfRound: true,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: false,
    pipeline: 'dot',
    flatPercentOfMaxHp: 0.06,
    description: "End of round: deal 6% of the target's max HP.",
  },
  Freeze: {
    id: 'Freeze',
    name: 'Freeze',
    adjective: 'Frozen',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: true,
    pipeline: 'control',
    description: 'Halves Speed. Cleared by switching.',
  },
  // Flinch: no magnitude, gone at the end of the round it lands in. resolveRound reads it live,
  // so it only bites when the applier moved first — Speed/priority is its whole price.
  Daze: {
    id: 'Daze',
    name: 'Daze',
    adjective: 'Dazed',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    // Unreachable today (switches resolve before every move) but still the correct value.
    clearsOnSwitch: true,
    clearsAtEndOfRound: true,
    pipeline: 'control',
    description: "Can't attack for the rest of the round, but can still switch or Rest. Gone when the round ends.",
  },
  Barrier: {
    id: 'Barrier',
    name: 'Barrier',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    // Cannot be banked on the bench, and gone when the round ends — a guard is one round's
    // decision, never a wall the holder walks around behind.
    clearsOnSwitch: true,
    clearsAtEndOfRound: true,
    positive: true,
    blocksIncomingMoves: true,
    pipeline: 'none',
    description: 'Every move the far side aims at this hero turns away for the rest of the round. An ally can still reach them.',
  },
  // Bonus health off the caster's Defense (docs/shield.md): taken from by a move's hit before
  // HP is, never by a DoT, the Clock, a cost or recoil; lasts until broken; held at max HP.
  Shield: {
    id: 'Shield',
    name: 'Shield',
    adjective: 'Shielded',
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'additive',
    clearsOnSwitch: false,
    positive: true,
    pipeline: 'shield',
    description:
      "Bonus health, taken from before HP by a move's hit. Burn, Bleed, the Pact Clock, recoil and a move's own cost go straight through it. Lasts until a hit empties it, and can't hold more than this hero's max HP.",
  },
  // Ice Shell's marker beside the Shield it lands with: the striker whose hit breaks the
  // holder's Shield is Frozen, and the shell is spent. Inert without a Shield.
  IceShell: {
    id: 'IceShell',
    name: 'Ice Shell',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: false,
    positive: true,
    onShieldBroken: { statusId: 'Freeze' },
    pipeline: 'trigger',
    description: "Whoever's hit breaks this hero's Shield is Frozen. Spent when it fires.",
  },
  // docs/timed-statuses.md: on or off, three rounds; a new Renew sets the three back up.
  Renew: {
    id: 'Renew',
    name: 'Renew',
    adjective: 'Renewing',
    shape: 'duration',
    ticksAtEndOfRound: true,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: false,
    positive: true,
    pipeline: 'hot',
    fixedMagnitude: true,
    timed: { tickPercents: [10, 10, 10] },
    description:
      'Heals 10% of max HP at the end of each round for 3 rounds. Another Renew sets it back to 3. Persists through switching and Cleanse.',
  },
  Conduct: {
    id: 'Conduct',
    name: 'Conduct',
    adjective: 'Conducting',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    // Persists through switch — provisional; treated as a mark to cash in later.
    clearsOnSwitch: false,
    // Detonate-only: `triggerTypes` never auto-applies Conduct. It is planted by a move's own
    // statusApplication, or by a passive that plants it (Storm Drinker) — never by the detonation
    // pass itself (statusEngine.ts detonateTriggeredStatuses).
    triggerTypes: ['Storm', 'Iron', 'Mech'],
    detonateBonusPercentMaxHp: 0.15,
    pipeline: 'trigger',
    description:
      "The next Storm, Iron or Mech hit on this target deals an extra 15% of the target's max HP and consumes the mark.",
  },
  Poison: {
    id: 'Poison',
    name: 'Poison',
    adjective: 'Poisoned',
    shape: 'timer',
    ticksAtEndOfRound: true,
    decay: 'none',
    stacking: 'additiveMagnitudeFixedDuration',
    clearsOnSwitch: false,
    activeOnly: true,
    pipeline: 'timer',
    description:
      "Starts a 3-round timer, then deals X% max HP damage. Only counts down while the hero is active. Reapplying raises the X% without resetting the timer.",
  },
  Haunt: {
    id: 'Haunt',
    name: 'Haunt',
    adjective: 'Haunted',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: true,
    spreadTriggerTypes: ['Spirit', 'Mind'],
    passesOnFaint: true,
    pipeline: 'target',
    description: 'A Spirit or Mind attack on this hero also strikes its partner. When this hero falls, the Haunt passes to its partner. Cleared by switching.',
  },
  // Broadside's magazine (docs/innate-passives.md §7, Scallywag): one loaded a round on the bench, all
  // fired on the way in. A counter and nothing else — no tick, no decay, spent by the firing.
  Cannonball: {
    id: 'Cannonball',
    name: 'Cannonball',
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'additive',
    clearsOnSwitch: false,
    positive: true,
    pipeline: 'none',
    description: 'A cannonball loaded on the bench. Every one fires as this hero enters the battlefield.',
  },
  // Tixwick's stance (the Poised innate): the next strike goes a bracket early, then it is spent —
  // Ambush's consumption, carrying priority where Ambush carries power.
  Poised: {
    id: 'Poised',
    name: 'Poised',
    adjective: 'Poised',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: true,
    positive: true,
    consumedOnDamage: true,
    priorityBonus: 1,
    pipeline: 'none',
    description: 'The next attack this hero makes goes at +1 priority, then it is spent. No clock — it waits until it is used. Cleared by switching.',
  },
  // Ronin's Iaido: Poised for a Slice alone — it lifts and is spent only by a move tagged 'slice'.
  DrawnBlade: {
    id: 'DrawnBlade',
    name: 'Drawn Blade',
    shape: 'boolean',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: true,
    positive: true,
    consumedOnDamage: true,
    priorityBonus: 1,
    priorityBonusTag: 'slice',
    pipeline: 'none',
    description: 'The next Slice this hero makes goes at +1 priority, then it is spent. Cleared by switching.',
  },
  Ambush: {
    id: 'Ambush',
    name: 'Ambush',
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'additive',
    clearsOnSwitch: true,
    positive: true,
    forceAllTypes: true,
    consumedOnDamage: true,
    pipeline: 'basePower',
    description:
      'Adds its magnitude as flat Base Power to the next attack this hero lands, whatever the move type, then is spent. No clock — it waits until it is cashed. Cleared by switching, so it cannot be banked on the bench.',
  },
  // The family Forces (docs/edge-and-aim.md): Elemental Force with the element swapped for a move tag.
  Edge: {
    id: 'Edge',
    name: 'Edge',
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'additive',
    clearsOnSwitch: false,
    positive: true,
    forceTag: 'slice',
    pipeline: 'basePower',
    description: 'Adds its magnitude as flat Base Power to every Slice this hero uses, whatever its type.',
  },
  // Scrawl's Crescendo: a one-round Arcane Force, laid at a round's end and cleared at the next one's.
  Crescendo: {
    id: 'Crescendo',
    name: 'Crescendo',
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: true,
    clearsAtEndOfRound: true,
    positive: true,
    forceType: 'Arcane',
    pipeline: 'basePower',
    description: 'For this round, adds its magnitude as flat Base Power to every Arcane move this hero uses.',
  },
  // The heal Force: Elemental Force for HealPower rather than BasePower, on every heal move whatever its type.
  Grace: {
    id: 'Grace',
    name: 'Grace',
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'additive',
    clearsOnSwitch: false,
    positive: true,
    forceHeal: true,
    pipeline: 'basePower',
    description: 'Adds its magnitude to the Heal Power of every heal move this hero casts, whatever its type.',
  },
  Aim: {
    id: 'Aim',
    name: 'Aim',
    shape: 'magnitude',
    ticksAtEndOfRound: false,
    decay: 'none',
    stacking: 'additive',
    clearsOnSwitch: false,
    positive: true,
    forceTag: 'arrow',
    pipeline: 'basePower',
    description: 'Adds its magnitude as flat Base Power to every Arrow this hero looses, whatever its type.',
  },
  // The Titan's gaze (docs/titan-eyes.md §5): the mark a Regard needs. Duration 2 ticking at the
  // end of the round = the round the Gaze lands in and the whole of the next, so the telegraph is
  // on the board through one full command phase. Not consumed by the strike — two Eyes may
  // Regard one mark in a round, which is the trap the phase-2 Stare sets. Switching breaks it.
  Beheld: {
    id: 'Beheld',
    name: 'Underlined',
    adjective: 'Underlined',
    shape: 'duration',
    ticksAtEndOfRound: true,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: true,
    pipeline: 'none',
    description: "The Inkmaster has underlined this hero: a Strike Through is coming. Switching out rubs the line away; a Shield takes the hit first.",
  },
  Provoke: {
    id: 'Provoke',
    name: 'Provoke',
    adjective: 'Provoking',
    shape: 'duration',
    // Duration 1 ticking at END of round = exactly the round it was cast in.
    ticksAtEndOfRound: true,
    decay: 'none',
    stacking: 'none',
    clearsOnSwitch: true,
    redirectsSingleTargetEnemyMoves: true,
    pipeline: 'target',
    description:
      'Single-target enemy moves aimed at either hero on this side are redirected onto this hero instead. Spread moves are unaffected. Lasts until the end of the round it was used.',
  },
  ...Object.fromEntries(TYPES.map((type) => [`${type}Force`, elementalForceStatus(type)])),
};
