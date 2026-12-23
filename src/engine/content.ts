// Shared content vocabulary — the engine's contract with /src/data (docs/architecture.md).
// All acquirable content is pure data over these shapes; the engine never carries
// per-content logic. Extend a union only when content actually needs the member.

/** Opaque type-chart key; the 15 concrete types are data (src/data/typechart.ts). */
export type TypeId = string;

export type StatKey = 'hp' | 'attack' | 'defense' | 'intelligence' | 'wisdom' | 'speed' | 'manaPool' | 'mpRegen';

/** The seven a growth grade exists for: MP Regen is outside the 550 budget and outside every per-hero grant (src/run/growth.ts). */
export type GrowthStatKey = Exclude<StatKey, 'mpRegen'>;

/** Canonical listing order for the eight stats (re-exported by view/shared/StatBars.tsx). */
export const STAT_ORDER: readonly StatKey[] = ['hp', 'attack', 'defense', 'intelligence', 'wisdom', 'speed', 'manaPool', 'mpRegen'];

export interface StatLine {
  hp: number;
  attack: number;
  defense: number;
  intelligence: number;
  wisdom: number;
  speed: number;
  manaPool: number;
  mpRegen: number;
}

/** 2v2 targeting (docs/combat.md). */
export type TargetMode =
  | 'singleEnemy'
  | 'singleAlly'
  | 'self'
  | 'bothEnemies'
  | 'bothAllies'
  | 'allOthers'
  /** One combatant rolled at resolution from the bothAllies/bothEnemies pool (caster included on the ally side); targeting.ts resolveTargetsRolled, no view picker. */
  | 'randomAlly'
  | 'randomEnemy';

export type MoveCategory = 'physical' | 'magical';

/** Early/Mid/Late column of the move table (docs/authoring-moves.md §2); see MoveDefinition.tier. */
export type MoveTier = 'early' | 'mid' | 'late';

/** Opaque status-catalog key; the concrete statuses are data (src/data/statuses.ts). */
export type StatusId = string;

/** docs/conditions.md §1. 'timer' (Poison): magnitude builds, duration counts down only while active, detonates at zero. */
export type StatusShape = 'magnitude' | 'boolean' | 'duration' | 'timer';

/** How a re-application combines with the existing instance. */
export type StatusStacking =
  | 'additive'
  | 'none'
  | 'takeHigher'
  /** Poison: magnitude adds, duration holds — reapplying never resets the clock. */
  | 'additiveMagnitudeFixedDuration'
  /** Renew: magnitude adds, and the duration is refreshed to the longer of the two. */
  | 'additiveRefreshDuration';

/** Why a status left a combatant — carried on StatusRemovedEvent. */
export type StatusRemovalReason = 'decay' | 'expired' | 'switch' | 'rest' | 'cleanse' | 'consumed' | 'broken' | 'passed';

/** One record per status (docs/conditions.md); statusEngine.ts reads these flags generically. */
export interface StatusDefinition {
  id: StatusId;
  name: string;
  /** What its holder is, for a condition read on a move ("vs Burning"); absent, the name stands. */
  adjective?: string;
  shape: StatusShape;
  /** DoT/HoT/countdown tick point — locked to end of round (docs/conditions.md §7). */
  ticksAtEndOfRound: boolean;
  /** Post-tick decay for magnitude statuses: 'halve' toward 0, or 'none' (Poison builds until it detonates). */
  decay: 'halve' | 'none';
  stacking: StatusStacking;
  /** Cleared by switching to the bench (docs/conditions.md §4). */
  clearsOnSwitch: boolean;
  /** Removed unconditionally at the end of the round it was applied in (Daze = flinch, needs no number). Own pass after ticks; emits StatusRemoved 'expired'. */
  clearsAtEndOfRound?: boolean;
  /** The end-of-round tick is skipped while benched (Poison's timer stalls rather than clears). */
  activeOnly?: boolean;
  /** Never stripped by Cleanse (Renew, Ambush). */
  positive?: boolean;
  /**
   * The holder is skipped as a target of any move declared by the OPPOSING side — the whole
   * payload, damage and riders alike, resolves against everyone else instead (Barrier). An ally's
   * move still lands, which is what keeps a guard a defensive turn rather than an isolating one.
   * Applied after every redirect, so a Provoke pull onto a guarded hero fizzles too.
   */
  blocksIncomingMoves?: boolean;
  /** Boolean-shape DoT (Bleed): a fixed fraction of max HP per tick instead of a magnitude. */
  flatPercentOfMaxHp?: number;
  /**
   * A fixed run of round ends (Burn, Renew — docs/timed-statuses.md): the status lasts
   * `tickPercents.length` rounds, its k-th round end dealing (dot) or healing (hot)
   * `tickPercents[k]`% of the holder's max HP, then it is gone. No magnitude: every application
   * lands the same status and puts it back to its first round. `StatusInstance.duration` is rounds left.
   */
  timed?: { tickPercents: readonly number[] };
  /** The authored magnitude is what lands — never caster-scaled (statusMagnitude.ts magnitudeScales). */
  fixedMagnitude?: boolean;
  /** Removed when the holder Rests (Burn) — StatusRemoved 'rest'. */
  clearsOnRest?: boolean;
  /** The Rune: applications count up to this many and do nothing until something sets them off (statusEngine.ts setOffStacks). `StatusInstance.magnitude` is the count. */
  stacksTo?: number;
  /** What going off in full deals, in % of the holder's max HP, by how many it holds; a `boss` takes `bossShare` of it. */
  burst?: { percents: readonly number[]; bossShare: number };
  /** A hero of this type that Rests sets off every active enemy's stacks in full. */
  restSetsOffFor?: TypeId;
  /** Every application lands this many rounds, ticking at round ends; a re-application sets them back (Haunt, the Rune). */
  fixedDuration?: number;
  /** Haunt: the holder's moves resolve after everyone else's, whatever their bracket (priority.ts ACTS_LAST_BRACKET). */
  actsLast?: true;
  /** Poison: a dot that deals stepPercent% of max HP its first round end and stepPercent more each one after, held at capPercent. */
  rising?: { stepPercent: number; capPercent: number };
  /** Sunder: landing clears the holder's raised stages, and it can gain neither a raise nor a Shield while held (Combatant.raisesBlockedBy). */
  blocksRaises?: true;
  /** Landing takes this status off the holder as if a hit had emptied it (Sunder on Shield). */
  breaksStatus?: StatusId;
  /** Haunt: a singleEnemy damage move of one of these types aimed at the holder also strikes the holder's active partner (statusEngine.ts expandSpreadTargets). */
  spreadTriggerTypes?: readonly TypeId[];
  /** Haunt: when the holder is knocked out the status passes to its active partner, or, with none free, to the next hero to enter on that side (statusEngine.ts passFaintedStatuses). */
  passesOnFaint?: boolean;
  /** Provoke: every single-target move the OPPOSING side aims at this side lands on the holder — any kind. Own-side and spread moves untouched. */
  redirectsSingleTargetEnemyMoves?: boolean;
  /** Elemental Force: magnitude added to the BasePower of moves of this type BEFORE the multiplier chain — not a DamageModifier (damagePipeline.ts resolveElementalForceBonus). One status per type. */
  forceType?: TypeId;
  /** Ambush: a typeless Force — magnitude added to the BasePower of EVERY move the holder uses. Exclusive with forceType. */
  forceAllTypes?: boolean;
  /** Edge and Draw (docs/edge-and-aim.md): a family Force — magnitude added to the BasePower of every move carrying this tag, whatever its type. Exclusive with forceType and forceAllTypes. */
  forceTag?: MoveTag;
  /** Grace (docs/edge-and-aim.md §6): the heal Force — magnitude added to the HealPower of every heal move the holder casts, before Wisdom and STAB. */
  forceHeal?: true;
  /** Ambush: spent once the damage move that read it has resolved all of its hits, so a spread pays on every target and still costs one. */
  consumedOnDamage?: boolean;
  /** Raises the holder's DAMAGE moves by this many priority brackets while held (Poised; priority.ts actionPriority). Paired with consumedOnDamage, it is one early strike. */
  priorityBonus?: number;
  /** Narrows `priorityBonus` (and its consumedOnDamage spend) to moves carrying this tag (Drawn Blade: a Slice). */
  priorityBonusTag?: MoveTag;
  /**
   * Ice Shell (docs/shield.md §3.5): held beside a Shield, this status lands its rider on the
   * striker whose hit BREAKS the holder's Shield, then is consumed. Never fires on any other
   * removal; inert on a holder with no Shield.
   */
  onShieldBroken?: { statusId: StatusId; magnitude?: number; duration?: number };
  /** Where the effect is wired in. Engine-read only for 'timer' (MoveDefinition.detonatesStatus) and 'shield' (a pool taken from before HP — status/shield.ts, docs/shield.md). */
  pipeline: 'dot' | 'hot' | 'control' | 'timer' | 'trigger' | 'target' | 'basePower' | 'shield' | 'none';
  description?: string;
}

