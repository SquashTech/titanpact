import { rosterHeroes } from '../../../data/content';
import type { CampaignState } from '../../../run/campaign';
import type { Dungeon } from '../../../data/dungeons';
import { knownGates, mapOf } from '../../../run/campaignMap';
import { essenceIcon } from '../campaignIcons';
import './FindsLeft.css';

/** The roadblocks met in an area and still shut, each as the hero it asks for; green once one is ready. */
export function Roadblocks({ state, dungeon, area }: { state: CampaignState; dungeon: Dungeon; area: number }) {
  const map = mapOf(dungeon.id);
  const gates = map ? knownGates(state, rosterHeroes, dungeon, map).filter((g) => g.area === area) : [];
  if (gates.length === 0) return null;
  return (
    <span className="xb-gates">
      {gates.map((g) => (
        <span key={g.id} className={`xb-gate${g.can ? ' is-ready' : ''}`} role="img" aria-label={`${g.name}: ${g.needs}${g.level ? `, level ${g.level}` : ''}${g.can ? ', you can open it now' : ''}`}>
          <img src={essenceIcon(g.needs)} alt="" draggable={false} />
          {g.level}
        </span>
      ))}
    </span>
  );
}
