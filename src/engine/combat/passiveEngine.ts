// The Passives contract's runtime half (content.ts PassiveDefinition is the data
// half). Two families: resolvePassiveReactions (event-reactive, fed each
// checkpoint's own new event slice) and collectPassiveDamageModifiers
// (synchronous, evaluated before a hit is rolled).

import type { HeroLookup, CombatState, Combatant, PassiveInstance, Side } from '../state';
import { getMaxHp, getMaxMana, applyStatModifierDelta, applyStageDelta, getEffectiveStat, stagesFrozen, stageRefusalSource } from '../state';
import type { FieldEffectDefinition, PassiveDefinition, PassiveId, PassiveEffect, PassiveEffectTarget, PassiveTriggerCondition, PassiveAmount, StatKey, StatusDefinition, MoveDefinition } from '../content';
import type { CombatEvent } from '../events';
import type { DamageModifier } from '../damage/damagePipeline';
import { nextFloat, nextInt } from '../rng/seededRng';
import { magnitudeMultFromStat } from '../heal/healPipeline';
import { hasStatus } from '../state';
import { applyHpDelta } from './faintHandling';
import { applyStatus, cleanseStatuses, healBlocked, removeStatus } from './statusEngine';
import { setFieldEffect } from './fieldEffectEngine';
import { wardRefusesStatus } from './ward';
import { restoreCharges } from './charges';

/** A CombatEvent (or a synthetic pre-roll context) read generically by field name. */
type TriggerContext = Record<string, unknown>;

function matchesFields(eventFieldEquals: Partial<Record<string, string>> | undefined, context: TriggerContext): boolean {
  if (!eventFieldEquals) return true;
  return Object.entries(eventFieldEquals).every(([key, value]) => String(context[key]) === value);
}

/** A missing or non-numeric field never matches — an unreadable condition is a no-fire, not a free pass. */
function matchesPositiveField(field: string | undefined, context: TriggerContext): boolean {
  if (field === undefined) return true;
  const value = context[field];
  return typeof value === 'number' && value > 0;
}

/** The mirror of the above, on the same terms: unreadable is a no-fire, and zero is neither. */
function matchesNegativeField(field: string | undefined, context: TriggerContext): boolean {
  if (field === undefined) return true;
  const value = context[field];
  return typeof value === 'number' && value < 0;
}

function relationHolds(relation: PassiveTriggerCondition['relativeTo'], ownerId: string, ownerSide: Side, subjectId: string | undefined, subjectSide: Side | undefined): boolean {
  if (!subjectId || !subjectSide) return false;
  switch (relation) {
    case 'self':
      return subjectId === ownerId;
    case 'ally':
      return subjectSide === ownerSide && subjectId !== ownerId;
    case 'enemy':
      return subjectSide !== ownerSide;
  }
}

/** Relation (subject vs. owner) AND every declared field equality must hold. */
export function matchesTrigger(
  condition: PassiveTriggerCondition,
  context: TriggerContext,
  ownerId: string,
  ownerSide: Side,
  subjectId: string | undefined,
  subjectSide: Side | undefined
): boolean {
  return (
    relationHolds(condition.relativeTo, ownerId, ownerSide, subjectId, subjectSide) &&
    matchesFields(condition.eventFieldEquals, context) &&
    matchesPositiveField(condition.eventFieldPositive, context) &&
    matchesNegativeField(condition.eventFieldNegative, context) &&
    matchesCadence(condition.everyNRounds, context) &&
    (condition.finishingBlow === undefined || context.finishing === true)
  );
}

/** An unreadable round is a no-fire, on the same terms as the field matchers. */
function matchesCadence(everyNRounds: number | undefined, context: TriggerContext): boolean {
  if (everyNRounds === undefined) return true;
  const round = context.round;
  return typeof round === 'number' && round % everyNRounds === 0;
}

// Who an event is "about": 'target' is the defender/arriver perspective, 'source' the
// actor's. Events with no actor return undefined for 'source', which relationHolds reads as no match.
export function subjectOf(event: CombatEvent, role: 'target' | 'source'): string | undefined {
  if (role === 'source') {
    switch (event.type) {
      case 'StatusApplied':
        return event.sourceCombatantId;
      case 'DamageDealt':
        return event.sourceCombatantId;
      case 'Healed':
        return event.sourceCombatantId;
      case 'StatusDetonated':
        return event.sourceCombatantId;
      case 'MoveGuarded':
        return event.sourceCombatantId;
      case 'StatusRemoved':
        return event.sourceCombatantId;
      case 'StatChanged':
        return event.sourceCombatantId;
      default:
        return undefined;
    }
  }
  switch (event.type) {
    case 'StatusTicked':
    case 'StatusApplied':
    case 'StatusDetonated':
    case 'StatChanged':
    case 'Rested':
    case 'MoveUsed':
    case 'Endured':
    case 'Fainted':
    case 'ManaRegenTicked':
    case 'MoveGuarded':
    case 'StatusRemoved':
    case 'HpChanged':
      return event.combatantId;
    case 'ManaGranted':
      return event.targetCombatantId;
    case 'DamageDealt':
      return event.targetCombatantId;
    case 'Healed':
      return event.targetCombatantId;
    case 'SwitchedIn':
      return event.inCombatantId;
    default:
      return undefined;
  }
}

