// The event contract (docs/architecture.md): typed, serializable, replayable plain data.
// One event = one thing that happened (DamageDealt and Fainted are always separate, even on a lethal hit).

import type { Combatant, Side, DamageCategory } from './state';
import type { FieldEffectId, InkLine, PassiveId, SelfHpCost, StatDelta, StatusId, StatusRemovalReason, TypeId } from './content';

interface BaseEvent {
  round: number;
}

export interface RoundStartedEvent extends BaseEvent {
  type: 'RoundStarted';
}

/** One declared action in the order the round resolves it; a switch or a Rest carries its own bracket (priority.ts). */
export interface RoundOrderEntry {
  combatantId: string;
  kind: 'move' | 'switch' | 'rest' | 'item';
  /** The bracket sorted on — a random bracket already rolled, a switch +Infinity, a Rest -Infinity. */
  priority: number;
  speed: number;
}

/** The whole round's resolve order, settled before anything resolves — the view's readout of who acts when. */
export interface RoundOrderedEvent extends BaseEvent {
  type: 'RoundOrdered';
  order: RoundOrderEntry[];
  /** Sorted slowest first: within a bracket the slower combatant went first. */
  reversedSpeed: boolean;
}

/** An item's trigger filled its meter and its payoff fired on its own; the move's payload follows. Stands in for MoveUsed, so a cast passive does not read it. */
export interface ItemFiredEvent extends BaseEvent {
  type: 'ItemFired';
  combatantId: string;
  itemId: string;
  moveId: string;
  damaging: boolean;
}

/** An item's meter moved: filled by its trigger, or emptied by firing (docs/item-triggers.md). `charge` is the trigger's count. */
export interface ItemChargeChangedEvent extends BaseEvent {
  type: 'ItemChargeChanged';
  combatantId: string;
  itemId: string;
  previous: number;
  next: number;
  charge: number;
}

export interface TurnStartedEvent extends BaseEvent {
  type: 'TurnStarted';
  combatantId: string;
}

export interface MoveDeclaredEvent extends BaseEvent {
  type: 'MoveDeclared';
  combatantId: string;
  moveId: string;
  targetCombatantIds: string[];
}

export interface MoveUsedEvent extends BaseEvent {
  type: 'MoveUsed';
  combatantId: string;
  moveId: string;
  /** What was actually paid (state.ts effectiveManaCost). */
  manaSpent: number;
  /** Authored cost minus what was paid: positive for a discount, NEGATIVE for a surcharge (manaSurcharge). Absent (not 0) otherwise. */
  manaDiscount?: number;
  /** A damage-kind move (MoveDefinition.kind === 'damage'); a MoveUsed passive reads it. */
  damaging: boolean;
}

export interface DamageDealtEvent extends BaseEvent {
  type: 'DamageDealt';
  sourceCombatantId: string;
  targetCombatantId: string;
  moveId: string;
  /** This hit knocked the target out. A passive's `finishingBlow` reads it. */
  finishing?: true;
  /** What HP lost. */
  amount: number;
  /** What the target's Shield took first (docs/shield.md §3.3); absent when no Shield was held. A fully absorbed hit is amount 0. */
  absorbed?: number;
  category: DamageCategory;
  moveType: TypeId;
  typeMult: number;
  isCrit: boolean;
  variance: number;
  // Formula terms below are carried for the Battle Log's math readout (formatEvent.ts); the engine only applies `amount`.
  basePower: number;
  /** Elemental Force's addition to basePower (0 if none), added BEFORE the multiplier chain. */
  elementalForceBonus: number;
  /** conditionalPower's multiplier, 1 when none. Applied to basePower BEFORE elementalForceBonus is added. */
  basePowerMultiplier: number;
  offStat: number;
  defStat: number;
  ratio: number;
  stab: number;
  critMultiplier: number;
  multiplierTerm: number;
  modifiers: readonly { source: string; amount: number }[];
  /** Set when this target was added by a spread-trigger status (Haunt) rather than the move's own TargetMode. */
  viaStatusId?: StatusId;
  /** Set when the damage body was retributionPercent; every formula term is then its identity value (basePower 0). */
  retribution?: { damageTaken: number; percent: number };
  /** The self-inflicted recoil hit (recoilPercent): source and target are both the caster; formula terms are identity values. */
  recoil?: { damageDealt: number; percent: number };
  /** The self-inflicted selfHpCost hit — same shape as `recoil`, carrying the authored mode. */
  selfCost?: { mode: SelfHpCost['mode']; amount: number };
}

export interface HpChangedEvent extends BaseEvent {
  type: 'HpChanged';
  combatantId: string;
  previousHp: number;
  newHp: number;
  maxHp: number;
}

