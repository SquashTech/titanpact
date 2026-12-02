import type { CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { StatGlyph } from '../shared/statIcons';
import './activeItems.css';

/** An item as the console draws it: its uses an act, and those left when it is on the field. */
export interface ItemUsesSource {
  itemId: string;
  uses: number;
  /** Uses left this act; omitted off the field, where the item is drawn full. */
  left?: number;
}

const RING_R = 11;
const RING_C = 2 * Math.PI * RING_R;

const leftOf = (item: ItemUsesSource) => (item.left === undefined ? item.uses : Math.max(0, Math.min(item.uses, item.left)));
const fractionOf = (item: ItemUsesSource) => (item.uses <= 0 ? 0 : leftOf(item) / item.uses);

/** An item's uses this act, a pip each, spent ones hollow. */
export function UsePips({ item, className }: { item: ItemUsesSource; className?: string }) {
  const left = leftOf(item);
  return (
    <span className={['item-uses', className].filter(Boolean).join(' ')} title={`${left} of ${item.uses} uses left`}>
      {Array.from({ length: item.uses }, (_, i) => (
        <i key={i} className={`item-use${i < left ? '' : ' is-spent'}`} />
      ))}
    </span>
  );
}

/** A seat's item ringed by the uses it has left; lit while it has one. */
export function ItemChargeRing({ item, className }: { item: ItemUsesSource; className?: string }) {
  const def = equipment[item.itemId];
  const fraction = fractionOf(item);
  const full = fraction > 0;
  return (
    <span
      className={['item-charge-ring', full ? 'is-full' : '', className].filter(Boolean).join(' ')}
      style={{ '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      role="img"
      aria-label={full ? `${def?.name ?? 'Item'}, ${leftOf(item)} uses left` : `${def?.name ?? 'Item'}, no uses left`}
    >
      <svg className="item-charge-ring-svg" viewBox="0 0 26 26" aria-hidden="true" focusable="false">
        <circle className="item-charge-ring-track" cx="13" cy="13" r={RING_R} />
        <circle className="item-charge-ring-fill" cx="13" cy="13" r={RING_R} strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - fraction)} />
      </svg>
      <EquipmentIcon item={def ?? null} className="item-charge-ring-icon" />
    </span>
  );
}

/**
 * The console's fourth key, a coin like its neighbours: the item's silhouette, ringed by the uses it
 * has left. A press opens the item's move in place of the hero's own.
 */
export function ItemKey({
  item,
  armed,
  open,
  unguided,
  onToggle,
}: {
  item: ItemUsesSource | undefined;
  armed: boolean;
  /** The item's move is showing in place of the hero's. */
  open: boolean;
  unguided: boolean;
  onToggle: () => void;
}) {
  const def = item ? equipment[item.itemId] : undefined;
  const fraction = item ? fractionOf(item) : 0;
  const full = fraction > 0;
  return (
    <button
      className={['bottom-action', 'bottom-action-primary', 'bottom-action-bag', 'item-key', full ? 'is-full' : 'is-charging', armed ? 'is-armed' : '', open ? 'selected' : '', unguided ? 'is-unguided' : '']
        .filter(Boolean)
        .join(' ')}
      style={{ '--item-fill': fraction, '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      disabled={!item}
      onClick={onToggle}
      aria-pressed={open}
      aria-label={item ? `${def?.name ?? 'Item'}, ${armed ? 'used this round' : full ? `${leftOf(item)} uses left` : 'no uses left'}` : 'No item'}
    >
      <span className="item-key-ring" aria-hidden="true">
        <span className="bottom-action-glyph">{def ? <EquipmentIcon item={def} className="item-key-icon" /> : null}</span>
      </span>
      {armed ? 'Using' : full ? 'Ready' : 'Empty'}
    </button>
  );
}

/** Under the item's move in the console: the item itself, its uses, and when it acts. */
export function ItemPanel({ item, speed, holderName }: { item: ItemUsesSource; speed: number; holderName: string }) {
  const def = equipment[item.itemId];
  const fraction = fractionOf(item);
  const full = fraction > 0;
  const left = leftOf(item);
  return (
    <div
      className={`item-panel${full ? ' is-full' : ''}`}
      style={{ '--item-fill': fraction, '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
    >
      <span className="item-panel-art" aria-hidden="true">
        <span className="item-panel-glow" />
        {def && <EquipmentIcon item={def} className="item-panel-icon" />}
      </span>
      <span className="item-panel-body">
        <span className="item-panel-title">
          <span className="item-panel-name">{def?.name ?? 'Item'}</span>
          {def && <span className="item-panel-rarity">{RARITY_LABELS[def.rarity]}</span>}
        </span>
        <span className="item-panel-cost">
          <UsePips item={item} />
          <span className="item-panel-cost-text">{full ? `${left} of ${item.uses} ${item.uses === 1 ? 'use' : 'uses'} left this act` : 'Used up until the next act'}</span>
        </span>
        <span className="item-panel-facts">
          <span className="item-panel-speed">
            <StatGlyph stat="speed" tone="inherit" className="item-panel-speed-glyph" />
            Speed {speed}
          </span>
          <span className="item-panel-free">{full ? `Free, on top of ${holderName}'s move` : 'Every use comes back when the act ends'}</span>
        </span>
      </span>
    </div>
  );
}
