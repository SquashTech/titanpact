// The first camp, picked up where the opening cutscene leaves off: out of the white onto the camp,
// "Chapter One" written in, Quill walking on to speak, then summoning the three starters out of ink.
// Figures stand at points on the painting (its 200×400 grid), framed as the camp tab frames it.
import { useEffect, useState, type CSSProperties } from 'react';
import campArt from '../../../art/campaign/camp.png';
import quillArt from '../../../art/heroes/apprentice/quill.png';
import { rosterHeroes } from '../../data/content';
import { QUILL_CHOOSE, QUILL_INTRO, quillSetOff } from '../../data/quillLines';
import { STARTER_IDS } from '../../run/campaign';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { CampFire } from './CampScene';
import { SpokenLine, useSpoken } from './Spoken';
import { StarterCard } from './StarterCard';
import { playSfx } from '../../audio/sfx';
import './QuillArrival.css';

// Ground spots on the painting: Quill walks on to the path, steps aside, and the three stand across the fire from him.
const QUILL_OFF = { x: -40, y: 302 };
const QUILL_MID = { x: 100, y: 306 };
const QUILL_ASIDE = { x: 44, y: 300 };
// Off down the path: the partner falls in beside him, then both walk out of the painting's foot.
const PARTNER_BESIDE = { x: 80, y: 304 };
const QUILL_GONE = { x: 52, y: 470 };
const PARTNER_GONE = { x: 86, y: 474 };
const LEAVE_MS = 1500;
/** The partner falls in beside Quill and he speaks, before they go. */
const SET_OFF_MS = 1100;
const STARTER_SPOTS = [
  { x: 112, y: 282 },
  { x: 138, y: 250 },
  { x: 168, y: 278 },
];
// Where his quill's tip is, from the spot he stands on.
const TIP = { x: 12, y: -38 };

const CHAPTER = 'Chapter One';
const WRITE_AT = 0.9;
const LETTER = 0.09;
const WALK_AT = WRITE_AT + CHAPTER.length * LETTER + 0.4;
const WALK_S = 1.4;
const SPEAK_AT = WALK_AT + WALK_S;
const ASIDE_MS = 500;
const FLY_MS = 700;
const POP_GAP_MS = 260;

type Phase = 'talk' | 'summon' | 'pick' | 'setoff' | 'leave';

const at = (p: { x: number; y: number }) => ({ '--at-x': p.x, '--at-y': p.y }) as CSSProperties;