/** A fixed-magnitude status from equipment/relics (Elemental Force), applied once at fight build. */
export interface StatusGrant {
  statusId: StatusId;
  magnitude?: number;
}

/** A move's buff or debuff in STAGES (docs/stat-stages.md): steps of ×1.5 / ÷1.5 on (base + loadout), held at ±5. ATK, DEF, INT, WIS and SPD only. */
export interface StatDelta {
  stat: StatKey;
  /** Negative = down. */
  stages: number;
}

/** What a move does with the stacks its target holds (the Rune, docs/element-verbs.md §3d): spends them all, for any of these. */
export interface SetOff {
  statusId: StatusId;
  /** 'full' = the status's own `burst`; a list = this move's own % of max HP by stacks held. Rides the hit, so a Shield takes it. */
  burst?: 'full' | readonly number[];
  /** Landed on the holder once for each stack. */
  stages?: readonly StatDelta[];
  /** Mana moved from the holder to the caster for each stack, never more than the holder has. */
  manaSteal?: number;
}

/** A move's status rider (docs/conditions.md §5). Any move kind may carry one. */
export interface StatusApplication {
  statusId: StatusId;
  /** Required for magnitude-shape statuses. */
  magnitude?: number;
  /** Required for duration-shape statuses. */
  duration?: number;
  /** 'moveTarget' = the move's resolved targets; 'bothAllies' and the random modes resolve against the CASTER's side instead (the random modes roll after the move's own roll). */
  target: 'self' | 'moveTarget' | 'bothAllies' | 'randomAlly' | 'randomEnemy';
  /** Probability in [0, 1] the rider lands, rolled per resolved target; omitted = always, no RNG drawn. Gates only the rider — the move body always lands. */
  chance?: number;
}

/** Opaque passive-catalog key; concrete passives are data (src/data/passives.ts). */
export type PassiveId = string;

/**
 * Event types a reactive Passive may key off. SwitchedIn's subject is the INCOMING combatant
 * and fires for the opening lead too (passiveEngine.ts resolveBattleStartEntries).
 * StatChanged carries no source, so it is target-role only, and it is fed from a move's own
 * stat deltas — a stat change a PASSIVE caused does not chain into another passive.
 */
/** 'RoundEnded' fires once a round for every active owner, the owner its own subject (relativeTo 'self'); pair it with everyNRounds for a cadence. The last thing in the round, after the Clock. */
/** 'StatusDetonated' is a mark cashed in (a Rune going off; source = its writer); 'Rested' the Rest action, its `manaRestored` readable by matchTriggerAmount. */
/** 'SwitchedOut' reads a SwitchedIn whose OUTGOING combatant is the subject, and fires from the bench the owner has just reached (Ink) — never on a knockout's replacement, since a fainted owner reacts to nothing. */
/** 'MoveUsed' is a cast paid for, read after its payload and before any pivot; its subject is the caster, and `damaging` ('true' / 'false') is what eventFieldEquals reads (Poised). */
/** 'Endured' is a knockout refused (enduresOnce); its subject is the holder, read off a hit or a status tick — never the Pact Clock, which is no trigger source. */
/** 'RoundStarted' is RoundEnded's mirror, read before the round's first action (Cinder's Ironclad plate). 'FieldEffectSet' a field taking the board, by any setter; both are about nobody, so each active owner is its own subject, and `fieldEffectId` is what eventFieldEquals reads. */
/** 'ManaGained' reads every way mana arrives — a grant (move or passive), the round's regen, a Rest; its subject is the receiver and `manaGained` what landed (Zenith). */
/** 'ManaGranted' hears a grant alone — a move's or a passive's, never regen or a Rest (Surging Intellect). */
/** 'HpChanged' reads a hero's HP moving; pair it with `crossesHpBelow` (Pack Hunter). */
/** 'Fainted' is a knockout; its subject is the one knocked out, which alone hears its own fall from where it fell (a Popper's burst, docs/doodles.md §1). */
export type PassiveHook = 'Fainted' | 'HpChanged' | 'ManaGranted' | 'DamageDealt' | 'Healed' | 'StatusApplied' | 'StatusTicked' | 'StatusDetonated' | 'SwitchedIn' | 'SwitchedOut' | 'StatChanged' | 'RoundEnded' | 'Rested' | 'MoveUsed' | 'Endured' | 'ManaGained' | 'RoundStarted' | 'FieldEffectSet' | 'MoveGuarded' | 'StatusRemoved';

/** 'ally' = the owner's partner, not the owner. */
export type PassiveRelation = 'self' | 'ally' | 'enemy';

