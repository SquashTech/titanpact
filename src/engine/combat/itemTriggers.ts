// Items that fire on their own (docs/item-triggers.md): after each action, every held item reads
// that action's events for its trigger, fills a step a match, and a full one queues its payoff
// to resolve next, aimed at what the filling action touched.

import type { CombatState } from '../state';
import { itemFull } from '../state';
import type { ItemTrigger, MoveDefinition, TargetMode } from '../content';
import type { CombatEvent } from '../events';
import type { ItemPayoff } from './actions';
import { contextFor, hookMatches, matchesTrigger, subjectOf } from './passiveEngine';
import { hasStatus } from '../state';

const SPREAD: readonly TargetMode[] = ['bothEnemies', 'allOthers'];

function matches(trigger: ItemTrigger, event: CombatEvent, holderId: string, state: CombatState, moves: Record<string, MoveDefinition>): boolean {
  if (!hookMatches(trigger.hook, event)) return false;
  const holder = state.combatants[holderId];
  const { condition } = trigger;
  const context = contextFor(event);
  const subjectId = subjectOf(event, condition.subjectRole ?? 'target');
  const subjectSide = subjectId ? state.combatants[subjectId]?.side : undefined;
  if (!matchesTrigger(condition, context, holderId, holder.side, subjectId, subjectSide)) return false;
  const targetId = subjectOf(event, 'target');
  if (trigger.bySelf && subjectOf(event, 'source') !== holderId) return false;
  if (condition.targetsOwner && targetId !== holderId) return false;
  if (condition.eventTargetHasStatus !== undefined) {
    const struck = targetId ? state.combatants[targetId] : undefined;
    if (!struck || !hasStatus(struck, condition.eventTargetHasStatus)) return false;
  }
  const moveId = typeof context.moveId === 'string' ? moves[context.moveId] : undefined;
  if (condition.moveTag !== undefined && !moveId?.tags?.includes(condition.moveTag)) return false;
  if (trigger.spread && !(moveId && SPREAD.includes(moveId.target))) return false;
  if (trigger.statusIds && !trigger.statusIds.includes(context.statusId as string)) return false;
  return true;
}

/** The other party to the event: the one struck, healed or Burned, or whoever struck the holder. */
function touchedBy(event: CombatEvent, holderId: string): string | null {
  const target = subjectOf(event, 'target');
  if (target && target !== holderId) return target;
  const source = subjectOf(event, 'source');
  return source && source !== holderId ? source : null;
}

/** Steps one action's events fill on this holder's item, and the last thing they touched. */
export function stepsFrom(
  trigger: ItemTrigger,
  holderId: string,
  slice: readonly CombatEvent[],
  state: CombatState,
  moves: Record<string, MoveDefinition>
): { steps: number; touched: string | null } {
  let steps = 0;
  let touched: string | null = null;
  for (const event of slice) {
    if (!matches(trigger, event, holderId, state, moves)) continue;
    const amount = trigger.stepsFrom ? (contextFor(event)[trigger.stepsFrom] as number) : 1;
    if (typeof amount !== 'number' || amount <= 0) continue;
    steps += amount;
    touched = touchedBy(event, holderId) ?? touched;
  }
  // A Mana trigger reads MoveUsed, which names no target: the move's own declared target stands in.
  if (steps > 0 && touched === null) {
    const declared = [...slice].reverse().find((e) => e.type === 'MoveDeclared' && e.combatantId === holderId);
    if (declared?.type === 'MoveDeclared') touched = declared.targetCombatantIds.find((id) => id !== holderId) ?? null;
  }
  return { steps, touched };
}

/** Where a payoff aims: what the trigger touched, if the payoff's targeting can reach it. */
function aimFor(state: CombatState, holderId: string, payoff: MoveDefinition | undefined, touched: string | null): string | null {
  if (!payoff) return null;
  const holder = state.combatants[holderId];
  // A payoff for an ally with no ally touched goes to the partner, not back to the holder.
  if (payoff.target === 'singleAlly' && (!touched || state.combatants[touched]?.side !== holder.side)) {
    return state.active[holder.side].find((id): id is string => !!id && id !== holderId && !state.combatants[id].fainted) ?? null;
  }
  if (!touched) return null;
  const other = state.combatants[touched];
  if (!other || other.fainted || !state.active[other.side].includes(touched)) return null;
  if (payoff.target === 'singleEnemy') return other.side !== holder.side ? touched : null;
  if (payoff.target === 'singleAlly') return other.side === holder.side ? touched : null;
  return null;
}

/**
 * Fills every item off one action's events and queues the full ones. A payoff's own events fill
 * nothing (`fromPayoff`), so items never chain; an item fires once a round, holding full past that.
 */
export function settleItems(
  state: CombatState,
  round: number,
  slice: readonly CombatEvent[],
  fromPayoff: boolean,
  firedThisRound: ReadonlySet<string>,
  moves: Record<string, MoveDefinition>
): { state: CombatState; events: CombatEvent[]; payoffs: ItemPayoff[] } {
  let working = state;
  const events: CombatEvent[] = [];
  const payoffs: ItemPayoff[] = [];
  for (const [holderId, holder] of Object.entries(state.combatants)) {
    const item = holder.item;
    if (!item) continue;
    let filled = item.filled;
    let touched: string | null = null;
    if (!fromPayoff && !itemFull(item)) {
      const read = stepsFrom(item.trigger, holderId, slice, state, moves);
      touched = read.touched;
      filled = Math.min(item.trigger.count, item.filled + read.steps);
      if (filled !== item.filled) {
        events.push({ type: 'ItemChargeChanged', round, combatantId: holderId, itemId: item.itemId, previous: item.filled, next: filled, charge: item.trigger.count });
        working = { ...working, combatants: { ...working.combatants, [holderId]: { ...working.combatants[holderId], item: { ...item, filled } } } };
      }
    }
    const live = working.combatants[holderId];
    if (filled < item.trigger.count || firedThisRound.has(holderId) || live.fainted || !working.active[live.side].includes(holderId)) continue;
    payoffs.push({ kind: 'item', combatantId: holderId, declaredTarget: aimFor(working, holderId, moves[item.moveId], touched) });
  }
  return { state: working, events, payoffs };
}
