// After the first fight Fang comes out of the trees in the ink: Quill says what a rescue is, they fight him, and the Paint just won washes him clean.
import { useRef, useState } from 'react';
import { playSfx } from '../../audio/sfx';
import type { Dungeon } from '../../data/dungeons';
import { QUILL_FANG, QUILL_FANG_AGAIN, QUILL_FANG_BEATEN } from '../../data/quillLines';
import { FIRST_RESCUE_ID } from '../../run/campaignRescue';
import { pointIn } from '../shared/juice';
import { PlateButton } from '../shared/PlateButton';
import { campaignIcon } from './campaignIcons';
import { QUILL, Road, RoadDoodle, RoadSpeech, Walker, walkMs, type Spot } from './Road';
import { useBeats } from './roadBeats';
import { useSpoken } from './Spoken';
import './CleanHero.css';
import './SableScene.css';

/** Where the party stands on the road through the opening, and where Fang stops. */
export const PARTY_SPOTS = { quill: { x: 86, y: 262 }, starter: { x: 114, y: 268 }, joined: { x: 142, y: 264 } };
const FANG_SPOT: Spot = { x: 102, y: 184 };
const DOODLE_SPOT: Spot = { x: 62, y: 172 };
const TREES: Spot = { x: 230, y: 184 };
const LINES = { meet: QUILL_FANG, again: QUILL_FANG_AGAIN, wash: QUILL_FANG_BEATEN };

interface Props {
  starterId: string;
  dungeon: Dungeon;
  step: keyof typeof LINES;
  price: number;
  onFight: () => void;
  onWash: (fromY: number) => void;
}

export function FreeFang({ starterId, dungeon, step, price, onFight, onWash }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const fang = useRef<HTMLSpanElement>(null);
  const [index, setIndex] = useState(0);
  const { beat, done, skip } = useBeats([['quiet', 350], ['come', walkMs([TREES, FANG_SPOT]) + 200], ['talk', 0]] as const, step === 'meet' ? 'quiet' : 'talk');
  const lines = LINES[step];
  const speech = useSpoken(lines[index], done);
  const last = index === lines.length - 1;
  const ready = last && speech.done;
  const inked = step !== 'meet' || index > 0;

  const next = () => {
    if (!done) return skip();
    if (!speech.done) return speech.finish();
    if (last) return;
    if (step === 'meet' && index === 0) playSfx('cast.Ink', { gain: 0.6 });
    setIndex(index + 1);
  };

  return (
    <div ref={root} className="cmp-screen road" onClick={next}>
      <Road locationId={dungeon.locationId}>
        <Walker heroId={QUILL} path={[PARTY_SPOTS.quill]} alarmed={step === 'meet' && (beat === 'come' || (done && index === 1))} />
        <Walker heroId={starterId} path={[PARTY_SPOTS.starter]} />
        {beat !== 'quiet' && <Walker heroId={FIRST_RESCUE_ID} path={[TREES, FANG_SPOT]} facing="south" arrived={done} inked={inked} figure={fang} className={step === 'wash' ? 'is-down' : ''} />}
        {(step === 'again' || (step === 'meet' && last)) && <RoadDoodle heroId={dungeon.tutorialDoodles[0]} spot={DOODLE_SPOT} seed={dungeon.tutorialDoodles[0]} late={false} here={step === 'again'} />}
      </Road>
      <RoadSpeech line={lines[index]} speech={speech} on={done} more={speech.done && !last}>
        <div className={`qar-go${ready ? ' is-on' : ''}`} inert={!ready}>
          {step === 'wash' ? (
            <PlateButton className="cmp-coach-go cln-pay" onClick={() => onWash(pointIn(fang.current!, root.current!).y)}>
              Wash clean <img src={campaignIcon('paint')} alt="Paint" draggable={false} /> {price}
            </PlateButton>
          ) : (
            <PlateButton className="cmp-coach-go" onClick={onFight}>
              <img className="cmp-plate-icon" src={campaignIcon('fight')} alt="" draggable={false} />
              Fight
            </PlateButton>
          )}
        </div>
      </RoadSpeech>
    </div>
  );
}
