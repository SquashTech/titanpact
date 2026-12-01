import type { CSSProperties } from 'react';
import type { CombatItem } from '../../engine/state';
import { equipment } from '../../data/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { StatGlyph } from '../shared/statIcons';
import './activeItems.css';

const RING_R = 11;
const RING_C = 2 * Math.PI * RING_R;

const fractionOf = (item: CombatItem) => (item.chargeCost > 0 ? Math.max(0, Math.min(1, item.charge / item.chargeCost)) : 0);

/** A seat's item and how full its meter is, as a ring around the item's silhouette; lit when it can fire. */
export function ItemChargeRing({ item, className }: { item: CombatItem; className?: string }) {
  const def = equipment[item.itemId];
  const fraction = fractionOf(item);
  const full = fraction >= 1;
  return (
    <span
      className={['item-charge-ring', full ? 'is-full' : '', className].filter(Boolean).join(' ')}
      style={{ '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      role="img"
      aria-label={full ? `${def?.name ?? 'Item'} is charged` : `${def?.name ?? 'Item'} charging`}
    >
      <svg className="item-charge-ring-svg" viewBox="0 0 26 26" aria-hidden="true" focusable="false">
        <circle className="item-charge-ring-track" cx="13" cy="13" r={RING_R} />
        <circle
          className="item-charge-ring-fill"
          cx="13"
          cy="13"
          r={RING_R}
          strokeDasharray={RING_C}
          strokeDashoffset={RING_C * (1 - fraction)}
        />
      </svg>
      <EquipmentIcon item={def ?? null} className="item-charge-ring-icon" />
    </span>
  );
}

/**
 * The console's fourth key, a coin like its neighbours: the item's silhouette, ringed by its meter.
 * A press opens the item's move in place of the hero's own; full, the move there is what aims it.
 */
export function ItemKey({
  item,
  armed,
  open,
  unguided,
  onToggle,
}: {
  item: CombatItem | undefined;
  armed: boolean;
  /** The item's move is showing in place of the hero's. */
  open: boolean;
  unguided: boolean;
  onToggle: () => void;
}) {
  const def = item ? equipment[item.itemId] : undefined;
  const fraction = item ? fractionOf(item) : 0;
  const full = fraction >= 1;
  return (
    <button
      className={['bottom-action', 'bottom-action-primary', 'bottom-action-bag', 'item-key', full ? 'is-full' : 'is-charging', armed ? 'is-armed' : '', open ? 'selected' : '', unguided ? 'is-unguided' : '']
        .filter(Boolean)
        .join(' ')}
      style={{ '--item-fill': fraction, '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      disabled={!item}
      onClick={onToggle}
      aria-pressed={open}
      aria-label={item ? `${def?.name ?? 'Item'}, ${armed ? 'used this round' : full ? 'ready' : `${item.charge} of ${item.chargeCost} charged`}` : 'No item'}
    >
      <span className="item-key-ring" aria-hidden="true">
        <span className="bottom-action-glyph">{def ? <EquipmentIcon item={def} className="item-key-icon" /> : null}</span>
      </span>
      {armed ? 'Using' : full ? 'Ready' : 'Item'}
    </button>
  );
}

/** Under the item's move in the console: the item itself, how full it is, and when it acts. */
export function ItemPanel({ item, holderName }: { item: CombatItem; holderName: string }) {
  const def = equipment[item.itemId];
  const fraction = fractionOf(item);
  const full = fraction >= 1;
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
        <span className="item-panel-meter" role="img" aria-label={`${Math.min(item.charge, item.chargeCost)} of ${item.chargeCost} Mana spent`}>
          <span className="item-panel-meter-fill" />
          <span className="item-panel-meter-text">{full ? 'Ready to use' : `${item.charge} / ${item.chargeCost} Mana spent`}</span>
        </span>
        <span className="item-panel-facts">
          <span className="item-panel-speed">
            <StatGlyph stat="speed" tone="inherit" className="item-panel-speed-glyph" />
            Speed {item.speed}
          </span>
          <span className="item-panel-free">{full ? `Free, on top of ${holderName}'s move` : `Fills as ${holderName} spends Mana`}</span>
        </span>
      </span>
    </div>
  );
}
