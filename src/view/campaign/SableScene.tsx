// Sable in the road home (docs/second-rival.md §4): the words before the fight, then the three left in the ink and the one the player reaches.
import { useState } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { SABLE, SABLE_AGAIN, SABLE_LEAVES, sableMeets, sableSaved } from '../../data/sableLines';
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
const UP_THE_ROAD: readonly Spot[] = [{ x: 102, y: 110 }, { x: 102, y: -40 }];
const SAFE: Spot = { x: 46, y: 268 };
/** The ink drags its catch. */
const DRAG = 60;
const FACE = { name: SABLE.name, face: readerPortrait(SABLE.art) };

interface Props {
  state: CampaignState;
  step: 'fight' | 'save';
  onFight: () => void;
  onLater: () => void;
  /** The one picked, the moment they are. */
  onSave: (heroId: string) => void;
  onDone: (heroId: string) => void;
}

export function SableScene({ state, step, onFight, onLater, onSave, onDone }: Props) {
  // Saving one changes who is with Sable; the road keeps the three it began with.
  const [{ team, late, again }] = useState(() => ({ team: sablesHeroes(state), late: sableIsLate(state), again: state.lessons.includes(SABLE_LESSON) }));
  const [saved, setSaved] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const lines = step === 'fight' ? (again ? [SABLE_AGAIN] : sableMeets(late)) : saved ? sableSaved(rosterHeroes[saved].name, !late) : SABLE_LEAVES;
  const { by, line } = lines[index];
  const speech = useSpoken(line, !viewing);
  const last = index === lines.length - 1;
  const ready = last && speech.done;
  const left = step === 'save' && (saved !== null || index > 0);
  const choosing = step === 'save' && !saved && ready;

  const next = () => {
    if (!speech.done) return speech.finish();
    if (last) return;
    if (step === 'save' && !saved && index === 0) playSfx('cast.Ink', { gain: 0.6 });
    setIndex(index + 1);
  };
  const save = (heroId: string) => {
    playSfx('switchIn');
    setViewing(null);
    setSaved(heroId);
    setIndex(0);
    onSave(heroId);
  };

  const [starter, second] = partyEntries(state);
  const { locationId } = campaignDungeon(state, state.order[0]);
  return (
    <div className="cmp-screen road" onClick={next}>
      <Road locationId={locations[locationId].id}>
        <Walker key={left ? 'leaves' : 'stands'} heroId={SABLE.art} reader={FACE.face} path={left ? [STANDS, UP_THE_ROAD[1]] : [STANDS]} />
        {team.map((id, i) =>
          saved === null ? (
            <Walker key={id} heroId={id} path={[THREE[i]]} facing="south" inked={left} className={step === 'save' && !left ? 'is-down' : ''} />
          ) : saved === id ? (
            <Walker key={`${id}-safe`} heroId={id} path={[THREE[i], SAFE]} inked />
          ) : (
            <Walker key={`${id}-taken`} heroId={id} path={[THREE[i], ...UP_THE_ROAD]} pace={DRAG} inked />
          ),
        )}
        {!quillGone(state) && <Walker heroId={QUILL} path={[PARTY_SPOTS.quill]} alarmed={left && !saved && index === 1} />}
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
      {choosing && !viewing && <h2 className="road-title">Choose who to save</h2>}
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
            saved && (
              <PlateButton className="cmp-coach-go" onClick={() => onDone(saved)}>
                Go on
              </PlateButton>
            )
          )}
        </div>
      </RoadSpeech>
      {viewing && <StarterCard heroId={viewing} go={`Save ${rosterHeroes[viewing].name}`} onBack={() => setViewing(null)} onChoose={() => save(viewing)} />}
    </div>
  );
}
