import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { rosterHeroes } from '../../data/content';
import { holdItem, type CampaignState } from '../../run/campaign';
import type { RosterEntry } from '../../run/state';
import { TYPES } from '../../data/typechart';
import { BigKey } from '../shared/BigKey';
import { burst, pointIn, squashPunch } from '../shared/juice';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { essenceIcon } from './campaignIcons';
import { formIdFor } from '../../run/progression';
import type { EquipmentDefinition } from '../../run/equipment';
import { playSfx } from '../../audio/sfx';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PassiveText } from '../shared/PassiveText';
import { ActiveItemFace } from '../shared/ActiveItemFace';
import { LocketFace } from '../shared/ItemTriggerBadge';
import { ItemStickerRing } from '../shared/ItemRecipe';
import { overlayHost } from '../shared/overlayHost';
import { getTypeColor } from '../combat/typeColors';
import './StarterCard.css';
import './itemGift.css';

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
      <button className={`cmp-held-mark${item ? '' : ' is-empty'}${!item && state.items.length > 0 ? ' is-ready' : ''}`} style={item ? bandOf(item) : undefined} aria-label={item ? item.name : 'No item'} onClick={() => setOpen(true)}>
        {item && <EquipmentIcon item={item} />}
      </button>
      {open && createPortal(<ItemPicker state={state} rosterId={entry.rosterId} onChange={onChange} onClose={() => setOpen(false)} />, overlayHost())}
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
      {open && createPortal(<ItemPicker state={state} rosterId={rosterId} onChange={onChange} onClose={() => setOpen(false)} />, overlayHost())}
    </>
  );
}

/** How long a given item is celebrated before the page closes on its own. */
const GIVEN_MS = 1700;

