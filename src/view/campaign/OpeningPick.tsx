// After the first fight, two lost heroes come out of the trees and the player takes one: the element chart's first use.
import { useState } from 'react';
import { rosterHeroes } from '../../data/content';
import type { Dungeon } from '../../data/dungeons';
import { playSfx } from '../../audio/sfx';
import { TypeBadge } from '../shared/TypeBadge';
import { QUILL, Road, RoadChoice, RoadSpeech, Walker, walkMs, type Spot } from './Road';
import { useBeats } from './roadBeats';
import { useSpoken } from './Spoken';
import { StarterCard } from './StarterCard';

/** Where the party stands on the road through the opening, and the two who come out to it. */
export const PARTY_SPOTS = { quill: { x: 86, y: 262 }, starter: { x: 114, y: 268 }, joined: { x: 142, y: 264 } };
export const LOST_SPOTS: readonly Spot[] = [{ x: 70, y: 184 }, { x: 132, y: 184 }];
export const TREES: readonly Spot[] = [{ x: -30, y: 184 }, { x: 230, y: 184 }];

const LINE = 'Look who was hiding in there! They both want to come. Take whichever you like: two elements have an answer for more foes.';

/** `waiting`: the element chart is up, and nobody moves until it closes. */
export function OpeningPick({ starterId, heroIds, dungeon, waiting, onPick }: { starterId: string; heroIds: readonly string[]; dungeon: Dungeon; waiting: boolean; onPick: (heroId: string) => void }) {
  const [viewing, setViewing] = useState<string | null>(null);
  const { beat, done, skip } = useBeats([['quiet', 350], ['come', walkMs([TREES[0], LOST_SPOTS[0]]) + 200], ['talk', 0]] as const, 'quiet', !waiting);
  const speech = useSpoken(LINE, !waiting && done);
  return (
    <div className="cmp-screen road" onClick={done ? speech.finish : skip}>
      <Road locationId={dungeon.locationId}>
        <Walker heroId={QUILL} path={[PARTY_SPOTS.quill]} alarmed={beat === 'come'} />
        <Walker heroId={starterId} path={[PARTY_SPOTS.starter]} />
        {beat !== 'quiet' && heroIds.map((id, i) => <Walker key={id} heroId={id} path={[TREES[i], LOST_SPOTS[i]]} facing="south" arrived={done} />)}
        {done &&
          heroIds.map((id, i) => (
            <RoadChoice
              key={id}
              spot={LOST_SPOTS[i]}
              label={rosterHeroes[id].name}
              onTap={() => {
                playSfx('ui.select');
                setViewing(id);
              }}
            >
              <TypeBadge type={rosterHeroes[id].types[0]} />
            </RoadChoice>
          ))}
      </Road>
      {done && <h2 className="road-title">Choose who comes along</h2>}
      <RoadSpeech line={LINE} speech={speech} on={!waiting && done} />
      {viewing && <StarterCard heroId={viewing} onBack={() => setViewing(null)} onChoose={() => onPick(viewing)} />}
    </div>
  );
}
