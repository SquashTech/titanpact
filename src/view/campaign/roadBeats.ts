import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../shared/reducedMotion';

/** Steps a scene through timed beats, stopping at the last; `skip` goes straight there. */
export function useBeats<T extends string>(beats: readonly (readonly [T, number])[], from: T, on = true) {
  const [beat, setBeat] = useState<T>(prefersReducedMotion() ? beats[beats.length - 1][0] : from);
  const index = beats.findIndex(([name]) => name === beat);
  const last = beats.length - 1;
  useEffect(() => {
    if (!on || index >= last) return;
    const timer = setTimeout(() => setBeat(beats[index + 1][0]), beats[index][1]);
    return () => clearTimeout(timer);
  }, [on, index]);
  return { beat, done: index === last, skip: () => setBeat(beats[last][0]) };
}
