import { useState, type CSSProperties } from 'react';
import type { EquipmentDefinition } from '../../run/equipment';
import { moves } from '../../data/moves';
import { ElementGlyph } from './elementIcons';
import { EquipmentIcon } from './EquipmentBox';
import { ItemDetailOverlay } from './ItemDossier';
import { itemTriggerBadge } from './ItemTriggerBadge';
import { activePowerOf } from './ActiveItemFace';
import { getTypeColorRgb } from '../combat/typeColors';
import '../combat/activeItems.css';

/** A step meter past this many segments reads as one smooth ring. */
const MAX_SEGMENTS = 8;

/** What fills an item, joined to the move it casts, as one chip; tapped, the item's page with everything written out. */
export function ItemRecipe({ item }: { item: EquipmentDefinition }) {
  const [open, setOpen] = useState(false);
  const move = item.active ? moves[item.active.moveId] : undefined;
  if (!move || !item.active) return null;
  const badge = itemTriggerBadge(item.active.trigger);
  const power = activePowerOf(move);
  return (
    <>
      <button
        type="button"
        className="item-recipe"
        style={{ '--item-kw-color': badge.tint ?? '#f3e6c8', '--move-type-rgb': getTypeColorRgb(move.type) } as CSSProperties}
        aria-label={`${item.name}: details`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
      >
        <span className="item-recipe-when">
          <span className="item-kw-glyph">{badge.glyph}</span>
          {badge.label}
          {badge.count > 1 && <span className="item-recipe-count">×{badge.count}</span>}
        </span>
        <span className="item-recipe-then">
          <ElementGlyph type={move.type} />
          <span className="item-recipe-move">{move.name}</span>
          {power && <span className="item-recipe-power">{power.value}</span>}
        </span>
      </button>
      {open && <ItemDetailOverlay item={item} onClose={() => setOpen(false)} />}
    </>
  );
}

/** An item's sticker inside a ring of its trigger's steps; `filled` lights that many, off the field all of them. */
export function ItemStickerRing({ item, filled, className }: { item: EquipmentDefinition; filled?: number; className?: string }) {
  const trigger = item.active?.trigger;
  const count = trigger ? (trigger.stepsFrom ? 1 : Math.min(trigger.count, MAX_SEGMENTS)) : 0;
  const lit = filled === undefined ? count : Math.min(count, filled);
  const tint = trigger ? itemTriggerBadge(trigger).tint ?? '#ffd36b' : '#ffd36b';
  const R = 27;
  const gap = count > 1 ? 14 : 0;
  const arc = (i: number) => {
    const a0 = -90 + (i * 360) / count + gap / 2;
    const a1 = a0 + 360 / count - gap;
    const p = (a: number) => `${(31 + R * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(31 + R * Math.sin((a * Math.PI) / 180)).toFixed(2)}`;
    return count === 1 ? `M${p(-90)} A${R} ${R} 0 1 1 ${p(269.9)}` : `M${p(a0)} A${R} ${R} 0 0 1 ${p(a1)}`;
  };
  return (
    <span className={['item-sticker-ring', className].filter(Boolean).join(' ')} style={{ '--ring-tint': tint } as CSSProperties}>
      {count > 0 && (
        <svg className="item-sticker-ring-svg" viewBox="0 0 62 62" aria-hidden="true" focusable="false">
          <circle cx="31" cy="31" r={R} className="item-sticker-ring-track" />
          {Array.from({ length: count }, (_, i) => (
            <path key={i} d={arc(i)} className={`item-sticker-ring-step${i < lit ? ' is-lit' : ''}`} />
          ))}
        </svg>
      )}
      <EquipmentIcon item={item} />
    </span>
  );
}
