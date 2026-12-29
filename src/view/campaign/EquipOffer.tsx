import { useState, type CSSProperties } from 'react';
import { moves } from '../../data/moves';
import { rosterHeroes } from '../../data/content';
import { swapMove, type CampaignState } from '../../run/campaign';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveButtonReplica } from '../shared/MoveTile';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { getTypeColor } from '../combat/typeColors';
import { overlayHost } from '../shared/overlayHost';
import { createPortal } from 'react-dom';
import { casterOf } from './EssenceTab';
import { closeOnTap, TapToClose } from './TapToClose';
import './equipOffer.css';

const SWAP_MS = 520;

/** A move just bought by a hero already carrying four: put it in now, over the one tapped, or leave it known. */
export function EquipOffer({ state, entry, moveId, onChange, onDone }: { state: CampaignState; entry: RosterEntry; moveId: string; onChange: (next: CampaignState) => void; onDone: () => void }) {
  const [out, setOut] = useState<string | null>(null);
  const [read, setRead] = useState<string | null>(null);
  // The four as they stood when the offer came up, so the row leaving is still there to watch go.
  const [kit] = useState(entry.unlockedMoveIds);
  const caster = casterOf(entry);
  const hero = rosterHeroes[entry.heroId];

  const swap = (id: string) => {
    if (out) return;
    setOut(id);
    playSfx('card.flip');
    onChange(swapMove(state, entry.rosterId, id, moveId));
    window.setTimeout(onDone, SWAP_MS);
  };

  return createPortal(
    <div className="log-overlay cmp-equip-veil">
      <div className={`cmp-equip${out ? ' is-swapping' : ''}`} role="dialog" aria-label={`${hero.name} learned ${moves[moveId].name}`} style={{ '--el': getTypeColor(moves[moveId].type) } as CSSProperties}>
        <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-equip-hero" />
        <h3 className="cmp-equip-title">{hero.name} learned a move!</h3>
        <div className="cmp-equip-new">
          <MoveButtonReplica move={moves[moveId]} caster={caster} onClick={() => setRead(moveId)} onLongPress={() => setRead(moveId)} />
        </div>
        <span className="cmp-equip-ask">Use it in battle instead of…</span>
        <div className="cmp-equip-kit">
          {kit.map((id) => (
            <span key={id} className={`cmp-equip-row${out === id ? ' is-out' : ''}`}>
              <MoveButtonReplica move={moves[out === id ? moveId : id]} caster={caster} onClick={() => swap(id)} onLongPress={() => setRead(id)} />
            </span>
          ))}
        </div>
        <button className="cmp-btn cmp-equip-later" onClick={onDone} disabled={!!out}>
          Not now
        </button>
      </div>
      {read && (
        <div className="log-overlay" onClick={closeOnTap(() => setRead(null))}>
          <div className="log-panel move-popup-panel cmp-board-detail">
            <MoveDetailCard move={moves[read]} caster={caster} />
            <TapToClose />
          </div>
        </div>
      )}
    </div>,
    overlayHost(),
  );
}