/** Declarative match against the triggering event — data, not a predicate. */
export interface PassiveTriggerCondition {
  relativeTo: PassiveRelation;
  /** Which combatant of the event `relativeTo` is measured against: 'target' (default) or 'source' (the actor). Only DamageDealt/StatusApplied carry a source — elsewhere a source-role passive never fires. */
  subjectRole?: 'target' | 'source';
  /** Every key must equal the event's same-named field (string compare), e.g. { statusId: 'Bleed', kind: 'damage' }. */
  eventFieldEquals?: Partial<Record<string, string>>;
  /** The named numeric event field must be > 0 — the only way to say "increased" rather than "changed" (Frozen Stone reads StatChanged.delta). */
  eventFieldPositive?: string;
  /** Its mirror: the named numeric event field must be < 0, i.e. "dropped" (Entanglement reads StatChanged.delta). */
  eventFieldNegative?: string;
  /** Fires only on rounds divisible by N, read off the event's `round` (the Eyes' Withering Gaze returning every third round). */
  everyNRounds?: number;
  /** Fires only at the end of every Nth consecutive round the OWNER has stood on the field (Crescendo); a switch restarts the count (Combatant.firstActionRound). */
  everyNRoundsOnField?: number;
  /** HpChanged only: fires when the subject goes from at-or-above this share of its max HP to below it (Pack Hunter: 0.5). */
  crossesHpBelow?: number;
  /** DamageDealt only: the hit knocked its target out (DamageDealtEvent.finishing). Rex's and Ursa's finishing blows. */
  finishingBlow?: true;
  /** The event's target-role combatant holds this status when the reaction is read (after the hit has landed). */
  eventTargetHasStatus?: StatusId;
  /** Every living active ally of the owner moves before every living active enemy on effective Speed, strictly — the slower side while the order is reversed (Kite's Outpace). */
  sideOutspeeds?: true;
  /** The event's move carries this tag (DamageDealt, MoveUsed — any event with a moveId). Quiver's Retrieve. */
  moveTag?: MoveTag;
  /** This field effect is on the board when the reaction is read, by any setter (Ashwing's Dawnfire under Sanctuary). */
  requiresFieldEffect?: FieldEffectId;
  /** The owner's Mana is at or past its pool when the reaction is read (Tempest's Stored Charge). */
  ownerManaFull?: true;
  /** The owner's Mana is under this share of its pool when the reaction is read (the Moon Locket's Moonrise). */
  ownerManaBelow?: number;
  /** A living active enemy of the owner holds this status when the reaction is read (Argus's Watchful). */
  anyEnemyHasStatus?: StatusId;
  /** The event's target is the owner itself — with a source-role, enemy-relative condition, "an enemy struck this hero" (Scree's Pangolin). */
  targetsOwner?: true;
  /** Its partner's mirror: the event's target is the owner's active partner (Cairn's Grave Watch). */
  targetsPartner?: true;
  /** The owner entered the fight holding both a physical and a magical attack (Combatant.mixedKit — Either Hand). */
  requiresMixedKit?: true;
}

/** matchTriggerAmount reads the triggering event's `field` (default 'amount'): Sanguine takes a tick's amount, Restorative Toxin a StatusApplied's magnitude. */
export type PassiveAmount =
  | { kind: 'flat'; value: number }
  | { kind: 'matchTriggerAmount'; field?: string; multiplier?: number }
  /** A share of the EFFECT TARGET's max HP (Feast: heal half of Ursa's own). Resolved where the target is known. */
  | { kind: 'percentMaxHp'; value: number }
  /** A share of the EFFECT TARGET's max Mana (Moonrise). manaGrant only. */
  | { kind: 'percentMaxMana'; value: number }
  /** The EFFECT TARGET's own effective stat right now, times `multiplier` (default 1) — a derived grant, landing unrounded and held by the fight ceiling like any other (Stampede doubling Tusk's Speed). statDelta only. */
  | { kind: 'targetStat'; stat: StatKey; multiplier?: number };

/**
 * 'triggerSubject' follows the condition's `subjectRole`; 'triggerTarget' is the event's
 * target-role combatant whatever the condition read — the defender of a DamageDealt — which
 * is the only way a source-role passive (Static Tide) reaches the hero it just hit.
 * 'ally' is the owner's ACTIVE partner and never the owner (Nature's Purification); it
 * resolves to nothing when the owner is alone on the field. 'bothAllies' is the owner and that
 * partner (Lion's Share). 'triggerTargetPartner' is the active partner of the event's target-role
 * combatant (Gallop: the foe beside the one struck).
 * 'activeEnemies' = every living ACTIVE enemy of the owner, resolved once per member, and
 * 'randomEnemy' is one of them drawn at resolution — the only passive target that costs RNG,
 * and it draws nothing unless a passive actually asks for it. Never the bench: an entry
 * passive must not tax uncommitted heroes.
 */
/** 'everyEnemy' is the opposing side's standing heroes, field and bench. */
export type PassiveEffectTarget = 'self' | 'ally' | 'bothAllies' | 'triggerSubject' | 'triggerTarget' | 'triggerTargetPartner' | 'activeEnemies' | 'everyEnemy' | 'randomEnemy';

/** The reactive effect primitives. */
export type PassiveEffect =
  /** `scaledBy` runs the amount through the heal formula's stat term off the OWNER (WisdomMult, no STAB — a passive has no move): Patch's Upkeep. */
  | { kind: 'heal'; target: PassiveEffectTarget; amount: PassiveAmount; scaledBy?: StatKey }
  /**
   * `magnitude` may read off the triggering event rather than being authored flat. `scaledBy`
   * multiplies it by the OWNER's stat on the status-magnitude formula's StatMult (no STAB — a
   * passive has no move to take it from): Boiler's Burn off Clockwork's Intelligence, the one
   * authored exception to "passive-applied magnitudes are flat" (docs/innate-passives.md §7).
   */
  /** `onlyIfAbsent` lands only on a receiver not already holding the status — it lights, never refreshes (a per-hit passive Burn). */
  | { kind: 'applyStatus'; target: PassiveEffectTarget; statusId: StatusId; magnitude?: number | PassiveAmount; duration?: number; scaledBy?: StatKey; maxMagnitude?: number; onlyIfAbsent?: true; /** A rising status already running climbs one step (Barbs+). */ deepens?: true; /** Lands only on a target already holding this (Brushfire Dazes the Burning). */ onlyWithStatus?: StatusId }
  /**
   * One stat, or several sharing an amount (Afterglow's Attack and Intelligence) — one StatChanged
   * each. A PassiveAmount reads the event (Neuroplastic: the Wisdom an enemy just lost).
   * `permanent` lands it this fight AND banks it on Combatant.permanentStatGains, which a won
   * fight writes onto RosterEntry.bonusStatGrants (run/runProgress.ts recordPermanentStatGains) —
   * Rex's Tyrant's Due, the one innate that outlives the fight. Self only.
   */
  | {
      kind: 'statDelta';
      target: PassiveEffectTarget;
      /** 'trigger' = the stat the triggering StatChanged moved (Mimicry). */
      stat: StatKey | readonly StatKey[] | 'trigger';
      /** Steps, as a move's (docs/stat-stages.md). Exactly one of `stages` and `amount`. */
      stages?: number;
      /** FLAT, on statModifiers: a PassiveAmount read off live state (§6.4), or a number only with `permanent` — a run-long gain is what the hero brings. */
      amount?: number | PassiveAmount;
      permanent?: true;
      /** With `permanent`: the most this card banks across a whole run, per stat (Tyrant's Due); read against Combatant.permanentStatPrior. */
      permanentCap?: number;
      /** Rises past the ×4 fight ceiling — Stampede's Speed alone, by name (CLAUDE.md). */
      uncapped?: true;
    }
  /** Raises every move's price for the target by `amount` for the rest of the fight, stacking to `max` (Deepgrip; Combatant.manaSurcharge, read by state.ts resolveManaCost). */
  | { kind: 'manaSurcharge'; target: PassiveEffectTarget; amount: number; max: number }
  /**
   * Direct HP loss — a share of each target's max HP, never a hit (no Shield, no Defense, no
   * chart; applyHpDelta 'direct'), the Pact Clock's shape. `onlyWithStatus` narrows a group
   * target to the members holding it: Dread's Nightmare on Haunted enemies alone.
   */
  | {
      kind: 'damage';
      target: PassiveEffectTarget;
      /** Exactly one of `percentMaxHp` (a share of each target's max HP) and `amount` (Deathwatch: what the Renew just mended). */
      percentMaxHp?: number;
      amount?: PassiveAmount;
      onlyWithStatus?: StatusId;
      /** Broadside: the share is PER point of this status the OWNER holds, and the status is spent by the firing. Nothing held, nothing fired. */
      perHeldStatus?: StatusId;
    }
  /** Strips non-`positive` statuses, same rules as a move's `cleanses`; `count` omitted = all. */
  | { kind: 'cleanse'; target: PassiveEffectTarget; count?: number }
  /** Every raised stage on the target falls to 0; lowered ones stay (the Eyes opening, docs/titan-eyes.md). */
  | { kind: 'clearRaisedStages'; target: PassiveEffectTarget }
  /** UNCAPPED, like a move's `manaGrant` — overflow past the pool is the point (docs/mana.md). */
  | { kind: 'manaGrant'; target: PassiveEffectTarget; amount: PassiveAmount; /** Morning Dew: never past the pool, and never lowers an overflow. */ capped?: true }
  /** Refills the target to its pool, as a Rest does: never past it, and never lowers an overflow (Carillon's The Bell Tolls). */
  | { kind: 'restoreMana'; target: PassiveEffectTarget }
  /** Mana lost outright, overflow first, never below 0 (Bellows' Boiler Pressure). */
  | { kind: 'loseMana'; target: PassiveEffectTarget; amount: number }
  /**
   * Gives spent Charges back (docs/charges.md): never past a move's count. `triggeringMove` narrows it to
   * the event's own move, `moveTag` to the target's moves carrying the tag; `amount` is per move.
   */
  | { kind: 'restoreCharge'; target: PassiveEffectTarget; amount: number | 'all'; triggeringMove?: true; moveTag?: MoveTag }
  /** Global — no `target`. */
  | { kind: 'setFieldEffect'; fieldEffectId: FieldEffectId }
  /** The owner's next ink line (Combatant.inkLines, in order, round and round): its type inks the owner's attacks and becomes its second type, its field is set. Global — no `target`. */
  | { kind: 'writeLine' };

