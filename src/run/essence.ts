// Essence poured into a hero's stats (docs/campaign.md §15): a step at a time, under a cap that opens with level and a smaller cap a stat.

import type { StatKey } from '../engine/content';
import type { StatModifiers } from '../engine/state';
import type { HeroDefinition } from '../engine/content';
import { ERASER_PRICE, erasersOnSale, type CampaignState } from './campaign';
import { levelOf } from './growth';
import type { RosterEntry } from './state';

/** The seven stats a pour can raise; MP Regen sits outside the budget, as everywhere. */
export const POUR_STATS: readonly StatKey[] = ['hp', 'attack', 'defense', 'intelligence', 'wisdom', 'speed', 'manaPool'];

export const POUR_STEP = 5;
export const POUR_STEP_HP = 15;
export const STEPS_PER_LEVEL = 0.3;
export const STAT_STEP_CAP = 12;
export const STEP_BASE_COST = 10;
export const STEP_COST_RISE = 5;

/** What one step adds to `stat`. */
export function stepSize(stat: StatKey): number {
  return stat === 'hp' ? POUR_STEP_HP : POUR_STEP;
}

/** The element a hero is poured with: its own. */
export function essenceTypeOf(hero: HeroDefinition): string {
  return hero.types[0];
}

export function stepsHeld(entry: RosterEntry): number {
  return Object.values(entry.essenceSteps ?? {}).reduce((sum, n) => sum + (n ?? 0), 0);
}

/** Steps the hero's level has opened. */
export function stepsOpen(entry: RosterEntry): number {
  return Math.floor(levelOf(entry) * STEPS_PER_LEVEL);
}

/** The price of the hero's next step: each one costs more than the last. */
export function nextStepCost(entry: RosterEntry): number {
  return STEP_BASE_COST + STEP_COST_RISE * stepsHeld(entry);
}

export type PourRefusal = 'statFull' | 'levelFull' | 'short';

export function pourRefusal(state: CampaignState, entry: RosterEntry, hero: HeroDefinition, stat: StatKey): PourRefusal | null {
  if ((entry.essenceSteps?.[stat] ?? 0) >= STAT_STEP_CAP) return 'statFull';
  if (stepsHeld(entry) >= stepsOpen(entry)) return 'levelFull';
  if ((state.essence[essenceTypeOf(hero)] ?? 0) < nextStepCost(entry)) return 'short';
  return null;
}

/** One step into `stat`, paid in the hero's own element; the state unchanged when it can't be. */
export function pour(state: CampaignState, rosterId: string, hero: HeroDefinition, stat: StatKey): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  if (!entry || !POUR_STATS.includes(stat) || pourRefusal(state, entry, hero, stat)) return state;
  const type = essenceTypeOf(hero);
  const cost = nextStepCost(entry);
  const steps = { ...entry.essenceSteps, [stat]: (entry.essenceSteps?.[stat] ?? 0) + 1 };
  return {
    ...state,
    essence: { ...state.essence, [type]: state.essence[type] - cost },
    roster: state.roster.map((e) => (e === entry ? { ...e, essenceSteps: steps } : e)),
  };
}

/** A hero with room to pour and the essence for its next step. */
export function canPourAny(state: CampaignState, entry: RosterEntry, hero: HeroDefinition): boolean {
  return POUR_STATS.some((stat) => pourRefusal(state, entry, hero, stat) === null);
}

export function essenceStatModifiers(entry: RosterEntry): StatModifiers {
  const out: StatModifiers = {};
  for (const [stat, steps] of Object.entries(entry.essenceSteps ?? {})) if (steps) out[stat as StatKey] = steps * stepSize(stat as StatKey);
  return out;
}

/** Everything the hero's steps cost: what an eraser hands back. */
export function essencePoured(entry: RosterEntry): number {
  const n = stepsHeld(entry);
  return STEP_BASE_COST * n + (STEP_COST_RISE * n * (n - 1)) / 2;
}

/** Rubs out every step the hero holds and hands the essence back, spending an eraser held or buying one; the state unchanged when it can't. Its forms go with the steps that opened them. */
export function erase(state: CampaignState, rosterId: string, hero: HeroDefinition): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  if (!entry || stepsHeld(entry) === 0 || !erasersOnSale(state)) return state;
  const paid = state.erasers > 0 ? { erasers: state.erasers - 1 } : state.coins >= ERASER_PRICE ? { coins: state.coins - ERASER_PRICE } : null;
  if (!paid) return state;
  const type = essenceTypeOf(hero);
  const { [rosterId]: _closed, ...forms } = state.forms;
  return {
    ...state,
    ...paid,
    forms,
    essence: { ...state.essence, [type]: (state.essence[type] ?? 0) + essencePoured(entry) },
    roster: state.roster.map((e) => (e === entry ? { ...e, essenceSteps: undefined, formId: undefined, evolutionTypeGraft: null, evolutionStatGrants: {} } : e)),
  };
}
