// The first hero met in the ink: Quill knows them, the ink takes hold, and he says what a rescue is.
import { useRef } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { INKED_LOOK } from '../../data/looks';
import { quillRescue } from '../../data/quillLines';
import type { RosterEntry } from '../../run/state';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, pointIn } from '../shared/juice';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { at, QuillTalk } from './QuillTalk';

const TAKEN = { x: 128, y: 110 };

export function RescueIntro({ heroId, lead, locationId, forked, onDone }: { heroId: string; lead: RosterEntry; locationId: string; forked: boolean; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);

  return (
    <QuillTalk
      stage={root}
      lines={quillRescue(rosterHeroes[heroId].name, forked)}
      lead={lead}
      locationId={locationId}
      onDone={onDone}
      onNext={(index) => {
        if (index !== 0) return;
        playSfx('cast.Ink', { gain: 0.6 });
        if (root.current && figure.current && !prefersReducedMotion()) burst(root.current, pointIn(figure.current, root.current), '#2b2340', 14);
      }}
      met={(index) => (
        <span ref={figure} className={`joi-fig is-facing${index > 0 ? ' is-taken' : ''}`} style={at(TAKEN)}>
          <HeroPortrait heroId={heroId} className="joi-sprite" look={index > 0 ? INKED_LOOK.id : null} />
        </span>
      )}
    />
  );
}