/** A line the Inkmaster writes (docs/the-last-page.md): a chapter's type, its field if it has one, and what the banner calls it. */
export interface InkLine {
  type: TypeId;
  fieldEffectId?: FieldEffectId;
  label: string;
}

/** Damage-pipeline modifier from the attacker's own passives, evaluated per hit against { moveType }. */
export interface PassiveDamageModifier {
  eventFieldEquals?: Partial<Record<string, string>>;
  /** Fires only when the defender holds EVERY one of these (Lethal Bite: Bleed and Poison). Read per hit against the live target; a forecast with no target reports it unfired. */
  requiresTargetStatuses?: readonly StatusId[];
  /** Fires only while the defender has yet to act this round (No Hurry); one just switched in has not. */
  requiresTargetNotActed?: boolean;
  /** Fires only while the defender holds no stage, up or down (True Weight): a field that freezes stages keeps it on. */
  requiresTargetUnstaged?: boolean;
  /** The amount is PER LEVEL of this status on the defender (Top Billing: +15% a Burn level); nothing held, nothing added. */
  perTargetStatusLevel?: StatusId;
  /** damagePipeline.ts DamageModifier units — 0.2 == +20%. */
  amount: number;
}

/** A stat grant that holds only while a board condition does — read live in state.ts getEffectiveStat, never folded into baselineStatModifiers. Stat pipeline, never a damage modifier. */
export interface PassiveConditionalStatGrants {
  /** Holds while any living ACTIVE enemy of the owner carries this status. */
  requiresEnemyStatus?: StatusId;
  /** Holds while the owner is active and strictly faster than every other living active hero, either side (Tusk's Erratic). */
  requiresFastest?: true;
  statGrants: Partial<Record<StatKey, number>>;
}

