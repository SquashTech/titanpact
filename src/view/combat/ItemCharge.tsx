import type { CSSProperties } from 'react';
import type { CombatItem } from '../../engine/state';
import type { MoveDefinition } from '../../engine/content';
import { equipment } from '../../data/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS } from '../shared/EquipmentBox';
import { StatGlyph } from '../shared/StatBars';
import { ElementGlyph } from '../shared/elementIcons';
import { getTypeColorRgb } from './typeColors';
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
 * The console's fourth key: the commanding hero's item. Its coin is the meter, filling as the hero
 * spends Mana; full, it lights and is pressed to aim the item this round beside the hero's own
 * action, and pressed again it is put back. Short of full, a press reads the move.
 */
export function ItemKey({
  item,
  move,
  armed,
  blocked,
  unguided,
  onFire,
  onInspect,
}: {
  item: CombatItem | undefined;
  move: MoveDefinition | undefined;
  armed: boolean;
  /** Full, but nothing it could aim at. */
  blocked: boolean;
  unguided: boolean;
  onFire: () => void;
  onInspect: () => void;
}) {
  if (!item || !move) {
    return (
      <button className="bottom-action item-key is-empty" disabled aria-label="No item">
        <span className="item-key-coin" aria-hidden="true" />
        <span className="item-key-words">
          <span className="item-key-move">No item</span>
        </span>
      </button>
    );
  }
  const def = equipment[item.itemId];
  const fraction = fractionOf(item);
  const full = fraction >= 1;
  const ready = full && !blocked;
  return (
    <button
      className={['bottom-action', 'item-key', full ? 'is-full' : 'is-charging', armed ? 'selected' : '', blocked ? 'is-blocked' : '', unguided ? 'is-unguided' : '']
        .filter(Boolean)
        .join(' ')}
      style={
        {
          '--item-fill': fraction,
          '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)',
          '--move-type-rgb': getTypeColorRgb(move.type),
        } as CSSProperties
      }
      onClick={ready ? onFire : onInspect}
      data-sfx={ready ? 'ui.select' : undefined}
      aria-pressed={armed}
      aria-label={`${def?.name ?? 'Item'}: ${move.name}, Speed ${item.speed}, ${armed ? 'fires this round' : full ? 'ready' : `${item.charge} of ${item.chargeCost} charged`}`}
    >
      <span className="item-key-coin" aria-hidden="true">
        <span className="item-key-coin-face">
          <EquipmentIcon item={def ?? null} className="item-key-icon" />
        </span>
      </span>
      <span className="item-key-words">
        <span className="item-key-move">
          <ElementGlyph type={move.type} className="item-key-move-glyph" />
          {move.name}
        </span>
        <span className="item-key-state">
          {armed ? (
            'Fires this round'
          ) : full ? (
            'Ready!'
          ) : (
            <span className="item-key-count">
              {item.charge}/{item.chargeCost}
            </span>
          )}
          {!armed && (
            <span className="item-key-speed">
              <StatGlyph stat="speed" tone="inherit" className="item-key-speed-glyph" />
              Speed {item.speed}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
