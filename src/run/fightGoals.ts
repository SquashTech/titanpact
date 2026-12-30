// Fights won or lost by something other than who is left standing (docs/campaign.md §7c): each is an end
// trigger on the board (engine/state.ts FightEndTrigger) and a mark the fight screen draws.

import type { LocationDefinition } from '../data/locations';
import type { CombatState, FightEndTrigger } from '../engine/state';
import { combatantIdFor } from './combatantIds';
import type { Encounter } from './enemyGen';
import { hallwayEncounter, withThirdFoe } from './spawn';
import type { RosterEntry } from './state';

/** `keep`: a Doodle stands with the party and must not fall. `catch`: one foe must fall in time. `hold`: the party must last. */
export type GoalKind = 'keep' | 'catch' | 'hold';

export interface FightGoal {
  kind: GoalKind;
  /** The Doodle kept or caught, by roster id on its own side. */
  rosterId?: string;
  /** The rounds a catch allows or a hold asks for. */
  rounds?: number;
}

/** First-pass. */
export const CATCH_ROUNDS = 3;
export const HOLD_ROUNDS = 5;
/** How far over the spot's level the foes of a hold stand: past beating in the time. They pay the spot's own level. */
export const HOLD_LEVELS = 10;
export const WARD_ROSTER_ID = 'ward';
/** The passive that keeps the ward on the field. */
export const WARD_PASSIVE_ID = 'standsFast';

export function goalTriggers(goal: FightGoal): FightEndTrigger[] {
  const last = { kind: 'afterRound' as const, round: goal.rounds ?? 0 };
  if (goal.kind === 'hold') return [{ ...last, winner: 'A' }];
  const fallen = { kind: 'fainted' as const, combatantId: combatantIdFor(goal.kind === 'keep' ? 'A' : 'B', goal.rosterId!) };
  return goal.kind === 'keep' ? [{ ...fallen, winner: 'B' }] : [{ ...fallen, winner: 'A' }, { ...last, winner: 'B' }];
}

/** Rounds left on a goal's clock, the one being played among them; null without one. */
export function goalRoundsLeft(goal: FightGoal, round: number): number | null {
  return goal.rounds === undefined ? null : Math.max(0, goal.rounds - round + 1);
}

/** A goal's two sides at a spot: the ward leads beside the party's first hero standing, and every goal faces three Doodles. */
export function goalEncounter(
  kind: GoalKind,
  player: Encounter,
  ground: LocationDefinition,
  at: { act: number; level: number; seed: number }
): { goal: FightGoal; player: Encounter; ai: Encounter } {
  const draw = (salt: number, level: number) => hallwayEncounter(ground, at.act, at.seed + salt, 1, { level, mastery: 0 });
  const level = at.level + (kind === 'hold' ? HOLD_LEVELS : 0);
  const ai = withThirdFoe(draw(0, level), draw(900, level), kind === 'hold' ? 1 : undefined);
  if (kind === 'hold') return { goal: { kind, rounds: HOLD_ROUNDS }, player, ai };
  if (kind === 'catch') return { goal: { kind, rosterId: ai.squad.activeIds[0]!, rounds: CATCH_ROUNDS }, player, ai };
  const drawn = draw(500, at.level).run.roster[0];
  const ward: RosterEntry = { ...drawn, rosterId: WARD_ROSTER_ID, bonusPassiveGrants: [...drawn.bonusPassiveGrants, WARD_PASSIVE_ID] };
  const standing = player.run.roster.filter((e) => !e.down).map((e) => e.rosterId);
  return {
    goal: { kind, rosterId: WARD_ROSTER_ID },
    player: {
      run: { ...player.run, roster: [...player.run.roster, ward] },
      squad: { ...player.squad, activeIds: [standing[0] ?? null, WARD_ROSTER_ID], benchIds: standing.slice(1) },
    },
    ai,
  };
}

/** The goal was missed with somebody of the party's own still standing: they fall back, and it can be tried again. */
export function fellBack(goal: FightGoal | undefined, combat: CombatState): boolean {
  return !!goal && Object.values(combat.combatants).some((c) => c.side === 'A' && !c.fainted && c.combatantId !== combatantIdFor('A', WARD_ROSTER_ID));
}
