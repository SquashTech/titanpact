// A gym's front page (docs/readers.md §4): the book falls open on its Reader, the team they brought on the leaf below.
import { useEffect, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import type { Gym, GymBout, GymHero } from '../../data/gyms';
import { forms } from '../../data/forms';
import { getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { ReaderPose } from '../shared/ReaderPose';
import { TypeBadge } from '../shared/TypeBadge';
import './ReaderSplash.css';

interface Props {
  gym: Gym;
  bout: GymBout;
  team: readonly GymHero[];
  level: number;
  /** `won` closes the fight on the same page, the team gone from it. */
  line: 'intro' | 'again' | 'won';
  onGo: () => void;
  onBack?: () => void;
}

export function ReaderSplash({ gym, bout, team, level, line, onGo, onBack }: Props) {
  useEffect(() => playSfx('card.flip'), []);
  return (
    <div className="rsp" style={{ '--el': getTypeColorRgb(gym.element) } as CSSProperties}>
      <div className="rsp-leaf is-top">
        <div className="rsp-plate">
          <span className="reader-rays" />
        </div>
        <ReaderPose art={bout.art} name={gym.reader} className="rsp-figure" />
        <h2 className="rsp-name">{gym.reader}</h2>
        <span className="rsp-tag">
          <TypeBadge type={gym.element} iconOnly />
          Reader of {gym.element}
        </span>
      </div>
      <span className="rsp-ribbon" aria-hidden="true" />
      <div className="rsp-leaf is-bottom">
        <p className="rsp-say">“{bout.lines[line]}”</p>
        {line !== 'won' && (
          <>
            <div className="rsp-team">
              {team.map((hero, i) => (
                <span key={hero.heroId} style={{ '--i': i } as CSSProperties}>
                  <HeroPortrait heroId={hero.heroId} pathId={hero.form === undefined ? undefined : forms[hero.heroId][hero.form].id} className="rsp-hero" />
                </span>
              ))}
            </div>
            <span className="rsp-level">Lv {level}</span>
          </>
        )}
        <div className="rsp-actions">
          <PlateButton className="cmp-coach-go" onClick={onGo}>
            {line === 'won' ? 'Go on' : 'Fight'}
          </PlateButton>
          {onBack && (
            <button className="cmp-quiet-button" onClick={onBack}>
              Not yet
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
