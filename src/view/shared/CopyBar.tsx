import { MAX_RANK, rankOf, rankProgress } from '../../run/ranks';
import './copyBar.css';

/** What the bar draws, when the caller is animating it rather than reading a count (CopyDeal). */
export interface CopyBarView {
  rank: number;
  into: number;
  need: number;
}

/**
 * A hero's copies as Clash Royale's card bar: its rank on a shield crest at the left, the copies toward the
 * next rank in the track. `gain` stripes what a pick would add; a gain that would rank the hero up
 * turns the bar green with an arrow, as a card ready to upgrade does.
 */
export function CopyBar({ copies, gain = 0, view, className }: { copies: number; gain?: number; view?: CopyBarView; className?: string }) {
  const { rank, into, need } = view ?? rankProgress(copies);
  const max = rank >= MAX_RANK;
  const ready = !view && gain > 0 && rankOf(copies + gain) > rank;
  const held = max ? need : Math.min(into, need);
  const ghost = max ? 0 : Math.max(0, Math.min(into + gain, need) - held);
  const pct = (n: number) => `${(n / need) * 100}%`;
  return (
    <span
      className={['copy-bar', max ? 'is-max' : '', ready ? 'is-ready' : '', held >= need && !max ? 'is-full' : '', className ?? ''].filter(Boolean).join(' ')}
      aria-label={max ? `Rank ${rank}, the highest` : `Rank ${rank}, ${into} of ${need} copies to the next`}
    >
      <span className="copy-bar-rank" key={rank}>
        {/* A shield crest, ink with a gold rim and numeral (all gold at the top rank): a rank
            insignia, apart in shape and colour from the blue Mana coin the fight shows. */}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="copy-bar-rank-body" d="M12 1.8l8.6 3v6.4c0 5.2-3.6 9.2-8.6 11.1-5-1.9-8.6-5.9-8.6-11.1V4.8z" />
          <path className="copy-bar-rank-rim" d="M12 4.4l6.1 2.1v4.7c0 3.8-2.5 6.8-6.1 8.4-3.6-1.6-6.1-4.6-6.1-8.4V6.5z" />
        </svg>
        <b>{rank}</b>
      </span>
      <span className="copy-bar-track">
        <span className="copy-bar-fill" style={{ width: pct(held) }} />
        {ghost > 0 && <span className="copy-bar-ghost" style={{ left: pct(held), width: pct(ghost) }} />}
        <span className="copy-bar-count">{max ? 'MAX' : ready ? '▲' : `${Math.min(into + gain, need)}/${need}`}</span>
      </span>
    </span>
  );
}