/** Must carry at least one of reactive / damageModifier / statGrants / conditionalStatGrants. */
export interface PassiveDefinition {
  id: PassiveId;
  name: string;
  /** Player-facing, required. */
  description: string;
  /** `oncePerFight` caps the reaction at one moment a fight (state.ts PassiveInstance.firedThisFight); held twice, that moment fires once a stack. `maxFiresPerFight` caps it at N firings per combat, stacks included (PassiveInstance.firesThisFight) — the brake on a reaction that banks a permanent stack each time it matches. `chance` (0–1) rolls the seeded rng per matched event, per stack; absent = always. `whileBenched` inverts the field rule: this reaction fires only while its owner is standing on the BENCH (Broadside loading a cannonball a round), where every other passive is silent. */
  /** `alsoEffect` is a second effect resolved after `effect` on the same firing — one trigger, two verbs (Funeral Pyre's HP and Mana). */
  reactive?: { hook: PassiveHook; condition: PassiveTriggerCondition; effect: PassiveEffect; alsoEffect?: PassiveEffect; oncePerFight?: boolean; maxFiresPerFight?: number; /** Fires at most once per event target per fight (Stormrune: the first Arcane hit on each foe). */ oncePerTarget?: true; chance?: number; whileBenched?: true; /** Also hears a StatChanged another passive made (Scald hearing Drag); off, a card hears moves alone. */ hearsPassives?: true };
  /**
   * Quiver's Windshear: a move carrying `moveTag`, read by the Charges it held as the cast began —
   * `'last'` one left, `'full'` none spent. Lifts its bracket (priority.ts) and/or adds a rider on the
   * hit's target (resolveRound). Read off the pre-cast board, so the preview and the cast agree.
   */
  chargeRider?: { moveTag: MoveTag; when: 'last' | 'full'; priorityBonus?: number; statusId?: StatusId };
  /** Twin Scythes+ (Tixwick): the holder's damaging moves carrying `moveTag` strike `hits` more times, as a `hitCount` would (state.ts hitCountFor). */
  extraHits?: { moveTag: MoveTag; hits: number };
  /** Shieldbreaker: the holder's hits go straight to HP, past any Shield (resolveRound). */
  piercesShield?: true;
  /** A second reaction on its own hook and condition, sharing the card's caps (Swell: a physical hit and a magical one pay different stats). */
  alsoReactive?: PassiveDefinition['reactive'];
  damageModifier?: PassiveDamageModifier;
  /** Gilded Mane (Aurum): a damage-pipeline term on hits the HOLDER takes — `amount` < 0 is a reduction (−0.3 = 30% less) — read per hit, only while the holder stands at full HP before it. */
  damageTakenModifier?: { whileFullHp: true; amount: number };
  /** Always-on flat grants, applied at fight build like Equipment/Relic statGrants (src/run/passives.ts); not read by passiveEngine. Classes are this alone. */
  statGrants?: Partial<Record<StatKey, number>>;
  /** Conditional counterpart of `statGrants` (Bloodthirsty). */
  conditionalStatGrants?: PassiveConditionalStatGrants;
  /** Flat grants the owner's ACTIVE partner holds while the owner stands active beside it — an aura, read live, gone the moment either leaves (Pixie's Mana Chime). */
  partnerStatGrants?: Partial<Record<StatKey, number>>;
  /**
   * The Herald's guard (docs/titan-eyes.md §10): while any standing ally of the owner's phase or
   * earlier is on its side — field or bench; a later phase's reserves do not count — every move
   * the far side aims at the owner turns away exactly as Barrier's does (MoveGuarded), and every
   * non-positive status from the far side is refused. Read live off the board (passiveEngine.ts
   * wardOn), never a status. The Pact Clock and a self-cost go through, being neither.
   */
  wardedWhileCompanyStands?: true;
  /** Unshakeable (Crag): the holder's stats can't be lowered, by anyone (state.ts applyStageDelta / applyStatModifierDelta; a StatRefused beat). */
  refusesStatDrops?: true;
  /** Unshakeable+: the holder refuses every non-positive status another hand lays on it (statusEngine applyStatus; a StatusRefused beat). */
  refusesAfflictions?: true;
  /** Still Prey: a far-side actor holding this status cannot aim a single-target move at the owner — spread moves still hit (ward.ts shunnedBy). */
  untargetableByStatus?: StatusId;
  /**
   * Lingering (docs/innate-passives.md §7): the first time the holder would be knocked out each
   * fight, it stands at 1 HP instead. Any loss — a hit, a DoT, the Pact Clock — since it is not a
   * trigger but a floor. Counted onto Combatant.enduresLeft at fight build, one a stack.
   */
  enduresOnce?: true;
  /** A Story's unbeatable foe (docs/stories.md §5): every knockout is refused at 1 HP, without limit. Read onto Combatant.unbreakable at fight build. */
  cannotBeKnockedOut?: true;
  /**
   * Ironbound (docs/innate-passives.md §4): the holder never switches out voluntarily — a pivot
   * move degrades to its buff, the Switch key is dead for it — while a forced replacement of a
   * downed hero still happens. Read onto Combatant.switchLocked at fight build.
   */
  cannotSwitchOut?: true;
  /**
   * While the holder stands ACTIVE, every active hero on its side — itself included — refuses these
   * statuses, and one already held does not tick (Crimson's Flameproof). Read onto
   * Combatant.sideStatusImmunities at fight build; checked live against the field in statusEngine.
   */
  sideRefusesStatuses?: readonly StatusId[];
  /**
   * How many faces each `metamorphic` move in the holder's kit shows a round (Motley's Trick 1, its
   * mastered form 2), the player picking either. The largest held wins; absent, a metamorphic move shows one.
   */
  metamorphicFaces?: number;
  /**
   * A Burden (docs/innate-passives.md §4): this passive is a COST, and the hero born with it comes
   * in BURDEN_SURPLUS over the 550 (run/statBudget.ts). Presentation tints it as a price; the
   * roster test reads it for the one budget exemption.
   */
  burden?: true;
}

/** Every stat grant must be a valid flat grant, and the passive must do something. */
export function isValidPassiveDefinition(passive: PassiveDefinition): boolean {
  const hasEffect =
    passive.reactive !== undefined ||
    passive.damageModifier !== undefined ||
    passive.damageTakenModifier !== undefined ||
    passive.statGrants !== undefined ||
    passive.conditionalStatGrants !== undefined ||
    passive.partnerStatGrants !== undefined ||
    passive.wardedWhileCompanyStands !== undefined ||
    passive.untargetableByStatus !== undefined ||
    passive.refusesStatDrops !== undefined ||
    passive.refusesAfflictions !== undefined ||
    passive.chargeRider !== undefined ||
    passive.extraHits !== undefined ||
    passive.piercesShield !== undefined ||
    passive.enduresOnce !== undefined ||
    passive.cannotBeKnockedOut !== undefined ||
    passive.cannotSwitchOut !== undefined ||
    passive.sideRefusesStatuses !== undefined ||
    passive.metamorphicFaces !== undefined;
  if (!hasEffect) return false;
  const ok = (amount: number | undefined) => amount === undefined || isValidFlatStatGrant(amount);
  return (
    Object.values(passive.statGrants ?? {}).every(ok) &&
    Object.values(passive.conditionalStatGrants?.statGrants ?? {}).every(ok) &&
    Object.values(passive.partnerStatGrants ?? {}).every(ok)
  );
}

/** Opaque field-effect-catalog key; concrete field effects are data (src/data/fieldEffects.ts). */
export type FieldEffectId = string;

/** One global battlefield state (docs/field-effects.md). Duration is not authored — fieldEffectEngine.ts FIELD_EFFECT_DURATION_ROUNDS. */
export interface FieldEffectDefinition {
  id: FieldEffectId;
  name: string;
  /** Player-facing, required. */
  description: string;
  /** Presentational only — which type's palette tints the badge/glow. */
  flavorType?: TypeId;
  /** Multiplies every combatant's MP Regen (2 = doubled). Applied in manaRegen.ts, never folded into the mpRegen stat. */
  mpRegenMultiplier?: number;
  /** These timed statuses never fade while the field holds: every round end ticks their FIRST round's percent (Scorched Land on Burn). statusEngine.ts timedTickPercent. */
  holdsTimedStatusAtFirst?: readonly StatusId[];
  /** A combatant holding this status restores no HP — no heal move, Renew, drain or passive heal (Blood Moon on Bleed). statusEngine.ts healBlocked. */
  blocksHealingWhile?: StatusId;
  /** A hit on a target holding `statusId` heals the attacker `percent` of the HP it removed, as a drain (Blood Moon on Bleed). resolveRound.ts. */
  lifestealAgainst?: { statusId: StatusId; percent: number };
  /** Moves of these types never land below ×1 on the chart (no holder since Downpour's rework). damagePipeline.ts fieldTypeMultFloor. */
  unresistedTypes?: readonly TypeId[];
  /** Hits on a holder of `statusId` deal `percent` more (Downpour on Freeze). Damage pipeline; fieldEffectEngine.ts fieldDamageModifiers. */
  damageTakenWhile?: { statusId: StatusId; percent: number };
  /** Every application of this stacking status lands `amount` more (Magical Surge on the Rune). */
  addsStacks?: { statusId: StatusId; amount: number };
  /** A HoT's round-end heal also steps these stats up, on the holder while it is on the field (Verdant Earth on Renew). statusEngine.ts healFromStatus. */
  raisesOnStatusHeal?: { statusId: StatusId; stats: readonly StatKey[]; stages: number };
  /** When its clock runs out, every holder of `statusId` is knocked out; a `boss` loses `bossShare` of its max HP instead (Witching Hour on Haunt). fieldEffectEngine.ts strikeFieldEnd. */
  strikesAtEnd?: { statusId: StatusId; bossShare: number };
  /** A holder of this status can't set another field while it holds (Witching Hour on Haunt). */
  locksSettersWith?: StatusId;
  /** Within a priority bracket, resolve slowest-first (no holder since the Witching Hour). Bracket separation untouched. priority.ts orderActions. */
  reversesSpeedOrder?: boolean;
  /** Added to heal-kind moves' priority bracket (Sanctuary +1). priority.ts orderActions. */
  healPriorityBonus?: number;
  /** Multiplies a heal-kind move's restored HP (Sanctuary 1.5). A heal-pipeline term (healPipeline.ts), never folded into Wisdom; a HoT tick and a drain are not heals and do not read it. */
  healMultiplier?: number;
  /** Each stat in `stats` gains the combatant's OWN current magnitude of `statusId` (Verdant Earth / Renew). Stat pipeline — state.ts getEffectiveStat. */
  statBonusEqualToStatusMagnitude?: { statusId: StatusId; stats: readonly StatKey[] };
  /**
   * Withering Gaze (docs/titan-eyes.md §10): every ACTIVE combatant not of an exempt type loses this
   * share of max HP at the end of each round — direct loss on the Pact Clock's terms (no Defense,
   * no Shield, no reaction pass, the bench out of it), before the field's own countdown ticks.
   * fieldEffectEngine.ts tickFieldEffectDrain.
   */
  drainsPercentMaxHp?: { fraction: number; exemptTypes?: readonly TypeId[] };
}

