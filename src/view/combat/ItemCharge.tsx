import type { CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { StatGlyph } from '../shared/statIcons';
import './activeItems.css';

/** An item as the console draws it: the Mana that fills it, and how full it is when on the field. */
export interface ItemChargeSource {
  itemId: string;
  charge: number;
  /** Mana spent toward it this fight; omitted off the field, where only the cost is drawn. */
  filled?: number;
}

const RING_R = 11;
const RING_C = 2 * Math.PI * RING_R;

const filledOf = (item: ItemChargeSource) => Math.max(0, Math.min(item.charge, item.filled ?? 0));
const fractionOf = (item: ItemChargeSource) => (item.filled === undefined || item.charge <= 0 ? 1 : filledOf(item) / item.charge);
const isFull = (item: ItemChargeSource) => item.filled !== undefined && filledOf(item) >= item.charge;

/** The Mana an item costs to fill: a drop and its figure. */
export function ChargeCost({ item, className }: { item: ItemChargeSource; className?: string }) {
  return (
    <span className={['item-charge-cost', className].filter(Boolean).join(' ')} title={`Fills after its hero spends ${item.charge} Mana`}>
      <StatGlyph stat="manaPool" className="item-charge-cost-glyph" />
      {item.filled === undefined ? item.charge : `${filledOf(item)}/${item.charge}`}
    </span>
  );
}

/** A seat's item ringed by how full it is; lit when it can fire. */
export function ItemChargeRing({ item, className }: { item: ItemChargeSource; className?: string }) {
  const def = equipment[item.itemId];
  const full = item.filled === undefined || isFull(item);
  return (
    <span
      className={['item-charge-ring', full ? 'is-full' : '', className].filter(Boolean).join(' ')}
      style={{ '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      role="img"
      aria-label={full ? `${def?.name ?? 'Item'}, ready` : `${def?.name ?? 'Item'}, ${filledOf(item)} of ${item.charge} Mana`}
    >
      <svg className="item-charge-ring-svg" viewBox="0 0 26 26" aria-hidden="true" focusable="false">
        <circle className="item-charge-ring-track" cx="13" cy="13" r={RING_R} />
        <circle className="item-charge-ring-fill" cx="13" cy="13" r={RING_R} strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - fractionOf(item))} />
      </svg>
      <EquipmentIcon item={def ?? null} className="item-charge-ring-icon" />
    </span>
  );
}

/**
 * The console's fourth key, a coin like its neighbours: the item's silhouette, ringed by how full
 * it is. A press opens the item's move in place of the hero's own.
 */
export function ItemKey({
  item,
  armed,
  open,
  unguided,
  onToggle,
}: {
  item: ItemChargeSource | undefined;
  armed: boolean;
  /** The item's move is showing in place of the hero's. */
  open: boolean;
  unguided: boolean;
  onToggle: () => void;
}) {
  const def = item ? equipment[item.itemId] : undefined;
  const fraction = item ? fractionOf(item) : 0;
  const full = !!item && isFull(item);
  return (
    <button
      className={['bottom-action', 'bottom-action-primary', 'bottom-action-bag', 'item-key', full ? 'is-full' : 'is-charging', armed ? 'is-armed' : '', open ? 'selected' : '', unguided ? 'is-unguided' : '']
        .filter(Boolean)
        .join(' ')}
      style={{ '--item-fill': fraction, '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      disabled={!item}
      onClick={onToggle}
      aria-pressed={open}
      aria-label={item ? `${def?.name ?? 'Item'}, ${armed ? 'used this round' : full ? 'ready' : `${filledOf(item)} of ${item.charge} Mana`}` : 'No item'}
    >
      <span className="item-key-ring" aria-hidden="true">
        <span className="bottom-action-glyph">{def ? <EquipmentIcon item={def} className="item-key-icon" /> : null}</span>
      </span>
      {armed ? 'Using' : !item ? 'Item' : full ? 'Ready' : `${filledOf(item)}/${item.charge}`}
    </button>
  );
}

/** Under the item's move in the console: the item itself, how full it is, and when it acts. */
export function ItemPanel({ item, speed, holderName }: { item: ItemChargeSource; speed: number; holderName: string }) {
  const def = equipment[item.itemId];
  const full = isFull(item);
  const missing = item.charge - filledOf(item);
  return (
    <div
      className={`item-panel${full ? ' is-full' : ''}`}
      style={{ '--item-fill': fractionOf(item), '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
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
          <ChargeCost item={item} />
          <span className="item-panel-cost-text">{full ? 'Ready' : `${missing} more Mana from ${holderName}`}</span>
        </span>
        <span className="item-panel-facts">
          <span className="item-panel-speed">
            <StatGlyph stat="speed" tone="inherit" className="item-panel-speed-glyph" />
            Speed {speed}
          </span>
          <span className="item-panel-free">{full ? `Free, on top of ${holderName}'s move` : 'Empty at the start of every fight'}</span>
        </span>
      </span>
    </div>
  );
}
