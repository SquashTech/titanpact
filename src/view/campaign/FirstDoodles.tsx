// Up the road from the first camp, the Doodles leap out ahead of the first fight.
import { useEffect } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import type { Dungeon } from '../../data/dungeons';
import { PlateButton } from '../shared/PlateButton';
import { campaignIcon } from './campaignIcons';
import { QUILL, Road, RoadDoodle, RoadSpeech, Walker, walkMs } from './Road';
import { useBeats } from './roadBeats';
import { useSpoken } from './Spoken';

const QUILL_PATH = [{ x: 86, y: 420 }, { x: 86, y: 262 }];
const STARTER_PATH = [{ x: 114, y: 436 }, { x: 114, y: 268 }];
const FOES = [{ x: 82, y: 172 }, { x: 124, y: 184 }];

/** `again` after a loss: everyone is already here. */
export function FirstDoodles({ starterId, dungeon, again, onFight }: { starterId: string; dungeon: Dungeon; again: boolean; onFight: () => void }) {
  const line = again
    ? `Up you get. Again, and lead with ${rosterHeroes[starterId].name} this time.`
    : 'Doodles, already! They belong to the Inkmaster: lost drawings he never finished, and every one of them does as he says.';
  const { beat, done, skip } = useBeats([['walk', walkMs(STARTER_PATH) + 250], ['leap', 1100], ['talk', 0]] as const, again ? 'talk' : 'walk');
  const speech = useSpoken(line, done);
  useEffect(() => {
    if (beat === 'leap') playSfx('card.slam', { gain: 0.5 });
  }, [beat]);
  return (
    <div className="cmp-screen road" onClick={done ? speech.finish : skip}>
      <Road locationId={dungeon.locationId} shake={beat === 'leap'}>
        <Walker heroId={QUILL} path={QUILL_PATH} arrived={beat !== 'walk'} alarmed={beat === 'leap'} />
        <Walker heroId={starterId} path={STARTER_PATH} arrived={beat !== 'walk'} alarmed={beat === 'leap'} />
        {beat !== 'walk' && dungeon.tutorialDoodles.map((id, i) => <RoadDoodle key={i} heroId={id} spot={FOES[i]} seed={`${id}${i}`} late={i > 0} here={again} />)}
      </Road>
      <RoadSpeech line={line} speech={speech} on={done}>
        <div className={`qar-go${done ? ' is-on' : ''}`} inert={!done}>
          <PlateButton className="cmp-coach-go" onClick={onFight}>
            <img className="cmp-plate-icon" src={campaignIcon('fight')} alt="" draggable={false} />
            Fight
          </PlateButton>
        </div>
      </RoadSpeech>
    </div>
  );
}
