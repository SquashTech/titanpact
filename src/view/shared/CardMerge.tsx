import { useEffect, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { TypeId } from '../../engine/content';
import { playSfx } from '../../audio/sfx';
import { HeroCard } from './HeroCard';
import { overlayHost } from './overlayHost';
import { prefersReducedMotion } from './reducedMotion';
import './cardMerge.css';

/** Beat times (ms), matched to cardMerge.css: each copy lands, then the burst, then the hand-off. */
const BEATS = {
  evolve: { slams: [520, 1180], burst: 1700, done: 2900 },
  master: { slams: [410, 940], burst: 1350, done: 2300 },
} as const;

const BITS = 18;

/**
 * Three copies becoming one card (chosen 2026-11-30 from art/concepts/hero-card/, "Slam"): the
 * held card in the middle, the other two slammed onto it one at a time, the bar filling, then a
 * flash and a burst. The sixth copy plays it smaller, without the flash or the kick.
 */
export function CardMerge({
  heroId,
  name,
  type,
  pathId,
  kind,
  word,
  onDone,
}: {
  heroId: string;
  name: string;
  type: TypeId;
  pathId?: string | null;
  kind: 'evolve' | 'master';
  word: string;
  onDone: () => void;
}) {
  const beats = BEATS[kind];
  useEffect(() => {
    if (prefersReducedMotion()) {
      onDone();
      return;
    }
    const timers = [
      ...beats.slams.map((at, i) => window.setTimeout(() => playSfx('card.slam', { pitch: 1 + i * 0.19, gain: kind === 'master' ? 0.7 : 1 }), at)),
      window.setTimeout(() => playSfx('card.burst', { gain: kind === 'master' ? 0.55 : 1 }), beats.burst),
      window.setTimeout(onDone, beats.done),
    ];
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const card = (cls: string) => <HeroCard heroId={heroId} name={name} type={type} pathId={pathId} size="lg" as="div" className={`card-merge-card ${cls}`} aria-hidden="true" />;
  return createPortal(
    <div className={`card-merge is-${kind}`} onClick={onDone} role="presentation">
      <span className="card-merge-veil" aria-hidden="true" />
      <span className="card-merge-rays" aria-hidden="true" />
      <div className="card-merge-stage">
        {card('is-held')}
        {card('is-copy is-first')}
        {card('is-copy is-second')}
        {card('is-result')}
        <span className="card-merge-bar" aria-hidden="true">
          <span className="card-merge-fill" />
        </span>
      </div>
      <span className="card-merge-word">{word}</span>
      {Array.from({ length: BITS }, (_, i) => (
        <span
          key={i}
          className="card-merge-bit"
          aria-hidden="true"
          style={{ '--a': `${(i * 360) / BITS}deg`, '--d': `${120 + (i % 4) * 40}px`, '--h': `${(i * 47) % 360}` } as CSSProperties}
        />
      ))}
      <span className="card-merge-flash" aria-hidden="true" />
    </div>,
    overlayHost()
  );
}
