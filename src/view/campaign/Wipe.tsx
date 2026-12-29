// The change of place from the road into a fight: bars shut over one screen and open on the next.
import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../shared/reducedMotion';
import './Road.css';

const SHUT_MS = 340;
/** The fight mounts behind the bars, and gets a moment to draw. */
const HELD_MS = 140;
const OPEN_MS = 340;

let start: ((then: () => void) => void) | null = null;

/** Shuts the bars, changes the screen by `then`, and opens them again. */
export function wipeTo(then: () => void): void {
  if (start && !prefersReducedMotion()) start(then);
  else then();
}

export function WipeLayer() {
  const [beat, setBeat] = useState<'shut' | 'opening' | null>(null);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let busy = false;
    start = (then) => {
      if (busy) return;
      busy = true;
      setBeat('shut');
      timers.push(
        setTimeout(() => {
          then();
          timers.push(setTimeout(() => setBeat('opening'), HELD_MS), setTimeout(() => { setBeat(null); busy = false; }, HELD_MS + OPEN_MS));
        }, SHUT_MS),
      );
    };
    return () => {
      start = null;
      timers.forEach(clearTimeout);
    };
  }, []);
  if (!beat) return null;
  return (
    <div className={`wipe${beat === 'opening' ? ' is-opening' : ''}`} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}
