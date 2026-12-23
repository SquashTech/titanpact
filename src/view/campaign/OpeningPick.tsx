// After the first fight, two lost heroes step up and the player takes one: the element chart's first use.
import { useState } from 'react';
import { APPRENTICE_NAME, apprenticeId } from '../../data/apprentice';
import { rosterHeroes } from '../../data/content';
import type { Dungeon } from '../../data/dungeons';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { locationBackdrop } from '../shared/locationBackdrops';
import { TypeBadge } from '../shared/TypeBadge';
import { SpokenLine, useSpoken } from './Spoken';
import { StarterCard } from './StarterCard';
import './JoinScene.css';
import './QuillArrival.css';

// Points on the fight's own painting, 196×228.
const QUILL = { x: 60, y: 166 };
const SPOTS = [{ x: 84, y: 118 }, { x: 128, y: 142 }];
const at = (p: { x: number; y: number }) => ({ left: `${(p.x / 196) * 100}%`, top: `${(p.y / 228) * 100}%`, zIndex: p.y });

/** `waiting`: the element chart is up, and Quill holds his line until it closes. */
export function OpeningPick({ heroIds, dungeon, waiting, onPick }: { heroIds: readonly string[]; dungeon: Dungeon; waiting: boolean; onPick: (heroId: string) => void }) {
  const [viewing, setViewing] = useState<string | null>(null);
  const line = 'Look who was hiding in there! They both want to come. Take whichever you like: two elements have an answer for more foes.';
  const speech = useSpoken(line, !waiting);
  return (
    <div className="cmp-screen joi" onClick={speech.finish}>
      <div className="joi-stage" style={{ backgroundImage: `url(${locationBackdrop(dungeon.locationId, 'battle') ?? ''})` }}>
        <span className="joi-fig is-quill" style={at(QUILL)}>
          <HeroPortrait heroId={apprenticeId('Fire')} className="joi-sprite" />
        </span>
        {heroIds.map((id, i) => (
          <button
            key={id}
            className="joi-fig joi-choice is-hero"
            style={at(SPOTS[i])}
            aria-label={rosterHeroes[id].name}
            onClick={(e) => {
              e.stopPropagation();
              playSfx('ui.select');
              setViewing(id);
            }}
          >
            <HeroPortrait heroId={id} className="joi-sprite" />
            <span className="joi-choice-plate">
              <TypeBadge type={rosterHeroes[id].types[0]} />
            </span>
          </button>
        ))}
      </div>
      <div className="qar-foot">
        <div className={`qar-bubble${waiting ? '' : ' is-on'}`}>
          <b>{APPRENTICE_NAME}</b>
          <SpokenLine line={line} count={speech.count} />
        </div>
      </div>
      {viewing && <StarterCard heroId={viewing} onBack={() => setViewing(null)} onChoose={() => onPick(viewing)} />}
    </div>
  );
}
