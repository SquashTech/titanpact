// A SKILLED pilot, either side. Three users: the balance sim flies the player side
// with it, the Trials fly their enemy with it (docs/constructed.md §8), and a Reader
// flies a gym with it, both heroes planned as one (`together`, docs/readers.md §3e).
//
// src/run/ai.ts is Classic's enemy: it aims at the type chart and stops there.
// Reading it as the player too makes every absolute number in the report a
// floor, and it biases the comparisons — a hero whose edge is a 110-power
// finisher looks the same as one whose edge is a 40-power poke, because the
// chart weight is all either of them is judged on. Against a skilled player it
// wins a fifth of the Trials; this pilot on the enemy side wins about half.
//
// This module scores each option in HP, using the REAL damage, heal and
// status-magnitude pipelines, and takes the best. Everything it can compute it
// computes; everything it cannot gets a credit proportional to what the caster
// could otherwise have done that turn, which is the same conservatism ai.ts
// applies with WEIGHT_NEUTRAL — a payload the scorer does not understand must
// never read as worthless, or the sim would report every support hero weak.
//
// It is still a ONE-PLY greedy pilot: no lookahead, no reading the opponent's
// declaration, no baiting.
// It is a better floor, not a ceiling.

import type { MoveDefinition, StatKey, StatusApplication, StatusDefinition, TargetMode } from '../engine/content';
import { statusApplicationsOf } from '../engine/content';
import type { Action } from '../engine/combat/actions';
import type { CombatState, FieldEffectContext, Side } from '../engine/state';
import {
  stageDeltaPoints,
  activePartnerTypes,
  effectiveTypes,
  getEffectiveStat,
  getMaxHp,
  hasAffordableMoveInFight,
  isLockedIn,
  isMoveUsable,
  chargesLeft,
  hitCountFor,
  canSwitchOut,
  resolveCastBasePower,
  resolveManaCost,
  resolveTargetMode,
  declarationTargetMode,
  statusMagnitude,
} from '../engine/state';
import { dotTickAmount, hotTickAmount, selectableTargets, setOffOutcome, stacksHeld, statusGatedTargets, timedRemainingAmount } from '../engine/combat/statusEngine';
import { collectPassiveDamageModifiers } from '../engine/combat/passiveEngine';
import {
  calcDamage,
  fieldTypeMultFloor,
  resolveConditionalPowerMultiplier,
  resolveElementalForceBonus,
  resolveStatRatio,
  LOCKED_MODIFIER_STACKING,
  PROVISIONAL_CRIT_CHANCE,
  PROVISIONAL_CRIT_MULTIPLIER,
  VARIANCE_MAX,
  VARIANCE_MIN,
} from '../engine/damage/damagePipeline';
import { resolveHeal } from '../engine/heal/healPipeline';
import { scaleStatusMagnitude } from '../engine/status/statusMagnitude';
import { shieldStatusDef } from '../engine/status/shield';
import { landsFirst } from '../engine/combat/priority';
import { fieldDamageModifiers } from '../engine/combat/fieldEffectEngine';
import { allCombatants } from '../data/content';
import { moves } from '../data/moves';
import { statuses } from '../data/statuses';
import { passives } from '../data/passives';
import { fieldEffects } from '../data/fieldEffects';
import { typeChart } from '../data/typechart';
import { activeFieldEffectDef, heldToMidnight, midnightCatches, restOutlastsBurn, restSetOffWorth, type AiContext } from './ai';
import { kitForRound } from './metamorphic';

/** Variance is uniform, so its expectation is the midpoint; crit folds in as its expected multiplier. */
const MEAN_VARIANCE = (VARIANCE_MIN + VARIANCE_MAX) / 2;

/**
 * How many more rounds a per-round effect is assumed to pay out for. Every
 * persistent term — a KO removing a body, a stat buff, a control status — is
 * priced as (per-round value x this). Fights run ~8 rounds, but a one-ply
 * pilot that valued the whole remainder would never take a hit to set up, so
 * this is deliberately short.
 */
const HORIZON = 3;

/**
 * A stat delta pays out over fewer rounds than a KO does. Measured over 2000-run batches once
 * the slot scorer let the kit hold buffs (2026-09-17): full clear 47.5% at HORIZON, 53.9 at 2,
 * 57.4 at 1, 56.0 at 0.5, 53.5 at 0 — a one-ply pilot that prices a buff at more than one round
 * of its effect casts buffs it never collects on, and one that prices it at nothing leaves
 * Rally and Weaken in the kit uncast.
 */
const DELTA_HORIZON = 1;

/** The catalog's Shield, read once (docs/shield.md). */
const shieldStatusId = shieldStatusDef(statuses)?.id ?? '';

/** A payload the scorer cannot price, as a share of what the caster's best attack would have done. Matches ai.ts treating an unevaluable move as neutral. */
const UNKNOWN_PAYLOAD_CREDIT = 0.6;

/** A switch costs the whole turn, so the incoming hero has to clear the outgoing one by this much. */
const SWITCH_DISCOUNT = 0.6;

/** Share of the best available value-per-mana that each point of mana is charged. Small: it breaks ties toward the cheap line without ever talking a lethal out of firing. */
const MANA_OPPORTUNITY = 0.25;

/**
 * A caster standing inside a foe's one-hit range, with that foe due to act first, is priced as
 * losing its whole turn this often — the foe has two targets to pick from. A move that resolves
 * before the foe (priority, or Speed) keeps its full value, which is where priority is worth
 * anything to a one-ply pilot; the other place is a lethal that lands before the target's turn,
 * which denies that turn on top of the body.
 */
const LETHAL_RISK = 0.5;

/** Per-point HP-equivalents for the stats that do not convert through a threat figure. */
const FLAT_STAT_VALUE: Partial<Record<StatKey, number>> = { hp: 1, speed: 1.5, manaPool: 0.3, mpRegen: 3 };

export interface PilotOptions {
  /** Off reproduces a pilot that never voluntarily cycles — the `--switching off` arm. */
  switching: boolean;
  /** A Reader's play: the two heroes' moves are chosen as a pair, and a hero leaves before Runes knock it out. */
  together?: boolean;
}

/** What keeping its own field up is worth to a side built on it, in best hits: above any plain attack, under a KO. */
const KEPT_FIELD_CREDIT = 1.5;

function fieldCtx(state: CombatState): FieldEffectContext {
  return { active: state.activeFieldEffect, defs: fieldEffects, board: { state, passives } };
}

function otherSide(side: Side): Side {
  return side === 'A' ? 'B' : 'A';
}

function aliveActiveIdsOn(state: CombatState, side: Side): string[] {
  return state.active[side].filter((id): id is string => id !== null && !state.combatants[id]?.fainted);
}

function isDamaging(move: MoveDefinition): boolean {
  return move.kind === 'damage' || move.basePower != null || move.randomBasePower != null;
}

function missingHp(state: CombatState, id: string): number {
  const combatant = state.combatants[id];
  return Math.max(0, getMaxHp(allCombatants[combatant.heroId], combatant) - combatant.currentHp);
}

// --- Target resolution, mirroring ai.ts so the pilot never aims where the engine would not ---