export interface StatChangedEvent extends BaseEvent {
  type: 'StatChanged';
  combatantId: string;
  stat: string;
  /** What landed — in steps when `stages`, else flat points. */
  delta: number;
  /** A move's stage change (docs/stat-stages.md): `delta` and `newValue` count steps on Combatant.statStages. Absent = a flat change on statModifiers (a passive, a derived grant, MP Regen). */
  stages?: true;
  /** The limit took some or all of the change (±5 steps, or the flat band); `delta` is what landed, and may be 0. */
  capped?: boolean;
  newValue: number;
  /** Who made the change: the caster of the move, or the owner of the passive (Witch's Brew reads it). Absent on a change nobody made. */
  sourceCombatantId?: string;
}

export interface HealedEvent extends BaseEvent {
  type: 'Healed';
  sourceCombatantId: string;
  targetCombatantId: string;
  moveId: string;
  amount: number;
  // Healing-formula terms for the log. Absent on a drain heal, which never ran the formula.
  healPower?: number;
  wisdomMult?: number;
  stab?: number;
  /** The active Field Effect's healMultiplier (Sanctuary); 1 with none up. Absent on a drain. */
  fieldMult?: number;
  /** Present iff this heal came from a drainPercent rider. `targetCombatantId` is the drainer; this says whose HP it came from. */
  drain?: { fromCombatantId: string; damageDealt: number; percent: number };
  /** The field refused this heal (Blood Moon on a Bleeding hero): `amount` is 0. */
  blocked?: true;
}

export interface StatusAppliedEvent extends BaseEvent {
  type: 'StatusApplied';
  combatantId: string;
  /** The mover for a rider, the owner for a passive. Absent = nobody in particular; a source-role passive never matches it. */
  sourceCombatantId?: string;
  statusId: StatusId;
  magnitude?: number;
  duration?: number;
  /** A Shield held at the holder's max HP (docs/shield.md §3.1); `magnitude` is the pool that stands, and may equal what it was. */
  capped?: boolean;
}

export interface StatusTickedEvent extends BaseEvent {
  type: 'StatusTicked';
  combatantId: string;
  statusId: StatusId;
  /** 'duration' = a countdown tick (Poison/Provoke), no HP change. Daze never ticks — it is cleared wholesale at end of round. */
  kind: 'damage' | 'heal' | 'duration';
  /** HP applied by this tick (pre-decay magnitude, or Bleed's flat %). 0 for 'duration'. */
  amount: number;
  /** Magnitude-shape only: the value AFTER decay (a trailing StatusRemoved means it reached 0). */
  newMagnitude?: number;
  /** Duration-shape only: the value AFTER the countdown. */
  newDuration?: number;
  /** A heal the field refused (Blood Moon): `amount` is 0, the charge still spent. */
  blocked?: true;
}

export interface StatusRemovedEvent extends BaseEvent {
  type: 'StatusRemoved';
  combatantId: string;
  statusId: StatusId;
  reason: StatusRemovalReason;
  /** What the status held when it went — the magazine a broadside spent, so the view can draw that many. Absent on a shapeless status. */
  magnitude?: number;
  /** 'broken' only: the striker whose hit emptied the Shield. */
  sourceCombatantId?: string;
}

/** A mark cashed in (a Rune going off, a timer set off) — always followed by StatusRemoved 'consumed' and its own HpChanged/Fainted. */
export interface StatusDetonatedEvent extends BaseEvent {
  type: 'StatusDetonated';
  combatantId: string;
  /** Who set it off; absent when nobody did. A source-role passive reads it. */
  sourceCombatantId?: string;
  statusId: StatusId;
  amount: number;
  /** What the target's Shield took of the burst — a detonation rides the hit (docs/shield.md §3.2). */
  absorbed?: number;
  /** How many the target held (the Rune). */
  stacks?: number;
  /** Steps this set-off laid on each stat, already multiplied by the stacks. */
  stages?: readonly StatDelta[];
  /** Mana taken off the target and given to whoever set it off. */
  manaStolen?: number;
}

/** A held passive's reaction firing, emitted ahead of the state changes it produces. One per stack. */
export interface PassiveTriggeredEvent extends BaseEvent {
  type: 'PassiveTriggered';
  combatantId: string;
  passiveId: PassiveId;
}

/** One target turned a move away — by a status (StatusDefinition.blocksIncomingMoves) or a ward (PassiveDefinition.wardedWhileCompanyStands); exactly one of the two is set. The move still resolves against anyone else it reached. */
export interface MoveGuardedEvent extends BaseEvent {
  type: 'MoveGuarded';
  /** The protected combatant. */
  combatantId: string;
  sourceCombatantId: string;
  moveId: string;
  statusId?: StatusId;
  passiveId?: PassiveId;
}

