import type { CampaignState } from '../../../run/campaign';
import { findTally, mapOf } from '../../../run/campaignMap';
import { campaignIcon } from '../campaignIcons';
import './FindsLeft.css';

/** What an area still hides: found over how many there are, ticked once there is nothing more. */
export function FindsLeft({ state, dungeonId, area, className = '' }: { state: CampaignState; dungeonId: string; area: number; className?: string }) {
  const map = mapOf(dungeonId);
  if (!map) return null;
  const { found, left } = findTally(state, map, area);
  return (
    <span className={`xb-finds${left === 0 ? ' is-done' : ''} ${className}`} role="img" aria-label={`${found} of ${found + left} finds found`}>
      <img src={campaignIcon('essenceBox')} alt="" draggable={false} />
      {left === 0 ? '✓' : `${found}/${found + left}`}
    </span>
  );
}