function targetPool(state: CombatState, casterId: string, mode: TargetMode, side: Side): string[] {
  const foes = aliveActiveIdsOn(state, otherSide(side));
  const allies = aliveActiveIdsOn(state, side);
  switch (mode) {
    case 'self':
      return [casterId];
    case 'singleAlly':
    case 'bothAllies':
    case 'randomAlly':
      return allies;
    case 'allOthers':
      return [...allies, ...foes].filter((id) => id !== casterId);
    default:
      return foes;
  }
}

function candidateTargets(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext, mode: TargetMode): string[] {
  const side = state.combatants[casterId].side;
  const pool = targetPool(state, casterId, mode, side);
  return selectableTargets(state, mode, statusGatedTargets(state, move, pool), ctx.statuses, passives, casterId);
}

/**
 * The set a cast would actually resolve against, and the share of the move each
 * one gets. A random mode hits one of its pool, so every member carries 1/n of
 * the payload — the honest expectation, not a hit on each.
 */
function resolvedTargets(
  state: CombatState,
  casterId: string,
  move: MoveDefinition,
  ctx: AiContext,
  declared: string | null
): { id: string; share: number }[] {
  const mode = resolveTargetMode(state, move);
  if (mode === 'singleEnemy' || mode === 'singleAlly') {
    return declared ? [{ id: declared, share: 1 }] : [];
  }
  const pool = candidateTargets(state, casterId, move, ctx, mode);
  if (pool.length === 0) return [];
  const share = mode === 'randomAlly' || mode === 'randomEnemy' ? 1 / pool.length : 1;
  return pool.map((id) => ({ id, share }));
}

// --- Expected damage, straight off the real pipeline ---

/** One cast's expected HP removed from `targetId`, before any cap on overkill. Mean variance, crit as its expectation, every hit of a multi-hit. */
function expectedHit(state: CombatState, casterId: string, move: MoveDefinition, targetId: string): number {
  const attacker = state.combatants[casterId];
  const target = state.combatants[targetId];
  if (!attacker || !target || target.fainted) return 0;
  if (!isDamaging(move) && move.retributionPercent == null) return 0;

  if (move.retributionPercent != null) return attacker.damageTakenSinceLastTurn * move.retributionPercent;

  const attackerHero = allCombatants[attacker.heroId];
  const defenderHero = allCombatants[target.heroId];
  const ctxField = fieldCtx(state);
  const ratio = resolveStatRatio(move.category, attackerHero, attacker, defenderHero, target, ctxField, move.offStatOverride);
  const modifiers = collectPassiveDamageModifiers(attacker, move, passives, target, getMaxHp(defenderHero, target), () => !landsFirst(state, allCombatants, casterId, move.id, targetId, moves, fieldEffects, passives, statuses)).concat(fieldDamageModifiers(state, target, fieldEffects));
  const forceBonus = resolveElementalForceBonus(attacker, move, statuses);
  const attackerHp = { currentHp: attacker.currentHp, maxHp: getMaxHp(attackerHero, attacker) };
  const basePowerMultiplier = resolveConditionalPowerMultiplier(
    move,
    target,
    attacker,
    ctxField,
    getMaxHp(defenderHero, target),
    attackerHp,
    activePartnerTypes(state, casterId, allCombatants),
    chargesLeft(attacker, move)
  );
  const rolledBasePower = resolveCastBasePower(state, casterId, move, attacker.moveBasePowerBonuses);
  const critChance = move.critChance ?? PROVISIONAL_CRIT_CHANCE;
  const critTerm = 1 + critChance * (PROVISIONAL_CRIT_MULTIPLIER - 1);

  const per = calcDamage(
    move,
    ratio,
    effectiveTypes(attackerHero, attacker),
    effectiveTypes(defenderHero, target),
    typeChart,
    MEAN_VARIANCE,
    false,
    modifiers,
    LOCKED_MODIFIER_STACKING,
    PROVISIONAL_CRIT_MULTIPLIER,
    forceBonus,
    basePowerMultiplier,
    rolledBasePower,
    fieldTypeMultFloor(move.type, ctxField)
  ).damage;

  return per * critTerm * hitCountFor(move, attacker, passives);
}

/**
 * A combatant's damage output per round: the best expected hit it could land on
 * the side opposite it right now, over the moves it can currently pay for. The
 * common denominator for every non-HP term below — a KO, a control status and a
 * stat buff are all priced as some number of rounds of somebody's output.
 */
/** A restored Charge, in rounds of the receiver's output (restoresCharges). A first-pass figure. */
const CHARGE_VALUE_ROUNDS = 0.5;

function threatOf(state: CombatState, ctx: AiContext, combatantId: string, cache: Map<string, number>): number {
  const cached = cache.get(combatantId);
  if (cached !== undefined) return cached;
  const combatant = state.combatants[combatantId];
  let best = 0;
  if (combatant && !combatant.fainted) {
    const foes = aliveActiveIdsOn(state, otherSide(combatant.side));
    for (const moveId of ctx.moveIdsFor(combatantId)) {
      const move = moves[moveId];
      if (!move || !isDamaging(move)) continue;
      if (combatant.currentMana < resolveManaCost(state, combatantId, move, allCombatants)) continue;
      for (const foeId of foes) best = Math.max(best, expectedHit(state, combatantId, move, foeId));
    }
  }
  // A hero with nothing castable is not harmless — it Rests and comes back. Floor it on its own offence so a KO on it is never priced at zero.
  if (best <= 0 && combatant && !combatant.fainted) {
    const hero = allCombatants[combatant.heroId];
    best = Math.max(getEffectiveStat(hero, combatant, 'attack'), getEffectiveStat(hero, combatant, 'intelligence')) * 0.4;
  }
  cache.set(combatantId, best);
  return best;
}


