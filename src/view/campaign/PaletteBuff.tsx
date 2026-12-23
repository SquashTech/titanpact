import { looks } from '../../data/looks';
import { STAT_ORDER, type StatKey } from '../../engine/content';
import { STAT_COLORS, STAT_LABELS, StatGlyph } from '../shared/StatBars';

/** The stats a Palette raises, in the sheet's order. */
export function paletteStats(lookId: string): { stat: StatKey; amount: number }[] {
  return STAT_ORDER.flatMap((stat) => (looks[lookId].grants[stat] ? [{ stat, amount: looks[lookId].grants[stat]! }] : []));
}

/** A Palette's permanent buff as a tag: each stat's own colour, mark and amount. */
export function PaletteBuff({ lookId, off = false }: { lookId: string; off?: boolean }) {
  return (
    <span className={`cmp-buff${off ? ' is-off' : ''}`}>
      {paletteStats(lookId).map(({ stat, amount }) => (
        <span key={stat} className="cmp-buff-stat">
          <span style={off ? undefined : { color: STAT_COLORS[stat] }}>
            <StatGlyph stat={stat} tone="inherit" />
          </span>
          +{amount} <span className="cmp-buff-name">{STAT_LABELS[stat]}</span>
        </span>
      ))}
    </span>
  );
}