const MANA_GAINED_EVENTS = new Set<CombatEvent['type']>(['ManaGranted', 'ManaRegenTicked', 'Rested']);

/** Events about nobody: each active owner reads itself as the subject. */
const OWNERLESS_EVENTS = new Set<CombatEvent['type']>(['RoundEnded', 'RoundStarted', 'FieldEffectSet']);

export function hookMatches(hook: string, event: CombatEvent): boolean {
  return hook === 'ManaGained' ? MANA_GAINED_EVENTS.has(event.type) : hook === event.type;
}

/** The event as a condition reads it; the three ways mana arrives share one `manaGained` field. */
export function contextFor(event: CombatEvent): TriggerContext {
  const context = event as unknown as TriggerContext;
  switch (event.type) {
    case 'ManaGranted':
      return { ...context, manaGained: event.amount };
    case 'ManaRegenTicked':
      return { ...context, manaGained: event.manaRegen };
    case 'Rested':
      return { ...context, manaGained: event.manaRestored };
    default:
      return context;
  }
}

/** Every living active ally moves before every living active enemy on effective Speed, strictly — slower under Stasis Bubble, which reverses the order. An empty side never qualifies. */
function sideOutspeeds(state: CombatState, side: Side, heroes: HeroLookup, passiveDefs: Record<PassiveId, PassiveDefinition>, fieldEffectDefs: Record<string, FieldEffectDefinition>): boolean {
  const statCtx = { active: state.activeFieldEffect, defs: fieldEffectDefs, board: { state, passives: passiveDefs } };
  const speeds = (of: Side) =>
    state.active[of]
      .map((id) => (id ? state.combatants[id] : undefined))
      .filter((c): c is Combatant => !!c && !c.fainted)
      .map((c) => getEffectiveStat(heroes[c.heroId], c, 'speed', statCtx));
  const mine = speeds(side);
  const theirs = speeds(side === 'A' ? 'B' : 'A');
  if (mine.length === 0 || theirs.length === 0) return false;
  const reversed = !!(state.activeFieldEffect && fieldEffectDefs[state.activeFieldEffect.fieldEffectId]?.reversesSpeedOrder);
  return reversed ? Math.max(...mine) < Math.min(...theirs) : Math.min(...mine) > Math.max(...theirs);
}

/** `targetMaxHp` is the effect target's, for a percentMaxHp amount; a caller without a target reads it as 0. */
function resolveAmount(amount: PassiveAmount, context: TriggerContext, targetMaxHp = 0): number {
  if (amount.kind === 'flat') return amount.value;
  // Read where the target is known (the statDelta arm); anywhere else it has nothing to read.
  if (amount.kind === 'targetStat') return 0;
  if (amount.kind === 'percentMaxHp') return Math.round(targetMaxHp * amount.value);
  if (amount.kind === 'percentMaxMana') return 0;
  const raw = context[amount.field ?? 'amount'];
  const base = typeof raw === 'number' ? raw : 0;
  return Math.round(base * (amount.multiplier ?? 1));
}

/** An authored number passes through; a PassiveAmount is read off the triggering event. */
function resolveMagnitude(magnitude: number | PassiveAmount | undefined, context: TriggerContext, targetMaxHp = 0): number | undefined {
  if (magnitude === undefined || typeof magnitude === 'number') return magnitude;
  return resolveAmount(magnitude, context, targetMaxHp);
}

function writeLine(state: CombatState, round: number, ownerId: string, fieldEffectDefs: Record<string, FieldEffectDefinition>): { state: CombatState; events: CombatEvent[] } {
  const owner = state.combatants[ownerId];
  const lines = owner?.inkLines;
  if (!owner || !lines || lines.length === 0) return { state, events: [] };
  const written = owner.linesWritten ?? 0;
  const line = lines[written % lines.length];
  let next: CombatState = { ...state, combatants: { ...state.combatants, [ownerId]: { ...owner, linesWritten: written + 1, inkType: line.type, grantedTypes: [line.type] } } };
  const events: CombatEvent[] = [{ type: 'LineWritten', round, combatantId: ownerId, line }];
  if (line.fieldEffectId && fieldEffectDefs[line.fieldEffectId]) {
    const set = setFieldEffect(next, round, line.fieldEffectId, fieldEffectDefs);
    next = set.state;
    events.push(...set.events);
  }
  return { state: next, events };
}

