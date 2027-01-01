// Sable in the road home (docs/second-rival.md §4): the words before the fight, then the one of the three Sable gives away and the two who run.
import { useState } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { SABLE, SABLE_AGAIN, SABLE_OFFERS, sableMeets, sableTaken } from '../../data/sableLines';
import { campaignDungeon, partyEntries, quillGone, type CampaignState } from '../../run/campaign';
import { formIdFor } from '../../run/progression';
import { SABLE_LESSON, sableIsLate, sablesHeroes } from '../../run/sable';
import { PlateButton } from '../shared/PlateButton';
import { readerPortrait } from '../shared/readerArt';
import { TypeBadge } from '../shared/TypeBadge';
import { locations } from '../../data/locations';
import { PARTY_SPOTS } from './FreeFang';
import { QUILL, Road, RoadChoice, RoadSpeech, Walker, type Spot } from './Road';
import { useSpoken } from './Spoken';
import { StarterCard } from './StarterCard';
import './SableScene.css';

const STANDS: Spot = { x: 102, y: 132 };
const THREE: readonly Spot[] = [{ x: 50, y: 176 }, { x: 102, y: 190 }, { x: 154, y: 176 }];
const UP_THE_ROAD: Spot = { x: 102, y: -40 };
const SAFE: Spot = { x: 46, y: 268 };
/** Off the road, a side each. */
const BOLT = 150;
const away = (from: Spot): Spot[] => [from, { x: from.x < 102 ? -40 : 240, y: from.y - 24 }];
const FACE = { name: SABLE.name, face: readerPortrait(SABLE.art) };

interface Props {
  state: CampaignState;
  step: 'fight' | 'take';
  onFight: () => void;
  onLater: () => void;
  /** The one picked, the moment they are. */
  onTake: (heroId: string) => void;
  onDone: (heroId: string) => void;
}

export function SableScene({ state, step, onFight, onLater, onTake, onDone }: Props) {
  // Taking one changes who is with Sable; the road keeps the three it began with.
  const [{ team, late, again }] = useState(() => ({ team: sablesHeroes(state), late: sableIsLate(state), again: state.lessons.includes(SABLE_LESSON) }));
  const [taken, setTaken] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const lines = step === 'fight' ? (again ? [SABLE_AGAIN] : sableMeets(late)) : taken ? sableTaken(rosterHeroes[taken].name, !late) : SABLE_OFFERS;
  const { by, line } = lines[index];
  const speech = useSpoken(line, !viewing);
  const last = index === lines.length - 1;
  const ready = last && speech.done;
  const left = taken !== null && index > 0;
  const choosing = step === 'take' && !taken && ready;

  const next = () => {
    if (!speech.done) return speech.finish();
    if (last) return;
    setIndex(index + 1);
  };
  const take = (heroId: string) => {
    playSfx('switchIn');
    setViewing(null);
    setTaken(heroId);
    setIndex(0);
    onTake(heroId);
  };

  const [starter, second] = partyEntries(state);
  const { locationId } = campaignDungeon(state, state.order[0]);
  return (
    <div className="cmp-screen road" onClick={next}>
      <Road locationId={locations[locationId].id}>
        <Walker key={left ? 'leaves' : 'stands'} heroId={SABLE.art} path={left ? [STANDS, UP_THE_ROAD] : [STANDS]} facing={left ? 'north' : 'south'} />
        {team.map((id, i) =>
          taken === null ? (
            <Walker key={id} heroId={id} path={[THREE[i]]} facing="south" className={step === 'take' && !choosing ? 'is-down' : ''} />
          ) : taken === id ? (
            <Walker key={`${id}-safe`} heroId={id} path={[THREE[i], SAFE]} />
          ) : (
            <Walker key={`${id}-away`} heroId={id} path={away(team.indexOf(taken) === 1 || i !== 1 ? THREE[i] : { ...THREE[i], x: team.indexOf(taken) === 0 ? 101 : 103 })} pace={BOLT} />
          ),
        )}
        {!quillGone(state) && <Walker heroId={QUILL} path={[PARTY_SPOTS.quill]} />}
        <Walker heroId={starter.heroId} pathId={formIdFor(starter)} path={[PARTY_SPOTS.starter]} />
        {second && <Walker heroId={second.heroId} pathId={formIdFor(second)} path={[PARTY_SPOTS.joined]} />}
        {choosing &&
          !viewing &&
          team.map((id, i) => (
            <RoadChoice
              key={id}
              spot={THREE[i]}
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
      {choosing && !viewing && <h2 className="road-title">Choose who to take</h2>}
      <RoadSpeech by={by === 'sable' ? FACE : undefined} line={line} speech={speech} on={!viewing} more={speech.done && !last}>
        <div className={`qar-go sbl-go${ready && !choosing ? ' is-on' : ''}`} inert={!ready || choosing}>
          {step === 'fight' ? (
            <>
              <PlateButton className="cmp-coach-go" onClick={onFight}>
                Fight
              </PlateButton>
              {again && (
                <button className="cmp-quiet-button" onClick={onLater}>
                  Not yet
                </button>
              )}
            </>
          ) : (
            taken && (
              <PlateButton className="cmp-coach-go" onClick={() => onDone(taken)}>
                Go on
              </PlateButton>
            )
          )}
        </div>
      </RoadSpeech>
      {viewing && <StarterCard heroId={viewing} go={`Take ${rosterHeroes[viewing].name}`} onBack={() => setViewing(null)} onChoose={() => take(viewing)} />}
    </div>
  );
}