/** 'reduceToHp' can charge nothing (caster already at or below); 'percentMaxHp' always charges the same toll. */
export type SelfHpCost =
  /** Lose `amount` (a fraction in (0, 1]) of MAX HP. Can faint the user. */
  | { mode: 'percentMaxHp'; amount: number }
  /** End at `amount` HP. Never heals. */
  | { mode: 'reduceToHp'; amount: number };

/** A family label a passive can read across types (docs/charges.md): Quiver's Arrows, Barrier's guard, Tixwick's Slices. Never a type. */
export type MoveTag = 'arrow' | 'guard' | 'slice';

/**
 * A narrowed metamorphic move (Trick Arrow, docs/archers.md): faces only from moves carrying `poolTag`, of
 * the tiers the holder has opened (Combatant.openTiers); `locksOnCast` keeps the first face cast as the
 * slot for the rest of the fight (Combatant.lockedFaces). Motley's Trick is the bare `true`.
 */
export interface MetamorphicRule {
  /** Faces only from moves carrying this tag; omitted with `inked`. */
  poolTag?: MoveTag;
  /** Faces only from Mid and Late attacks of the holder's ink type (Combatant.inkType); none before a line is written. */
  inked?: true;
  locksOnCast?: true;
  /** Faces only from these ids (Kata: the eight elemental Slices), each still carrying `poolTag`. */
  faceIds?: readonly string[];
  /** Faces from every tier, whatever the holder has opened (Kata: the whole set from the first fight). */
  anyTier?: true;
}

/**
 * What fills an item's meter (docs/item-triggers.md §2): a passive's trigger, read for the holder
 * against each action's events, one step a match. A payoff's own events never count.
 */
export interface ItemTrigger {
  hook: PassiveHook;
  condition: PassiveTriggerCondition;
  /** Matches it takes to fill the meter. */
  count: number;
  /** Each match fills this numeric event field's amount, not one step (spends Mana: MoveUsed.manaSpent). */
  stepsFrom?: string;
  /** A target-role condition counts only what the holder did (a foe it Burned, not any foe Burning). */
  bySelf?: true;
  /** The event's statusId is one of these (Shields or taunts). */
  statusIds?: readonly StatusId[];
  /** The event's move reaches both foes (hits both foes with one move). */
  spread?: true;
}

/** An item fires its payoff on its own once its trigger fills the meter (docs/item-triggers.md). */
export interface ActiveItem {
  /** The payoff, cast free by the holder at what the filling action touched. */
  moveId: string;
  trigger: ItemTrigger;
}

