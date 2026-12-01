import type { CSSProperties } from 'react';
import type { CombatItem } from '../../engine/state';
import type { MoveDefinition } from '../../engine/content';
import { equipment } from '../../data/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS } from '../shared/EquipmentBox';
import { getTypeColorRgb } from './typeColors';
import './activeItems.css';

const RING_R = 11;
const RING_C = 2 * Math.PI * RING_R;

/** A seat's item and how full its meter is, as a ring around the item's silhouette; lit when it can fire. */
export function ItemChargeRing({ item, className }: { item: CombatItem; className?: string }) {
  const def = equipment[item.itemId];
  const fraction = item.chargeCost > 0 ? Math.max(0, Math.min(1, item.charge / item.chargeCost)) : 0;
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
 * The commanding hero's item, under the crest: a full one is pressed to fire it this round as well
 * as the hero's own action; a short one is pressed to read it.
 */
export function ItemStrip({
  item,
  move,
  armed,
  dim,
  onFire,
  onInspect,
}: {
  item: CombatItem;
  move: MoveDefinition;
  armed: boolean;
  dim: boolean;
  onFire: () => void;
  onInspect: () => void;
}) {
  const def = equipment[item.itemId];
  const full = item.charge >= item.chargeCost;
  return (
    <button
      className={['item-strip', full ? 'is-full' : '', armed ? 'selected' : '', dim ? 'is-dim' : ''].filter(Boolean).join(' ')}
      style={{ '--move-type-rgb': getTypeColorRgb(move.type) } as CSSProperties}
      onClick={full && !dim ? onFire : onInspect}
      data-sfx={full ? 'ui.select' : undefined}
    >
      <ItemChargeRing item={item} />
      <span className="item-strip-body">
        <span className="item-strip-name">{def?.name ?? item.itemId}</span>
        <span className="item-strip-move">{move.name}</span>
      </span>
      <span className="item-strip-state">
        {armed ? 'Fires this round' : full ? 'Ready' : `${item.charge} / ${item.chargeCost}`}
      </span>
    </button>
  );
}
