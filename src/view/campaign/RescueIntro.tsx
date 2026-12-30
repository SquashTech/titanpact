// Quill on heroes in the ink: what a rescue is at the first, and that only one can be reached at the first fork with two.
import { useRef } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { INKED_LOOK } from '../../data/looks';
import { quillChoice, quillRescue } from '../../data/quillLines';
import type { RosterEntry } from '../../run/state';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, pointIn } from '../shared/juice';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { at, QuillTalk } from './QuillTalk';

const TAKEN = { x: 128, y: 110 };
const PAIR = [{ x: 98, y: 98 }, { x: 134, y: 122 }];

export function ChoiceIntro({ heroIds, lead, locationId, onDone }: { heroIds: readonly string[]; lead: RosterEntry; locationId: string; onDone: () => void }) {
  return (
    <QuillTalk
      lines={quillChoice(rosterHeroes[heroIds[0]].name, rosterHeroes[heroIds[1]].name)}
      lead={lead}
      locationId={locationId}
      onDone={onDone}
      met={() =>
        heroIds.map((id, i) => (
          <span key={id} className="joi-fig is-facing is-taken" style={at(PAIR[i])}>
            <HeroPortrait heroId={id} className="joi-sprite" look={INKED_LOOK.id} />
          </span>
        ))
      }
    />
  );
}

export function RescueIntro({ heroId, lead, locationId, forked, kept, onDone }: { heroId: string; lead: RosterEntry; locationId: string; forked: boolean; kept: boolean; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);

  return (
    <QuillTalk
      stage={root}
      lines={quillRescue(rosterHeroes[heroId].name, forked, kept)}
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