export interface MoveDefinition {
  id: string;
  name: string;
  /** Feeds STAB and TypeMult. */
  type: TypeId;
  /** Selects the stat pair: physical -> Attack/Defense, magical -> Intelligence/Wisdom. */
  category: MoveCategory;
  kind: 'damage' | 'heal' | 'buff';
  /** damage-kind only. */
  basePower?: number;
  /** damage-kind, exclusive with `basePower`: rolled per round in [min, max] and SHOWN before commit (Jackpot). Derived from (seed, round, combatantId, moveId) — state.ts resolveRandomBasePower — never stored, never advances rngState. BasePower-stage, so it composes with Elemental Force and conditionalPower. */
  randomBasePower?: { min: number; max: number };
  /** damage-kind only. Per-move crit rate in [0, 1], replacing damagePipeline.ts PROVISIONAL_CRIT_CHANCE. Not a crit stat; composition with equipment crit is open (docs/combat.md). */
  critChance?: number;
  /** damage-kind only. Multiplies the BasePower INPUT (authored x multiplier, THEN + Elemental Force) while the condition holds — two-pipeline separation. Author exactly one `requires*`; none = a silent dud. */
  /** damage-kind: resolve the damage this many times against EACH target (default 1). Every hit rolls
   * its own variance and crit and re-reads the flat BasePower bonuses, so a multi-hit move multiplies
   * an Ambush. Riders still fire once, after the whole move. */
  hitCount?: number;
  conditionalPower?: {
    /** The hit's target carries this status. Re-read per hit, so a spread cast can double against one foe only. */
    requiresTargetStatus?: StatusId;
    /** The user carries this status (Seed Shot / Renew), read live at resolution. */
    requiresUserStatus?: StatusId;
    /** This field effect is active. All-or-nothing across a spread, and global — an enemy's field arms it too. */
    requiresFieldEffect?: FieldEffectId;
    /** The hit's target is below this fraction of max HP, read BEFORE this hit's own damage; per target. */
    requiresTargetHpBelow?: number;
    /** The hit's target carries any in-fight stat reduction — a stage below 0 or a negative `statModifiers` entry, never the loadout (Brain Flay). Per target, so a spread doubles against the debuffed foe only; a foe held at its floor still counts. */
    requiresTargetStatReduction?: boolean;
    /** The user is below this fraction of max HP, snapshotted before the target loop — all-or-nothing across a spread even on a draining move. */
    requiresUserHpBelow?: number;
    /** The user's ACTIVE partner (live, effective types; never the user itself) is this type. All-or-nothing across a spread. */
    requiresPartnerType?: TypeId;
    /** This cast spends the move's LAST Charge (docs/charges.md, Last Shot): read off the count as the cast began. */
    requiresLastCharge?: true;
    multiplier: number;
    /** Strip the status the condition read (target or user) — only on a hit that got the multiplier, after the damage, as its own StatusRemoved 'consumed' beat. Inert on the field / HP / partner forms. */
    consumesStatus?: boolean;
  };
  /** damage-kind only. The stat read as the ratio's NUMERATOR in place of the one `category` selects (Body Blow: Defense). Stat pipeline; the defender's side is untouched. */
  offStatOverride?: StatKey;
  /** damage-kind only. Fraction of the HP actually removed (overkill returns less) healed to the user, per target. Not the healing formula (docs/combat.md "Drain"). */
  drainPercent?: number;
  /** HP the move charges its caster, on top of mana. Paid LAST — after recoil, before switchesUserOut — through applyHpDelta. Can faint the user; no floor. */
  selfHpCost?: SelfHpCost;
  /** damage-kind only. Fraction of the HP actually removed dealt back to the user, summed across targets and applied ONCE after the target loop. Can faint the user; counts toward lock-in. */
  recoilPercent?: number;
  /** damage-kind only, no basePower: the whole damage body is this share of Combatant.damageTakenSinceLastTurn (live). FIXED damage — no ratio, STAB, TypeMult, variance, crit or RNG. Took nothing = deals 0, mana still spent. */
  retributionPercent?: number;
  /** heal-kind only. Scaled by the healing formula (healPipeline.ts) — not a flat amount. */
  healPower?: number;
  /** Any kind; negative = debuff. On a damage move they land AFTER the hit. */
  statDeltas?: readonly StatDelta[];
  /** Where statDeltas land when not the move's own targets (Landslide: damage enemies, buff allies). Omitted = 'moveTarget'. */
  statDeltaTarget?: 'moveTarget' | 'self' | 'bothAllies';
  /** Probability in [0, 1] the statDeltas (and derivedStatDeltas) land, rolled once per delta target after the damage rolls; one flip gates the whole list. Omitted = always, no RNG. */
  statDeltaChance?: number;
  /** Multiplies every statDelta's STAGES while the user's ACTIVE partner is this type (Prowl) — one StatChanged per stat. Does not reach derivedStatDeltas. */
  conditionalStatDeltas?: {
    requiresPartnerType: TypeId;
    multiplier: number;
  };
  /** Any kind. Grants `stages` to `count` DISTINCT stats drawn from `from`, rolled per target; count >= from.length grants all. `from` is authored (RANDOM_STAT_POOL, moves.ts). */
  randomStatDeltas?: {
    count: number;
    stages: number;
    from: readonly StatKey[];
  };
  /** Doubles each stat-delta target's current steps on these stats, or gives ▲▲ from none or below (docs/stat-stages.md §6.4) — Apex Predator. Read after clearsRaisedStages, held at ±5. */
  doublesStages?: readonly StatKey[];
  /** A step on each of `stats` per `per` Mana the caster held before the cost (overflow counts), up to `max` — Arcane Overflow (docs/stat-stages.md §6.4). */
  stagesPerManaHeld?: { stats: readonly StatKey[]; per: number; max: number };
  /** Any kind. Flat mana to each resolved target; may exceed the pool — uncapped, sticky overflow (docs/mana.md "Overflow"). Ally modes include the caster. Emits ManaGranted. */
  manaGrant?: number;
  /** Flat MP Regen to every stat-delta target, outside the stage system (Mana Font). */
  mpRegenGrant?: number;
  /** Before its deltas land, every RAISED stage on each delta target returns to 0 (Break Will); a lowered one is left alone. */
  clearsRaisedStages?: true;
  /** Any kind. Replaces `target` while the field effect is active, read at RESOLUTION (a same-round setter counts). Declared against the authored `target`; applied before Provoke/Haunt. */
  conditionalTarget?: {
    requiresFieldEffect: FieldEffectId;
    target: TargetMode;
  };
  /** Any kind. HARD gate: only resolves against a target carrying this status (Glaciate). Enforced at declaration (view) and resolution (ActionBlocked 'targetStatusMissing' — turn lost, no mana). */
  requiresTargetStatus?: StatusId;
  /**
   * With `requiresTargetStatus`: a Provoke pull lands on the taunter even though it does not carry
   * the status (the Titan's Regard, docs/titan-eyes.md §5 — "taunt wins", per user direction).
   * Default (unset) is the locked order: the gate is applied after every redirect, so a pull onto
   * an ungated hero fizzles.
   */
  gateYieldsToRedirect?: boolean;
  /** Any kind. One rider bare, or a list (Toxic Fangs); riders resolve in order, each with its own targets and chance. Always read via statusApplicationsOf. */
  statusApplication?: StatusApplication | readonly StatusApplication[];
  /** Any kind. Exactly one rider drawn uniformly per CAST (not per target), resolved after the unconditional ones. */
  randomStatusApplication?: readonly StatusApplication[];
  /** Any kind. Strips non-positive statuses from the resolved targets (docs/conditions.md §4). */
  cleanses?: boolean;
  /** With `cleanses`: strip at most this many, chosen at random. Omitted = all, no RNG. */
  cleanseCount?: number;
  /** Any kind. Fires a timer-shape status's stored payload on the resolved targets now (Miasma / Poison), after this move's own rider. No-op unless StatusDefinition.pipeline === 'timer'. Fixed damage, no RNG. */
  detonatesStatus?: StatusId;
  /** Any kind. Sets off the stacks each resolved target holds, after the hit and the riders. */
  setsOff?: SetOff;
  /** Any kind. Sets the battlefield's Field Effect — global, no target. */
  fieldEffectApplication?: FieldEffectId;
  /** Any kind. Moves this field's clock on one round while it is up, never past its last (Hindsight on the Witching Hour). */
  advancesField?: FieldEffectId;
  /** Authored cost; never mutated. The live price is state.ts resolveManaCost / effectiveManaCost. */
  manaCost: number;
  /** A REPLACEMENT price while the condition holds; composes with manaDiscountOnUse by taking the lower. Author exactly ONE side (test/ironMoves.test.ts); neither = a silent dud. Enemy sides read ACTIVE unfainted enemies; an empty enemy side satisfies neither. */
  conditionalManaCost?: {
    /** Every active enemy carries it (Overwrite). */
    requiresAllEnemiesStatus?: StatusId;
    /** At least one active enemy carries it (Metallic Blade). */
    requiresAnyEnemyStatus?: StatusId;
    /** The user's ACTIVE partner is this type (Pack Leader). Needs `heroes` passed to resolveManaCost; read live, so a partner KO'd earlier in the round can fizzle the action. */
    requiresPartnerType?: TypeId;
    manaCost: number;
  };
  /** Each cast drops this move's cost for THAT combatant by this much for the rest of the fight, stacking, floored at 0 (Wave Shred; Combatant.moveManaDiscounts). */
  manaDiscountOnUse?: number;  /** The cast spends ALL of the caster's current Mana, overflow included; `manaCost` is its floor, below which it cannot be cast (Ink Blast). state.ts resolveManaCost. */
  manaCostAll?: true;
  /**
   * Charges a fight (docs/charges.md): each cast spends one, and at none the move is unusable for the
   * rest of the fight. Spent per combatant and kept through a switch (Combatant.chargesSpent); a fight
   * opens full. Absent = unlimited. state.ts isMoveUsable / chargesLeft.
   */
  chargesPerFight?: number;
  /** Gives each target spent Charges back, per move, never past its count (Rising Runes). engine/combat/charges.ts. */
  restoresCharges?: { amount: number | 'all'; moveTag?: MoveTag };
  /** Family labels a passive reads (`moveTag` condition, `restoreCharge`). */
  tags?: readonly MoveTag[];
  /** Castable only on the combatant's first round on the field — round 1 for a lead, the round after it arrived otherwise (Combatant.firstActionRound). state.ts isMoveUsable. */
  firstTurnOnly?: true;
  /**
   * damage-kind only, the mana ramp's mirror: each cast raises this move's BasePower for THAT
   * combatant by `amount` for the rest of the fight, capped at `max` TOTAL (Snowball;
   * Combatant.moveBasePowerBonuses, read via state.ts effectiveBasePower). The cast pays the
   * PRE-increment figure, exactly as manaDiscountOnUse charges the pre-increment price. It
   * replaces the authored BasePower INPUT, so `max` caps the ramp alone — the conditional
   * multiplier and Elemental Force still apply on top of the capped figure.
   */
  basePowerGainOnUse?: { amount: number; max: number };
  /** Integer priority bracket; higher resolves first. */
  priority: number;
  /** Bracket drawn uniformly from this list, REPLACING `priority`, when the round is ordered (priority.ts) — not knowable before commit. Author `priority` as the midpoint. */
  randomPriority?: readonly number[];
  /** Adds `bonus` to the bracket when the DECLARED target carries the status, evaluated once at ordering — a same-round mark cannot count. Fixed-group moves never get it. */
  conditionalPriority?: {
    requiresTargetStatus: StatusId;
    bonus: number;
  };
  /** Sends the user to the bench after its payload; the incoming hero is chosen at declaration (MoveAction.switchToCombatantId). Under lock-in only the pivot fizzles (ActionBlocked 'switchBlocked') — payload lands, mana spent. */
  switchesUserOut?: boolean;
  /**
   * The move wears the USER's innate primary type instead of its authored one — STAB guaranteed,
   * the type chart read against the user's element, the tile coloured to match. `type` is then only the fallback with no user in hand. Resolved once, at the
   * edge, by state.ts moveForHero; engine and view both read the resolved move, never this flag.
   */
  typeFollowsUser?: boolean;
  /**
   * Motley's Trick (docs/wild-innates-and-events.md §1): this move is never cast as itself. Each
   * round it is swapped, at declaration, for a FACE — another move rolled from the whole catalog,
   * DERIVED from (seed, round, combatantId) like randomBasePower — and the face is what is declared,
   * priced and resolved. run/metamorphic.ts kitForRound is the one place the swap happens.
   */
  metamorphic?: true | MetamorphicRule;
  /** No replace path may take this move off a hero (run/progression.ts isLockedMove): it is part of who the hero is. */
  permanent?: true;
  target: TargetMode;
  /** Level-up tier gate (MOVE_TIER_LEVEL, src/run/progression.ts); cumulative. Omitted = 'early'. The engine never reads it. */
  tier?: MoveTier;
}

