import type { MoveDefinition, SetOff, StatDelta } from '../../engine/content';
import type { CombatState } from '../../engine/state';
import { activePartnerTypes, chargesLeft, effectiveTypes, getMaxHp, hitCountFor, moveForHero, resolveCastBasePower } from '../../engine/state';
import { healBlocked, restSetOff, setOffOutcome, stacksHeld } from '../../engine/combat/statusEngine';
import { collectPassiveDamageModifiers } from '../../engine/combat/passiveEngine';
import { landsFirst } from '../../engine/combat/priority';
import { fieldDamageModifiers } from '../../engine/combat/fieldEffectEngine';
import { shieldHeld } from '../../engine/status/shield';
import { resolveHeal } from '../../engine/heal/healPipeline';
import { resolveTypeMult } from '../../engine/damage/typeMult';
import {
  calcDamage,
  fieldTypeMultFloor,
  resolveConditionalPowerMultiplier,
  resolveElementalForceBonus,
  resolveStatRatio,
  VARIANCE_MAX,
  VARIANCE_MIN,
  FIXED_VARIANCE,
  type DamageModifier,
} from '../../engine/damage/damagePipeline';
import { allCombatants } from '../../data/content';
import { statuses } from '../../data/statuses';
import { passives } from '../../data/passives';
import { fieldEffects } from '../../data/fieldEffects';
import { moves } from '../../data/moves';
import { typeChart } from '../../data/typechart';

export interface DamageForecast {
  kind: 'damage';
  /** The roll's two ends, every hit summed — what the move deals, Shield included; a mark it sets off is in the fractions and the KO, not here. */
  min: number;
  max: number;
  /** Fractions of the defender's MAX HP the two ends take off its HP, after its Shield has soaked its share. */
  maxFraction: number;
  minFraction: number;
  /** Fraction of max HP the defender currently stands on, so the bite is drawn against what is left. */
  hpFraction: number;
  typeMult: number;
  /** The chance the band knocks it out, 0–1, over every hit's variance roll — crits left out, as from the band, so a KO only a crit could land is not shown. */
  koChance: number;
}

export interface HealForecast {
  kind: 'heal';
  /** What the heal restores, before the target's missing HP caps it. */
  amount: number;
  /** What actually lands — the heal capped at what is missing, 0 when blocked. */
  restored: number;
  hpFraction: number;
  restoredFraction: number;
  /** A field holding this target refuses the heal (Blood Moon on Bleed). */
  blocked: boolean;
}

/** What a cast that sets a mark off does to one holder (docs/element-verbs.md §3d). */
export interface SetOffForecast {
  statusId: string;
  stacks: number;
  amount: number;
  stages: readonly StatDelta[];
  mana: number;
}

export function forecastSetOff(setOff: SetOff, combat: CombatState, defenderId: string): SetOffForecast | null {
  const defender = combat.combatants[defenderId];
  const hero = defender && allCombatants[defender.heroId];
  if (!hero || defender.fainted) return null;
  const outcome = setOffOutcome(statuses[setOff.statusId], setOff, stacksHeld(defender, setOff.statusId), getMaxHp(hero, defender), hero.boss === true);
  return { ...outcome, statusId: setOff.statusId, mana: Math.min(outcome.mana, defender.currentMana) };
}

export const REST_SET_OFF_ID = 'rest';

/** A Rest that would set marks off, dressed as a move so the target panel can show what it does to each foe; null when it would do nothing. */
export function restSetOffMove(combat: CombatState, casterId: string, foeIds: readonly string[]): MoveDefinition | null {
  const caster = combat.combatants[casterId];
  const setOff = caster ? restSetOff(effectiveTypes(allCombatants[caster.heroId], caster), statuses) : null;
  if (!setOff || !foeIds.some((id) => stacksHeld(combat.combatants[id], setOff.statusId) > 0)) return null;
  return {
    id: REST_SET_OFF_ID,
    name: 'Rest',
    type: statuses[setOff.statusId].restSetsOffFor!,
    category: 'magical',
    kind: 'buff',
    manaCost: 0,
    priority: 0,
    target: 'bothEnemies',
    setsOff: setOff,
  };
}