export function QuillArrival({ name, onPick }: { name: string; onPick: (heroId: string) => void }) {
  const [phase, setPhase] = useState<Phase>('talk');
  const [line, setLine] = useState(0);
  const [walked, setWalked] = useState(false);
  const [ready, setReady] = useState(false);
  const [casting, setCasting] = useState(false);
  const [popped, setPopped] = useState(0);
  const [viewing, setViewing] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const lastLine = line === QUILL_INTRO.length - 1;

  useEffect(() => {
    const timers = [
      setTimeout(() => playSfx('discovery'), WRITE_AT * 1000),
      setTimeout(() => setWalked(true), WALK_AT * 1000),
      setTimeout(() => setReady(true), SPEAK_AT * 1000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (phase !== 'summon') return;
    const cast = ASIDE_MS + 100;
    const timers = [
      setTimeout(() => {
        setCasting(true);
        playSfx('cast.Ink', { gain: 0.6 });
      }, cast),
    ];
    STARTER_IDS.forEach((_, i) =>
      timers.push(
        setTimeout(() => {
          setPopped(i + 1);
          playSfx('switchIn');
        }, cast + FLY_MS + i * POP_GAP_MS),
      ),
    );
    timers.push(setTimeout(() => setPhase('pick'), cast + FLY_MS + STARTER_IDS.length * POP_GAP_MS + 700));
    return () => timers.forEach(clearTimeout);
  }, [phase]);

  const quillSpot = !walked ? QUILL_OFF : phase === 'talk' ? QUILL_MID : phase === 'leave' ? QUILL_GONE : QUILL_ASIDE;
  const partnerSpot = phase === 'leave' ? PARTNER_GONE : PARTNER_BESIDE;
  const said =
    phase === 'talk' ? QUILL_INTRO[line] : phase === 'pick' && !viewing ? QUILL_CHOOSE : (phase === 'setoff' || phase === 'leave') && chosen ? quillSetOff(rosterHeroes[chosen].name) : null;
  const speech = useSpoken(said, ready);
  const tapped = () => {
    if (!ready || !said || phase === 'leave') return;
    if (!speech.done) return speech.finish();
    if (phase !== 'talk') return;
    playSfx('ui.tap');
    if (lastLine) setPhase('summon');
    else setLine(line + 1);
  };
  const setOff = (id: string) => {
    playSfx('switchIn');
    setViewing(null);
    setChosen(id);
    setPhase('setoff');
    setTimeout(() => setPhase('leave'), SET_OFF_MS);
    setTimeout(() => onPick(id), SET_OFF_MS + LEAVE_MS + 500);
  };
  const choose = (id: string) => {
    if (phase !== 'pick') return;
    playSfx('ui.select');
    setViewing(id);
  };

  return (
    <div className={`qar is-${phase}`} onClick={tapped}>
      <div className="qar-stage">
        <img className="qar-camp" src={campArt} alt="" draggable={false} />
        <CampFire />

        {STARTER_IDS.map((id, i) => {
          const hero = rosterHeroes[id];
          return popped > i ? (
            <button
              key={id}
              className={`qar-fig qar-starter${chosen === id ? ' is-chosen' : chosen ? ' is-gone' : ''}`}
              style={at(chosen === id ? partnerSpot : STARTER_SPOTS[i])}
              onClick={(e) => {
                e.stopPropagation();
                choose(id);
              }}
            >
              <span className="qar-blot" />
              <HeroPortrait heroId={id} className="qar-starter-sprite" />
              <span className="qar-starter-plate">
                <TypeBadge type={hero.types[0]} />
              </span>
            </button>
          ) : (
            casting && (
              <span
                key={id}
                className="qar-mote"
                style={
                  {
                    '--from-x': QUILL_ASIDE.x + TIP.x,
                    '--from-y': QUILL_ASIDE.y + TIP.y,
                    '--to-x': STARTER_SPOTS[i].x,
                    '--to-y': STARTER_SPOTS[i].y - 16,
                  } as CSSProperties
                }
              />
            )
          );
        })}

        <div className={`qar-fig qar-quill-fig${(walked && phase === 'talk') || phase === 'leave' ? ' is-walking' : ''}${phase === 'leave' ? ' is-leaving' : ''}${casting && popped < STARTER_IDS.length ? ' is-casting' : ''}`} style={at(quillSpot)}>
          <img className="qar-quill" src={quillArt} alt={name} draggable={false} />
          {casting && popped < STARTER_IDS.length && <span className="qar-spark" />}
        </div>
      </div>

      <div className="qar-chapter" aria-label={CHAPTER}>
        {[...CHAPTER].map((ch, i) => (
          <span key={i} style={{ animationDelay: `${WRITE_AT + i * LETTER}s` }}>
            {ch}
          </span>
        ))}
      </div>
      <h2 className="qar-title">Choose your first hero</h2>

      <div className="qar-foot">
        {said && (
          <div className={`qar-bubble${ready ? ' is-on' : ''}`}>
            <b>{name}</b>
            <SpokenLine line={said} count={speech.count} />
            {phase === 'talk' && speech.done && <i className="qar-more" aria-hidden="true" />}
          </div>
        )}
      </div>

      <div className="qar-white" />
      {viewing && <StarterCard heroId={viewing} onBack={() => setViewing(null)} onChoose={() => setOff(viewing)} />}
    </div>
  );
}
