import { useEffect, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { locations } from '../../data/locations';
import { SEAL_ACTS, type RunState } from '../../run/state';
import { HeroPortrait } from '../shared/HeroPortrait';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { PlateButton } from '../shared/PlateButton';
import './bookContents.css';

interface Props {
  run: RunState;
  onContinue: () => void;
}

const NUMBER_WORDS = ['One', 'Two', 'Three', 'Four', 'Five'];

/**
 * The Inkmaster's book, open at its Contents (docs/worlds.md §3.8): the run's opening and every act's
 * end. A chapter written shows its place and the Guardian beaten there, ticked; the next carries the
 * ribbon. The run's last page (TitanBoundScreen) is the same list under The End.
 */
export function PactSealScreen({ run, onContinue }: Props) {
  const chapters = [...run.brokenSeals].sort((a, b) => a.actNumber - b.actNumber);
  const opening = chapters.length === 0;
  const newest = chapters.length - 1;
  const still = prefersReducedMotion();

  useEffect(() => {
    if (still) return;
    playSfx('quill.scratch');
    if (opening) return;
    const timer = window.setTimeout(() => playSfx('seal.strike', { gain: 0.6 }), 900);
    return () => window.clearTimeout(timer);
  }, [opening, still]);

  return (
    <div className={`node-screen book-contents${still ? ' is-still' : ''}`}>
      <div className="book-contents-paper">
        <div className="book-contents-eyebrow">The Inkmaster's Book</div>
        <h2 className="book-contents-title">Contents</h2>
        <ol className="book-contents-list">
          {Array.from({ length: SEAL_ACTS }, (_, index) => {
            const chapter = chapters[index];
            const state = chapter ? 'done' : index === chapters.length ? 'next' : 'ahead';
            const place = chapter ? locations[chapter.locationId]?.name : undefined;
            return (
              <li key={index} className={`is-${state}${index === newest ? ' is-new' : ''}`} style={{ '--i': index } as CSSProperties}>
                <span className="book-contents-n">Chapter {NUMBER_WORDS[index] ?? index + 1}</span>
                <span className="book-contents-place">{place ?? '· · ·'}</span>
                {chapter && (
                  <span className="book-contents-guardian">
                    <HeroPortrait heroId={chapter.championId} className="book-contents-guardian-art" />
                    <span className="book-contents-tick">✓</span>
                  </span>
                )}
                {state === 'next' && <span className="book-contents-ribbon" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </div>
      <PlateButton onClick={onContinue}>{opening ? 'Begin' : 'Turn the page'}</PlateButton>
    </div>
  );
}
