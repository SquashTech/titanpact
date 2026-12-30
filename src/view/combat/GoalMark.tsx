import { goalRoundsLeft, type FightGoal, type GoalKind } from '../../run/fightGoals';
import './goal.css';

/** What the VS card says in place of "Battle begins". */
export function goalWords(goal: FightGoal, name: string | undefined): string {
  if (goal.kind === 'keep') return `Keep ${name} standing`;
  return goal.kind === 'catch' ? `Catch ${name} in ${goal.rounds} rounds` : `Last ${goal.rounds} rounds`;
}

export function GoalClock({ goal, round }: { goal: FightGoal; round: number }) {
  const left = goalRoundsLeft(goal, round);
  if (left === null) return null;
  return (
    <div className={`goal-clock is-${goal.kind}`} aria-label={`${left} ${left === 1 ? 'round' : 'rounds'} left`}>
      {Array.from({ length: goal.rounds! }, (_, i) => (
        <i key={i} className={i < left ? 'is-left' : ''} aria-hidden="true" />
      ))}
    </div>
  );
}

/** Over the Doodle kept, a heart; over the one to catch, an arrow. */
export function GoalMark({ kind }: { kind: GoalKind }) {
  return (
    <svg className="goal-mark" viewBox="0 0 64 64" aria-hidden="true">
      <path
        d={kind === 'keep' ? 'M32 56C10 40 6 28 8 20C11 8 26 7 32 19C38 7 53 8 56 20C58 28 54 40 32 56Z' : 'M22 6H42V30H56L32 58L8 30H22Z'}
        fill={kind === 'keep' ? '#ff6b86' : '#ff5a4a'}
        stroke="#2b2340"
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
