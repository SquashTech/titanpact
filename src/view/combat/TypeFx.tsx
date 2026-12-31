import { useEffect, useState, type CSSProperties } from 'react';
import { getTypeColorRgb } from './typeColors';
import { ElementGlyph } from '../shared/elementIcons';

/**
 * A grant or a broadside landing on a figure (buildBeats' BeatFx). A foe struck by an element gets
 * particles instead (MoveFxLayer).
 *   `buff`       — the one universal grant animation for a target on the caster's own side, tinted by
 *                  the type and lifting its glyph, so the colour says what was granted.
 *   `cannonball` — Broadside's volley (buildBeats' PASSIVE_FX): iron shot arcing in from off the near
 *                  edge, one <i> per ball ACTUALLY fired (`count`), so the picture is the number.
 * Pure CSS (styles.css "Type FX"); the particles are bare <i>s numbered by `--i`.
 */

const BUFF_PARTICLES = 6;

/** A broadside with no count to read (a fixture, an old save's event): one ball rather than none. */
const CANNONBALL_FALLBACK = 1;
/** However full the magazine gets, the fan has to stay inside the figure's stage. */
const CANNONBALL_MAX = 6;

/** Past the longest animation and its stagger, so nothing is unmounted mid-fade. */
const TYPE_FX_MS = 1400;

export function TypeFx({ type, kind, count }: { type: string; kind: 'element' | 'buff' | 'cannonball'; count?: number }) {
  const [live, setLive] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLive(false), TYPE_FX_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (!live || kind === 'element') return null;
  const buff = kind === 'buff';
  const shots = Math.max(1, Math.min(CANNONBALL_MAX, count ?? CANNONBALL_FALLBACK));
  const particles = buff ? BUFF_PARTICLES : shots;
  return (
    <div
      className={`type-fx type-fx-${kind}`}
      /* --n on the container too: the impact ring waits for the LAST ball, whatever the count. */
      style={{ '--fx-rgb': getTypeColorRgb(type), '--n': particles } as CSSProperties}
      aria-hidden="true"
    >
      {Array.from({ length: particles }, (_, i) => (
        <i key={i} style={{ '--i': i, '--n': particles } as CSSProperties} />
      ))}
      {buff && (
        <span className="type-fx-glyph">
          <ElementGlyph type={type} />
        </span>
      )}
    </div>
  );
}
