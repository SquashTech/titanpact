import { useState, type CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { rosterHeroes } from '../../data/content';
import { holdItem, type CampaignState } from '../../run/campaign';
import { formIdFor } from '../../run/progression';
import type { EquipmentDefinition } from '../../run/equipment';
import { playSfx } from '../../audio/sfx';
import { ItemBox, EquipmentIcon } from '../shared/EquipmentBox';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PassiveText } from '../shared/PassiveText';
import { ActiveItemFace } from '../shared/ActiveItemFace';
import { LocketFace } from '../shared/ItemTriggerBadge';
import { getTypeColor } from '../combat/typeColors';

/** A hero's one item slot: tapped, it lists the stash to give from, and takes off what is held. */
export function ItemSlot({ state, rosterId, onChange, withName = false }: { state: CampaignState; rosterId: string; onChange: (next: CampaignState) => void; withName?: boolean }) {
  const entry = state.roster.find((e) => e.rosterId === rosterId)!;
  const held = entry.equipment[0] ? equipment[entry.equipment[0]] ?? null : null;
  const [open, setOpen] = useState(false);
  const stash = [...new Set(state.items)].map((id) => equipment[id]).filter(Boolean);
  const name = rosterHeroes[entry.heroId].name;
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
          <div className="cmp-item-picker" onClick={(e) => e.stopPropagation()}>
            <div className="cmp-item-who">
              <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-item-who-face" />
              <h3 className="cmp-item-who-title">{name}'s item</h3>
              <span className={`cmp-item-who-slot${held ? ' is-full' : ''}`}>{held && <EquipmentIcon item={held} />}</span>
            </div>
            {held && (
              <>
                <ItemCard item={held} />
                <button className="cmp-quiet-button cmp-item-off" onClick={() => give(null)}>
                  Take off
                </button>
              </>
            )}
            {stash.map((item) => (
              <button key={item.id} className="cmp-item-pick" data-item={item.id} onClick={() => give(item.id)}>
                <ItemCard item={item} cta={held ? "Tap to swap" : `Tap to give to ${name}`} />
              </button>
            ))}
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

/** One item as a sticker card: its art on a medallion over a band in its element's colour, then its words. */
export function ItemCard({ item, cta }: { item: EquipmentDefinition; cta?: string }) {
  const passive = !item.active && item.grantsPassiveIds?.length ? passives[item.grantsPassiveIds[0]] : undefined;
  return (
    <span className="cmp-item-card" style={{ '--item-band': getTypeColor(item.requiresType ?? 'Light') } as CSSProperties}>
      <span className="cmp-item-band" />
      <span className="cmp-item-medal">
        <EquipmentIcon item={item} />
      </span>
      <span className="cmp-item-text">
        <span className="cmp-item-name">{item.name}</span>
        {passive && (
          <span className="cmp-item-desc">
            <PassiveText passive={passive} />
          </span>
        )}
        {item.active ? <ActiveItemFace item={item} explained /> : <LocketFace item={item} />}
        {cta && <span className="cmp-item-cta">{cta}</span>}
      </span>
    </span>
  );
}