function resolveEffect(
  state: CombatState,
  round: number,
  heroes: HeroLookup,
  statusDefs: Record<string, StatusDefinition>,
  fieldEffectDefs: Record<string, FieldEffectDefinition>,
  passiveDefs: Record<PassiveId, PassiveDefinition>,
  ownerId: string,
  subjectId: string | undefined,
  eventTargetId: string | undefined,
  effect: PassiveEffect,
  context: TriggerContext,
  moves?: Record<string, MoveDefinition>,
  /** Heroes this card has already affected this round (the round rule): passed over. */
  skip?: ReadonlySet<string>
): { state: CombatState; events: CombatEvent[]; touched: string[] } {
  if (effect.kind === 'setFieldEffect') {
    if (!fieldEffectDefs[effect.fieldEffectId]) return { state, events: [], touched: [] };
    return { ...setFieldEffect(state, round, effect.fieldEffectId, fieldEffectDefs), touched: [] };
  }
  if (effect.kind === 'writeLine') return { ...writeLine(state, round, ownerId, fieldEffectDefs), touched: [] };


  // A group target resolves once per member in slot order, threading state through.
  const aimed = resolveTargetIdsRolled(state, ownerId, subjectId, eventTargetId, effect.target, skip);
  let working = aimed.state;
  const produced: CombatEvent[] = [];
  const touched: string[] = [];
  for (const targetId of aimed.targetIds) {
    const target = working.combatants[targetId];
    if (!target || target.fainted || skip?.has(targetId)) continue;
    if (effect.kind === 'damage' && effect.onlyWithStatus !== undefined && !hasStatus(target, effect.onlyWithStatus)) continue;
    const resolved = resolveEffectOn(working, round, heroes, statusDefs, passiveDefs, ownerId, targetId, target, effect, context, working.activeFieldEffect ? fieldEffectDefs[working.activeFieldEffect.fieldEffectId] : undefined, moves);
    working = resolved.state;
    produced.push(...resolved.events);
    if (resolved.events.length) touched.push(targetId);
  }
  // A broadside is spent by firing, whoever it reached — the magazine empties even into an empty field.
  if (effect.kind === 'damage' && effect.perHeldStatus !== undefined && hasStatus(working.combatants[ownerId], effect.perHeldStatus)) {
    const spent = removeStatus(working, round, ownerId, effect.perHeldStatus, 'consumed');
    working = spent.state;
    produced.push(...spent.events);
  }
  return { state: working, events: produced, touched };
}

function resolveTargetIds(
  state: CombatState,
  ownerId: string,
  subjectId: string | undefined,
  eventTargetId: string | undefined,
  target: PassiveEffectTarget
): string[] {
  switch (target) {
    case 'self':
      return [ownerId];
    case 'ally': {
      // The owner's ACTIVE partner. Alone on the field (a KO not yet replaced), this aims at nobody.
      const side = state.combatants[ownerId]?.side;
      if (!side) return [];
      // An owner that has just switched out (Curtain Call) means the hero it stood beside, not the one taking its slot.
      const leaving = !state.active[side].includes(ownerId);
      const partner = state.active[side].find((id): id is string => id !== null && id !== ownerId && !(leaving && id === eventTargetId));
      return partner ? [partner] : [];
    }
    case 'bothAllies':
      return [ownerId, ...resolveTargetIds(state, ownerId, subjectId, eventTargetId, 'ally')];
    case 'triggerSubject':
      return subjectId ? [subjectId] : [];
    case 'triggerTarget':
      return eventTargetId ? [eventTargetId] : [];
    case 'triggerTargetPartner': {
      const side = eventTargetId ? state.combatants[eventTargetId]?.side : undefined;
      const partner = side ? state.active[side].find((id): id is string => id !== null && id !== eventTargetId) : undefined;
      return partner && !state.combatants[partner]?.fainted ? [partner] : [];
    }
    case 'activeEnemies':
    case 'randomEnemy': {
      const ownerSide = state.combatants[ownerId]?.side;
      if (!ownerSide) return [];
      const enemySide: Side = ownerSide === 'A' ? 'B' : 'A';
      const active = state.active[enemySide].filter((id): id is string => id !== null);
      // The random mode returns the POOL; resolveTargetIdsRolled narrows it. Fainted foes are
      // dropped there and only there, so an existing group target keeps its slot-order semantics.
      return target === 'randomEnemy' ? active.filter((id) => !state.combatants[id]?.fainted) : active;
    }
    case 'everyEnemy': {
      const ownerSide = state.combatants[ownerId]?.side;
      if (!ownerSide) return [];
      const enemySide: Side = ownerSide === 'A' ? 'B' : 'A';
      return [...state.active[enemySide], ...state.bench[enemySide]].filter((id): id is string => id !== null && !state.combatants[id]?.fainted);
    }
  }
}

/** resolveTargetIds plus the single draw 'randomEnemy' needs; every other mode leaves rngState untouched. */
function resolveTargetIdsRolled(
  state: CombatState,
  ownerId: string,
  subjectId: string | undefined,
  eventTargetId: string | undefined,
  target: PassiveEffectTarget,
  /** The round rule: a random draw is made among the heroes this card has not yet affected this round. */
  skip?: ReadonlySet<string>
): { state: CombatState; targetIds: string[] } {
  const all = resolveTargetIds(state, ownerId, subjectId, eventTargetId, target);
  const pool = target === 'randomEnemy' && skip ? all.filter((id) => !skip.has(id)) : all;
  if (target !== 'randomEnemy' || pool.length === 0) return { state, targetIds: pool };
  const roll = nextInt(state.rngState, 0, pool.length);
  return { state: { ...state, rngState: roll.nextState }, targetIds: [pool[roll.value]] };
}

