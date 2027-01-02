// The leads called out of their cards (docs/combat.md "The call"): Battle! sends the hand off and each picked card gives up its hero.

import { useLayoutEffect, type CSSProperties, type MutableRefObject } from 'react';
import { effectiveTypes } from '../../engine/state';
import { playSfx } from '../../audio/sfx';
import { HeroCard } from '../shared/HeroCard';
import type { LeadPickHero } from './LeadPickPanel';
import type { ParticleField } from './particles/field';
import { FieldFrame } from './particles/figureBox';
import { elementBurst, gather, geyser, kick, materialOf } from './particles/recipes';
import './leadCall.css';

export type CallStyle = 'leap' | 'gate' | 'burst';
export const CALL_STYLE: CallStyle = 'leap';

/** The whole call, both heroes; each card's own part is leadCall.css's 950ms. */
export const CALL_MS = 1260;
/** The second hero answers this much after the first. */
export const CALL_STAGGER_MS = 170;

const SHARDS = 6;

/** The picked card, standing over the figure that is about to come out of it. */
export function CalledCard({ entry, style }: { entry: LeadPickHero; style: CallStyle }) {
  const { hero, combatant, level, maxHp } = entry;
  const type = effectiveTypes(hero, combatant)[0];
  const card = (key: number, className: string) => (
    <HeroCard
      key={key}
      heroId={hero.id}
      name={hero.name}
      type={type}
      pathId={combatant.formPathId}
      level={level}
      hp={maxHp > 0 ? Math.max(0, combatant.currentHp) / maxHp : 0}
      size="sm"
      className={`called-card ${className}`}
      style={{ '--shard-i': key } as CSSProperties}
    />
  );
  return (
    <span className="called" aria-hidden="true">
      {style === 'gate' && <span className="called-gate" />}
      {style === 'burst' ? Array.from({ length: SHARDS }, (_, i) => card(i, `is-shard is-shard-${i}`)) : card(0, 'is-whole')}
    </span>
  );
}

/** What each style throws, timed against leadCall.css. */
const THROWS: Record<CallStyle, (f: ParticleField, type: string, at: NonNullable<ReturnType<FieldFrame['figure']>>, delay: number) => void> = {
  leap(f, type, at, delay) {
    f.after(delay + 640, () => {
      kick(f, at.foot, 1.1);
      f.ring(at.foot, materialOf(type), 10, 66, 420, 0, 0.32);
      // Thrown from the feet, so the face is clear the moment it lands.
      elementBurst(f, type, { body: at.foot, foot: at.foot }, 0.55);
    });
  },
  gate(f, type, at, delay) {
    geyser(f, type, at.foot, 120, 380, delay + 400, 30);
    f.after(delay + 400, () => f.ring(at.foot, materialOf(type), 10, 74, 480, 0, 0.32));
  },
  burst(f, type, at, delay) {
    f.after(delay, () => gather(f, type, at.body, 400, 1.3));
    f.after(delay + 420, () => elementBurst(f, type, at, 1.15));
  },
};

const HEARD_AT: Record<CallStyle, number> = { leap: 190, gate: 360, burst: 340 };

export function useCallThrows(called: readonly LeadPickHero[] | null, style: CallStyle, particles: MutableRefObject<ParticleField | null>): void {
  useLayoutEffect(() => {
    if (!called) return;
    const arena = document.querySelector<HTMLElement>('.battlefield');
    const field = particles.current;
    const frame = arena && new FieldFrame(arena);
    const sounds = called.map((entry, i) => {
      const at = frame?.figure(entry.combatantId);
      if (field && at) THROWS[style](field, effectiveTypes(entry.hero, entry.combatant)[0], at, i * CALL_STAGGER_MS);
      return window.setTimeout(() => playSfx('switchIn', { pitch: 1 + i * 0.12 }), HEARD_AT[style] + i * CALL_STAGGER_MS);
    });
    return () => sounds.forEach((id) => window.clearTimeout(id));
  }, [called, style, particles]);
}
