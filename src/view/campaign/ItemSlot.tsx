import { useState } from 'react';
import { equipment } from '../../data/equipment';
import { rosterHeroes } from '../../data/content';
import { holdItem, type CampaignState } from '../../run/campaign';
import { playSfx } from '../../audio/sfx';
import { ItemBox, ItemReadout } from '../shared/EquipmentBox';

/** A hero's one item slot: tapped, it lists the stash to give from, and takes off what is held. */
export function ItemSlot({ state, rosterId, onChange, withName = false }: { state: CampaignState; rosterId: string; onChange: (next: CampaignState) => void; withName?: boolean }) {
  const entry = state.roster.find((e) => e.rosterId === rosterId)!;
  const held = entry.equipment[0] ? equipment[entry.equipment[0]] ?? null : null;
  const [open, setOpen] = useState(false);
  const stash = [...new Set(state.items)].map((id) => equipment[id]).filter(Boolean);
  const give = (itemId: string | null) => {
    playSfx('equip');
    onChange(holdItem(state, rosterId, itemId));
    setOpen(false);
  };

  return (
    <>
      <span className="cmp-item-slot-wrap">
        <ItemBox item={held} className="cmp-item-slot" sfx="none" onTap={() => setOpen(true)} />
        {withName && <span className="cmp-item-slot-name">{held ? held.name : 'No item'}</span>}
      </span>
      {open && (
        <div
          className="log-overlay cmp-item-picker-veil"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div className="log-panel options-panel is-gilt-sheet cmp-item-picker" onClick={(e) => e.stopPropagation()}>
            <h3 className="gilt-dialog-title">{rosterHeroes[entry.heroId].name}'s item</h3>
            {held && (
              <div className="cmp-item-held">
                <ItemReadout item={held} />
                <button className="cmp-quiet-button cmp-item-off" onClick={() => give(null)}>
                  Take off
                </button>
              </div>
            )}
            {stash.length > 0 && (
              <div className="cmp-item-stash">
                {stash.map((item) => (
                  <button key={item.id} className="cmp-item-pick" data-item={item.id} onClick={() => give(item.id)}>
                    <ItemReadout item={item} />
                  </button>
                ))}
              </div>
            )}
            {!held && stash.length === 0 && <p className="cmp-line">No items yet.</p>}
            <button className="cmp-quiet-button" onClick={() => setOpen(false)}>
              Back
            </button>
          </div>
        </div>
      )}
    </>
  );
}