function resolveEffectOn(
  state: CombatState,
  round: number,
  heroes: HeroLookup,
  statusDefs: Record<string, StatusDefinition>,
  passiveDefs: Record<PassiveId, PassiveDefinition>,
  ownerId: string,
  targetId: string,
  target: Combatant,
  effect: Exclude<PassiveEffect, { kind: 'setFieldEffect' } | { kind: 'writeLine' }>,
  context: TriggerContext,
  /** The active field, for a Renew a passive grants (its on-landing heal reads Verdant Earth). */
  fieldEffect?: FieldEffectDefinition,
  moves?: Record<string, MoveDefinition>
): { state: CombatState; events: CombatEvent[] } {
  switch (effect.kind) {
    case 'clearRaisedStages': {
      const raised = Object.entries(target.statStages ?? {}).filter(([, n]) => (n ?? 0) > 0) as [StatKey, number][];
      if (raised.length === 0) return { state, events: [] };
      const statStages = { ...target.statStages, ...Object.fromEntries(raised.map(([stat]) => [stat, 0])) };
      return {
        state: { ...state, combatants: { ...state.combatants, [targetId]: { ...target, statStages } } },
        events: raised.map(([stat, n]): CombatEvent => ({ type: 'StatChanged', round, combatantId: targetId, sourceCombatantId: ownerId, stat, delta: -n, stages: true, newValue: 0 })),
      };
    }
    case 'damage': {
      const maxHp = getMaxHp(heroes[target.heroId], target);
      const owner = state.combatants[ownerId];
      const loaded = effect.perHeldStatus ? (owner?.statuses[effect.perHeldStatus]?.magnitude ?? 0) : 1;
      const amount = effect.amount ? resolveAmount(effect.amount, context, maxHp) : Math.round(maxHp * (effect.percentMaxHp ?? 0) * loaded);
      if (amount <= 0) return { state, events: [] };
      // Direct, like the Clock: no Shield, no reaction of its own beyond what applyHpDelta emits.
      return applyHpDelta(state, round, targetId, -amount, maxHp, { source: 'direct' });
    }
    case 'heal': {
      const maxHp = getMaxHp(heroes[target.heroId], target);
      let amount = resolveAmount(effect.amount, context, maxHp);
      if (effect.scaledBy !== undefined) {
        const owner = state.combatants[ownerId];
        if (owner) amount = Math.round(amount * magnitudeMultFromStat(getEffectiveStat(heroes[owner.heroId], owner, effect.scaledBy)));
      }
      if (amount <= 0) return { state, events: [] };
      // Nothing to restore is a no-op, not a "+0 HP" beat; a heal the field refuses (Blood Moon) is the same.
      if (target.currentHp >= maxHp || healBlocked(state, targetId, fieldEffect)) return { state, events: [] };
      return applyHpDelta(state, round, targetId, amount, maxHp);
    }
    case 'applyStatus': {
      const def = statusDefs[effect.statusId];
      if (!def) return { state, events: [] };
      // A warded target refuses it (the Herald struck through an Ice Shell, a Thorns-shaped reaction).
      if (wardRefusesStatus(state, targetId, ownerId, def, passiveDefs)) return { state, events: [] };
      // Lights a fire, never refuels one (docs/timed-statuses.md §5): a holder already carrying it is skipped.
      if (effect.onlyIfAbsent && target.statuses[effect.statusId]) return { state, events: [] };
      if (effect.onlyWithStatus && !target.statuses[effect.onlyWithStatus]) return { state, events: [] };
      let magnitude = resolveMagnitude(effect.magnitude, context, getMaxHp(heroes[target.heroId], target));
      // An event-read magnitude of nothing (a Rest that restored 0) is no status at all.
      if (typeof effect.magnitude === 'object' && (magnitude ?? 0) <= 0) return { state, events: [] };
      // A capped counter (Broadside's magazine): what would pass the cap is not loaded.
      if (effect.maxMagnitude !== undefined && magnitude !== undefined) {
        const held = target.statuses[effect.statusId]?.magnitude ?? 0;
        magnitude = Math.max(0, Math.min(magnitude, effect.maxMagnitude - held));
        if (magnitude <= 0) return { state, events: [] };
      }
      if (effect.scaledBy !== undefined && magnitude !== undefined) {
        const owner = state.combatants[ownerId];
        if (owner) magnitude = Math.round(magnitude * magnitudeMultFromStat(getEffectiveStat(heroes[owner.heroId], owner, effect.scaledBy)));
      }
      // The passive's OWNER is the actor, so a source-role passive can see it.
      return applyStatus(state, round, targetId, def, {
        magnitude,
        duration: effect.duration,
        deepens: effect.deepens,
        sourceCombatantId: ownerId,
        holderMaxHp: getMaxHp(heroes[target.heroId], target),
        fieldEffect,
        statusDefs,
      });
    }
    case 'cleanse':
      return cleanseStatuses(state, round, targetId, statusDefs, effect.count);
    case 'loseMana': {
      const previousMana = target.currentMana;
      const newMana = Math.max(0, previousMana - effect.amount);
      if (newMana === previousMana) return { state, events: [] };
      const nextState: CombatState = { ...state, combatants: { ...state.combatants, [targetId]: { ...target, currentMana: newMana } } };
      return {
        state: nextState,
        events: [{ type: 'ManaChanged', round, combatantId: targetId, previousMana, newMana, maxMana: getMaxMana(heroes[target.heroId], target) }],
      };
    }
    case 'restoreCharge':
      return restoreCharges(state, round, targetId, moves, {
        amount: effect.amount,
        moveTag: effect.moveTag,
        onlyMoveId: effect.triggeringMove ? (typeof context.moveId === 'string' ? context.moveId : '') : undefined,
      });
    case 'restoreMana': {
      const maxMana = getMaxMana(heroes[target.heroId], target);
      const previousMana = target.currentMana;
      if (previousMana >= maxMana) return { state, events: [] };
      const nextState: CombatState = { ...state, combatants: { ...state.combatants, [targetId]: { ...target, currentMana: maxMana } } };
      // Reported as a grant so ManaGained listeners hear it; it can never overflow.
      return {
        state: nextState,
        events: [{ type: 'ManaGranted', round, sourceCombatantId: ownerId, targetCombatantId: targetId, amount: maxMana - previousMana, previousMana, newMana: maxMana, maxMana, overflow: 0 }],
      };
    }
    case 'manaGrant': {
      const maxMana = getMaxMana(heroes[target.heroId], target);
      const amount = effect.amount.kind === 'percentMaxMana' ? Math.round(maxMana * effect.amount.value) : resolveAmount(effect.amount, context);
      if (amount <= 0) return { state, events: [] };
      // Uncapped by design, exactly as a move's manaGrant is — the overflow IS the payout.
      const previousMana = target.currentMana;
      const newMana = effect.capped ? Math.max(previousMana, Math.min(previousMana + amount, maxMana)) : previousMana + amount;
      if (newMana === previousMana) return { state, events: [] };
      const nextState: CombatState = {
        ...state,
        combatants: { ...state.combatants, [targetId]: { ...target, currentMana: newMana } },
      };
      return {
        state: nextState,
        events: [
          {
            type: 'ManaGranted',
            round,
            sourceCombatantId: ownerId,
            targetCombatantId: targetId,
            amount: newMana - previousMana,
            previousMana,
            newMana,
            maxMana,
            overflow: Math.max(0, newMana - maxMana),
          },
        ],
      };
    }
    case 'statDelta': {
      // One stat or several; each lands separately and reports its own StatChanged, so a
      // stat-reactive passive (Entanglement) sees them one at a time exactly as a move's would.
      const stats: readonly StatKey[] =
        effect.stat === 'trigger'
          ? typeof context.stat === 'string' ? [context.stat as StatKey] : []
          : Array.isArray(effect.stat) ? (effect.stat as readonly StatKey[]) : [effect.stat as StatKey];
      if (!stats.length) return { state, events: [] };
      if (effect.stages !== undefined) {
        let stages = target.statStages ?? {};
        const stepped: CombatEvent[] = [];
        for (const stat of stats) {
          const { newValue, landed, capped, refused } = applyStageDelta({ ...target, statStages: stages }, stat, effect.stages, stagesFrozen(state));
          if (refused) {
            stepped.push({ type: 'StatRefused', round, combatantId: targetId, stat, ...stageRefusalSource(state, target, effect.stages) });
            continue;
          }
          if (landed === 0) continue;
          stages = { ...stages, [stat]: newValue };
          stepped.push({ type: 'StatChanged', round, combatantId: targetId, sourceCombatantId: ownerId, stat, delta: landed, stages: true, ...(capped ? { capped: true } : {}), newValue });
        }
        if (!stepped.length) return { state, events: [] };
        return { state: { ...state, combatants: { ...state.combatants, [targetId]: { ...target, statStages: stages } } }, events: stepped };
      }
      if (effect.amount === undefined) return { state, events: [] };
      const amount =
        typeof effect.amount === 'number'
          ? effect.amount
          : effect.amount.kind === 'targetStat'
            ? Math.round(getEffectiveStat(heroes[target.heroId], target, effect.amount.stat) * (effect.amount.multiplier ?? 1))
            : resolveAmount(effect.amount, context);
      if (amount === 0) return { state, events: [] };
      // A capped permanent gain lands only what room the run has left (Tyrant's Due).
      if (effect.permanent && effect.permanentCap !== undefined) {
        const room = Math.min(...stats.map((stat) => effect.permanentCap! - (target.permanentStatPrior?.[stat] ?? 0) - (target.permanentStatGains?.[stat] ?? 0)));
        if (room <= 0) return { state, events: [] };
        if (room < amount) return resolveEffectOn(state, round, heroes, statusDefs, passiveDefs, ownerId, targetId, target, { ...effect, amount: room }, context, fieldEffect, moves);
      }
      // An amount read off a STAGE change (Neuroplastic answering a drop) is itself in steps.
      if (typeof effect.amount !== 'number' && effect.amount.kind === 'matchTriggerAmount' && context.stages === true) {
        let stages = target.statStages ?? {};
        const stepped: CombatEvent[] = [];
        for (const stat of stats) {
          const { newValue, landed, capped, refused } = applyStageDelta({ ...target, statStages: stages }, stat, amount, stagesFrozen(state));
          if (refused) {
            stepped.push({ type: 'StatRefused', round, combatantId: targetId, stat, ...stageRefusalSource(state, target, amount) });
            continue;
          }
          stages = { ...stages, [stat]: newValue };
          stepped.push({ type: 'StatChanged', round, combatantId: targetId, sourceCombatantId: ownerId, stat, delta: landed, stages: true, ...(capped ? { capped: true } : {}), newValue });
        }
        return { state: { ...state, combatants: { ...state.combatants, [targetId]: { ...target, statStages: stages } } }, events: stepped };
      }
      let modifiers = target.statModifiers;
      const changes: CombatEvent[] = [];
      for (const stat of stats) {
        // Flat (no move to scale off), but held at the same floor as a move's drop.
        const { newValue, landed, capped, refused } = applyStatModifierDelta(heroes[target.heroId], { ...target, statModifiers: modifiers }, stat, amount, effect.uncapped);
        if (refused) {
          changes.push({ type: 'StatRefused', round, combatantId: targetId, stat, passiveId: target.refusesStatDrops! });
          continue;
        }
        modifiers = { ...modifiers, [stat]: newValue };
        changes.push({ type: 'StatChanged', round, combatantId: targetId, sourceCombatantId: ownerId, stat, delta: landed, ...(capped ? { capped: true } : {}), newValue });
      }
      // A permanent gain is banked as AUTHORED, not as landed: the roster grant is not subject to the fight's band.
      const banked = effect.permanent
        ? Object.fromEntries(stats.map((stat) => [stat, (target.permanentStatGains?.[stat] ?? 0) + amount]))
        : undefined;
      const nextState: CombatState = {
        ...state,
        combatants: {
          ...state.combatants,
          [targetId]: { ...target, statModifiers: modifiers, ...(banked ? { permanentStatGains: { ...target.permanentStatGains, ...banked } } : {}) },
        },
      };
      return { state: nextState, events: changes };
    }
    case 'manaSurcharge': {
      const held = target.manaSurcharge ?? 0;
      const total = Math.min(effect.max, held + effect.amount);
      if (total === held) return { state, events: [] };
      const nextState: CombatState = { ...state, combatants: { ...state.combatants, [targetId]: { ...target, manaSurcharge: total } } };
      return { state: nextState, events: [{ type: 'ManaSurcharged', round, combatantId: targetId, delta: total - held, total }] };
    }
  }
}

