// Tinker and his stall at the camp: there once the first material is, and never any bigger.
import { useState } from 'react';
import { playSfx } from '../../audio/sfx';
import type { CampaignState } from '../../run/campaign';
import { madeSteps, makeable, tinkerHere } from '../../run/treasures';
import { CRAFTED_TREASURES } from '../../data/treasures';
import { HeroPortrait } from '../shared/HeroPortrait';
import { treasureIcon } from './campaignIcons';
import { STALL_SPOT, TINKER_SPOT, type Spot } from './campYard';
import { TreasurePage } from './TreasurePage';

const SHELF = 6;
const at = ({ x, y }: Spot) => ({ left: `${x / 2}%`, top: `${y / 4}%`, zIndex: y + 100 });

export function TinkerStall({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const [open, setOpen] = useState(false);
  if (!tinkerHere(state.hoard)) return null;
  const owned = [...CRAFTED_TREASURES.filter((t) => madeSteps(state.hoard, t.id) > 0).map((t) => t.id), ...state.hoard.found].slice(-SHELF);
  const wants = makeable(state.hoard)[0];
  const show = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSfx('ui.tap');
    setOpen(true);
  };
  return (
    <>
      <button className="yard-stall" style={at(STALL_SPOT)} aria-label="Treasures" onClick={show}>
        <svg viewBox="0 0 96 82" aria-hidden="true" stroke="#233041" strokeWidth="3" strokeLinejoin="round">
          <path d="M8 22H88V78H8Z" fill="#7c4a2b" />
          <path d="M12 24H84V48H12ZM12 51H84V74H12Z" fill="#f3d9b0" strokeWidth="2" />
          <path d="M8 3H88L94 20V24H2V20Z" fill="#fffaf0" />
          <path d="M20 3H36L34 24H14ZM52 3H68L74 24H54Z" fill="#ff6a5a" strokeWidth="2" />
        </svg>
        <span className="yard-stall-shelf">
          {owned.map((id) => (
            <img key={id} src={treasureIcon(id)} alt="" draggable={false} />
          ))}
        </span>
      </button>
      <button className="yard-fig is-doodle" style={at(TINKER_SPOT)} aria-label={wants ? 'Tinker can make something' : 'Tinker'} onClick={show}>
        <span className="yard-body">
          <HeroPortrait heroId="tinker" className="road-big" />
        </span>
        {wants && (
          <span className="yard-over">
            <span className="yard-want">
              <img src={treasureIcon(wants.id)} alt="" draggable={false} />
            </span>
          </span>
        )}
      </button>
      {open && <TreasurePage state={state} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}
