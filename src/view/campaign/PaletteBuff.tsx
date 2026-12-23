import type { PALETTE_BUFFS } from '../../data/looks';
import { STAT_COLORS, STAT_LABELS, StatGlyph } from '../shared/StatBars';

/** A Palette's permanent buff as a tag: the stat's own colour, mark and amount. */
export function PaletteBuff({ buff, off = false }: { buff: (typeof PALETTE_BUFFS)[number]; off?: boolean }) {
  return (
    <span className={`cmp-buff${off ? ' is-off' : ''}`}>
      <span style={off ? undefined : { color: STAT_COLORS[buff.stat] }}>
        <StatGlyph stat={buff.stat} tone="inherit" />
      </span>
      +{buff.amount} {STAT_LABELS[buff.stat]}
    </span>
  );
}
