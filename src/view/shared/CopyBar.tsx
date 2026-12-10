import { MAX_RANK, RANK_COPIES, rankOf, rankProgress } from '../../run/ranks';
import './copyBar.css';

/** What the bar draws, when the caller is animating it rather than reading a count (CopyDeal). */
export interface CopyBarView {
  rank: number;
  into: number;
  need: number;
}

/**
 * A hero's copies as Clash Royale's card bar: its rank on a star at the left, the copies toward the
 * next rank in the track. `gain` stripes what a pick would add; a gain that would rank the hero up
 * turns the bar green with an arrow, as a card ready to upgrade does.
 */
export function CopyBar({ copies: heldCopies, gain: offered = 0, view, className }: { copies: number; gain?: number; view?: CopyBarView; className?: string }) {
  // A hero not yet held is drawn as it would join: its first copy brings it in at rank 1 and fills nothing.
  const copies = Math.max(heldCopies, RANK_COPIES[0]);
  const gain = Math.max(0, offered - (copies - heldCopies));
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
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 1.5l3.2 6.8 7.3.9-5.4 5 1.4 7.3L12 17.9l-6.5 3.6 1.4-7.3-5.4-5 7.3-.9z" />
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
