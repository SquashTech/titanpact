// The Inkmaster's patience (docs/spark.md §3): the end of a stall, in place of the Pact Clock.
// Two pressures on the side it watches, both at the round's end. Once that side is down to its last
// standing hero, a reinforcement waits in its queue is drawn in every REINFORCE_EVERY rounds; and past
// INK_FROM_ROUND of a phase, every hero of it on the field is inked a stage of Attack and Intelligence
// a round. No reaction pass: like the Clock it replaces, it is not a trigger source.

import type { CombatState, Side } from '../state';
import type { CombatEvent } from '../events';
import { applyStageDelta } from '../state';

/**
 * Rounds from the watched side's last hero standing alone to each reinforcement. 5 since 2026-12-04
 * (per user direction: at 3 they came too often, a fight's last enemy rarely falling before help).
 */
export const REINFORCE_EVERY = 5;
/** The round of a phase from which the watched side is inked. */
export const INK_FROM_ROUND = 20;
/**
 * The round of a phase at which the Inkmaster closes a fight nobody can end, VGC's game timer: the
 * side with more heroes standing wins, then the higher share of its HP, then the side it watches.
 */
export const CLOSE_ROUND = 40;

export interface InkmasterConfig {
  /** The sides it presses: the AI's in a run, both in a fight between two players. */
  sides: readonly Side[];
}

export const DEFAULT_INKMASTER: InkmasterConfig = { sides: ['B'] };

/** The round of the fight's current phase, counted from 1 (CombatState.phaseStartedRound). */
export function phaseRoundOf(state: Pick<CombatState, 'phaseStartedRound'>, round: number): number {
  return round - (state.phaseStartedRound ?? 1) + 1;
}

function standingIds(state: CombatState, side: Side): string[] {
  return Object.values(state.combatants)
    .filter((c) => c.side === side && !c.fainted)
    .map((c) => c.combatantId);
}

/** Draws the next reinforcement in: an open slot if there is one, else the bench. */
function summon(state: CombatState, side: Side, round: number): { state: CombatState; events: CombatEvent[] } {
  const queue = state.reinforcements?.[side] ?? [];
  const [next, ...rest] = queue;
  if (!next) return { state, events: [] };
  const active = [...state.active[side]] as [string | null, string | null];
  const slot = active.findIndex((id) => id === null || state.combatants[id]?.fainted);
  const entering = { ...next, firstActionRound: round + 1 };
  let working: CombatState = {
    ...state,
    combatants: { ...state.combatants, [next.combatantId]: entering },
    reinforcements: { ...state.reinforcements, [side]: rest },
  };
  const events: CombatEvent[] = [{ type: 'InkSummoned', round, side, combatantId: next.combatantId, combatant: entering }];
  if (slot === 0 || slot === 1) {
    active[slot] = next.combatantId;
    working = { ...working, active: { ...working.active, [side]: active } };
    events.push({ type: 'SwitchedIn', round, side, slot, outCombatantId: null, inCombatantId: next.combatantId });
  } else {
    working = { ...working, bench: { ...working.bench, [side]: [...working.bench[side], next.combatantId] } };
  }
  return { state: working, events };
}

/** VGC's tiebreak: heroes standing, then the share of max HP they hold. */
function standingScore(state: CombatState, side: Side, maxHpOf: (id: string) => number): [number, number] {
  const fighters = Object.values(state.combatants).filter((c) => c.side === side);
  const standing = fighters.filter((c) => !c.fainted);
  const max = fighters.reduce((sum, c) => sum + maxHpOf(c.combatantId), 0);
  const hp = standing.reduce((sum, c) => sum + Math.max(0, c.currentHp), 0);
  return [standing.length, max > 0 ? hp / max : 0];
}

function closeFight(state: CombatState, round: number, config: InkmasterConfig, maxHpOf: (id: string) => number): { state: CombatState; events: CombatEvent[] } {
  const [a, b] = [standingScore(state, 'A', maxHpOf), standingScore(state, 'B', maxHpOf)];
  const watched = config.sides.length === 1 ? config.sides[0] : 'B';
  const winner: Side = a[0] !== b[0] ? (a[0] > b[0] ? 'A' : 'B') : a[1] !== b[1] ? (a[1] > b[1] ? 'A' : 'B') : watched;
  return { state: { ...state, closedWinner: winner }, events: [{ type: 'FightClosed', round, winner }] };
}

export function tickInkmaster(state: CombatState, round: number, config: InkmasterConfig, maxHpOf: (id: string) => number): { state: CombatState; events: CombatEvent[] } {
  let working = state;
  const events: CombatEvent[] = [];
  if (config.sides.length > 0 && !state.closedWinner && phaseRoundOf(state, round) >= CLOSE_ROUND) return closeFight(state, round, config, maxHpOf);
  for (const side of config.sides) {
    // The countdown starts the first round the side stands alone and never resets.
    const waiting = (working.reinforcements?.[side]?.length ?? 0) > 0;
    let since = working.lastStand?.[side];
    if (since === undefined && waiting && standingIds(working, side).length === 1) {
      since = round;
      working = { ...working, lastStand: { ...working.lastStand, [side]: round } };
      events.push({ type: 'InkCountdown', round, side, rounds: REINFORCE_EVERY });
    }
    if (since !== undefined && waiting && round > since && (round - since) % REINFORCE_EVERY === 0) {
      const drawn = summon(working, side, round);
      working = drawn.state;
      events.push(...drawn.events);
    }

    if (phaseRoundOf(working, round) < INK_FROM_ROUND) continue;
    const inked: string[] = [];
    const changed: CombatEvent[] = [];
    for (const id of working.active[side]) {
      const combatant = id ? working.combatants[id] : undefined;
      if (!combatant || combatant.fainted) continue;
      let next = combatant;
      for (const stat of ['attack', 'intelligence'] as const) {
        const { newValue, landed, capped } = applyStageDelta(next, stat, 1);
        if (landed === 0) continue;
        next = { ...next, statStages: { ...next.statStages, [stat]: newValue } };
        changed.push({ type: 'StatChanged', round, combatantId: combatant.combatantId, stat, delta: landed, stages: true, capped, newValue });
      }
      if (next !== combatant) {
        working = { ...working, combatants: { ...working.combatants, [combatant.combatantId]: next } };
        inked.push(combatant.combatantId);
      }
    }
    if (inked.length > 0) events.push({ type: 'Inked', round, side, combatantIds: inked }, ...changed);
  }
  return { state: working, events };
}