/** A page for one hero's item: the hero on a stage with the item beside it, what that item does, then everything there is to give. */
function ItemPicker({ state, rosterId, onChange, onClose }: { state: CampaignState; rosterId: string; onChange: (next: CampaignState) => void; onClose: () => void }) {
  const entry = state.roster.find((e) => e.rosterId === rosterId)!;
  const hero = rosterHeroes[entry.heroId];
  const held = entry.equipment[0] ? equipment[entry.equipment[0]] ?? null : null;
  const stash = [...new Set(state.items)].map((id) => equipment[id]).filter(Boolean);
  const pool: { item: EquipmentDefinition; holder?: RosterEntry }[] = [
    ...stash.map((item) => ({ item })),
    ...state.roster.filter((e) => e.rosterId !== rosterId && equipment[e.equipment[0]]).map((e) => ({ item: equipment[e.equipment[0]], holder: e })),
  ];
  const elements = TYPES.filter((t) => pool.some(({ item }) => elementOf(item) === t));
  // The very first item is left for the player to tap (lessons.tsx).
  const [chosen, setChosen] = useState<string | null>(held || state.roster.every((e) => e.equipment.length === 0) ? null : stash[0]?.id ?? null);
  const [filter, setFilter] = useState<string>('all');
  const [given, setGiven] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const pick = given ? undefined : pool.find(({ item }) => item.id === chosen);
  const seen = pick?.item ?? held;

  useEffect(() => {
    if (!given) return;
    const root = page.current;
    const medal = root?.querySelector('.cmp-gift-medal');
    const figure = root?.querySelector('.cmp-gift-hero');
    if (root && medal && figure && !prefersReducedMotion()) {
      const from = pointIn(medal, root);
      const to = pointIn(figure, root);
      medal.animate([{ translate: '0 0' }, { translate: '12px -26px', offset: 0.3 }, { translate: `${to.x - from.x}px ${to.y - from.y}px`, scale: '0.5', offset: 0.62 }, { translate: '0 0', scale: '1' }], { duration: 720, easing: 'ease-in-out' });
      const land = window.setTimeout(() => {
        squashPunch(figure, 1.2);
        burst(root, to, getTypeColor(held?.requiresType ?? hero.types[0]), 16);
      }, 440);
      const close = window.setTimeout(onClose, GIVEN_MS);
      return () => [land, close].forEach(clearTimeout);
    }
    const close = window.setTimeout(onClose, GIVEN_MS);
    return () => clearTimeout(close);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [given]);

  const give = (itemId: string) => {
    playSfx('equip');
    setGiven(true);
    onChange(holdItem(state, rosterId, itemId));
  };
  const takeOff = () => {
    playSfx('equip');
    setChosen(null);
    onChange(holdItem(state, rosterId, null));
  };

  return (
    <div ref={page} className={`cmp-gift${given ? ' is-given' : ''}`} style={{ '--hero-el': getTypeColor(hero.types[0]), ...(seen ? bandOf(seen) : {}) } as CSSProperties} onClick={(e) => (e.stopPropagation(), given && onClose())}>
      <div className="cmp-gift-stage">
        <span className="cmp-gift-rays" aria-hidden="true" />
        <button className="stc-back" aria-label="Back" onClick={onClose}>
          ‹
        </button>
        <h3 className="cmp-gift-title">{given && held ? `${hero.name} got the ${held.name}!` : `${hero.name}'s item`}</h3>
        <span className="cmp-gift-ground" aria-hidden="true" />
        <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-gift-hero" />
        <span className={`cmp-gift-medal${seen ? '' : ' is-empty'}${pick ? ' is-offer' : ''}`}>
          {seen && <ItemStickerRing key={seen.id} item={seen} className="cmp-gift-ring" />}
        </span>
      </div>
      {seen && (
        <div className="cmp-gift-card" key={seen.id}>
          <span className="cmp-gift-name">{seen.name}</span>
          <ItemWords item={seen} explained />
          {pick?.holder && (
            <span className="cmp-gift-from">
              <HeroPortrait heroId={pick.holder.heroId} pathId={formIdFor(pick.holder)} className="cmp-gift-from-face" />
              {rosterHeroes[pick.holder.heroId].name} {held ? `takes the ${held.name}.` : 'will have no item.'}
            </span>
          )}
        </div>
      )}
      <div className="cmp-gift-stash">
        {elements.length > 1 && (
          <div className="cmp-gift-chips">
            <button className={`cmp-gift-chip is-all${filter === 'all' ? ' is-on' : ''}`} onClick={() => setFilter('all')}>
              All
            </button>
            {elements.map((t) => (
              <button key={t} className={`cmp-gift-chip${filter === t ? ' is-on' : ''}`} aria-label={t} onClick={() => setFilter(t)}>
                <img src={essenceIcon(t)} alt="" draggable={false} />
              </button>
            ))}
          </div>
        )}
        <div className="cmp-gift-grid">
          {pool
            .filter(({ item }) => filter === 'all' || elementOf(item) === filter)
            .map(({ item, holder }) => (
              <button key={`${item.id}-${holder?.rosterId ?? ''}`} className={`cmp-item-tile${chosen === item.id ? ' is-on' : ''}`} data-item={item.id} style={bandOf(item)} onClick={() => setChosen(chosen === item.id && held ? null : item.id)}>
                <span className="cmp-item-tile-art">
                  <EquipmentIcon item={item} />
                </span>
                <span className="cmp-item-tile-name">{item.name}</span>
                {holder && <HeroPortrait heroId={holder.heroId} pathId={formIdFor(holder)} className="cmp-item-holder" />}
              </button>
            ))}
          {pool.length === 0 && !held && <p className="cmp-line">No items yet.</p>}
        </div>
      </div>
      <div className="cmp-gift-foot">
        {pick ? (
          <BigKey className="cmp-item-give" onClick={() => give(pick.item.id)}>
            Give to {hero.name}
          </BigKey>
        ) : (
          held && !given && (
            <button className="cmp-quiet-button" onClick={takeOff}>
              Take off
            </button>
          )
        )}
      </div>
    </div>
  );
}

/** What an item does, in its own words. */
function ItemWords({ item, explained = false }: { item: EquipmentDefinition; explained?: boolean }) {
  const passive = !item.active && item.grantsPassiveIds?.length ? passives[item.grantsPassiveIds[0]] : undefined;
  return (
    <>
      {passive && (
        <span className="cmp-item-desc">
          <PassiveText passive={passive} />
        </span>
      )}
      {item.active ? <ActiveItemFace item={item} explained={explained} recipe={!explained} /> : <LocketFace item={item} />}
    </>
  );
}

/** One item as a sticker card: its art on a medallion over a band in its element's colour, then its words. */
export function ItemCard({ item }: { item: EquipmentDefinition }) {
  return (
    <span className="cmp-item-card" style={bandOf(item)}>
      <span className="cmp-item-band" />
      <ItemStickerRing item={item} className="cmp-item-medal" />
      <span className="cmp-item-text">
        <span className="cmp-item-name">{item.name}</span>
        <ItemWords item={item} />
      </span>
    </span>
  );
}
