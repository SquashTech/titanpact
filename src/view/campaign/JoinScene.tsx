// The second hero joins, and the practice fight finds the three of them (docs/campaign-tutorial.md).
import { useEffect } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import type { Dungeon } from '../../data/dungeons';
import { PlateButton } from '../shared/PlateButton';
import { campaignIcon } from './campaignIcons';
import { FANG_SPOT, PARTY_SPOTS } from './FreeFang';
import { QUILL, Road, RoadDoodle, RoadSpeech, Walker, walkMs } from './Road';
import { useBeats } from './roadBeats';
import { useSpoken } from './Spoken';

const FOES = [{ x: 78, y: 162 }, { x: 122, y: 174 }];
const CROSS_Y = 214;

/** `again` after a loss, or back from a reload: the Doodles are already here. */
export function JoinScene({ heroId, starterId, dungeon, again, onFight }: { heroId: string; starterId: string; dungeon: Dungeon; again: boolean; onFight: () => void }) {
  const hero = rosterHeroes[heroId];
  const path = [FANG_SPOT, { x: FANG_SPOT.x, y: CROSS_Y }, { x: PARTY_SPOTS.joined.x, y: CROSS_Y }, PARTY_SPOTS.joined];
  const line = again ? `Shake it off. Same Doodles, one more go. Ready, ${hero.name}?` : `More Doodles! Good timing. Let's see what you can do, ${hero.name}.`;
  const { beat, done, skip } = useBeats([['joined', walkMs(path) + 300], ['ambush', 1100], ['ready', 0]] as const, again ? 'ready' : 'joined');
  const speech = useSpoken(line, done);
  useEffect(() => {
    if (beat === 'ambush') playSfx('card.slam', { gain: 0.5 });
  }, [beat]);
  const alarmed = beat === 'ambush';

  return (
    <div className="cmp-screen road" onClick={done ? speech.finish : skip}>
      <Road locationId={dungeon.locationId} shake={alarmed}>
        <Walker heroId={QUILL} path={[PARTY_SPOTS.quill]} alarmed={alarmed} />
        <Walker heroId={starterId} path={[PARTY_SPOTS.starter]} alarmed={alarmed} />
        <Walker heroId={heroId} path={path} arrived={beat !== 'joined'} alarmed={alarmed} />
        {beat !== 'joined' && dungeon.tutorialDoodles.map((id, i) => <RoadDoodle key={i} heroId={id} spot={FOES[i]} seed={`${id}${i}`} late={i > 0} here={again} />)}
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
