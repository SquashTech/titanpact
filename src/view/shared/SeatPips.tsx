import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../audio/sfx';
import { equipment } from '../../data/equipment';
import type { EquipmentLoadout } from '../../run/equipment';
import { ItemPiece, RARITY_COLOR_VARS, RARITY_LABELS } from './EquipmentBox';
import { ItemDetailOverlay } from './ItemDossier';
import { overlayHost } from './overlayHost';
import './seatPips.css';

interface Props {
  items: EquipmentLoadout;
  /** The seat's cap this act; empty pips draw up to it. Absent where there is no seat to fill (an enemy). */
  cap?: number;
  /** The next pip glows: the item being placed would land there. */
  lit?: boolean;
  /** Whether a tap lists the seat's items. */
  examinable?: boolean;
  className?: string;
}

/** A seat's items as rarity-coloured pips (docs/seats-and-copies.md §3); a tap lists them. */
export function SeatPips({ items, cap, lit = false, examinable = true, className }: Props) {
  const [open, setOpen] = useState(false);
  // Pips past the count last drawn are new: they pop in.
  const seen = useRef<number | null>(null);
  const newFrom = seen.current === null ? items.length : seen.current;
  useEffect(() => {
    seen.current = items.length;
  }, [items.length]);
  const empty = Math.max(0, (cap ?? items.length) - items.length);
  const canOpen = examinable && items.length > 0;
  return (
    <>
      <span
        className={['seat-pips', canOpen ? 'is-examinable' : '', className].filter(Boolean).join(' ')}
        role={canOpen ? 'button' : undefined}
        aria-label={`${items.length}${cap !== undefined ? ` of ${cap}` : ''} items`}
        onClick={
          canOpen
            ? (e) => {
                e.stopPropagation();
                playSfx('ui.pick');
                setOpen(true);
              }
            : undefined
        }
      >
        {items.map((id, i) => {
          const item = equipment[id];
          return <span key={`${id}:${i}`} className={`seat-pip is-held${i >= newFrom ? ' is-new' : ''}`} style={{ '--pip-color': item ? RARITY_COLOR_VARS[item.rarity] : undefined } as CSSProperties} />;
        })}
        {Array.from({ length: empty }, (_, i) => (
          <span key={`empty:${i}`} className={`seat-pip${lit && i === 0 ? ' is-lit' : ''}`} />
        ))}
      </span>
      {open && createPortal(<SeatItemsOverlay items={items} onClose={() => setOpen(false)} />, overlayHost())}
    </>
  );
}

/** Every item in a seat, each tapped to read it whole. */
export function SeatItemsOverlay({ items, onClose }: { items: EquipmentLoadout; onClose: () => void }) {
  const [reading, setReading] = useState<string | null>(null);
  return (
    <div className="log-overlay" onClick={onClose}>
      <div className="log-panel move-popup-panel seat-items-panel" onClick={(e) => e.stopPropagation()}>
        <div className="seat-items-title">The Seat</div>
        <div className="seat-items-list">
          {items.map((id, i) => {
            const item = equipment[id];
            if (!item) return null;
            return (
              <button
                key={`${id}:${i}`}
                type="button"
                className="seat-items-row"
                style={{ '--rarity-color': RARITY_COLOR_VARS[item.rarity] } as CSSProperties}
                onClick={() => {
                  playSfx('ui.pick');
                  setReading(id);
                }}
              >
                <span className="item-box filled">
                  <ItemPiece item={item} />
                </span>
                <span className="seat-items-name">{item.name}</span>
                <span className="seat-items-tier">{RARITY_LABELS[item.rarity]}</span>
              </button>
            );
          })}
        </div>
      </div>
      {reading && <ItemDetailOverlay item={equipment[reading] ?? null} onClose={() => setReading(null)} />}
    </div>
  );
}