function updateInstance(state: CombatState, ownerId: string, passiveId: PassiveId, patch: (instance: PassiveInstance) => Partial<PassiveInstance>): CombatState {
  const owner = state.combatants[ownerId];
  const instance = owner?.passives[passiveId];
  if (!owner || !instance) return state;
  return {
    ...state,
    combatants: {
      ...state.combatants,
      [ownerId]: { ...owner, passives: { ...owner.passives, [passiveId]: { ...instance, ...patch(instance) } } },
    },
  };
}

function markFired(state: CombatState, ownerId: string, passiveId: PassiveId): CombatState {
  return updateInstance(state, ownerId, passiveId, () => ({ firedThisFight: true }));
}

function firesSoFar(state: CombatState, ownerId: string, passiveId: PassiveId): number {
  return state.combatants[ownerId]?.passives[passiveId]?.firesThisFight ?? 0;
}

/**
 * Scans a checkpoint's own new event slice (never the round's accumulated log) for
 * held passives whose hook and condition match. N stacks resolve N times, except a
 * `oncePerFight` reaction, which resolves once per combat.
 */
export function resolvePassiveReactions(
  state: CombatState,
  round: number,
  events: readonly CombatEvent[],
  heroes: HeroLookup,
  statusDefs: Record<string, StatusDefinition>,
  passiveDefs: Record<PassiveId, PassiveDefinition>,
  fieldEffectDefs: Record<string, FieldEffectDefinition>,
  /** Read by a `moveTag` condition and a `restoreCharge` effect; omitted, neither can match. */
  moves?: Record<string, MoveDefinition>
): { state: CombatState; events: CombatEvent[] } {
  let working = state;
  const produced: CombatEvent[] = [];
  // Mana a reaction grants is itself mana gained, so it joins the queue (Attunement filling Zenith). Bounded: nothing grants mana off a gain.
  const queue: CombatEvent[] = [...events];
  // A stat change a passive made is heard only by a card that opts in (Scald hearing Drag); every other card hears moves alone.
  const passiveMade = new Set<CombatEvent>();

  for (let at = 0; at < queue.length; at++) {
    const event = queue[at];
    const context = contextFor(event);

    for (const ownerId of Object.keys(working.combatants)) {
      const owner = working.combatants[ownerId];
      // The one knocked out still hears its own fall, from the slot it fell in.
      const ownFall = event.type === 'Fainted' && event.combatantId === ownerId;
      if (!owner || (owner.fainted && !ownFall)) continue;
      // A passive reacts only from the field: a benched Bloodthirst holder does not drink its side's
      // hits. A `whileBenched` reaction is the one inversion — it fires only from the bench.
      const onField = ownFall || working.active[owner.side].includes(ownerId);

      for (const instance of Object.values(owner.passives)) {
        const def = passiveDefs[instance.passiveId];
        // A card may carry a second reaction on its own trigger (Swell: one per hit category).
        for (const reactive of [def?.reactive, def?.alsoReactive]) {
          if (!reactive) continue;
          // SwitchedOut is the SwitchedIn that sent the owner out, read from the bench it has just reached.
          const switchedOut = reactive.hook === 'SwitchedOut';
          if (!hookMatches(switchedOut ? 'SwitchedIn' : reactive.hook, event)) continue;
          if (passiveMade.has(event) && !reactive.hearsPassives) continue;
          if (reactive.whileBenched || switchedOut ? onField : !onField) continue;
          // A round's end is about nobody, so each active owner is its own subject: 'self' fires, nothing else does.
          const subjectId =
            OWNERLESS_EVENTS.has(event.type)
              ? ownerId
              : switchedOut && event.type === 'SwitchedIn'
                ? event.outCombatantId ?? undefined
                : subjectOf(event, reactive.condition.subjectRole ?? 'target');
          // Kept apart from `subjectId`: a source-role condition ("I dealt this") still needs the defender.
          const eventTargetId = subjectOf(event, 'target');
          const subjectSide = subjectId ? working.combatants[subjectId]?.side : undefined;
          if (!matchesTrigger(reactive.condition, context, ownerId, owner.side, subjectId, subjectSide)) continue;
          if (reactive.condition.eventTargetHasStatus !== undefined) {
            const struck = eventTargetId ? working.combatants[eventTargetId] : undefined;
            if (!struck || !hasStatus(struck, reactive.condition.eventTargetHasStatus)) continue;
          }
          if (reactive.condition.moveTag !== undefined) {
            const moveId = typeof context.moveId === 'string' ? context.moveId : undefined;
            if (!moveId || !moves?.[moveId]?.tags?.includes(reactive.condition.moveTag)) continue;
          }
          if (reactive.condition.sideOutspeeds && !sideOutspeeds(working, owner.side, heroes, passiveDefs, fieldEffectDefs)) continue;
          if (reactive.condition.requiresFieldEffect !== undefined && working.activeFieldEffect?.fieldEffectId !== reactive.condition.requiresFieldEffect) continue;
          if (reactive.condition.requiresMixedKit && !owner.mixedKit) continue;
          if (reactive.condition.targetsOwner && eventTargetId !== ownerId) continue;
          if (reactive.condition.targetsPartner) {
            const partner = working.active[owner.side].find((id) => id !== null && id !== ownerId);
            if (!partner || eventTargetId !== partner) continue;
          }
          if (reactive.condition.ownerManaFull && owner.currentMana < getMaxMana(heroes[owner.heroId], owner)) continue;
          if (reactive.condition.ownerManaBelow !== undefined && owner.currentMana >= reactive.condition.ownerManaBelow * getMaxMana(heroes[owner.heroId], owner)) continue;
          if (reactive.condition.anyEnemyHasStatus !== undefined) {
            const foes = working.active[owner.side === 'A' ? 'B' : 'A'];
            const held = reactive.condition.anyEnemyHasStatus;
            if (!foes.some((id) => !!id && !working.combatants[id]?.fainted && hasStatus(working.combatants[id], held))) continue;
          }
          if (reactive.condition.crossesHpBelow !== undefined) {
            if (event.type !== 'HpChanged') continue;
            const line = reactive.condition.crossesHpBelow * event.maxHp;
            if (!(event.previousHp >= line && event.newHp < line)) continue;
          }
          if (reactive.condition.everyNRoundsOnField !== undefined) {
            const onField = round - (owner.firstActionRound ?? 1) + 1;
            if (onField <= 0 || onField % reactive.condition.everyNRoundsOnField !== 0) continue;
          }
          if (reactive.oncePerTarget) {
            if (!eventTargetId || working.combatants[ownerId]?.passives[instance.passiveId]?.firedOnIds?.includes(eventTargetId)) continue;
            working = updateInstance(working, ownerId, instance.passiveId, (h) => ({ firedOnIds: [...(h.firedOnIds ?? []), eventTargetId] }));
          }
          // Checked AFTER the match and marked BEFORE the effect resolves, so a re-entrant reaction cannot fire itself twice.
          if (reactive.oncePerFight) {
            if (working.combatants[ownerId]?.passives[instance.passiveId]?.firedThisFight) continue;
            working = markFired(working, ownerId, instance.passiveId);
          }

          const limit = reactive.maxFiresPerFight;
          // The round rule: a card affects each hero at most once a round. Read once before the firing,
          // so a firing's two effects (and its stacks) all land; a spread still reaches every hero once.
          const held = working.combatants[ownerId]?.passives[instance.passiveId];
          const skip: ReadonlySet<string> = held?.touchedRound !== round ? new Set() : new Set(held.touchedIds ?? []);
          const touched = new Set<string>();
          for (let i = 0; i < instance.stacks; i++) {
            if (limit !== undefined && firesSoFar(working, ownerId, instance.passiveId) >= limit) break;
            if (reactive.chance !== undefined) {
              const roll = nextFloat(working.rngState);
              working = { ...working, rngState: roll.nextState };
              if (roll.value >= reactive.chance) continue;
            }
            const fire = (effect: PassiveEffect) => {
              const out = resolveEffect(working, round, heroes, statusDefs, fieldEffectDefs, passiveDefs, ownerId, subjectId, eventTargetId, effect, context, moves, skip);
              working = out.state;
              out.touched.forEach((id) => touched.add(id));
              return out.events;
            };
            const resolved = { events: fire(reactive.effect) };
            if (reactive.alsoEffect) resolved.events.push(...fire(reactive.alsoEffect));
            if (touched.size) {
              working = updateInstance(working, ownerId, instance.passiveId, (h) => ({
                touchedRound: round,
                touchedIds: [...new Set([...(h.touchedRound === round ? h.touchedIds ?? [] : []), ...touched])],
              }));
            }
            // A no-op (a heal at full HP, a target already fainted) is not a trigger: nothing to log.
            if (resolved.events.length === 0) continue;
            if (limit !== undefined) working = updateInstance(working, ownerId, instance.passiveId, (held) => ({ firesThisFight: (held.firesThisFight ?? 0) + 1 }));
            produced.push({ type: 'PassiveTriggered', round, combatantId: ownerId, passiveId: instance.passiveId }, ...resolved.events);
            if (queue.length < 64) {
              queue.push(...resolved.events.filter((e) => e.type === 'ManaGranted' || e.type === 'FieldEffectSet'));
              for (const e of resolved.events) if (e.type === 'StatChanged') { passiveMade.add(e); queue.push(e); }
            }
          }
        }
      }
    }
  }

  return { state: working, events: produced };
}

