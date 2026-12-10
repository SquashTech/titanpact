import type { CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS } from '../shared/EquipmentBox';
import { StatGlyph } from '../shared/statIcons';
import type { CombatItem } from '../../engine/state';
import './activeItems.css';

/** An item as the console draws it: the Mana that fills it, and how full it is when on the field. */
export interface ItemChargeSource {
  itemId: string;
  charge: number;
  /** Mana spent toward it this fight; omitted off the field, where only the cost is drawn. */
  filled?: number;
}

/** A live item's meter: steps filled of the trigger's count. */
export const meterOf = (item: CombatItem): ItemChargeSource => ({ itemId: item.itemId, charge: item.trigger.count, filled: item.filled });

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

