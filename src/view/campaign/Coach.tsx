import { useEffect } from 'react';
import { GuideHand } from '../story/GuideHand';
import { HeroPortrait } from '../shared/HeroPortrait';
import { APPRENTICE_NAME } from '../../data/apprentice';

export interface CoachStep {
  /** What the glove points at: the first match. */
  point: string;
  /** What a tap may land on; defaults to `point`. Every other tap is swallowed while the point is on screen. */
  allow?: string;
  /** Quill's line, when the step has one. */
  line?: string;
  /** The line sits over the foot unless the foot holds the tap. */
  lineAtTop?: true;
}

/** The campaign's guided opening (docs/campaign-tutorial.md): a glove on the one tap, and the rest of the screen held still. */
export function Coach({ step, guideHeroId }: { step: CoachStep; guideHeroId: string | null }) {
  const allow = step.allow ?? step.point;
  useEffect(() => {
    const hold = (e: Event) => {
      // A point that isn't drawn never strands the player.
      if (!document.querySelector(step.point)) return;
      const target = e.target as Element | null;
      if (target?.closest?.(allow)) return;
      e.stopPropagation();
      e.preventDefault();
    };
    document.addEventListener('click', hold, true);
    return () => document.removeEventListener('click', hold, true);
  }, [step.point, allow]);
  return (
    <>
      {step.line && guideHeroId && (
        <div className={`cmp-coach-line${step.lineAtTop ? ' is-top' : ''}`} key={step.line}>
          <HeroPortrait heroId={guideHeroId} className="cmp-coach-portrait" />
          <span className="cmp-coach-text">
            <span className="cmp-coach-name">{APPRENTICE_NAME}</span>
            {step.line}
          </span>
        </div>
      )}
      <GuideHand selector={step.point} raised />
    </>
  );
}
