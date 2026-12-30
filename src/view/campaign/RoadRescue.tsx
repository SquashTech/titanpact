// The first hero met in the ink, on a chapter whose road is painted; the others are told on the battle painting (RescueIntro).
import { useRef, useState } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { quillRescue } from '../../data/quillLines';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { burst, pointIn } from '../shared/juice';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { QUILL, Road, RoadSpeech, Walker, walkMs } from './Road';
import { useBeats } from './roadBeats';
import { useSpoken } from './Spoken';

const TAKEN = [{ x: 102, y: 170 }];
const up = (x: number, y: number) => [{ x, y: y + 160 }, { x, y }];
const QUILL_PATH = up(74, 266);
const PARTY_PATHS = [up(102, 270), up(130, 266)];

export function RoadRescue({ heroId, party, locationId, forked, kept, onDone }: { heroId: string; party: readonly RosterEntry[]; locationId: string; forked: boolean; kept: boolean; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  const [index, setIndex] = useState(0);
  const { done, skip } = useBeats([['walk', walkMs(QUILL_PATH) + 250], ['talk', 0]] as const, 'walk');
  const lines = quillRescue(rosterHeroes[heroId].name, forked, kept);
  const speech = useSpoken(lines[index], done);
  const last = index === lines.length - 1;

  const next = () => {
    if (!done) return skip();
    if (!speech.done) return speech.finish();
    if (last) return;
    if (index === 0) {
      playSfx('cast.Ink', { gain: 0.6 });
      if (root.current && figure.current && !prefersReducedMotion()) burst(root.current, pointIn(figure.current, root.current), '#2b2340', 14);
    }
    setIndex(index + 1);
  };

  return (
    <div ref={root} className="cmp-screen road" onClick={next}>
      <Road locationId={locationId}>
        <Walker heroId={heroId} path={TAKEN} facing="south" inked={index > 0} figure={figure} />
        <Walker heroId={QUILL} path={QUILL_PATH} arrived={done} />
        {party.slice(0, PARTY_PATHS.length).map((e, i) => (
          <Walker key={e.rosterId} heroId={e.heroId} pathId={formIdFor(e)} path={PARTY_PATHS[i]} arrived={done} />
        ))}
      </Road>
      <RoadSpeech line={lines[index]} speech={speech} on={done} more={speech.done && !last}>
        <div className={`qar-go${last && speech.done ? ' is-on' : ''}`} inert={!last || !speech.done}>
          <PlateButton className="cmp-coach-go" onClick={onDone}>
            Go on
          </PlateButton>
        </div>
      </RoadSpeech>
    </div>
  );
}