/** Locked: stat GRANTS are flat integers, multiples of 5 (CLAUDE.md). Not applied to authored base stat lines. */
export function isValidFlatStatGrant(amount: number): boolean {
  return Number.isInteger(amount) && amount % 5 === 0;
}

const NO_STATUS_APPLICATIONS: readonly StatusApplication[] = Object.freeze([]);
/** The one reader of MoveDefinition.statusApplication (bare or list), always as a list. */
export function statusApplicationsOf(move: MoveDefinition): readonly StatusApplication[] {
  const applied = move.statusApplication;
  if (!applied) return NO_STATUS_APPLICATIONS;
  return Array.isArray(applied) ? applied : [applied as StatusApplication];
}

/** The first rider, or undefined. */
export function firstStatusApplication(move: MoveDefinition): StatusApplication | undefined {
  return statusApplicationsOf(move)[0];
}

export interface HeroDefinition {
  id: string;
  name: string;
  /** Innate type(s). Immutable across Evolutions. */
  types: readonly [TypeId] | readonly [TypeId, TypeId];
  baseStats: StatLine;
  /** Move ids currently unlocked for this hero instance. */
  moveIds: readonly string[];
  /**
   * How a hero outside the base roster reaches the Collection (docs/collection.md §4): the id of
   * the bundle offer that holds it, or `'starfall'` for a hero only the Starfall draws. Either way
   * a Starfall can draw it (run/recruitment.ts `ownsHero`). The base roster carries none.
   */
  unlock?: string;
  /**
   * How each stat grows per level (run/growth.ts). Optional: absent reads as all-B, which is
   * exactly the grade budget — so a hero with no authored line is fairly costed, not free.
   */
  growthGrades?: Record<GrowthStatKey, 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F'>;
  /**
   * What this hero's levels pay (run/progression.ts, docs/xp-overhaul.md §4). Optional: absent
   * reads as DEFAULT_SCHEDULE until the per-hero pass authors one.
   */
  schedule?: LevelSchedule;
  /**
   * The move that is this hero's and nobody else's (data/signatures.ts, docs/mastery.md §5): a
   * GUARANTEED learn at `schedule.signatureLevel` (2026-09-24, per user direction — it was the
   * tenth Mastery pip's), never rolled and in no pool. A hero without one simply has none.
   */
  signatureMoveId?: string;
  /**
   * The innate, MASTERED (docs/mastery.md §5b): what `passiveIds` becomes at the tenth Mastery pip
   * — a sizable buff to the same verb, replacing the born card rather than stacking beside it
   * (run/innate.ts `innatePassiveIdsFor`). In no pool and never granted anywhere else.
   */
  masteredPassiveIds?: readonly PassiveId[];
  /**
   * Passives held from birth, in no pool and never granted (run/entryStats.ts folds them in beside
   * every other source). Every roster hero holds exactly ONE — its innate, docs/innate-passives.md,
   * read by `innatePassiveOf` — a Titanspawn and a Guardian its type's Mark, and the Titan's pieces
   * their several (data/enemies.ts, docs/titan-eyes.md §10).
   */
  passiveIds?: readonly PassiveId[];
  /** A Doodle's job (docs/doodles.md §1): the enemy AI plays its profile (data/doodleRoles.ts). The engine never reads it. */
  role?: DoodleRole;
  /** A Guardian or a piece of the Inkmaster: what knocks an ordinary hero out whole takes only a share of it (FieldEffectDefinition.strikesAtEnd). */
  boss?: true;
}

export type DoodleRole = 'kindler' | 'bodyguard' | 'mender' | 'popper' | 'swelling' | 'hexer' | 'scribble';

/**
 * The levels that teach. `offerLevels` each roll one move from the band the level has opened;
 * `midLevel` opens Mid (and expires Early), `lateLevel` opens Late. `signatureLevel` is the one
 * level that rolls nothing: it teaches the hero's signature, guaranteed, set by how hard the move
 * hits (docs/mastery.md §5). The Evolution is not on it: it sits behind Mastery pips
 * (run/mastery.ts, docs/mastery.md), not a level.
 */
export interface LevelSchedule {
  offerLevels: readonly number[];
  midLevel: number;
  lateLevel: number;
  /** Omitted for a definition with no signature — the Titanspawn's default schedule. */
  signatureLevel?: number;
  /** An offer level whose roll is fixed to one move while that move is still in the pool (Leviathan's Rainmaker); otherwise it rolls as usual. */
  guaranteedOffers?: Readonly<Record<number, string>>;
}