export type MoveForecast = DamageForecast | HealForecast;

/**
 * Runs the locked damage formula forward for both ends of the variance roll, through the engine's
 * own pipeline functions (calcDamage takes pre-rolled variance/crit, so no RNG). Every live term is
 * threaded in exactly as resolveRound reads it — docs/authoring-moves.md §5, "pass your new term in
 * or the forecast lies". Crit is excluded from the band. Read against the board as it stands, so
 * what lands before this move in the round is not in it.
 */
export function forecastDamage(authored: MoveDefinition, combat: CombatState, attackerId: string, defenderId: string): DamageForecast | null {
  const attacker = combat.combatants[attackerId];
  const defender = combat.combatants[defenderId];
  if (!attacker || !defender) return null;
  const attackerHero = allCombatants[attacker.heroId];
  const defenderHero = allCombatants[defender.heroId];
  if (!attackerHero || !defenderHero) return null;
  const move = moveForHero(authored, attackerHero);
  const burst = move.setsOff ? (forecastSetOff(move.setsOff, combat, defenderId)?.amount ?? 0) : 0;
  if (move.kind !== 'damage' && burst > 0) return burstAlone(burst, defender.currentHp, shieldHeld(defender, statuses), getMaxHp(defenderHero, defender));
  // A randomBasePower move authors no basePower, and a ramping one has outgrown its authored
  // figure; both forecast off the number the button is showing (state.ts resolveCastBasePower).
  const rolledBasePower = resolveCastBasePower(combat, attackerId, move, attacker.moveBasePowerBonuses);
  if (move.kind !== 'damage' || (move.basePower == null && rolledBasePower == null)) return null;

  const fieldEffectCtx = { active: combat.activeFieldEffect, defs: fieldEffects, board: { state: combat, passives } };
  const ratio = resolveStatRatio(move.category, attackerHero, attacker, defenderHero, defender, fieldEffectCtx, move.offStatOverride);
  const modifiers: DamageModifier[] = collectPassiveDamageModifiers(
    attacker,
    move,
    passives,
    defender,
    getMaxHp(defenderHero, defender),
    () => !landsFirst(combat, allCombatants, attackerId, move.id, defenderId, moves, fieldEffects, passives, statuses)
  ).concat(fieldDamageModifiers(combat, defender, fieldEffects));
  const forceBonus = resolveElementalForceBonus(attacker, move, statuses);
  const maxHp = getMaxHp(defenderHero, defender);
  // Read against THIS defender, so a conditional move forecasts per enemy.
  const conditionalMult = resolveConditionalPowerMultiplier(
    move,
    defender,
    attacker,
    fieldEffectCtx,
    maxHp,
    { currentHp: attacker.currentHp, maxHp: getMaxHp(attackerHero, attacker) },
    activePartnerTypes(combat, attackerId, allCombatants),
    chargesLeft(attacker, move)
  );
  const attackerTypes = effectiveTypes(attackerHero, attacker);
  const defenderTypes = effectiveTypes(defenderHero, defender);
  const typeFloor = fieldTypeMultFloor(move.type, fieldEffectCtx);
  const hits = hitCountFor(move, attacker, passives);

  // One hit as resolveRound lands it, short of a crit: the formula, then rounded.
  const hit = (variance: number) =>
    Math.round(
      calcDamage(move, ratio, attackerTypes, defenderTypes, typeChart, variance, false, modifiers, undefined, undefined, forceBonus, conditionalMult, rolledBasePower, typeFloor)
        .damage
    );

  // A fixed-roll fight (the tutorial) lands every hit at one roll, so it forecasts one number.
  const [low, high] = combat.fixedRolls ? [FIXED_VARIANCE, FIXED_VARIANCE] : [VARIANCE_MIN, VARIANCE_MAX];
  const min = hits * hit(low);
  const max = hits * hit(high);
  // A hit empties the Shield before it touches HP (docs/shield.md).
  const shield = shieldHeld(defender, statuses);
  const hpLossMin = Math.max(0, min + burst - shield);
  const hpLossMax = Math.max(0, max + burst - shield);
  const koChance = chanceTotalReaches(hit, hits, defender.currentHp + shield - burst, low, high);
  return {
    kind: 'damage',
    min,
    max,
    maxFraction: Math.min(1, hpLossMax / maxHp),
    minFraction: Math.min(1, hpLossMin / maxHp),
    hpFraction: Math.min(1, Math.max(0, defender.currentHp) / maxHp),
    typeMult: Math.max(typeFloor, resolveTypeMult(typeChart, move.type, defenderTypes)),
    koChance,
  };
}