/** A status a side immunity turned away (PassiveDefinition.sideRefusesStatuses — Flameproof): refused on landing, or a held one kept from ticking. */
/** A stat change refused outright: a drop by Unshakeable (passiveId), a raise by Sunder (statusId). */
export interface StatRefusedEvent extends BaseEvent {
  type: 'StatRefused';
  combatantId: string;
  stat: string;
  passiveId?: PassiveId;
  statusId?: StatusId;
}

export interface StatusRefusedEvent extends BaseEvent {
  type: 'StatusRefused';
  /** The protected combatant. */
  combatantId: string;
  statusId: StatusId;
  /** The active ally whose passive refused it (may be the protected combatant itself); absent when a held status did. */
  holderCombatantId?: string;
  passiveId?: PassiveId;
  /** The held status that keeps it off (Sunder on a Shield). */
  byStatusId?: StatusId;
}

export interface ActionBlockedEvent extends BaseEvent {
  type: 'ActionBlocked';
  combatantId: string;
  /** 'noValidTarget': declared target no longer legal. 'targetStatusMissing': requiresTargetStatus unmet. 'switchBlocked': switchesUserOut pivot refused by lock-in or an empty bench — payload still landed, mana spent. 'moveUnavailable': no Charge left or a firstTurnOnly gate unmet (state.ts isMoveUsable) — no mana spent. */
  reason: 'dazed' | 'noValidTarget' | 'targetStatusMissing' | 'switchBlocked' | 'moveUnavailable';
}

export interface FaintedEvent extends BaseEvent {
  type: 'Fainted';
  combatantId: string;
  side: Side;
  koCount: number;
}

/** A knockout refused (Combatant.enduresLeft — Lingering, docs/innate-passives.md §7): the HpChanged before it left the holder at 1. */
export interface EnduredEvent extends BaseEvent {
  type: 'Endured';
  combatantId: string;
}

/** A manaSurcharge passive effect raised every price for this combatant (Deepgrip). `delta` is what landed under the cap, `total` the surcharge now held. */
export interface ManaSurchargedEvent extends BaseEvent {
  type: 'ManaSurcharged';
  combatantId: string;
  delta: number;
  total: number;
}

export interface SwitchedInEvent extends BaseEvent {
  type: 'SwitchedIn';
  side: Side;
  slot: 0 | 1;
  outCombatantId: string | null;
  inCombatantId: string;
}

export interface BenchRegenTickedEvent extends BaseEvent {
  type: 'BenchRegenTicked';
  combatantId: string;
  hpRegen: number;
  newHp: number;
  maxHp: number;
  /** Always 0 — vestigial; mana regen is ManaRegenTicked. Kept for event-shape stability. */
  manaRegen: number;
}

/** A declared Rest resolved. Always followed by the ManaChanged carrying the refill. */
export interface RestedEvent extends BaseEvent {
  type: 'Rested';
  combatantId: string;
  /** Mana the Rest actually restored — 0 when the pool was already full or in overflow. What Mana Ward's Shield reads. */
  manaRestored: number;
}

/** Spent Charges given back to one move (a restoreCharge passive). Never past the move's count. */
export interface ChargeRestoredEvent extends BaseEvent {
  type: 'ChargeRestored';
  combatantId: string;
  moveId: string;
  restored: number;
  chargesLeft: number;
}

export interface ManaChangedEvent extends BaseEvent {
  type: 'ManaChanged';
  combatantId: string;
  previousMana: number;
  newMana: number;
  maxMana: number;
}

/** A manaGrant landing — its own event because ManaChanged is omitted from the Battle Log. `newMana` may exceed `maxMana` (docs/mana.md "Overflow"). */
export interface ManaGrantedEvent extends BaseEvent {
  type: 'ManaGranted';
  sourceCombatantId: string;
  targetCombatantId: string;
  /** Absent when a PASSIVE granted the mana rather than a move. */
  moveId?: string;
  /** Never clamped — a full-pool target receives all of it. */
  amount: number;
  previousMana: number;
  newMana: number;
  maxMana: number;
  /** `max(0, newMana - maxMana)`. */
  overflow: number;
}

/** Round-boundary mana regen (manaRegen.ts), active and bench alike. */
export interface ManaRegenTickedEvent extends BaseEvent {
  type: 'ManaRegenTicked';
  combatantId: string;
  manaRegen: number;
  newMana: number;
  maxMana: number;
}

/** A Field Effect set newly (previous null) or overriding another. Never emitted for a no-op re-application. */
export interface FieldEffectSetEvent extends BaseEvent {
  type: 'FieldEffectSet';
  fieldEffectId: FieldEffectId;
  previousFieldEffectId: FieldEffectId | null;
}

