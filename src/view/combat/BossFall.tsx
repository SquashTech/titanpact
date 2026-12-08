import { useEffect, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { prefersReducedMotion } from '../shared/reducedMotion';
import './bossFall.css';

const FALL_MS = 2600;
const BLOTS = 16;

/** A Guardian beaten: it shudders, cracks and bursts into ink before the result, a tap skipping ahead. */
export function BossFall({ heroId, name, onDone }: { heroId: string; name: string; onDone: () => void }) {
  useEffect(() => {
    if (prefersReducedMotion()) {
      onDone();
      return;
    }
    const timers = [
      window.setTimeout(() => playSfx('seal.strike', { gain: 0.8 }), 150),
      window.setTimeout(() => playSfx('card.burst'), 1050),
      window.setTimeout(onDone, FALL_MS),
    ];
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="boss-fall" onClick={onDone} role="presentation">
      <span className="boss-fall-flash" aria-hidden="true" />
      <span className="boss-fall-figure" aria-hidden="true">
        <HeroPortrait heroId={heroId} className="boss-fall-portrait" />
      </span>
      {Array.from({ length: BLOTS }, (_, i) => (
        <span
          key={i}
          className="boss-fall-blot"
          aria-hidden="true"
          style={{ '--a': `${(i * 360) / BLOTS + (i % 3) * 7}deg`, '--d': `${110 + (i % 5) * 34}px`, '--s': `${10 + (i % 4) * 6}px` } as CSSProperties}
        />
      ))}
      <span className="boss-fall-word">{name} falls!</span>
    </div>
  );
}
