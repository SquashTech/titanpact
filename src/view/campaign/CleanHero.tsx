// A rescued hero still in ink, and what the Paint to wash it off costs. Paid, HeroHome plays the wash.
import { useRef, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { INKED_LOOK } from '../../data/looks';
import type { CampaignState } from '../../run/campaign';
import { canClean, cleanPrice, paintHeld } from '../../run/campaignCleaning';
import { getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { pointIn } from '../shared/juice';
import { PlateButton } from '../shared/PlateButton';
import { TypeBadge } from '../shared/TypeBadge';
import { campaignIcon } from './campaignIcons';
import './HeroHome.css';
import './CleanHero.css';

interface CleanProps {
  state: CampaignState;
  /** Who can be cleaned from here: the one just freed, or everyone waiting. */
  heroIds: readonly string[];
  first: string;
  /** Just freed, rather than waiting at camp. */
  freed: boolean;
  /** `fromY`: where the hero stands on the screen. */
  onClean: (heroId: string, fromY: number) => void;
  onLeave: () => void;
}

export function CleanHero({ state, heroIds, first, freed, onClean, onLeave }: CleanProps) {
  const [picked, setPicked] = useState(first);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const hero = rosterHeroes[picked];
  const level = state.inked.find((h) => h.heroId === picked)?.level;
  const price = cleanPrice(state);
  const able = canClean(state);
  const paint = <img src={campaignIcon('paint')} alt="Paint" draggable={false} />;

  return (
    <div ref={root} className="cmp-screen hho cln" style={{ '--hho-rgb': getTypeColorRgb(hero.types[0]) } as CSSProperties}>
      <div className="cmp-pill cln-purse">
        {paint}
        {paintHeld(state)}
      </div>
      <div ref={stage} className="cln-stage">
        <span className="cln-pool" aria-hidden="true" />
        <HeroPortrait key={picked} heroId={picked} className="hho-hero" look={INKED_LOOK.id} />
      </div>
      <div className="cln-text">
        <h2 className="hho-title">{freed ? 'The ink lets go!' : hero.name}</h2>
        <span className="hho-meta">
          {hero.types.map((t) => (
            <TypeBadge key={t} type={t} iconOnly />
          ))}
          <span className="hho-level">Lv {level}</span>
        </span>
        <p className="hho-line">{able ? `${hero.name} is still covered in it. Wash it off with Paint, and ${hero.name} joins you.` : `${hero.name} is still covered in it. Washing it off takes ${price} Paint, so ${hero.name} waits at camp until you have it.`}</p>
      </div>
      {heroIds.length > 1 && (
        <div className="cln-waiting">
          {heroIds.map((id) => (
            <button
              key={id}
              className={id === picked ? 'is-on' : ''}
              aria-label={rosterHeroes[id].name}
              aria-pressed={id === picked}
              onClick={() => {
                playSfx('ui.select');
                setPicked(id);
              }}
            >
              <HeroPortrait heroId={id} className="cln-waiting-art" look={INKED_LOOK.id} />
              <TypeBadge type={rosterHeroes[id].types[0]} iconOnly />
            </button>
          ))}
        </div>
      )}
      <div className="cmp-actions">
        {able ? (
          <>
            <PlateButton className="cmp-coach-go cln-pay" onClick={() => onClean(picked, pointIn(stage.current!, root.current!).y)}>
              Wash clean {paint} {price}
            </PlateButton>
            <button className="cln-leave" onClick={onLeave}>
              Not now
            </button>
          </>
        ) : (
          <PlateButton className="cmp-coach-go" onClick={onLeave}>
            {freed ? 'Go on' : 'Back'}
          </PlateButton>
        )}
      </div>
    </div>
  );
}
