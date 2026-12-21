// Quill's first lines, picked up where the opening cutscene leaves off: out of the white onto the
// camp, "Chapter One" written in, and Quill walking on to speak.
import { useEffect, useState } from 'react';
import campArt from '../../../art/campaign/camp.png';
import quillArt from '../../../art/heroes/apprentice/quill.png';
import { PlateButton } from '../shared/PlateButton';
import { GuideHand } from '../story/GuideHand';
import { playSfx } from '../../audio/sfx';
import './QuillArrival.css';

const CHAPTER = 'Chapter One';
const WRITE_AT = 0.9;
const LETTER = 0.09;
const WALK_AT = WRITE_AT + CHAPTER.length * LETTER + 0.4;
const SPEAK_AT = WALK_AT + 1.4;

export function QuillArrival({ name, lines, lastLabel, onDone }: { name: string; lines: readonly string[]; lastLabel: string; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const [ready, setReady] = useState(false);
  const last = at === lines.length - 1;

  useEffect(() => {
    const chime = setTimeout(() => playSfx('discovery'), WRITE_AT * 1000);
    const speak = setTimeout(() => setReady(true), SPEAK_AT * 1000);
    return () => {
      clearTimeout(chime);
      clearTimeout(speak);
    };
  }, []);

  return (
    <div className="qar">
      <img className="qar-camp" src={campArt} alt="" draggable={false} />
      <div className="qar-chapter" aria-label={CHAPTER}>
        {[...CHAPTER].map((ch, i) => (
          <span key={i} style={{ animationDelay: `${WRITE_AT + i * LETTER}s` }}>
            {ch}
          </span>
        ))}
      </div>
      <div className="qar-foot">
        <img className="qar-quill" src={quillArt} alt={name} draggable={false} style={{ animationDelay: `${WALK_AT}s, ${WALK_AT}s` }} />
        <div className={`qar-bubble${ready ? ' is-on' : ''}`}>
          <b>{name}</b>
          <span key={at}>“{lines[at]}”</span>
        </div>
        <div className={`qar-go${ready ? ' is-on' : ''}`}>
          <PlateButton className="cmp-coach-go" disabled={!ready} onClick={() => (last ? onDone() : setAt(at + 1))}>
            {last ? lastLabel : 'Go on'}
          </PlateButton>
        </div>
      </div>
      <div className="qar-white" />
      {ready && <GuideHand selector=".qar .cmp-coach-go .plate-cta" raised />}
    </div>
  );
}
