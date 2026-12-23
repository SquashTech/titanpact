// The first hero met in the ink: Quill knows them, the ink takes hold, and he says what a rescue is.
import { useRef, useState } from 'react';
import { playSfx } from '../../audio/sfx';
import { APPRENTICE_NAME, apprenticeId } from '../../data/apprentice';
import { rosterHeroes } from '../../data/content';
import { INKED_LOOK } from '../../data/looks';
import { quillRescue } from '../../data/quillLines';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, pointIn } from '../shared/juice';
import { locationBackdrop } from '../shared/locationBackdrops';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { SpokenLine, useSpoken } from './Spoken';
import './JoinScene.css';
import './QuillArrival.css';

// Points on the fight's own painting, 196×228.
const QUILL = { x: 64, y: 138 };
const LEAD = { x: 88, y: 164 };
const TAKEN = { x: 128, y: 110 };
const at = (p: { x: number; y: number }) => ({ left: `${(p.x / 196) * 100}%`, top: `${(p.y / 228) * 100}%`, zIndex: p.y });

export function RescueIntro({ heroId, lead, locationId, forked, onDone }: { heroId: string; lead: RosterEntry; locationId: string; forked: boolean; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const lines = quillRescue(rosterHeroes[heroId].name, forked);
  const speech = useSpoken(lines[index]);
  const root = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  const last = index === lines.length - 1;

  const next = () => {
    if (!speech.done) return speech.finish();
    if (last) return;
    if (index === 0) {
      playSfx('cast.Ink', { gain: 0.6 });
      if (root.current && figure.current && !prefersReducedMotion()) burst(root.current, pointIn(figure.current, root.current), '#2b2340', 14);
    }
    setIndex(index + 1);
  };

  return (
    <div ref={root} className="cmp-screen joi" onClick={next}>
      <div className="joi-stage" style={{ backgroundImage: `url(${locationBackdrop(locationId, 'battle') ?? ''})` }}>
        <span className="joi-fig is-quill" style={at(QUILL)}>
          <HeroPortrait heroId={apprenticeId('Fire')} className="joi-sprite" />
        </span>
        <span className="joi-fig" style={at(LEAD)}>
          <HeroPortrait heroId={lead.heroId} pathId={formIdFor(lead)} className="joi-sprite" />
        </span>
        <span ref={figure} className={`joi-fig is-facing${index > 0 ? ' is-taken' : ''}`} style={at(TAKEN)}>
          <HeroPortrait heroId={heroId} className="joi-sprite" look={index > 0 ? INKED_LOOK.id : null} />
        </span>
      </div>
      <div className="qar-foot">
        <div className="qar-bubble is-on">
          <b>{APPRENTICE_NAME}</b>
          <SpokenLine line={lines[index]} count={speech.count} />
          {speech.done && !last && <span className="qar-more" />}
        </div>
        <div className={`qar-go${last && speech.done ? ' is-on' : ''}`} inert={!last || !speech.done}>
          <PlateButton className="cmp-coach-go" onClick={onDone}>
            Go on
          </PlateButton>
        </div>
      </div>
    </div>
  );
}
