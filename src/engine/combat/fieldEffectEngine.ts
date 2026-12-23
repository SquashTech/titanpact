// Field Effects (docs/field-effects.md): one global battlefield state, flat 5
// rounds; re-setting the active effect is a no-op, a different one overrides.

import type { ActiveFieldEffect, CombatState, Combatant, HeroLookup } from '../state';
import { effectiveTypes, hasStatus } from '../state';
import type { FieldEffectDefinition, FieldEffectId } from '../content';
import type { CombatEvent } from '../events';
import type { DamageModifier } from '../damage/damagePipeline';
import { applyHpDelta } from './faintHandling';

export const FIELD_EFFECT_DURATION_ROUNDS = 5;

/** The rules a field's holder state carries, so status and stage code reads them without the catalog. */
export function fieldRules(def: FieldEffectDefinition | undefined): ActiveFieldEffect['rules'] {
  return { holdsStatuses: def?.holdsStatuses };
}

/** Callers must check the id resolves in their FieldEffectDefinition lookup first. */
export function setFieldEffect(
  state: CombatState,
  round: number,
  fieldEffectId: FieldEffectId,
  fieldEffectDefs: Record<string, FieldEffectDefinition> = {},
  /** Who sets it, read by a field that locks its setters. */
  setterId?: string
): { state: CombatState; events: CombatEvent[] } {
  const previousFieldEffectId = state.activeFieldEffect?.fieldEffectId ?? null;
  if (previousFieldEffectId === fieldEffectId) return { state, events: [] }; // never refreshes the clock

  const lock = previousFieldEffectId ? fieldEffectDefs[previousFieldEffectId]?.locksSettersWith : undefined;
  const setter = setterId ? state.combatants[setterId] : undefined;
  if (previousFieldEffectId && lock && setter && hasStatus(setter, lock)) {
    return { state, events: [{ type: 'FieldEffectRefused', round, combatantId: setter.combatantId, fieldEffectId, activeFieldEffectId: previousFieldEffectId, statusId: lock }] };
  }

  return {
    state: { ...state, activeFieldEffect: { fieldEffectId, roundsRemaining: FIELD_EFFECT_DURATION_ROUNDS, rules: fieldRules(fieldEffectDefs[fieldEffectId]) } },
    events: [{ type: 'FieldEffectSet', round, fieldEffectId, previousFieldEffectId }],
  };
}

/** What the active field adds to a hit on this target (damageTakenWhile — Downpour on a Frozen hero). */
export function fieldDamageModifiers(state: Pick<CombatState, 'activeFieldEffect'>, target: Combatant | undefined, fieldEffectDefs: Record<string, FieldEffectDefinition>): DamageModifier[] {
  const active = state.activeFieldEffect;
  const taken = active ? fieldEffectDefs[active.fieldEffectId]?.damageTakenWhile : undefined;
  return active && taken && target && hasStatus(target, taken.statusId) ? [{ source: active.fieldEffectId, amount: taken.percent }] : [];
}

/** Moves the active field's clock on a round, held at its last so what it does at the end still comes at a round's end. */
export function advanceField(state: CombatState, round: number, fieldEffectId: FieldEffectId): { state: CombatState; events: CombatEvent[] } {
  const active = state.activeFieldEffect;
  if (!active || active.fieldEffectId !== fieldEffectId || active.roundsRemaining <= 1) return { state, events: [] };
  const roundsRemaining = active.roundsRemaining - 1;
  return { state: { ...state, activeFieldEffect: { ...active, roundsRemaining } }, events: [{ type: 'FieldEffectTicked', round, fieldEffectId, roundsRemaining, hastened: true }] };
}

/**
 * The strike a field makes as its clock runs out (strikesAtEnd — the Witching Hour's midnight). Run
 * before the round's status ticks, so a Haunt on its last round is still held when the hour comes.
 */
export function strikeFieldEnd(
  state: CombatState,
  round: number,
  fieldEffectDefs: Record<string, FieldEffectDefinition>,
  heroes: HeroLookup,
  maxHpOf: (combatantId: string) => number
): { state: CombatState; events: CombatEvent[] } {
  const active = state.activeFieldEffect;
  const strike = active ? fieldEffectDefs[active.fieldEffectId]?.strikesAtEnd : undefined;
  if (!active || !strike || active.roundsRemaining > 1) return { state, events: [] };

  const struck = Object.values(state.combatants).filter((c) => !c.fainted && hasStatus(c, strike.statusId));
  const events: CombatEvent[] = [
    { type: 'FieldEffectStruck', round, fieldEffectId: active.fieldEffectId, statusId: strike.statusId, combatantIds: struck.map((c) => c.combatantId) },
  ];
  let working = state;
  for (const combatant of struck) {
    const maxHp = maxHpOf(combatant.combatantId);
    const loss = heroes[combatant.heroId]?.boss ? Math.ceil(maxHp * strike.bossShare) : combatant.currentHp;
    const hit = applyHpDelta(working, round, combatant.combatantId, -loss, maxHp);
    working = hit.state;
    events.push(...hit.events);
  }
  return { state: working, events };
}

/**
 * The active field's drain (FieldEffectDefinition.drainsPercentMaxHp — Withering Gaze), on the Pact
 * Clock's terms: every ACTIVE combatant not of an exempt type loses the fraction of its max HP,
 * direct, at least 1, no reaction pass. Runs before the countdown so a field's last round still
 * presses. No-op with no field, or a field that does not drain.
 */
export function tickFieldEffectDrain(
  state: CombatState,
  round: number,
  fieldEffectDefs: Record<string, FieldEffectDefinition>,
  heroes: HeroLookup,
  maxHpOf: (combatantId: string) => number
): { state: CombatState; events: CombatEvent[] } {
  const active = state.activeFieldEffect;
  const drain = active ? fieldEffectDefs[active.fieldEffectId]?.drainsPercentMaxHp : undefined;
  if (!active || !drain) return { state, events: [] };

  const events: CombatEvent[] = [{ type: 'FieldEffectDrained', round, fieldEffectId: active.fieldEffectId, fraction: drain.fraction }];
  let working = state;
  for (const side of ['A', 'B'] as const) {
    // Slot order — a fixed traversal for replay.
    for (const id of working.active[side]) {
      if (id === null) continue;
      const combatant = working.combatants[id];
      if (!combatant || combatant.fainted) continue;
      const hero = heroes[combatant.heroId];
      if (hero && drain.exemptTypes?.some((t) => effectiveTypes(hero, combatant).includes(t))) continue;
      const maxHp = maxHpOf(id);
      const hit = applyHpDelta(working, round, id, -Math.max(1, Math.ceil(maxHp * drain.fraction)), maxHp);
      working = hit.state;
      events.push(...hit.events);
    }
  }
  return { state: working, events };
}

/** End-of-round countdown. No-op if no Field Effect is active. */
export function tickFieldEffect(state: CombatState, round: number): { state: CombatState; events: CombatEvent[] } {
  const active = state.activeFieldEffect;
  if (!active) return { state, events: [] };

  const roundsRemaining = active.roundsRemaining - 1;
  if (roundsRemaining <= 0) {
    return {
      state: { ...state, activeFieldEffect: null },
      events: [{ type: 'FieldEffectExpired', round, fieldEffectId: active.fieldEffectId }],
    };
  }

  return {
    state: { ...state, activeFieldEffect: { ...active, roundsRemaining } },
    events: [{ type: 'FieldEffectTicked', round, fieldEffectId: active.fieldEffectId, roundsRemaining }],
  };
}
