// The first camp, picked up where the opening cutscene leaves off: out of the white onto the clearing,
// "Chapter One" written in, Quill walking down to speak, then summoning the three starters out of ink.
import { useEffect, useState, type CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import { QUILL_CHOOSE, QUILL_INTRO, quillSetOff } from '../../data/quillLines';
import { STARTER_IDS } from '../../run/campaign';
import { TypeBadge } from '../shared/TypeBadge';
import quillCast from '../../../art/campaign/quillCast.png';
import { CampGround } from './CampGround';
import { QUILL, RoadChoice, RoadSpeech, Walker, walkMs, type Spot } from './Road';
import { useSpoken } from './Spoken';
import { StarterCard } from './StarterCard';
import { playSfx } from '../../audio/sfx';
import './QuillArrival.css';

const QUILL_ASIDE = { x: 60, y: 262 };
const COMES: readonly Spot[] = [{ x: 102, y: -20 }, { x: 102, y: 178 }];
const STEPS_ASIDE: readonly Spot[] = [COMES[1], { x: 102, y: 194 }, { x: 60, y: 194 }, QUILL_ASIDE];
const QUILL_LEAVES: readonly Spot[] = [QUILL_ASIDE, { x: 60, y: 194 }, { x: 102, y: 194 }, { x: 102, y: -30 }];
const STARTER_SPOTS: readonly Spot[] = [{ x: 98, y: 286 }, { x: 132, y: 244 }, { x: 166, y: 284 }];
const partnerLeaves = (from: Spot): Spot[] => [from, { x: from.x, y: 252 }, { x: 134, y: 252 }, { x: 134, y: 194 }, { x: 102, y: 194 }, { x: 102, y: -30 }];
/** Onto the road just behind Quill, wherever it set off from. */
const partnerPace = (from: Spot) => (walkMs(partnerLeaves(from).slice(0, 5), 1) / walkMs(QUILL_LEAVES.slice(0, 3), 1)) * LEAVE_PACE * 0.68;
// Where his quill's tip comes down.
const TIP = { x: 74, y: 236 };
const PACE = 92;
const LEAVE_PACE = 130;

const CHAPTER = 'Chapter One';
const WRITE_AT = 0.9;
const LETTER = 0.09;
const WALK_AT_MS = (WRITE_AT + CHAPTER.length * LETTER) * 1000;
const SPEAK_AT_MS = WALK_AT_MS + walkMs(COMES, PACE) + 150;
/** The partner is told off before they go. */
const SET_OFF_MS = 1500;
const LEAVE_MS = walkMs(QUILL_LEAVES, LEAVE_PACE) - 400;
const CAST_MS = 760;
const FLY_MS = 500;
const POP_GAP_MS = 260;

type Phase = 'talk' | 'summon' | 'pick' | 'setoff' | 'leave';

const at = (p: Spot) => ({ left: `${p.x / 2}%`, top: `${p.y / 4}%`, zIndex: p.y + 100 }) as CSSProperties;

export function QuillArrival({ onPick }: { onPick: (heroId: string) => void }) {
  const [phase, setPhase] = useState<Phase>('talk');
  const [line, setLine] = useState(0);
  const [walking, setWalking] = useState(false);
  const [ready, setReady] = useState(false);
  const [casting, setCasting] = useState(false);
  const [inkAway, setInkAway] = useState(false);
  const [popped, setPopped] = useState(0);
  const [viewing, setViewing] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);

  useEffect(() => {
    const timers = [
      setTimeout(() => playSfx('discovery'), WRITE_AT * 1000),
      setTimeout(() => setWalking(true), WALK_AT_MS),
      setTimeout(() => setReady(true), SPEAK_AT_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (phase !== 'summon') return;
    const cast = walkMs(STEPS_ASIDE, PACE) + 150;
    const flung = cast + CAST_MS * 0.6;
    const timers = [
      setTimeout(() => setCasting(true), cast),
      setTimeout(() => {
        setInkAway(true);
        playSfx('cast.Ink', { gain: 0.6 });
      }, flung),
      setTimeout(() => setCasting(false), cast + CAST_MS + 200),
      ...STARTER_IDS.map((_, i) =>
        setTimeout(() => {
          setPopped(i + 1);
          playSfx('switchIn');
        }, flung + FLY_MS + i * POP_GAP_MS),
      ),
      setTimeout(() => setPhase('pick'), flung + FLY_MS + STARTER_IDS.length * POP_GAP_MS + 500),
    ];
    return () => timers.forEach(clearTimeout);
  }, [phase]);

  const said =
    phase === 'talk' ? QUILL_INTRO[line] : phase === 'pick' && !viewing ? QUILL_CHOOSE : (phase === 'setoff' || phase === 'leave') && chosen ? quillSetOff(rosterHeroes[chosen].name) : null;
  const speech = useSpoken(said, ready);
  const tapped = () => {
    if (!ready || !said || phase === 'leave') return;
    if (!speech.done) return speech.finish();
    if (phase !== 'talk') return;
    playSfx('ui.tap');
    if (line === QUILL_INTRO.length - 1) setPhase('summon');
    else setLine(line + 1);
  };
  const setOff = (id: string) => {
    playSfx('switchIn');
    setViewing(null);
    setChosen(id);
    setPhase('setoff');
    setTimeout(() => setPhase('leave'), SET_OFF_MS);
    setTimeout(() => onPick(id), SET_OFF_MS + LEAVE_MS);
  };

  const quillPath = phase === 'talk' ? COMES : phase === 'summon' && !inkAway ? STEPS_ASIDE : phase === 'leave' ? QUILL_LEAVES : [QUILL_ASIDE];
  return (
    <div className={`qar is-${phase}`} onClick={tapped}>
      <CampGround>
        {casting ? (
          <span className="road-fig" style={at(QUILL_ASIDE)}>
            <span className="road-walker qar-casting" style={{ backgroundImage: `url(${quillCast})` }} />
          </span>
        ) : (
          walking && <Walker key={phase === 'talk' || phase === 'leave' ? phase : inkAway ? 'aside' : 'steps'} heroId={QUILL} path={quillPath} facing={phase === 'talk' ? 'south' : phase === 'leave' ? 'north' : 'east'} pace={phase === 'leave' ? LEAVE_PACE : PACE} />
        )}
        {STARTER_IDS.map((id, i) =>
          popped > i ? (
            <span key={id}>
              <span className="qar-blot" style={at({ x: STARTER_SPOTS[i].x, y: STARTER_SPOTS[i].y - 14 })} />
              <Walker
                key={phase === 'leave' ? 'leaves' : 'stands'}
                heroId={id}
                path={phase === 'leave' && chosen === id ? partnerLeaves(STARTER_SPOTS[i]) : [STARTER_SPOTS[i]]}
                facing="south"
                pace={partnerPace(STARTER_SPOTS[i])}
                className={chosen && chosen !== id ? 'is-unborn' : phase === 'leave' ? '' : 'is-born'}
              />
            </span>
          ) : (
            inkAway && <span key={id} className="qar-mote" style={{ '--from-x': TIP.x, '--from-y': TIP.y, '--to-x': STARTER_SPOTS[i].x, '--to-y': STARTER_SPOTS[i].y - 6 } as CSSProperties} />
          ),
        )}
        {phase === 'pick' &&
          STARTER_IDS.map((id, i) => (
            <RoadChoice
              key={id}
              spot={STARTER_SPOTS[i]}
              label={rosterHeroes[id].name}
              onTap={() => {
                playSfx('ui.select');
                setViewing(id);
              }}
            >
              <TypeBadge type={rosterHeroes[id].types[0]} />
            </RoadChoice>
          ))}
      </CampGround>

      {(phase === 'talk' || phase === 'summon') && (
        <div className="qar-chapter" aria-label={CHAPTER}>
          {[...CHAPTER].map((ch, i) => (
            <span key={i} style={{ animationDelay: `${WRITE_AT + i * LETTER}s` }}>
              {ch}
            </span>
          ))}
        </div>
      )}
      {phase === 'pick' && <h2 className="road-title">Choose your first hero</h2>}

      {said && <RoadSpeech line={said} speech={speech} on={ready} more={phase === 'talk' && speech.done} />}

      <div className="qar-white" />
      {viewing && <StarterCard heroId={viewing} onBack={() => setViewing(null)} onChoose={() => setOff(viewing)} />}
    </div>
  );
}