/** The hardest hit `attackerId` could land on `targetId` this round, over the moves it can pay for. */
function bestHitOn(state: CombatState, ctx: AiContext, attackerId: string, targetId: string, cache: Map<string, number>): number {
  const key = `${attackerId}>${targetId}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const attacker = state.combatants[attackerId];
  let best = 0;
  if (attacker && !attacker.fainted) {
    for (const moveId of ctx.moveIdsFor(attackerId)) {
      const move = moves[moveId];
      if (!move || !isDamaging(move)) continue;
      if (attacker.currentMana < resolveManaCost(state, attackerId, move, allCombatants)) continue;
      best = Math.max(best, expectedHit(state, attackerId, move, targetId));
    }
  }
  cache.set(key, best);
  return best;
}

/** The damaging moves `combatantId` can pay for whose type is one of `types` — a class move reads as its holder's primary. */
function castableOfTypes(state: CombatState, ctx: AiContext, combatantId: string, types: readonly string[]): MoveDefinition[] {
  const combatant = state.combatants[combatantId];
  if (!combatant || combatant.fainted) return [];
  const primary = allCombatants[combatant.heroId].types[0];
  return ctx.moveIdsFor(combatantId)
    .map((id) => moves[id])
    .filter((move): move is MoveDefinition => !!move && isDamaging(move) && types.includes(move.typeFollowsUser ? primary : move.type))
    .filter((move) => combatant.currentMana >= resolveManaCost(state, combatantId, move, allCombatants));
}

function speedOf(state: CombatState, id: string): number {
  const combatant = state.combatants[id];
  return getEffectiveStat(allCombatants[combatant.heroId], combatant, 'speed');
}

/**
 * Whether `move` resolves before `otherId` acts this round: the priority bracket first, Speed
 * inside it. The far side is read at bracket 0 — a one-ply pilot never sees its declaration.
 */
function actsBefore(state: CombatState, casterId: string, move: MoveDefinition, otherId: string): boolean {
  const priority = move.priority ?? 0;
  if (priority !== 0) return priority > 0;
  return speedOf(state, casterId) > speedOf(state, otherId);
}

// --- Status valuation, both signs, in HP ---

/**
 * What a flat-BasePower grant (an Elemental Force, or Ambush) is worth to its holder, in HP: the
 * damage its best castable attack gains with the status held, off the real pipeline, times the
 * casts it lasts — one for Ambush, which is spent on the next hit; the horizon for a Force, which
 * has no clock and no decay. A Force rides the ratio, STAB and the chart, so BasePower is not HP
 * and a flat conversion under-priced it about four to one (2026-09-15). Capped at what is left to
 * remove from the far side, so it never pays for overkill.
 */
function basePowerGrantValue(
  state: CombatState,
  ctx: AiContext,
  holderId: string,
  def: StatusDefinition,
  magnitude: number
): number {
  const holder = state.combatants[holderId];
  if (!holder || holder.fainted || magnitude <= 0) return 0;
  const held = holder.statuses[def.id]?.magnitude ?? 0;
  const boosted: CombatState = {
    ...state,
    combatants: {
      ...state.combatants,
      [holderId]: { ...holder, statuses: { ...holder.statuses, [def.id]: { statusId: def.id, magnitude: held + magnitude } } },
    },
  };
  const foes = aliveActiveIdsOn(state, otherSide(holder.side));
  let best = 0;
  for (const moveId of ctx.moveIdsFor(holderId)) {
    const move = moves[moveId];
    if (!move || !isDamaging(move)) continue;
    if (!def.forceAllTypes && move.type !== def.forceType && !(def.forceTag && move.tags?.includes(def.forceTag))) continue;
    if (holder.currentMana < resolveManaCost(state, holderId, move, allCombatants)) continue;
    const spread = move.target === 'bothEnemies' || move.target === 'allOthers';
    let gain = 0;
    for (const foeId of foes) {
      const marginal = expectedHit(boosted, holderId, move, foeId) - expectedHit(state, holderId, move, foeId);
      gain = spread ? gain + marginal : Math.max(gain, marginal);
    }
    best = Math.max(best, gain);
  }
  const casts = def.consumedOnDamage ? 1 : HORIZON;
  const remaining = foes.reduce((sum, id) => sum + state.combatants[id].currentHp, 0);
  return Math.min(best * casts, remaining);
}

/**
 * A KO refused is priced as a KO landed is (2026-09-29): when the far side's biggest hit would drop
 * the holder through its HP and Shield this round, and `buffer` more HP or pool stops it, the save is
 * worth the holder's output over the horizon — halved, because the far side may swing at the other
 * body. Without it a heal or a Shield was only ever the HP it restored, and a KO dealt always outbid it.
 */
function lethalSaveValue(state: CombatState, ctx: AiContext, holderId: string, buffer: number, cache: Map<string, number>): number {
  const holder = state.combatants[holderId];
  if (!holder || buffer <= 0) return 0;
  const biggest = aliveActiveIdsOn(state, otherSide(holder.side)).reduce((max, foeId) => Math.max(max, bestHitOn(state, ctx, foeId, holderId, cache)), 0);
  const through = biggest - statusMagnitude(holder, shieldStatusId);
  if (through < holder.currentHp || through - buffer >= holder.currentHp) return 0;
  return threatOf(state, ctx, holderId, cache) * HORIZON * 0.5;
}

/** What one applied rider is worth to the side that wanted it, in HP. Negative statuses are priced on the HOLDER's cost. */
function riderValue(
  state: CombatState,
  ctx: AiContext,
  casterId: string,
  move: MoveDefinition,
  app: StatusApplication,
  holderId: string,
  cache: Map<string, number>
): number {
  const def = statuses[app.statusId];
  const holder = state.combatants[holderId];
  if (!def || !holder) return 0;

  const caster = state.combatants[casterId];
  const magnitude =
    scaleStatusMagnitude(app.magnitude, def, app, move, allCombatants[caster.heroId], caster, fieldCtx(state)) ?? app.magnitude ?? 0;
  const duration = app.duration ?? 1;

  // A guard is priced before the pipeline switch because it has no pipeline: what it is worth is
  // what the far side would otherwise have landed on the holder this round. Halved because a guard
  // covers one body of two and the enemy is free to hit the other, and capped at the holder's own
  // HP — a guard cannot save more than there is to lose.
  if (def.blocksIncomingMoves) {
    const incoming = aliveActiveIdsOn(state, otherSide(holder.side)).reduce(
      (sum, foeId) => sum + threatOf(state, ctx, foeId, cache),
      0
    );
    return Math.min(incoming * 0.5, holder.currentHp);
  }

  switch (def.pipeline) {
    case 'shield': {
      // A guard with a number (docs/shield.md §3.6): worth the smaller of the pool it adds and what
      // the far side would land on the holder over the horizon. A pool already at the holder's max
      // HP can't go any higher, so the room left is what is priced, not the authored figure.
      const room = Math.max(0, getMaxHp(allCombatants[holder.heroId], holder) - statusMagnitude(holder, def.id));
      const foes = aliveActiveIdsOn(state, otherSide(holder.side));
      const incoming = foes.reduce((sum, foeId) => sum + threatOf(state, ctx, foeId, cache), 0);
      // A pool lasts until a hit empties it, not a round: with no authored duration it is priced over
      // the horizon (2026-09-29 — at the default duration of 1 every Shield read as half a round's
      // damage and the replace-at-cap rule never kept one).
      const rounds = app.duration ?? HORIZON;
      let value = Math.min(magnitude, room, incoming * rounds * 0.5);
      // The KO it refuses is priced as a KO landed is: the holder's output over the horizon, halved
      // because the far side may swing at the other body.
      return value + lethalSaveValue(state, ctx, holderId, Math.min(magnitude, room), cache);
    }
    case 'dot': {
      const maxHp = getMaxHp(allCombatants[holder.heroId], holder);
      // A timed Burn is worth the rounds a fresh one adds over what is left, which a Rest or a switch may cut short.
      if (def.timed) {
        const field = activeFieldEffectDef(state);
        const gain = timedRemainingAmount(def, undefined, maxHp, field) - timedRemainingAmount(def, holder.statuses[def.id]?.duration ?? 0, maxHp, field);
        return Math.min(gain * 0.75, holder.currentHp);
      }
      // A rising Poison: its steps over the horizon, discounted because a switch cures it; a held one adds nothing.
      if (def.rising) {
        if (holder.statuses[def.id]) return 0;
        let total = 0;
        for (let k = 1; k <= HORIZON; k++) total += (Math.min(def.rising.capPercent, def.rising.stepPercent * k) / 100) * maxHp;
        return Math.min(total * 0.6, holder.currentHp);
      }
      const perTick = def.flatPercentOfMaxHp != null ? def.flatPercentOfMaxHp * maxHp : magnitude;
      const total = def.decay === 'halve' ? perTick * 2 : perTick * Math.min(duration, HORIZON);
      return Math.min(total, holder.currentHp);
    }
    case 'hot': {
      const maxHp = getMaxHp(allCombatants[holder.heroId], holder);
      // A timed Renew is worth the rounds a fresh one sets back up; it heals nothing the round it lands.
      if (def.timed) {
        const gain = timedRemainingAmount(def, undefined, maxHp) - timedRemainingAmount(def, holder.statuses[def.id]?.duration ?? 0, maxHp);
        return Math.min(gain, missingHp(state, holderId) + hotTickAmount(def, {}, maxHp));
      }
      const perTick = hotTickAmount(def, { magnitude }, maxHp);
      const total = def.decay === 'halve' ? perTick * 2 : perTick * Math.min(duration, HORIZON);
      return Math.min(total, missingHp(state, holderId) + perTick);
    }
    case 'control':
      // Moving last or losing its raises costs the holder a slice of a round, not the round.
      if (def.actsLast) {
        // Held when the Witching Hour runs out, it is the holder's life; half credit, since a switch saves it.
        if (midnightCatches(state, def.id, def.fixedDuration ?? 0) && !heldToMidnight(state, holderId)) return holder.currentHp * 0.5;
        return holder.statuses[def.id] ? 0 : threatOf(state, ctx, holderId, cache) * 0.2;
      }
      if (def.blocksRaises) {
        const raised = Object.values(holder.statStages ?? {}).reduce((sum, n) => sum + Math.max(0, n ?? 0), 0);
        return threatOf(state, ctx, holderId, cache) * (0.05 + 0.15 * raised);
      }
      // A turn taken off the holder is a round of its output.
      return threatOf(state, ctx, holderId, cache) * Math.min(duration, HORIZON);
    case 'basePower':
      // Elemental Force / Ambush: flat BasePower on the holder's casts, priced off the pipeline.
      return basePowerGrantValue(state, ctx, holderId, def, magnitude);
    case 'trigger': {
      // The Rune: what one more adds to the burst, discounted because a turn has to set it off and a switch clears it; worth nothing to a side with no way to.
      if (!def.stacksTo || !canSetOff(state, ctx, otherSide(holder.side), def)) return 0;
      const field = state.activeFieldEffect?.rules?.addsStacks;
      const held = stacksHeld(holder, def.id);
      const next = Math.min(def.stacksTo, held + 1 + (field?.statusId === def.id ? field.amount : 0));
      const worth = (n: number) => setOffOutcome(def, { statusId: def.id, burst: 'full' }, n, getMaxHp(allCombatants[holder.heroId], holder), allCombatants[holder.heroId].boss === true).amount;
      return Math.min(worth(next) - worth(held), holder.currentHp) * 0.7;
    }
    case 'target': {
      // Haunt: one echo of our best Spirit or Mind hit onto the holder's partner, halved because a switch clears it.
      if (!def.spreadTriggerTypes || holder.statuses[def.id]) return 0;
      const partnerId = aliveActiveIdsOn(state, holder.side).find((id) => id !== holderId);
      if (!partnerId) return 0;
      let echo = 0;
      for (const allyId of aliveActiveIdsOn(state, otherSide(holder.side))) {
        for (const move of castableOfTypes(state, ctx, allyId, def.spreadTriggerTypes)) echo = Math.max(echo, expectedHit(state, allyId, move, partnerId));
      }
      return Math.min(echo, state.combatants[partnerId].currentHp) * 0.5;
    }
    case 'timer': {
      // Poison: X% of the holder's max HP, once, when a timer the holder must stay active through
      // runs out (statusEngine detonateTimer). Priced at that burst, held to what is left, and
      // discounted for the rounds it has to survive — a three-round fuse fires in about half of
      // the sim's five-round fights. It was priced at the bare magnitude before (10 HP for 10%).
      const burst = (magnitude / 100) * getMaxHp(allCombatants[holder.heroId], holder);
      return Math.min(burst, holder.currentHp) * Math.max(0.3, 1 - 0.15 * duration);
    }
    default:
      return 0;
  }
}

/** Whether anyone standing on this side can set the status off: a hero whose Rest does, or a move that does. */
function canSetOff(state: CombatState, ctx: AiContext, side: Side, def: StatusDefinition): boolean {
  return Object.values(state.combatants).some(
    (c) =>
      c.side === side &&
      !c.fainted &&
      ((def.restSetsOffFor && effectiveTypes(allCombatants[c.heroId], c).includes(def.restSetsOffFor)) || ctx.moveIdsFor(c.combatantId).some((id) => moves[id]?.setsOff?.statusId === def.id))
  );
}

/** Every negative status on a combatant, valued as what stripping it is worth. */
function cleanseValue(state: CombatState, ctx: AiContext, holderId: string, cache: Map<string, number>): number {
  const holder = state.combatants[holderId];
  if (!holder) return 0;
  let total = 0;
  for (const [statusId, instance] of Object.entries(holder.statuses)) {
    const def = statuses[statusId];
    if (!def || def.positive) continue;
    const magnitude = instance.magnitude ?? 0;
    if (def.pipeline === 'dot') {
      const maxHp = getMaxHp(allCombatants[holder.heroId], holder);
      if (def.timed) total += timedRemainingAmount(def, instance.duration, maxHp, activeFieldEffectDef(state));
      else total += def.decay === 'halve' ? dotTickAmount(def, instance, maxHp) * 2 : dotTickAmount(def, instance, maxHp) * HORIZON;
    } else if (def.pipeline === 'control') {
      total += threatOf(state, ctx, holderId, cache);
    } else if (def.pipeline === 'timer') {
      total += magnitude;
    }
  }
  return total;
}

// --- Stat deltas, converted through the threat figure ---

/**
 * One stat delta on one receiver, in HP, from the RECEIVER's point of view — positive when it
 * helps the receiver. Offensive stats scale that hero's output; defensive stats scale what
 * reaches it. Bounded by the HP the change can actually move: extra output by what the other
 * side has left, damage prevented by what the receiver has left — a −75 Defense on a 20-HP
 * foe is worth 20, not three rounds of a quintupled hit (docs/stat-scaling.md §8 phase 1).
 */
function statDeltaValue(
  state: CombatState,
  ctx: AiContext,
  receiverId: string,
  stat: StatKey,
  amount: number,
  cache: Map<string, number>
): number {
  const receiver = state.combatants[receiverId];
  if (!receiver || amount === 0) return 0;
  const hero = allCombatants[receiver.heroId];
  const current = Math.max(1, getEffectiveStat(hero, receiver, stat));
  const bound = (value: number, pool: number) => Math.sign(value) * Math.min(Math.abs(value), Math.max(0, pool));

  switch (stat) {
    case 'attack':
    case 'intelligence': {
      // Damage is linear in the offensive stat, so a delta is a proportional change to this hero's output.
      const foesHp = aliveActiveIdsOn(state, otherSide(receiver.side)).reduce((sum, id) => sum + Math.max(0, state.combatants[id].currentHp), 0);
      return bound(threatOf(state, ctx, receiverId, cache) * (amount / current) * DELTA_HORIZON, foesHp);
    }
    case 'defense':
    case 'wisdom': {
      // Damage is linear in 1/defStat: +amount cuts incoming by amount/(current+amount). The
      // engine floors a stat at 1 (getEffectiveStat), so a debuff past zero is priced at what it
      // actually does rather than dividing by nothing.
      const incoming = aliveActiveIdsOn(state, otherSide(receiver.side)).reduce(
        (worst, foeId) => Math.max(worst, threatOf(state, ctx, foeId, cache)),
        0
      );
      const after = Math.max(1, current + amount);
      const cut = (after - current) / after;
      return bound(incoming * cut * DELTA_HORIZON, receiver.currentHp);
    }
    default:
      return (FLAT_STAT_VALUE[stat] ?? 0.3) * amount;
  }
}

// --- Scoring one declared action ---

interface Scored {
  moveId: string;
  declaredTarget: string | null;
  /** HP-equivalent value, mana already charged. */
  score: number;
  /** Before the mana charge — what the cast actually accomplishes. */
  gross: number;
  cost: number;
}

/** Setting a field: nothing while it is already up, more for the one this side is built on. */
function fieldValue(state: CombatState, ctx: AiContext, casterId: string, fieldId: string, cache: Map<string, number>, bestAttack: number): number {
  if (state.activeFieldEffect?.fieldEffectId === fieldId) return 0;
  if (ctx.keepsField !== fieldId) return bestAttack * UNKNOWN_PAYLOAD_CREDIT;
  const side = aliveActiveIdsOn(state, state.combatants[casterId].side);
  return Math.max(bestAttack, ...side.map((id) => threatOf(state, ctx, id, cache))) * KEPT_FIELD_CREDIT;
}

function scoreCast(
  state: CombatState,
  casterId: string,
  move: MoveDefinition,
  ctx: AiContext,
  declared: string | null,
  cache: Map<string, number>,
  bestAttack: number
): number {
  const caster = state.combatants[casterId];
  const casterSide = caster.side;
  const targets = resolvedTargets(state, casterId, move, ctx, declared);
  let score = 0;
  let priced = false;

  // --- Damage, capped at what is there to remove; a KO buys the rest of that body's output ---
  let damageDealt = 0;
  for (const { id, share } of targets) {
    const target = state.combatants[id];
    if (!target || target.side === casterSide) continue;
    const raw = expectedHit(state, casterId, move, id);
    if (raw <= 0) continue;
    priced = true;
    // A Shield takes the hit first (docs/shield.md §3.2): what it absorbs is still worth taking
    // off — the pool is HP the target will not have — but it is not a KO and feeds no drain.
    const shield = statusMagnitude(target, shieldStatusId);
    const absorbed = Math.min(raw, shield);
    const landed = Math.min(raw - absorbed, target.currentHp);
    damageDealt += landed * share;
    score += (landed + absorbed) * share;
    // A KO buys the body's future output, and one round more when it lands before the target's turn.
    if (raw - absorbed >= target.currentHp) score += threatOf(state, ctx, id, cache) * (HORIZON + (actsBefore(state, casterId, move, id) ? 1 : 0)) * share;
  }

  if (move.drainPercent != null && damageDealt > 0) {
    score += Math.min(damageDealt * move.drainPercent, missingHp(state, casterId));
  }

  // --- What the cast charges its own side ---
  if (move.recoilPercent != null && damageDealt > 0) {
    const recoil = damageDealt * move.recoilPercent;
    score -= recoil;
    if (recoil >= caster.currentHp) score -= threatOf(state, ctx, casterId, cache) * HORIZON;
  }
  if (move.selfHpCost != null) {
    const cost = resolveSelfHpCost(state, casterId, move);
    score -= cost;
    if (cost >= caster.currentHp) score -= threatOf(state, ctx, casterId, cache) * HORIZON;
    priced = true;
  }

  // --- Healing, capped at the hole it fills ---
  if (move.healPower != null) {
    const heal = resolveHeal(move, allCombatants[caster.heroId], caster, fieldCtx(state), statuses).heal;
    for (const { id, share } of targets) {
      if (state.combatants[id]?.side !== casterSide) continue;
      const filled = Math.min(heal, missingHp(state, id));
      score += (filled + lethalSaveValue(state, ctx, id, filled, cache)) * share;
    }
    priced = true;
  }

  if (move.cleanses) {
    for (const { id, share } of targets) {
      if (state.combatants[id]?.side !== casterSide) continue;
      score += cleanseValue(state, ctx, id, cache) * share;
    }
    priced = true;
  }

  // --- Riders ---
  for (const app of statusApplicationsOf(move)) {
    const receivers = riderReceiverIds(state, casterId, app, targets, casterSide);
    for (const { id, share } of receivers) {
      const holder = state.combatants[id];
      if (!holder) continue;
      // Priced from the wanting side either way: a Burn on a foe is HP removed, a Renew on an ally
      // is HP kept. The one sign that flips is a rider a move aims at its own caster as a COST —
      // Fire's and Mech's self-Burn — which arrives here as an unfriendly status on a friendly body.
      const value = riderValue(state, ctx, casterId, move, app, id, cache) * share * (app.chance ?? 1);
      const hostile = !statuses[app.statusId]?.positive;
      score += holder.side === casterSide && hostile ? -value : value;
      priced = true;
    }
  }
  if (move.randomStatusApplication?.length) {
    // One is drawn per cast: the average of the pool.
    const pool = move.randomStatusApplication;
    for (const app of pool) {
      const receivers = riderReceiverIds(state, casterId, app, targets, casterSide);
      for (const { id, share } of receivers) {
        score += (riderValue(state, ctx, casterId, move, app, id, cache) * share * (app.chance ?? 1)) / pool.length;
      }
    }
    priced = true;
  }

  // --- Stat deltas ---
  if (move.statDeltas?.length) {
    const receivers = statDeltaReceivers(state, casterId, move, targets, casterSide);
    const chance = move.statDeltaChance ?? 1;
    const conditional =
      move.conditionalStatDeltas &&
      (activePartnerTypes(state, casterId, allCombatants) ?? []).includes(move.conditionalStatDeltas.requiresPartnerType)
        ? move.conditionalStatDeltas.multiplier
        : 1;
    for (const { id, share } of receivers) {
      const onCasterSide = state.combatants[id]?.side === casterSide;
      if (move.clearsRaisedStages) {
        const receiver = state.combatants[id];
        for (const [stat, n] of Object.entries(receiver.statStages ?? {}) as [StatKey, number][]) {
          if (n <= 0) continue;
          const value = statDeltaValue(state, ctx, id, stat, stageDeltaPoints(allCombatants[receiver.heroId], receiver, stat, -n), cache);
          score += (onCasterSide ? value : -value) * share * chance;
        }
      }
      for (const delta of move.statDeltas) {
        // Steps priced as the points they move on this receiver, after the ±5 limit (docs/stat-stages.md).
        const landed = stageDeltaPoints(allCombatants[state.combatants[id].heroId], state.combatants[id], delta.stat, delta.stages * conditional);
        // statDeltaValue is the receiver's gain; a drop on the far side is the caster's.
        const value = statDeltaValue(state, ctx, id, delta.stat, landed, cache);
        score += (onCasterSide ? value : -value) * share * chance;
      }
    }
    priced = true;
  }

  if (move.setsOff) {
    const def = statuses[move.setsOff.statusId];
    for (const { id, share } of targets) {
      const holder = state.combatants[id];
      const stacks = stacksHeld(holder, def.id);
      if (!holder || holder.side === casterSide || stacks === 0) continue;
      const out = setOffOutcome(def, move.setsOff, stacks, getMaxHp(allCombatants[holder.heroId], holder), allCombatants[holder.heroId].boss === true);
      const left = Math.max(0, holder.currentHp - expectedHit(state, casterId, move, id));
      score += Math.min(out.amount, left) * share;
      if (left > 0 && out.amount >= left) score += threatOf(state, ctx, id, cache) * HORIZON * share;
      for (const d of out.stages) {
        const landed = stageDeltaPoints(allCombatants[holder.heroId], holder, d.stat, d.stages);
        score -= statDeltaValue(state, ctx, id, d.stat, landed, cache) * share;
      }
      const stolen = Math.min(out.mana, holder.currentMana);
      // Taken off a foe and given to the caster: what the pool buys on each side.
      if (stolen > 0) score += (manaValue(state, ctx, casterId, stolen, cache) + stolen * 0.3) * share;
    }
    priced = true;
  }

  if (move.restoresCharges) {
    // A Charge back is a later cast of that move: priced at half a round of the receiver's output.
    for (const { id, share } of targets) {
      const receiver = state.combatants[id];
      if (!receiver || receiver.side !== casterSide || !receiver.chargesSpent) continue;
      let restored = 0;
      for (const [moveId, spent] of Object.entries(receiver.chargesSpent)) {
        const held = moves[moveId];
        if (!spent || held?.chargesPerFight == null) continue;
        if (move.restoresCharges.moveTag !== undefined && !held.tags?.includes(move.restoresCharges.moveTag)) continue;
        restored += move.restoresCharges.amount === 'all' ? spent : Math.min(spent, move.restoresCharges.amount);
      }
      score += threatOf(state, ctx, id, cache) * CHARGE_VALUE_ROUNDS * restored * share;
    }
    priced = true;
  }

  if (move.manaGrant != null) {
    // Mana is worth what it buys: one round of output costs one cast.
    for (const { id, share } of targets) {
      if (state.combatants[id]?.side !== casterSide) continue;
      score += manaValue(state, ctx, id, move.manaGrant, cache) * share;
    }
    priced = true;
  }

  // --- Payloads with no closed form: credited, never zeroed ---
  const opaque =
    move.randomStatDeltas != null ||
    move.doublesStages != null ||
    move.stagesPerManaHeld != null ||
    move.detonatesStatus != null ||
    move.advancesField != null;
  if (opaque) {
    score += bestAttack * UNKNOWN_PAYLOAD_CREDIT;
    priced = true;
  }

  if (move.fieldEffectApplication != null) {
    score += fieldValue(state, ctx, casterId, move.fieldEffectApplication, cache, bestAttack);
    priced = true;
  }

  if (!priced) score += bestAttack * UNKNOWN_PAYLOAD_CREDIT;

  // --- Acting second inside a foe's one-hit range: the whole cast is at risk unless it resolves first ---
  if (score > 0) {
    const exposed = aliveActiveIdsOn(state, otherSide(casterSide)).some(
      (foeId) => !actsBefore(state, casterId, move, foeId) && bestHitOn(state, ctx, foeId, casterId, cache) >= caster.currentHp
    );
    if (exposed) score *= 1 - LETHAL_RISK;
  }
  return score;
}

/**
 * What one move is worth to `casterId` on this board, for a slot decision rather than a turn: the
 * best declaration it has, scored as a turn would be, less the pilot's mana opportunity charge
 * against the best line among `against` (the kit the slot is being weighed inside). Off the same
 * scorer the fights run on, so a stat buff, a Shield or a priority strike is priced the way the
 * pilot will actually play it — which is what the replace-at-cap rule needs to know.
 */
export function slotWorth(state: CombatState, casterId: string, moveId: string, against: readonly string[], ctx: AiContext): number {
  const cache = new Map<string, number>();
  const caster = state.combatants[casterId];
  const foes = aliveActiveIdsOn(state, otherSide(caster.side));
  let bestAttack = 0;
  for (const id of against) {
    const move = moves[id];
    if (!move || !isDamaging(move)) continue;
    for (const foeId of foes) bestAttack = Math.max(bestAttack, expectedHit(state, casterId, move, foeId));
  }
  const gross = (id: string): number => {
    const move = moves[id];
    if (!move) return 0;
    const declaredMode = declarationTargetMode(state, move);
    if (declaredMode) {
      let best = 0;
      for (const targetId of candidateTargets(state, casterId, move, ctx, declaredMode)) {
        best = Math.max(best, scoreCast(state, casterId, move, ctx, targetId, cache, bestAttack));
      }
      return best;
    }
    return scoreCast(state, casterId, move, ctx, null, cache, bestAttack);
  };
  let bestPerMana = 0;
  for (const id of against) {
    const cost = resolveManaCost(state, casterId, moves[id], allCombatants);
    const g = gross(id);
    if (cost > 0 && g > 0) bestPerMana = Math.max(bestPerMana, g / cost);
  }
  return gross(moveId) - resolveManaCost(state, casterId, moves[moveId], allCombatants) * bestPerMana * MANA_OPPORTUNITY;
}

/** HP the cast charges its own caster, both authored forms. */
function resolveSelfHpCost(state: CombatState, casterId: string, move: MoveDefinition): number {
  const cost = move.selfHpCost;
  if (!cost) return 0;
  const combatant = state.combatants[casterId];
  if (cost.mode === 'percentMaxHp') return cost.amount * getMaxHp(allCombatants[combatant.heroId], combatant);
  return Math.max(0, combatant.currentHp - cost.amount);
}

/**
 * Mana is worth what it buys, and it buys nothing a receiver could already afford: only the
 * part of the grant that covers a SHORTFALL over the horizon — the receiver's priciest attack
 * every round, against the pool it holds plus what it regenerates — is priced, at that
 * attack's rate. Pricing the whole grant made a 40-for-20 Infuse score as two attacks on any
 * full-pool carry, so the pilot played Crimson as a battery that never swung (measured: its
 * early trade ratio 1.76 under this pilot against 4.00 under the chart one).
 */
function manaValue(state: CombatState, ctx: AiContext, receiverId: string, amount: number, cache: Map<string, number>): number {
  const receiver = state.combatants[receiverId];
  if (!receiver) return 0;
  let priciest = 0;
  for (const moveId of ctx.moveIdsFor(receiverId)) {
    const move = moves[moveId];
    if (!move || !isDamaging(move)) continue;
    priciest = Math.max(priciest, Math.max(5, resolveManaCost(state, receiverId, move, allCombatants)));
  }
  if (priciest <= 0) return amount * 0.3;
  const hero = allCombatants[receiver.heroId];
  const have = receiver.currentMana + getEffectiveStat(hero, receiver, 'mpRegen') * HORIZON;
  const shortfall = Math.max(0, priciest * HORIZON - have);
  const useful = Math.min(amount, shortfall);
  return (threatOf(state, ctx, receiverId, cache) / priciest) * useful;
}

/** Where a rider lands, with each receiver's share of it. */
function riderReceiverIds(
  state: CombatState,
  casterId: string,
  app: StatusApplication,
  targets: readonly { id: string; share: number }[],
  casterSide: Side
): { id: string; share: number }[] {
  switch (app.target) {
    case 'self':
      return [{ id: casterId, share: 1 }];
    case 'moveTarget':
      return [...targets];
    case 'bothAllies':
      return aliveActiveIdsOn(state, casterSide).map((id) => ({ id, share: 1 }));
    case 'randomAlly': {
      const pool = aliveActiveIdsOn(state, casterSide);
      return pool.map((id) => ({ id, share: 1 / pool.length }));
    }
    case 'randomEnemy': {
      const pool = aliveActiveIdsOn(state, otherSide(casterSide));
      return pool.map((id) => ({ id, share: 1 / pool.length }));
    }
    default:
      return [];
  }
}

function statDeltaReceivers(
  state: CombatState,
  casterId: string,
  move: MoveDefinition,
  targets: readonly { id: string; share: number }[],
  casterSide: Side
): { id: string; share: number }[] {
  switch (move.statDeltaTarget) {
    case 'self':
      return [{ id: casterId, share: 1 }];
    case 'bothAllies':
      return aliveActiveIdsOn(state, casterSide).map((id) => ({ id, share: 1 }));
    default:
      return [...targets];
  }
}

// --- The pilot ---

/** Every option this caster could declare, scored. */
function scoreOptions(state: CombatState, casterId: string, ctx: AiContext, cache: Map<string, number>): Scored[] {
  const caster = state.combatants[casterId];
  // This round's kit: a metamorphic move (Motley's Trick, Trick Arrow) is already its face here.
  const moveIds = kitForRound(state, casterId, ctx.moveIdsFor(casterId), moves, ctx.passives ?? passives);
  const affordable = moveIds.filter((id) => moves[id] && isMoveUsable(state, casterId, moves[id]) && caster.currentMana >= resolveManaCost(state, casterId, moves[id], allCombatants));

  // The reference an unpriceable payload is credited against: the best plain hit available this turn.
  let bestAttack = 0;
  for (const moveId of affordable) {
    const move = moves[moveId];
    if (!isDamaging(move)) continue;
    for (const foeId of aliveActiveIdsOn(state, otherSide(caster.side))) {
      bestAttack = Math.max(bestAttack, expectedHit(state, casterId, move, foeId));
    }
  }

  const options: Scored[] = [];
  for (const moveId of affordable) {
    const move = moves[moveId];
    const mode = resolveTargetMode(state, move);
    const cost = resolveManaCost(state, casterId, move, allCombatants);

    // The one hard legality rule, as in ai.ts: a declared-target move with no candidate eats its turn.
    const declaredMode = declarationTargetMode(state, move);
    if (declaredMode) {
      for (const targetId of candidateTargets(state, casterId, move, ctx, declaredMode)) {
        const gross = scoreCast(state, casterId, move, ctx, targetId, cache, bestAttack);
        options.push({ moveId, declaredTarget: targetId, gross, cost, score: gross });
      }
      continue;
    }
    // A status-gated spread with nobody marked resolves into a blocked action and eats the turn.
    if (move.requiresTargetStatus) {
      const side = caster.side;
      if (statusGatedTargets(state, move, targetPool(state, casterId, mode, side)).length === 0) continue;
    }
    const gross = scoreCast(state, casterId, move, ctx, null, cache, bestAttack);
    options.push({ moveId, declaredTarget: null, gross, cost, score: gross });
  }

  // Mana's opportunity cost: a point of it is charged a fraction of what the most efficient line
  // on the board would have made with it. A lethal's KO term dwarfs this, so it only sorts near-ties.
  let bestPerMana = 0;
  for (const option of options) {
    if (option.cost > 0 && option.gross > 0) bestPerMana = Math.max(bestPerMana, option.gross / option.cost);
  }
  for (const option of options) option.score = option.gross - option.cost * bestPerMana * MANA_OPPORTUNITY;

  return options;
}

/** HP a foe has to lose before it falls: its own and its Shield. */
const poolOf = (state: CombatState, id: string) => state.combatants[id].currentHp + statusMagnitude(state.combatants[id], shieldStatusId);

/** What one option does that its partner's could double up on. */
interface Reach {
  hits: Map<string, number>;
  heals: Map<string, number>;
  /** Value of each status by who takes it, for one that a second cast adds nothing to. */
  marks: Map<string, number>;
  field: number;
  fieldId?: string;
}

function reachOfOption(state: CombatState, ctx: AiContext, casterId: string, option: Scored, cache: Map<string, number>): Reach {
  const move = moves[option.moveId];
  const caster = state.combatants[casterId];
  const targets = resolvedTargets(state, casterId, move, ctx, option.declaredTarget);
  const out: Reach = { hits: new Map(), heals: new Map(), marks: new Map(), field: 0 };
  const heal = move.healPower != null ? resolveHeal(move, allCombatants[caster.heroId], caster, fieldCtx(state), statuses).heal : 0;
  for (const { id, share } of targets) {
    if (state.combatants[id].side !== caster.side) out.hits.set(id, expectedHit(state, casterId, move, id) * share);
    else if (heal > 0) out.heals.set(id, Math.min(heal, missingHp(state, id)) * share);
  }
  for (const app of statusApplicationsOf(move)) {
    if (statuses[app.statusId]?.stacksTo || statuses[app.statusId]?.pipeline === 'shield') continue;
    for (const { id, share } of riderReceiverIds(state, casterId, app, targets, caster.side)) {
      out.marks.set(`${id}:${app.statusId}`, Math.max(0, riderValue(state, ctx, casterId, move, app, id, cache)) * share * (app.chance ?? 1));
    }
  }
  if (move.fieldEffectApplication) {
    out.fieldId = move.fieldEffectApplication;
    out.field = fieldValue(state, ctx, casterId, move.fieldEffectApplication, cache, 0);
  }
  return out;
}

/** What two options are worth together beyond their own scores: a KO only both make, less whatever the second one wastes. */
function pairValue(state: CombatState, ctx: AiContext, a: Reach, b: Reach, cache: Map<string, number>): number {
  let value = 0;
  for (const [id, hitA] of a.hits) {
    const hitB = b.hits.get(id) ?? 0;
    if (hitA <= 0 || hitB <= 0) continue;
    const pool = poolOf(state, id);
    value -= Math.max(0, Math.min(hitA, pool) + Math.min(hitB, pool) - pool);
    const body = threatOf(state, ctx, id, cache) * HORIZON;
    if (hitA >= pool && hitB >= pool) value -= body;
    else if (hitA < pool && hitB < pool && hitA + hitB >= pool) value += body;
  }
  for (const [id, healA] of a.heals) value -= Math.max(0, healA + (b.heals.get(id) ?? 0) - missingHp(state, id));
  for (const [key, worth] of a.marks) value -= Math.min(worth, b.marks.get(key) ?? 0);
  if (a.fieldId && b.fieldId) value -= Math.min(a.field, b.field);
  return value;
}

/** The pair of options worth most together. */
function bestPair(state: CombatState, ctx: AiContext, ids: readonly [string, string], options: readonly [Scored[], Scored[]], cache: Map<string, number>): [Scored, Scored] {
  const reaches = options.map((list, i) => list.map((option) => reachOfOption(state, ctx, ids[i], option, cache)));
  let best: [Scored, Scored] = [options[0][0], options[1][0]];
  let top = -Infinity;
  options[0].forEach((a, i) =>
    options[1].forEach((b, j) => {
      const worth = a.score + b.score + pairValue(state, ctx, reaches[0][i], reaches[1][j], cache);
      if (worth > top) {
        top = worth;
        best = [a, b];
      }
    })
  );
  return best;
}

/** Whether a foe standing now could Rest and knock this hero out with the Runes it holds. */
function runesWouldKill(state: CombatState, ctx: AiContext, combatantId: string): boolean {
  return aliveActiveIdsOn(state, otherSide(state.combatants[combatantId].side)).some((foeId) => restSetOffWorth(state, foeId, ctx).lethalIds.includes(combatantId));
}

/** Who a skilled side sends in for a fallen hero: the hardest hitter on this board, less the hardest hit it would take. */
export function pilotReplacement(state: CombatState, side: Side, ctx: AiContext, candidates: readonly string[]): string {
  const cache = new Map<string, number>();
  const foes = aliveActiveIdsOn(state, otherSide(side));
  const worth = (id: string) => reachOf(state, ctx, id) - 0.5 * Math.max(0, ...foes.map((foeId) => bestHitOn(state, ctx, foeId, id, cache)));
  return candidates.reduce((best, id) => (worth(id) > worth(best) ? id : best));
}

/** The best hit this combatant could land on the currently-active foes, ignoring whether it is itself active. */
function reachOf(state: CombatState, ctx: AiContext, combatantId: string): number {
  const combatant = state.combatants[combatantId];
  if (!combatant || combatant.fainted) return 0;
  let best = 0;
  for (const moveId of ctx.moveIdsFor(combatantId)) {
    const move = moves[moveId];
    if (!move || !isDamaging(move)) continue;
    if (combatant.currentMana < resolveManaCost(state, combatantId, move, allCombatants)) continue;
    for (const foeId of aliveActiveIdsOn(state, otherSide(combatant.side))) {
      best = Math.max(best, expectedHit(state, combatantId, move, foeId));
    }
  }
  return best;
}

/**
 * One side's declarations for the round. Whole-side rather than per-combatant so
 * two actives never claim the same benched hero, which is the same reason
 * fight.ts's manaCycleSwitches was written side-wide.
 *
 * The switch rule generalises that one: a hero is cycled out when a benched hero
 * would hit the current board appreciably harder — being unable to pay for
 * anything is just the extreme of that, where the outgoing hero's reach is zero.
 */
export function pilotActions(state: CombatState, side: Side, ctx: AiContext, opts: PilotOptions): Action[] {
  const cache = new Map<string, number>();
  const actingIds = aliveActiveIdsOn(state, side);
  const actions: Action[] = [];
  const claimed = new Set<string>();
  const canSwitch = opts.switching && !isLockedIn(state, side);

  const bestOf = new Map<string, Scored | null>();
  const optionsOf = new Map<string, Scored[]>();
  for (const casterId of actingIds) {
    const moveIds = kitForRound(state, casterId, ctx.moveIdsFor(casterId), moves, ctx.passives ?? passives);
    const options = hasAffordableMoveInFight(state, casterId, moveIds, moves, allCombatants)
      ? scoreOptions(state, casterId, ctx, cache)
      : [];
    let best: Scored | null = null;
    for (const option of options) {
      if (!best || option.score > best.score) best = option;
    }
    bestOf.set(casterId, best);
    optionsOf.set(casterId, options);
  }
  if (opts.together && actingIds.length === 2) {
    const [a, b] = actingIds;
    // The Mana charge scales with the best line on the board, so a partner's leftover hit beside a KO could read below a Rest.
    const charged = (o: Scored): Scored => ({ ...o, score: Math.max(o.score, o.gross * 0.5) });
    const lists: [Scored[], Scored[]] = [optionsOf.get(a)!.map(charged), optionsOf.get(b)!.map(charged)];
    if (lists[0].length > 0 && lists[1].length > 0) {
      const [first, second] = bestPair(state, ctx, [a, b], lists, cache);
      bestOf.set(a, first);
      bestOf.set(b, second);
    }
  }

  for (const casterId of actingIds) {
    const best = bestOf.get(casterId) ?? null;

    if (canSwitch && canSwitchOut(state, casterId)) {
      const stay = Math.max(0, best?.gross ?? 0);
      const outgoingReach = reachOf(state, ctx, casterId);
      let bestBench: { id: string; reach: number } | null = null;
      for (const benchId of state.bench[side]) {
        if (claimed.has(benchId) || state.combatants[benchId]?.fainted) continue;
        const reach = reachOf(state, ctx, benchId);
        if (!bestBench || reach > bestBench.reach) bestBench = { id: benchId, reach };
      }
      // Trading the turn has to buy a materially better body — and a hero holding a lethal never leaves.
      const holdingLethal = stay > outgoingReach * 1.5;
      if (bestBench && (heldToMidnight(state, casterId) || (opts.together && runesWouldKill(state, ctx, casterId)))) {
        claimed.add(bestBench.id);
        actions.push({ kind: 'switch', combatantId: casterId, benchedCombatantId: bestBench.id });
        continue;
      }
      if (bestBench && !holdingLethal && bestBench.reach * SWITCH_DISCOUNT > Math.max(outgoingReach, stay * 0.5)) {
        claimed.add(bestBench.id);
        actions.push({ kind: 'switch', combatantId: casterId, benchedCombatantId: bestBench.id });
        continue;
      }
    }

    // A Burn that would finish the hero: Rest puts it out (switching already would have, above).
    const caster = state.combatants[casterId];
    const burst = restSetOffWorth(state, casterId, ctx);
    const restScore = burst.damage + burst.lethalIds.reduce((sum, id) => sum + threatOf(state, ctx, id, cache) * HORIZON, 0);
    if (!best || restScore > best.score || restOutlastsBurn(caster, ctx.statuses, getMaxHp(allCombatants[caster.heroId], caster), activeFieldEffectDef(state))) {
      actions.push({ kind: 'rest', combatantId: casterId });
      continue;
    }
    const move = moves[best.moveId];
    const switchToCombatantId = move.switchesUserOut
      ? (state.bench[side].find((bid) => !claimed.has(bid) && !state.combatants[bid]?.fainted) ?? null)
      : null;
    if (switchToCombatantId) claimed.add(switchToCombatantId);
    actions.push({
      kind: 'move',
      combatantId: casterId,
      moveId: best.moveId,
      declaredTarget: best.declaredTarget,
      switchToCombatantId,
    });
  }

  return actions;
}

export { HORIZON };
export type { Scored };
