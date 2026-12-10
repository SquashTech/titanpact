import type { CSSProperties, MouseEvent } from 'react';
import { playSfx } from '../../audio/sfx';
import { equipment } from '../../data/equipment';
import type { EquipmentDefinition, EquipmentLoadout } from '../../run/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS } from './EquipmentBox';
import './seatPlate.css';

interface Props {
  items: EquipmentLoadout;
  /** An item in hand: an empty seat glows, a full one shows it would be replaced. */
  offered?: boolean;
  /** Given, a tap reads the item. */
  onRead?: (item: EquipmentDefinition) => void;
  /** A pill for a row or a chip, not fused under a card. */
  compact?: boolean;
  /** The holder can't fill the item: a quiet dim, no words. */
  unfit?: boolean;
  className?: string;
}

/** The seat's one item as a plate in its rarity, fused under the hero card (chosen 2026-12-01, per user direction). */
export function SeatPlate({ items, offered = false, onRead, compact = false, unfit = false, className }: Props) {
  const item = items[0] ? equipment[items[0]] : undefined;
  const classes = [
    'seat-plate',
    compact ? 'is-compact' : 'is-fused',
    item ? '' : 'is-empty',
    offered ? (item ? 'is-replacing' : 'is-lit') : '',
    item && onRead ? 'is-readable' : '',
    item && unfit ? 'is-unfit' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  const read =
    item && onRead
      ? (e: MouseEvent) => {
          e.stopPropagation();
          playSfx('ui.pick');
          onRead(item);
        }
      : undefined;
  return (
    <span
      className={classes}
      style={item ? ({ '--rarity': RARITY_COLOR_VARS[item.rarity] } as CSSProperties) : undefined}
      role={read ? 'button' : undefined}
      aria-label={item ? item.name : 'No item'}
      onClick={read}
      onPointerDown={read ? (e) => e.stopPropagation() : undefined}
    >
      {item ? (
        <>
          <span className="seat-plate-icon">
            <EquipmentIcon item={item} />
          </span>
          <span className={hasLongWord(item.name) ? 'seat-plate-name is-long' : 'seat-plate-name'}>{item.name}</span>
        </>
      ) : (
        <span className="seat-plate-name">No item</span>
      )}
    </span>
  );
}

/** A word of nine letters or more doesn't fit the fused plate at full size, so the name steps down rather than splitting it. */
function hasLongWord(name: string): boolean {
  return name.split(' ').some((word) => word.length >= 9);
}
