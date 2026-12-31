// After the first fight Fang comes out of the trees in the ink, and the Paint just won washes him clean.
import { useRef, useState } from 'react';
import { playSfx } from '../../audio/sfx';
import type { Dungeon } from '../../data/dungeons';
import { QUILL_FANG } from '../../data/quillLines';
import { FIRST_RESCUE_ID } from '../../run/campaignRescue';
import { pointIn } from '../shared/juice';
import { PlateButton } from '../shared/PlateButton';
import { campaignIcon } from './campaignIcons';
import { QUILL, Road, RoadSpeech, Walker, walkMs, type Spot } from './Road';
import { useBeats } from './roadBeats';
import { useSpoken } from './Spoken';
import './CleanHero.css';

/** Where the party stands on the road through the opening, and where Fang stops. */
export const PARTY_SPOTS = { quill: { x: 86, y: 262 }, starter: { x: 114, y: 268 }, joined: { x: 142, y: 264 } };
export const FANG_SPOT: Spot = { x: 102, y: 184 };
const TREES: Spot = { x: 230, y: 184 };
/** He drags himself out. */
const LIMP = 52;

export function FreeFang({ starterId, dungeon, price, onWash }: { starterId: string; dungeon: Dungeon; price: number; onWash: (fromY: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const fang = useRef<HTMLSpanElement>(null);
  const [index, setIndex] = useState(0);
  const { beat, done, skip } = useBeats([['quiet', 350], ['come', walkMs([TREES, FANG_SPOT], LIMP) + 200], ['talk', 0]] as const, 'quiet');
  const speech = useSpoken(QUILL_FANG[index], done);
  const last = index === QUILL_FANG.length - 1;
  const ready = last && speech.done;

  const next = () => {
    if (!done) return skip();
    if (!speech.done) return speech.finish();
    if (last) return;
    if (index === 0) playSfx('cast.Ink', { gain: 0.6 });
    setIndex(index + 1);
  };

  return (
    <div ref={root} className="cmp-screen road" onClick={next}>
      <Road locationId={dungeon.locationId}>
        <Walker heroId={QUILL} path={[PARTY_SPOTS.quill]} alarmed={beat === 'come'} />
        <Walker heroId={starterId} path={[PARTY_SPOTS.starter]} />
        {beat !== 'quiet' && <Walker heroId={FIRST_RESCUE_ID} path={[TREES, FANG_SPOT]} pace={LIMP} facing="south" arrived={done} inked figure={fang} />}
      </Road>
      <RoadSpeech line={QUILL_FANG[index]} speech={speech} on={done} more={speech.done && !last}>
        <div className={`qar-go${ready ? ' is-on' : ''}`} inert={!ready}>
          <PlateButton className="cmp-coach-go cln-pay" onClick={() => onWash(pointIn(fang.current!, root.current!).y)}>
            Wash clean <img src={campaignIcon('paint')} alt="Paint" draggable={false} /> {price}
          </PlateButton>
        </div>
      </RoadSpeech>
    </div>
  );
}
