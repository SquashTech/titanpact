// The workbench at the camp, once there is something to make on it; never any bigger (docs/exploration.md §3e).
import { useState } from 'react';
import { playSfx } from '../../audio/sfx';
import { CRAFTED_TREASURES } from '../../data/treasures';
import type { CampaignState } from '../../run/campaign';
import { benchBuilt, madeSteps, makeable } from '../../run/treasures';
import { treasureIcon } from './campaignIcons';
import { BENCH_SPOT } from './campYard';
import { TreasurePage } from './TreasurePage';

const SHELF = 6;

export function Workbench({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const [open, setOpen] = useState(false);
  if (!benchBuilt(state)) return null;
  const owned = [...CRAFTED_TREASURES.filter((t) => madeSteps(state.hoard, t.id) > 0).map((t) => t.id), ...state.hoard.found].slice(-SHELF);
  const next = makeable(state.hoard)[0];
  return (
    <>
      <button
        className="yard-bench"
        style={{ left: `${BENCH_SPOT.x / 2}%`, top: `${BENCH_SPOT.y / 4}%`, zIndex: BENCH_SPOT.y + 100 }}
        aria-label={next ? `Workbench, ready to make ${next.name}` : 'Workbench'}
        onClick={(e) => {
          e.stopPropagation();
          playSfx('ui.tap');
          setOpen(true);
        }}
      >
        <svg viewBox="0 0 104 92" aria-hidden="true" stroke="#233041" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path d="M10 3H94V56H10Z" fill="#a8693a" />
          <path d="M15 8H89V51H15Z" fill="#f3d9b0" strokeWidth="2" />
          <path d="M12 66H22V89H12ZM82 66H92V89H82Z" fill="#7c4a2b" />
          <path d="M22 76H82V83H22Z" fill="#7c4a2b" />
          <path d="M3 54H101V68H3Z" fill="#c98a4f" />
          <path d="M6 58H98" stroke="#e8b57c" />
          <path d="M70 52 86 44" stroke="#233041" strokeWidth="7" />
          <path d="M70 52 86 44" stroke="#e0a43a" />
          <path d="M62 46 69 43 75 55 68 58Z" fill="#9fb0bd" strokeWidth="2.5" />
          <path d="M16 50H34L40 56H16Z" fill="#dfe8ee" strokeWidth="2.5" />
        </svg>
        <span className="yard-bench-shelf">
          {owned.map((id) => (
            <img key={id} src={treasureIcon(id)} alt="" draggable={false} />
          ))}
        </span>
        {next && (
          <span className="yard-want">
            <img src={treasureIcon(next.id)} alt="" draggable={false} />
          </span>
        )}
      </button>
      {open && <TreasurePage state={state} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}
