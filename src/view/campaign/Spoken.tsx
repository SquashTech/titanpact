// A line of dialogue said a letter at a time. The whole line holds its space from the start, so nothing reflows.
import { useEffect, useState } from 'react';
import { playSfx } from '../../audio/sfx';

const LETTER_MS = 26;
const PAUSE_MS: Record<string, number> = { '.': 260, '!': 260, '?': 260, ':': 180, ',': 120 };

/** Counts a line out while `on`; `finish` says the rest at once. */
export function useSpoken(line: string | null, on = true) {
  const [said, setSaid] = useState({ line, count: 0 });
  const count = said.line === line ? said.count : 0;
  const length = line?.length ?? 0;
  const done = count >= length;
  useEffect(() => {
    if (!line || !on || done) return;
    const last = line[count - 1];
    const timer = setTimeout(() => {
      if (count % 4 === 0) playSfx('ui.move', { gain: 0.25 });
      setSaid({ line, count: count + 1 });
    }, LETTER_MS + (line[count] === ' ' ? PAUSE_MS[last] ?? 0 : 0));
    return () => clearTimeout(timer);
  }, [line, on, count, done]);
  return { count, done, finish: () => setSaid({ line, count: length }) };
}

export type Speech = ReturnType<typeof useSpoken>;

export function SpokenLine({ line, count }: { line: string; count: number }) {
  return (
    <span aria-label={line}>
      “{line.slice(0, count)}{count < line.length ? <span className="qar-unsaid">{line.slice(count)}”</span> : '”'}
    </span>
  );
}
