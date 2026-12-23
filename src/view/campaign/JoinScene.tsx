// The second hero joins, and the practice fight finds the three of them (docs/campaign-tutorial.md).
import { useEffect, useState } from 'react';
import { playSfx } from '../../audio/sfx';
import { APPRENTICE_NAME, apprenticeId } from '../../data/apprentice';
import { rosterHeroes } from '../../data/content';
import type { Dungeon } from '../../data/dungeons';
import { HeroPortrait } from '../shared/HeroPortrait';
import { locationBackdrop } from '../shared/locationBackdrops';
import { PlateButton } from '../shared/PlateButton';
import { campaignIcon } from './campaignIcons';
import './JoinScene.css';

const JOINED_MS = 1500;
const AMBUSH_MS = 900;

type Beat = 'joined' | 'ambush' | 'ready';

interface Spot {
  x: number;
  y: number;
}
// Points on the fight's own painting, 196×228.
const HERO: Spot = { x: 80, y: 158 };
const QUILL: Spot = { x: 50, y: 142 };
const FOES: readonly Spot[] = [{ x: 108, y: 102 }, { x: 142, y: 118 }];

function Figure({ id, spot, className, seed }: { id: string; spot: Spot; className: string; seed?: string }) {
  return (
    <span className={`joi-fig ${className}`} style={{ left: `${(spot.x / 196) * 100}%`, top: `${(spot.y / 228) * 100}%`, zIndex: spot.y }}>
      <HeroPortrait heroId={id} seed={seed} className="joi-sprite" />
    </span>
  );
}

/** `again` after a loss, or back from a reload: the Doodles are already here. */
export function JoinScene({ heroId, dungeon, again, onFight }: { heroId: string; dungeon: Dungeon; again: boolean; onFight: () => void }) {
  const [beat, setBeat] = useState<Beat>(again ? 'ready' : 'joined');
  const hero = rosterHeroes[heroId];

  useEffect(() => {
    if (beat === 'ready') return;
    if (beat === 'ambush') playSfx('card.slam', { gain: 0.5 });
    const timer = setTimeout(() => setBeat(beat === 'joined' ? 'ambush' : 'ready'), beat === 'joined' ? JOINED_MS : AMBUSH_MS);
    return () => clearTimeout(timer);
  }, [beat]);

  return (
    <div className={`cmp-screen joi is-${beat}`} onClick={() => beat === 'joined' && setBeat('ambush')}>
      <div className="joi-stage" style={{ backgroundImage: `url(${locationBackdrop(dungeon.locationId, 'battle') ?? ''})` }}>
        <Figure id={apprenticeId('Fire')} spot={QUILL} className="is-quill" />
        <Figure id={heroId} spot={HERO} className="is-hero" />
        {beat !== 'joined' && dungeon.tutorialDoodles.map((id, i) => <Figure key={i} id={id} spot={FOES[i]} className={`is-foe is-foe-${i}`} seed={`${id}${i}`} />)}
      </div>
      {!again && <h2 className="joi-title">{hero.name} joins you!</h2>}
      <div className="qar-foot">
        <div className={`qar-bubble${beat === 'ready' ? ' is-on' : ''}`}>
          <b>{APPRENTICE_NAME}</b>
          <span>{again ? `“Shake it off. Same Doodles, one more go. Ready, ${hero.name}?”` : `“More Doodles! Good timing. Let's see what you can do, ${hero.name}.”`}</span>
        </div>
        <div className={`qar-go${beat === 'ready' ? ' is-on' : ''}`} inert={beat !== 'ready'}>
          <PlateButton className="cmp-coach-go" onClick={onFight}>
            <img className="cmp-plate-icon" src={campaignIcon('fight')} alt="" draggable={false} />
            Fight
          </PlateButton>
        </div>
      </div>
    </div>
  );
}
