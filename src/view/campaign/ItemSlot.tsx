import { useState, type CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { rosterHeroes } from '../../data/content';
import { holdItem, type CampaignState } from '../../run/campaign';
import type { RosterEntry } from '../../run/state';
import { TYPES } from '../../data/typechart';
import { PlateButton } from '../shared/PlateButton';
import { essenceIcon } from './campaignIcons';
import { formIdFor } from '../../run/progression';
import type { EquipmentDefinition } from '../../run/equipment';
import { playSfx } from '../../audio/sfx';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PassiveText } from '../shared/PassiveText';
import { ActiveItemFace } from '../shared/ActiveItemFace';
import { LocketFace } from '../shared/ItemTriggerBadge';
import { getTypeColor } from '../combat/typeColors';

const elementOf = (item: EquipmentDefinition): string => item.requiresType ?? 'Basic';
const bandOf = (item: EquipmentDefinition) => ({ '--item-band': getTypeColor(item.requiresType ?? 'Light') }) as CSSProperties;

/** The item a hero holds, as a medallion on its card's corner, or an empty ring while any item could be given; tapped, the picker. */
export function HeldMark({ state, entry, onChange }: { state: CampaignState; entry: RosterEntry; onChange: (next: CampaignState) => void }) {
  const [open, setOpen] = useState(false);
  const item = entry.equipment[0] ? equipment[entry.equipment[0]] : undefined;
  const giveable = state.items.length > 0 || state.roster.some((e) => e.rosterId !== entry.rosterId && e.equipment.length > 0);
  if (!item && !giveable) return null;
  return (
    <>
      <button className={`cmp-held-mark${item ? '' : ' is-empty'}`} style={item ? bandOf(item) : undefined} aria-label={item ? item.name : 'No item'} onClick={() => setOpen(true)}>
        {item && <EquipmentIcon item={item} />}
      </button>
      {open && <ItemPicker state={state} rosterId={entry.rosterId} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}

/** A hero's one item slot, the medallion and its name; tapped, the picker. */
export function ItemSlot({ state, rosterId, onChange }: { state: CampaignState; rosterId: string; onChange: (next: CampaignState) => void }) {
  const [open, setOpen] = useState(false);
  const entry = state.roster.find((e) => e.rosterId === rosterId)!;
  const held = entry.equipment[0] ? equipment[entry.equipment[0]] ?? null : null;
  return (
    <>
      <button className={`cmp-item-medal-slot${held ? '' : ' is-empty'}`} style={held ? bandOf(held) : undefined} aria-label={held ? held.name : 'No item'} onClick={() => setOpen(true)}>
        <span className="cmp-item-slot-name">{held ? held.name : 'No item'}</span>
        <span className="cmp-item-medal-face">{held && <EquipmentIcon item={held} />}</span>
      </button>
      {open && <ItemPicker state={state} rosterId={rosterId} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The stash, and what other heroes hold, as a grid by element; a tapped item rises as its card to give. */
function ItemPicker({ state, rosterId, onChange, onClose }: { state: CampaignState; rosterId: string; onChange: (next: CampaignState) => void; onClose: () => void }) {
  const entry = state.roster.find((e) => e.rosterId === rosterId)!;
  const held = entry.equipment[0] ? equipment[entry.equipment[0]] ?? null : null;
  const stash = [...new Set(state.items)].map((id) => equipment[id]).filter(Boolean);
  const pool: { item: EquipmentDefinition; holder?: RosterEntry }[] = [
    ...stash.map((item) => ({ item })),
    ...state.roster.filter((e) => e.rosterId !== rosterId && equipment[e.equipment[0]]).map((e) => ({ item: equipment[e.equipment[0]], holder: e })),
  ];
  const elements = TYPES.filter((t) => pool.some(({ item }) => elementOf(item) === t));
  const own = rosterHeroes[entry.heroId].types[0];
  const [chosen, setChosen] = useState<string | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const shown = elements.length > 1 ? filter ?? (elements.includes(own as (typeof TYPES)[number]) ? own : 'all') : 'all';
  const name = rosterHeroes[entry.heroId].name;
  const pick = pool.find(({ item }) => item.id === chosen);
  const close = onClose;
  const give = (itemId: string | null) => {
    playSfx('equip');
    onChange(holdItem(state, rosterId, itemId));
    close();
  };

  return (
    <div
      className="log-overlay cmp-item-picker-veil"
      onClick={(e) => {
        e.stopPropagation();
        close();
      }}
    >
      <div className="cmp-item-picker" onClick={(e) => e.stopPropagation()}>
        <div className="cmp-item-who">
          <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-item-who-face" />
          <h3 className="cmp-item-who-title">{name}'s item</h3>
          <button className={`cmp-item-who-slot${held ? ' is-full' : ''}`} onClick={() => setChosen(null)}>
            {held && <EquipmentIcon item={held} />}
          </button>
        </div>
        {elements.length > 1 && (
          <div className="cmp-item-chips">
            <button className={`cmp-item-chip is-all${shown === 'all' ? ' is-on' : ''}`} onClick={() => setFilter('all')}>
              All
            </button>
            {elements.map((t) => (
              <button key={t} className={`cmp-item-chip${shown === t ? ' is-on' : ''}`} aria-label={t} onClick={() => setFilter(t)}>
                <img src={essenceIcon(t)} alt="" draggable={false} />
              </button>
            ))}
          </div>
        )}
        {pool.length > 0 && (
          <div className="cmp-item-grid">
            {pool
              .filter(({ item }) => shown === 'all' || elementOf(item) === shown)
              .map(({ item, holder }) => (
                <button key={item.id} className={`cmp-item-tile${chosen === item.id ? ' is-on' : ''}`} data-item={item.id} style={bandOf(item)} aria-label={item.name} onClick={() => setChosen(chosen === item.id ? null : item.id)}>
                  <EquipmentIcon item={item} />
                  {holder && <HeroPortrait heroId={holder.heroId} pathId={formIdFor(holder)} className="cmp-item-holder" />}
                </button>
              ))}
          </div>
        )}
        {pick ? (
          <div className="cmp-item-chosen" key={pick.item.id}>
            <ItemCard item={pick.item} />
            {pick.holder && (
              <span className="cmp-item-from">
                <HeroPortrait heroId={pick.holder.heroId} pathId={formIdFor(pick.holder)} className="cmp-item-from-face" />
                {rosterHeroes[pick.holder.heroId].name} will have no item.
              </span>
            )}
            <PlateButton className="cmp-item-give" onClick={() => give(pick.item.id)}>
              Give to {name}
            </PlateButton>
          </div>
        ) : held ? (
          <div className="cmp-item-chosen">
            <ItemCard item={held} />
            <button className="cmp-quiet-button cmp-item-off" onClick={() => give(null)}>
              Take off
            </button>
          </div>
        ) : (
          pool.length === 0 && <p className="cmp-line">No items yet.</p>
        )}
        <button className="cmp-quiet-button" onClick={close}>
          Back
        </button>
      </div>
    </div>
  );
}

/** One item as a sticker card: its art on a medallion over a band in its element's colour, then its words. */
export function ItemCard({ item }: { item: EquipmentDefinition }) {
  const passive = !item.active && item.grantsPassiveIds?.length ? passives[item.grantsPassiveIds[0]] : undefined;
  return (
    <span className="cmp-item-card" style={bandOf(item)}>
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
      </span>
    </span>
  );
}

/** Every item the account owns, by element, a holder's face on its corner; a tapped item rises as its card, the heroes beneath to give it to. */
export function ItemsTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const owned: { item: EquipmentDefinition; holder?: RosterEntry }[] = [
    ...[...new Set(state.items)].map((id) => equipment[id]).filter(Boolean).map((item) => ({ item })),
    ...state.roster.filter((e) => equipment[e.equipment[0]]).map((e) => ({ item: equipment[e.equipment[0]], holder: e })),
  ];
  const elements = TYPES.filter((t) => owned.some(({ item }) => elementOf(item) === t));
  const [filter, setFilter] = useState<string>('all');
  const [chosen, setChosen] = useState<string | null>(null);
  const pick = owned.find(({ item }) => item.id === chosen);
  const heroes = [...state.party.map((id) => state.roster.find((e) => e.rosterId === id)!), ...state.roster.filter((e) => !state.party.includes(e.rosterId))];
  const give = (rosterId: string | null) => {
    playSfx('equip');
    onChange(rosterId === null ? holdItem(state, pick!.holder!.rosterId, null) : holdItem(state, rosterId, pick!.item.id));
    setChosen(null);
  };

  return (
    <div className="cmp-tab-page cmp-items-page">
      <h2 className="cmp-title">Items</h2>
      {elements.length > 1 && (
        <div className="cmp-item-chips">
          <button className={`cmp-item-chip is-all${filter === 'all' ? ' is-on' : ''}`} onClick={() => setFilter('all')}>
            All
          </button>
          {elements.map((t) => (
            <button key={t} className={`cmp-item-chip${filter === t ? ' is-on' : ''}`} aria-label={t} onClick={() => setFilter(t)}>
              <img src={essenceIcon(t)} alt="" draggable={false} />
            </button>
          ))}
        </div>
      )}
      {elements
        .filter((t) => filter === 'all' || filter === t)
        .map((t) => (
          <section key={t} className="cmp-items-group">
            <h3 className="cmp-items-head">
              <img src={essenceIcon(t)} alt="" draggable={false} />
              {t}
            </h3>
            <div className="cmp-item-grid">
              {owned
                .filter(({ item }) => elementOf(item) === t)
                .map(({ item, holder }) => (
                  <button key={item.id} className="cmp-item-tile" data-item={item.id} style={bandOf(item)} aria-label={item.name} onClick={() => setChosen(item.id)}>
                    <EquipmentIcon item={item} />
                    {holder && <HeroPortrait heroId={holder.heroId} pathId={formIdFor(holder)} className="cmp-item-holder" />}
                  </button>
                ))}
            </div>
          </section>
        ))}
      {owned.length === 0 && <p className="cmp-line">No items yet.</p>}
      {pick && (
        <div className="log-overlay cmp-item-picker-veil" onClick={() => setChosen(null)}>
          <div className="cmp-item-picker" data-coach-keep onClick={(e) => e.stopPropagation()}>
            <ItemCard item={pick.item} />
            <h3 className="cmp-items-give-head">Give to</h3>
            <div className="cmp-items-heroes">
              {heroes.map((e) => {
                const theirs = e.equipment[0] ? equipment[e.equipment[0]] : undefined;
                const holds = e === pick.holder;
                return (
                  <button key={e.rosterId} className={`cmp-items-hero${holds ? ' is-holder' : ''}`} data-roster={e.rosterId} disabled={holds} aria-label={rosterHeroes[e.heroId].name} onClick={() => give(e.rosterId)}>
                    <HeroPortrait heroId={e.heroId} pathId={formIdFor(e)} className="cmp-items-hero-face" />
                    {theirs && (
                      <span className="cmp-items-hero-item" style={bandOf(theirs)}>
                        <EquipmentIcon item={theirs} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {pick.holder && (
              <button className="cmp-quiet-button cmp-item-off" onClick={() => give(null)}>
                Take it off {rosterHeroes[pick.holder.heroId].name}
              </button>
            )}
            <button className="cmp-quiet-button" onClick={() => setChosen(null)}>
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
