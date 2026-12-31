import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { StatusGlyph } from '../shared/statusIcons';
import { POPUP_STAGGER_MS } from './buildBeats';
import type { Popup } from './CombatantCard';
import { FieldFrame } from './particles/figureBox';

/** The numbers over a figure. On the battlefield they hang off the arena itself, so no effect can cover them. */
export function FigurePopups({ combatantId, popups }: { combatantId: string; popups: readonly Popup[] }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState<{ arena: HTMLElement; box: CSSProperties } | null>(null);
  const showing = popups.length > 0;
  useLayoutEffect(() => {
    const arena = showing ? anchor.current?.closest<HTMLElement>('.battlefield') : null;
    const at = arena && new FieldFrame(arena).figure(combatantId);
    setFrame(arena && at ? { arena, box: { left: at.left, top: at.top, width: at.right - at.left } } : null);
  }, [combatantId, showing]);

  const numbers = popups.map((popup, i) => (
    <div
      key={popup.key}
      className={`dmg-popup ${popup.className}`}
      // Each later one starts a line lower and a step later, so a stack reads top to bottom in order.
      style={i > 0 ? ({ marginTop: `${i * 1.1}em`, animationDelay: `${i * POPUP_STAGGER_MS}ms`, animationFillMode: 'both' } as CSSProperties) : undefined}
    >
      {popup.glyph && <StatusGlyph statusId={popup.glyph} className="dmg-popup-glyph" />}
      {popup.text}
    </div>
  ));
  return (
    <>
      <span ref={anchor} hidden />
      {frame
        ? createPortal(
            <div className="figure-popups" style={frame.box}>
              {numbers}
            </div>,
            frame.arena
          )
        : numbers}
    </>
  );
}