/** The bite of a burst with no hit under it (a Rest). */
function burstAlone(burst: number, currentHp: number, shield: number, maxHp: number): DamageForecast {
  const lost = Math.min(1, Math.max(0, burst - shield) / maxHp);
  return { kind: 'damage', min: 0, max: 0, maxFraction: lost, minFraction: lost, hpFraction: Math.min(1, Math.max(0, currentHp) / maxHp), typeMult: 1, koChance: burst >= currentHp + shield ? 1 : 0 };
}

/** Steps the variance roll is read at; each carries an equal share of its probability. */
const VARIANCE_STEPS = 400;

/**
 * P(the hits' summed damage ≥ needed): each hit's distribution over whole damage values is read
 * off the formula at evenly spaced variance points, then the hits are convolved, since each rolls
 * its own variance.
 */
function chanceTotalReaches(hit: (variance: number) => number, hits: number, needed: number, low: number, high: number): number {
  const one = new Map<number, number>();
  for (let i = 0; i < VARIANCE_STEPS; i++) {
    const variance = low + ((i + 0.5) / VARIANCE_STEPS) * (high - low);
    const amount = hit(variance);
    one.set(amount, (one.get(amount) ?? 0) + 1 / VARIANCE_STEPS);
  }
  let total = new Map<number, number>([[0, 1]]);
  for (let h = 0; h < hits; h++) {
    const next = new Map<number, number>();
    for (const [sum, p] of total) for (const [amount, q] of one) next.set(sum + amount, (next.get(sum + amount) ?? 0) + p * q);
    total = next;
  }
  let chance = 0;
  for (const [sum, p] of total) if (sum >= needed) chance += p;
  return Math.min(1, chance);
}

/** The KO readout: "KO" when certain, else the percent — never rounded up to a certainty it is not. */
export function koLabel(chance: number): string | null {
  if (chance <= 0) return null;
  if (chance >= 1 - 1e-9) return 'KO';
  const percent = chance * 100;
  return `${percent < 1 ? '<1' : Math.min(99, Math.round(percent))}% KO`;
}

/** The heal move's one number on one ally — target-independent in the engine, capped here by what the target is missing. */
export function forecastHeal(authored: MoveDefinition, combat: CombatState, casterId: string, targetId: string): HealForecast | null {
  const caster = combat.combatants[casterId];
  const target = combat.combatants[targetId];
  if (!caster || !target) return null;
  const casterHero = allCombatants[caster.heroId];
  const targetHero = allCombatants[target.heroId];
  if (!casterHero || !targetHero) return null;
  const move = moveForHero(authored, casterHero);
  if (move.kind !== 'heal' || move.healPower == null) return null;

  const amount = resolveHeal(move, casterHero, caster, { active: combat.activeFieldEffect, defs: fieldEffects }, statuses).heal;
  const fieldDef = combat.activeFieldEffect ? fieldEffects[combat.activeFieldEffect.fieldEffectId] : undefined;
  const blocked = healBlocked(combat, targetId, fieldDef);
  const maxHp = getMaxHp(targetHero, target);
  const hp = Math.max(0, target.currentHp);
  const restored = blocked ? 0 : Math.max(0, Math.min(amount, maxHp - hp));
  return {
    kind: 'heal',
    amount,
    restored,
    hpFraction: Math.min(1, hp / maxHp),
    restoredFraction: restored / maxHp,
    blocked,
  };
}

export function forecastMove(move: MoveDefinition, combat: CombatState, casterId: string, targetId: string): MoveForecast | null {
  return move.kind === 'heal' ? forecastHeal(move, combat, casterId, targetId) : forecastDamage(move, combat, casterId, targetId);
}
