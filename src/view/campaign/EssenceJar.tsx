import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { getTypeColor } from '../combat/typeColors';
import { essenceIcon } from './campaignIcons';
import { usePoured } from './pour';
import './essenceJar.css';

/** Essence that fills the jar half way. It nears the brim for ever and never reaches it. */
const HALF_FULL = 200;
/** The least a jar with anything in it shows. */
const FLOOR = 0.08;

const fill = (n: number) => (n <= 0 ? 0 : FLOOR + (1 - FLOOR) * (n / (n + HALF_FULL)));

/** The figure rolled down to a new total rather than cut to it; `now` while a hold is counting it out itself. */
function useRolled(n: number, now: boolean, ms = 520): number {
  const [shown, setShown] = useState(n);
  const from = useRef(n);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    if (a === n) return;
    if (now) {
      from.current = n;
      return setShown(n);
    }
    let frame = 0;
    const step = (at: number) => {
      const t = Math.min(1, (at - start) / ms);
      from.current = Math.round(a + (n - a) * t);
      setShown(from.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [n, now, ms]);
  return shown;
}

/** The element's essence in a jar. With a `cost`, the paler band is what the buy would take. */
export function EssenceJar({ type, held, cost }: { type: string; held: number; cost?: number }) {
  const poured = Math.min(held, usePoured());
  const shown = useRolled(held - poured, poured > 0);
  const after = cost !== undefined && cost <= held ? held - cost : held - poured;
  return (
    <div
      className={`cmp-jar${cost !== undefined && cost > held ? ' is-short' : ''}${poured > 0 ? ' is-pouring' : ''}`}
      style={{ '--jar-el': getTypeColor(type), '--held': fill(held - poured), '--after': fill(after) } as CSSProperties}
      aria-label={`${held} ${type} essence`}
    >
      <span className="cmp-jar-glass" aria-hidden="true">
        <span className="cmp-jar-liquid is-held" />
        <span className="cmp-jar-liquid is-after">
          <svg className="cmp-jar-wave" viewBox="0 0 200 10" preserveAspectRatio="none">
            <path d="M0 5 Q12.5 0 25 5 T50 5 T75 5 T100 5 T125 5 T150 5 T175 5 T200 5 V10 H0Z" />
          </svg>
        </span>
        <span className="cmp-jar-shine" />
      </span>
      <img className="cmp-jar-stopper" src={essenceIcon(type)} alt="" draggable={false} />
      <span className={`cmp-jar-count${shown >= 10000 ? ' is-long' : ''}`}>
        {shown.toLocaleString('en-US')}
      </span>
    </div>
  );
}