/**
 * The opening lead's entry trigger: synthesises the SwitchedIn each starting active
 * would have produced and runs the normal matcher. The synthesised events are NOT
 * returned — only what the passives did. Called at fight construction, and again for a side
 * whose leads are placed after it (switching.ts placeLeads), with `sides` naming that side alone.
 */
export function resolveBattleStartEntries(
  state: CombatState,
  round: number,
  heroes: HeroLookup,
  statusDefs: Record<string, StatusDefinition>,
  passiveDefs: Record<PassiveId, PassiveDefinition>,
  fieldEffectDefs: Record<string, FieldEffectDefinition>,
  sides: readonly Side[] = ['A', 'B']
): { state: CombatState; events: CombatEvent[] } {
  const entries: CombatEvent[] = [];
  for (const side of sides) {
    state.active[side].forEach((inCombatantId, slot) => {
      if (!inCombatantId) return;
      entries.push({ type: 'SwitchedIn', round, side, slot: slot as 0 | 1, outCombatantId: null, inCombatantId });
    });
  }
  return resolvePassiveReactions(state, round, entries, heroes, statusDefs, passiveDefs, fieldEffectDefs);
}

/** One DamageModifier per held stack of every matching `damageModifier` passive; called before rollDamage. */
export function collectPassiveDamageModifiers(
  attacker: Combatant,
  move: MoveDefinition,
  passiveDefs: Record<PassiveId, PassiveDefinition>,
  /** The defender of this hit, for a modifier gated on what it holds; a forecast with none reports such a modifier unfired. */
  target?: Combatant,
  /** The defender's max HP, for its own full-HP term (Gilded Mane); omitted, that term never fires. */
  targetMaxHp?: number,
  /** Whether the defender has acted this round, read only when a modifier asks; omitted, such a modifier is unfired. */
  targetActed?: () => boolean
): DamageModifier[] {
  const modifiers: DamageModifier[] = [];
  const context: TriggerContext = { moveType: move.type };

  for (const instance of Object.values(attacker.passives)) {
    const def = passiveDefs[instance.passiveId]?.damageModifier;
    if (!def || !matchesFields(def.eventFieldEquals, context)) continue;
    if (def.requiresTargetStatuses && !(target && def.requiresTargetStatuses.every((id) => hasStatus(target, id)))) continue;
    if (def.requiresTargetNotActed && (!targetActed || targetActed())) continue;
    if (def.requiresTargetUnstaged && (!target || Object.values(target.statStages ?? {}).some((n) => n !== 0))) continue;
    const levels = def.perTargetStatusLevel ? (target?.statuses[def.perTargetStatusLevel]?.magnitude ?? 0) : 1;
    if (levels <= 0) continue;
    for (let i = 0; i < instance.stacks; i++) {
      modifiers.push({ source: instance.passiveId, amount: def.amount * levels });
    }
  }
  // The defender's side of the same pipeline: a term on hits it takes, at full HP alone.
  if (target && targetMaxHp !== undefined && target.currentHp >= targetMaxHp) {
    for (const instance of Object.values(target.passives)) {
      const taken = passiveDefs[instance.passiveId]?.damageTakenModifier;
      if (taken?.whileFullHp) modifiers.push({ source: instance.passiveId, amount: taken.amount });
    }
  }

  return modifiers;
}
