import type { CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { MANA_PER_SPARK, SPARK_CAP } from '../../engine/combat/spark';
import { EquipmentIcon, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { StatGlyph } from '../shared/statIcons';
import './activeItems.css';

/** An item as the console draws it: its Spark cost, and the side's Spark when it is on the field. */
export interface ItemSparkSource {
  itemId: string;
  sparkCost: number;
  /** The side's Spark held; omitted off the field, where the coin is drawn ready. */
  held?: number;
}

const RING_R = 11;
const RING_C = 2 * Math.PI * RING_R;

const fractionOf = (item: ItemSparkSource) => (item.held === undefined || item.sparkCost <= 0 ? 1 : Math.max(0, Math.min(1, item.held / item.sparkCost)));

/** One Spark as a mark: the four-point star, lit or hollow. */
function SparkMark({ lit, className }: { lit: boolean; className?: string }) {
  return (
    <svg className={['spark-mark', lit ? 'is-lit' : '', className].filter(Boolean).join(' ')} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M6 0.6 7.3 4.7 11.4 6 7.3 7.3 6 11.4 4.7 7.3 0.6 6 4.7 4.7Z" />
    </svg>
  );
}

/** What an item costs, as Spark marks. */
export function SparkCost({ cost, className }: { cost: number; className?: string }) {
  return (
    <span className={['spark-cost', className].filter(Boolean).join(' ')} title={`${cost} Spark`}>
      {Array.from({ length: cost }, (_, i) => (
        <SparkMark key={i} lit />
      ))}
    </span>
  );
}

/** A seat's item ringed by how much of its Spark the side holds; lit when it can fire. */
export function ItemChargeRing({ item, className }: { item: ItemSparkSource; className?: string }) {
  const def = equipment[item.itemId];
  const fraction = fractionOf(item);
  const full = fraction >= 1;
  return (
    <span
      className={['item-charge-ring', full ? 'is-full' : '', className].filter(Boolean).join(' ')}
      style={{ '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      role="img"
      aria-label={full ? `${def?.name ?? 'Item'} is ready` : `${def?.name ?? 'Item'}, ${item.sparkCost} Spark`}
    >
      <svg className="item-charge-ring-svg" viewBox="0 0 26 26" aria-hidden="true" focusable="false">
        <circle className="item-charge-ring-track" cx="13" cy="13" r={RING_R} />
        <circle className="item-charge-ring-fill" cx="13" cy="13" r={RING_R} strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - fraction)} />
      </svg>
      <EquipmentIcon item={def ?? null} className="item-charge-ring-icon" />
    </span>
  );
}

/** The side's Spark on the console: a mark a Spark up to the cap, and the next one filling. */
export function SparkMeter({ count, mana, className }: { count: number; mana: number; className?: string }) {
  const filling = count < SPARK_CAP ? Math.max(0, Math.min(1, mana / MANA_PER_SPARK)) : 0;
  return (
    <span className={['spark-meter', className].filter(Boolean).join(' ')} role="img" aria-label={`${count} Spark`}>
      {Array.from({ length: SPARK_CAP }, (_, i) => (
        <span key={i} className={`spark-slot${i < count ? ' is-lit' : i === count ? ' is-filling' : ''}`} style={i === count ? ({ '--spark-fill': filling } as CSSProperties) : undefined}>
          <SparkMark lit={i < count} />
        </span>
      ))}
    </span>
  );
}

/**
 * The console's fourth key, a coin like its neighbours: the item's silhouette, ringed by how much
 * of its Spark the side holds. A press opens the item's move in place of the hero's own.
 */
export function ItemKey({
  item,
  armed,
  open,
  unguided,
  onToggle,
}: {
  item: ItemSparkSource | undefined;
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
      aria-label={item ? `${def?.name ?? 'Item'}, ${armed ? 'used this round' : full ? 'ready' : `${item.sparkCost} Spark`}` : 'No item'}
    >
      <span className="item-key-ring" aria-hidden="true">
        <span className="bottom-action-glyph">{def ? <EquipmentIcon item={def} className="item-key-icon" /> : null}</span>
      </span>
      {armed ? 'Using' : full ? 'Ready' : 'Item'}
    </button>
  );
}

/** Under the item's move in the console: the item itself, its Spark, and when it acts. */
export function ItemPanel({ item, speed, holderName }: { item: ItemSparkSource; speed: number; holderName: string }) {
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
        <span className="item-panel-cost">
          <SparkCost cost={item.sparkCost} />
          <span className="item-panel-cost-text">{full ? 'Ready to use' : `${item.held ?? 0} of ${item.sparkCost} Spark`}</span>
        </span>
        <span className="item-panel-facts">
          <span className="item-panel-speed">
            <StatGlyph stat="speed" tone="inherit" className="item-panel-speed-glyph" />
            Speed {speed}
          </span>
          <span className="item-panel-free">{full ? `Free, on top of ${holderName}'s move` : 'Spark comes as your team spends Mana'}</span>
        </span>
      </span>
    </div>
  );
}