/** The Inkmaster wrote a line (PassiveEffect 'writeLine'): the writer's attacks take its type; a FieldEffectSet follows when the line carries a field. */
export interface LineWrittenEvent extends BaseEvent {
  type: 'LineWritten';
  combatantId: string;
  line: InkLine;
}

/** The active Field Effect's countdown ticked but did not reach 0. */
export interface FieldEffectTickedEvent extends BaseEvent {
  type: 'FieldEffectTicked';
  fieldEffectId: FieldEffectId;
  roundsRemaining: number;
  /** A move moved the clock on (MoveDefinition.advancesField), rather than the round ending. */
  hastened?: true;
}

/** A field a hero couldn't set, held off by a status on it (FieldEffectDefinition.locksSettersWith). */
export interface FieldEffectRefusedEvent extends BaseEvent {
  type: 'FieldEffectRefused';
  combatantId: string;
  /** The field it tried to set. */
  fieldEffectId: FieldEffectId;
  /** The field that stands, and the status that let it. */
  activeFieldEffectId: FieldEffectId;
  statusId: StatusId;
}

/** A field's clock ran out and struck (FieldEffectDefinition.strikesAtEnd): one beat before the HpChanged/Fainted stream it causes; empty when nobody held the status. */
export interface FieldEffectStruckEvent extends BaseEvent {
  type: 'FieldEffectStruck';
  fieldEffectId: FieldEffectId;
  statusId: StatusId;
  combatantIds: string[];
}

/** The active Field Effect's countdown reached 0 and it cleared. */
export interface FieldEffectExpiredEvent extends BaseEvent {
  type: 'FieldEffectExpired';
  fieldEffectId: FieldEffectId;
}


/** The active Field Effect draining the field (FieldEffectDefinition.drainsPercentMaxHp) — one beat for the whole board, before the HpChanged/Fainted stream it causes, on the Pact Clock's terms. */
export interface FieldEffectDrainedEvent extends BaseEvent {
  type: 'FieldEffectDrained';
  fieldEffectId: FieldEffectId;
  /** Fraction of max HP every non-exempt active combatant loses on this tick. */
  fraction: number;
}

/** A side stands down to its last hero: the Inkmaster's reinforcement countdown begins (inkmaster.ts). */
export interface InkCountdownEvent extends BaseEvent {
  type: 'InkCountdown';
  side: Side;
  /** Rounds to the first reinforcement, and between each after. */
  rounds: number;
}

/** The Inkmaster draws a reinforcement in for `side`; a SwitchedIn follows when it takes a slot. */
export interface InkSummonedEvent extends BaseEvent {
  type: 'InkSummoned';
  side: Side;
  combatantId: string;
  /** The body as it enters, so a view replaying the stream can place it. */
  combatant: Combatant;
}

/** The Inkmaster closes a fight nobody could end (inkmaster.ts CLOSE_ROUND), giving it to `winner`. */
export interface FightClosedEvent extends BaseEvent {
  type: 'FightClosed';
  winner: Side;
}

/** The Inkmaster inks a side's heroes on the field a stage stronger; their StatChanged follow. */
export interface InkedEvent extends BaseEvent {
  type: 'Inked';
  side: Side;
  combatantIds: string[];
}

export interface RoundEndedEvent extends BaseEvent {
  type: 'RoundEnded';
}

export type CombatEvent =
  | RoundStartedEvent
  | RoundOrderedEvent
  | TurnStartedEvent
  | MoveDeclaredEvent
  | MoveUsedEvent
  | ItemFiredEvent
  | ItemChargeChangedEvent
  | DamageDealtEvent
  | HealedEvent
  | HpChangedEvent
  | StatChangedEvent
  | StatusAppliedEvent
  | StatusTickedEvent
  | StatusRemovedEvent
  | StatRefusedEvent
  | StatusDetonatedEvent
  | PassiveTriggeredEvent
  | ActionBlockedEvent
  | MoveGuardedEvent
  | StatusRefusedEvent
  | FaintedEvent
  | EnduredEvent
  | SwitchedInEvent
  | ManaSurchargedEvent
  | BenchRegenTickedEvent
  | RestedEvent
  | ChargeRestoredEvent
  | ManaChangedEvent
  | ManaGrantedEvent
  | ManaRegenTickedEvent
  | FieldEffectSetEvent
  | LineWrittenEvent
  | FieldEffectTickedEvent
  | FieldEffectRefusedEvent
  | FieldEffectStruckEvent
  | FieldEffectExpiredEvent
  | FieldEffectDrainedEvent
  | InkCountdownEvent
  | InkSummonedEvent
  | InkedEvent
  | FightClosedEvent
  | RoundEndedEvent;
