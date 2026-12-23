// A hero home for good: an inked shape shakes, the ink bursts, and it stands in its own colours.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { INKED_LOOK } from '../../data/looks';
import { rosterHeroes } from '../../data/content';
import { getTypeColor, getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, pointIn } from '../shared/juice';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { TypeBadge } from '../shared/TypeBadge';
import './HeroHome.css';

const SHAKE_MS = 1100;

export function HeroHome({ heroId, level, seated, onDone }: { heroId: string; level: number; seated: boolean; onDone: () => void }) {
  const hero = rosterHeroes[heroId];
  const [out, setOut] = useState(prefersReducedMotion);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (out) return;
    playSfx('cast.Ink', { gain: 0.6 });
    const timer = window.setTimeout(() => setOut(true), SHAKE_MS);
    return () => window.clearTimeout(timer);
  }, [out]);

  useEffect(() => {
    if (!out || !root.current || !stage.current) return;
    playSfx('loot.slam');
    playSfx('levelUp', { delay: 0.12 });
    if (prefersReducedMotion()) return;
    const at = pointIn(stage.current, root.current);
    burst(root.current, at, '#2b2340', 14);
    burst(root.current, at, getTypeColor(hero.types[0]), 10);
  }, [out, hero]);

  return (
    <div ref={root} className={`cmp-screen hho${out ? ' is-out' : ''}`} style={{ '--hho-rgb': getTypeColorRgb(hero.types[0]) } as CSSProperties} onClick={() => setOut(true)}>
      <span className="hho-rays" aria-hidden="true" />
      <span className="hho-flash" aria-hidden="true" />
      <div className="hho-stage" ref={stage}>
        <HeroPortrait heroId={heroId} className="hho-hero" look={out ? null : INKED_LOOK.id} />
      </div>
      <div className="hho-text">
        <h2 className="hho-title">{hero.name} joins you!</h2>
        <span className="hho-meta">
          {hero.types.map((t) => (
            <TypeBadge key={t} type={t} iconOnly />
          ))}
          <span className="hho-level">Lv {level}</span>
        </span>
        {!seated && <p className="hho-line">The party is full, so {hero.name} waits with the collection.</p>}
      </div>
      <div className="cmp-actions" inert={!out}>
        <PlateButton
          className="cmp-coach-go"
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
        >
          Welcome home
        </PlateButton>
      </div>
    </div>
  );
}
