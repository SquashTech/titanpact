import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { TypeId } from '../../engine/content';
import { playSfx } from '../../audio/sfx';
import { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY } from '../../run/mastery';
import { CopyBar } from './CopyBar';
import { HeroCard } from './HeroCard';
import { overlayHost } from './overlayHost';
import { prefersReducedMotion } from './reducedMotion';
import './copyDeal.css';

/** Beat times (ms); a card's flight is copyDeal.css's, and its landing starts the next beat. */
const FIRST_DEAL = 550;
const NEXT_DEAL = 230;
const LAND_FALLBACK = 900;
const HOLD = 900;
const BURST_HOLD = 1700;
const BITS = 18;

/**
 * Copies landing on the card held (chosen 2026-12-01 from art/concepts/copy-collect/, "Deal them
 * on"): each copy is dealt onto it and slams down, the bar stepping once a card; a copy that
 * finishes a triple ends in the burst. A hero not held arrives as its first copy, turned over.
 */
export function CopyDeal({
  heroId,
  name,
  type,
  pathId,
  level,
  from,
  count,
  onDone,
}: {
  heroId: string;
  name: string;
  type: TypeId;
  pathId?: string | null;
  level?: number;
  from: number;
  count: number;
  onDone: () => void;
}) {
  const start = from > 0 ? from : 1;
  const dealt = from > 0 ? count : count - 1;
  const end = start + dealt;
  const milestone = (from < COPIES_FOR_EVOLUTION && end >= COPIES_FOR_EVOLUTION) || (from < COPIES_FOR_MASTERY && end >= COPIES_FOR_MASTERY);
  const word = end >= COPIES_FOR_MASTERY && from < COPIES_FOR_MASTERY ? 'Mastered!' : 'Evolve!';
  const [shown, setShown] = useState(start);
  /** Cards launched so far; the one in flight is the last. */
  const [launched, setLaunched] = useState(0);
  const [burst, setBurst] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const landed = useRef(0);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  function finish() {
    if (milestone) {
      later(() => {
        setBurst(true);
        playSfx('card.burst');
      }, 250);
      later(onDone, 250 + BURST_HOLD);
    } else {
      later(onDone, HOLD);
    }
  }

  function land(i: number) {
    if (landed.current > i) return;
    landed.current = i + 1;
    setShown(start + i + 1);
    playSfx('card.slam', { pitch: 1 + i * 0.19 });
    stage.current?.animate(
      [{ scale: '1', translate: '0 0' }, { scale: '1.05 0.92', translate: '0 10px', offset: 0.35 }, { scale: '1', translate: '0 0' }],
      { duration: 280, easing: 'ease-out' }
    );
    if (i + 1 < dealt) later(() => launch(i + 1), NEXT_DEAL);
    else finish();
  }

  function launch(i: number) {
    setLaunched(i + 1);
    later(() => land(i), LAND_FALLBACK);
  }

  useEffect(() => {
    if (prefersReducedMotion()) {
      onDone();
      return;
    }
    if (dealt > 0) later(() => launch(0), FIRST_DEAL);
    else finish();
    return () => timers.current.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div className={`copy-deal${burst ? ' is-burst' : ''}`} onClick={onDone} role="presentation">
      <span className="copy-deal-veil" aria-hidden="true" />
      <span className="copy-deal-rays" aria-hidden="true" />
      <div ref={stage} className="copy-deal-stage">
        <HeroCard
          heroId={heroId}
          name={name}
          type={type}
          pathId={pathId}
          level={level}
          plate={<CopyBar copies={shown} finished />}
          size="lg"
          as="div"
          className={`copy-deal-card is-held${from > 0 ? '' : ' is-revealing'}`}
          aria-hidden="true"
        />
      </div>
      {Array.from({ length: launched }, (_, i) =>
        landed.current > i ? null : (
          <HeroCard
            key={i}
            heroId={heroId}
            name={name}
            type={type}
            pathId={pathId}
            size="lg"
            as="div"
            className="copy-deal-card is-flyer"
            style={{ '--deal-tilt': `${i % 2 ? -1 : 1}` } as CSSProperties}
            onAnimationEnd={(e) => e.target === e.currentTarget && land(i)}
            aria-hidden="true"
          />
        )
      )}
      <span className="copy-deal-word">{word}</span>
      {burst &&
        Array.from({ length: BITS }, (_, i) => (
          <span
            key={i}
            className="copy-deal-bit"
            aria-hidden="true"
            style={{ '--a': `${(i * 360) / BITS}deg`, '--d': `${120 + (i % 4) * 40}px`, '--h': `${(i * 47) % 360}` } as CSSProperties}
          />
        ))}
      <span className="copy-deal-flash" aria-hidden="true" />
    </div>,
    overlayHost()
  );
}
