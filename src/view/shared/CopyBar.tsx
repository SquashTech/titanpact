import { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY } from '../../run/mastery';
import './copyBar.css';

const STEP = COPIES_FOR_EVOLUTION;

/**
 * A hero's copies as Clash Royale's card bar: blue toward the Evolution, gold with a star toward
 * mastery. `gain` stripes what a pick would add and says the count it would reach; `finished` draws
 * a third copy as the blue bar filled rather than the gold one begun.
 */
export function CopyBar({ copies, gain = 0, finished = false, className }: { copies: number; gain?: number; finished?: boolean; className?: string }) {
  const gold = copies > COPIES_FOR_EVOLUTION || (copies === COPIES_FOR_EVOLUTION && !finished);
  const floor = gold ? COPIES_FOR_EVOLUTION : 0;
  const goal = gold ? COPIES_FOR_MASTERY : COPIES_FOR_EVOLUTION;
  const held = Math.min(copies, goal) - floor;
  const ghost = Math.max(0, Math.min(copies + gain, goal) - floor - held);
  const shown = Math.min(copies + gain, goal);
  return (
    <span className={['copy-bar', gold ? 'is-gold' : '', className ?? ''].filter(Boolean).join(' ')} aria-label={`${copies} of ${goal} copies`}>
      {gold && (
        <svg className="copy-bar-star" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 1.5l3.2 6.8 7.3.9-5.4 5 1.4 7.3L12 17.9l-6.5 3.6 1.4-7.3-5.4-5 7.3-.9z" />
        </svg>
      )}
      <span className="copy-bar-track">
        <span className="copy-bar-fill" style={{ width: `${(held / STEP) * 100}%` }} />
        {ghost > 0 && <span className="copy-bar-ghost" style={{ left: `${(held / STEP) * 100}%`, width: `${(ghost / STEP) * 100}%` }} />}
        <i style={{ left: '33.33%' }} />
        <i style={{ left: '66.66%' }} />
        <span className="copy-bar-count">
          {shown}/{goal}
        </span>
      </span>
    </span>
  );
}
