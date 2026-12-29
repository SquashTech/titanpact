// Quill stops the party to explain something, on the chapter's own ground: one tap a line, then Go on.
import { useState, type ReactNode, type Ref } from 'react';
import { APPRENTICE_NAME, apprenticeId } from '../../data/apprentice';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { HeroPortrait } from '../shared/HeroPortrait';
import { locationBackdrop } from '../shared/locationBackdrops';
import { PlateButton } from '../shared/PlateButton';
import { SpokenLine, useSpoken } from './Spoken';
import './JoinScene.css';
import './QuillArrival.css';

// Points on the fight's own painting, 196×228.
const QUILL = { x: 64, y: 138 };
const LEAD = { x: 88, y: 164 };
export const at = (p: { x: number; y: number }) => ({ left: `${(p.x / 196) * 100}%`, top: `${(p.y / 228) * 100}%`, zIndex: p.y });

interface Props {
  /** Who is talking, by the line being said; Quill unless named. */
  speaker?: string | ((index: number) => string);
  lines: readonly string[];
  lead: RosterEntry;
  locationId: string;
  /** Who they've met, by the line being said. */
  met: (index: number) => ReactNode;
  /** Leaving the line at `index` for the next. */
  onNext?: (index: number) => void;
  onDone: () => void;
  stage?: Ref<HTMLDivElement>;
}

export function QuillTalk({ speaker = APPRENTICE_NAME, lines, lead, locationId, met, onNext, onDone, stage }: Props) {
  const [index, setIndex] = useState(0);
  const speech = useSpoken(lines[index]);
  const last = index === lines.length - 1;

  const next = () => {
    if (!speech.done) return speech.finish();
    if (last) return;
    onNext?.(index);
    setIndex(index + 1);
  };

  return (
    <div ref={stage} className="cmp-screen joi" onClick={next}>
      <div className="joi-stage" style={{ backgroundImage: `url(${locationBackdrop(locationId, 'battle') ?? ''})` }}>
        <span className="joi-fig is-quill" style={at(QUILL)}>
          <HeroPortrait heroId={apprenticeId('Fire')} className="joi-sprite" />
        </span>
        <span className="joi-fig" style={at(LEAD)}>
          <HeroPortrait heroId={lead.heroId} pathId={formIdFor(lead)} className="joi-sprite" />
        </span>
        {met(index)}
      </div>
      <div className="qar-foot">
        <div className="qar-bubble is-on">
          <b>{typeof speaker === 'function' ? speaker(index) : speaker}</b>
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
