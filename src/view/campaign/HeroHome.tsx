// A hero home for good: the ink comes off, washed with Paint or bursting on its own, and they stand in their own colours.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { INKED_LOOK } from '../../data/looks';
import { rosterHeroes } from '../../data/content';
import { getTypeColor, getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, clearJuice, pointIn } from '../shared/juice';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { TypeBadge } from '../shared/TypeBadge';
import { PaintPurse, washShare, WashedHero, type Wash } from './PaintWash';
import './HeroHome.css';
import './CleanHero.css';

const SHAKE_MS = 1100;

interface HomeProps {
  heroId: string;
  level: number;
  seated: boolean;
  /** The Paint that cleans them, for one who was waiting on it. */
  wash?: Wash;
  /** The button's word, away from camp. */
  go?: string;
  /** Never in the ink. */
  free?: boolean;
  onDone: () => void;
}

export function HeroHome({ heroId, level, seated, wash, go = 'Welcome home', free = false, onDone }: HomeProps) {
  const hero = rosterHeroes[heroId];
  const [out, setOut] = useState(() => free || prefersReducedMotion());
  const [landed, setLanded] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (out || wash) return;
    playSfx('cast.Ink', { gain: 0.6 });
    const timer = window.setTimeout(() => setOut(true), SHAKE_MS);
    return () => window.clearTimeout(timer);
  }, [out, wash]);

  useEffect(() => {
    if (!out || !root.current || !stage.current) return;
    clearJuice(root.current);
    playSfx('loot.slam');
    playSfx('levelUp', { delay: 0.12 });
    if (prefersReducedMotion()) return;
    const at = pointIn(stage.current, root.current);
    if (!free) burst(root.current, at, '#2b2340', 14);
    burst(root.current, at, getTypeColor(hero.types[0]), 10);
  }, [out, hero]);

  return (
    <div ref={root} className={`cmp-screen hho${out ? ' is-out' : ''}${wash ? ' is-wash' : ''}`} style={{ '--hho-rgb': getTypeColorRgb(hero.types[0]) } as CSSProperties} onClick={() => setOut(true)}>
      {wash && <span className="hho-bright" style={{ opacity: washShare(landed) * 0.7 }} aria-hidden="true" />}
      <span className="hho-rays" aria-hidden="true" />
      <span className="hho-flash" aria-hidden="true" />
      <div className="hho-stage" ref={stage}>
        {wash && !out && <span className="cln-pool" style={{ scale: 1 - washShare(landed) }} aria-hidden="true" />}
        <HeroPortrait heroId={heroId} className="hho-hero" look={out ? null : INKED_LOOK.id} />
        {wash && !out && <WashedHero heroId={heroId} landed={landed} />}
      </div>
      {wash && <PaintPurse wash={wash} color={getTypeColor(hero.types[0])} root={root} stage={stage} out={out} onOut={() => setOut(true)} onLand={setLanded} />}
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
          {go}
        </PlateButton>
      </div>
    </div>
  );
}
