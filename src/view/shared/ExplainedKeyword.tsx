import { useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { canvasPoint, overlayHost } from './overlayHost';
import './explainedKeyword.css';

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/** A keyword the player can tap: the card under it never hears the tap, and a bubble says the rule in full. */
export function Explained({ className, style, explain, children }: { className: string; style?: CSSProperties; explain: string; children: ReactNode }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const open = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const host = overlayHost();
    const { x, y } = canvasPoint(rect.left + rect.width / 2, rect.bottom);
    setAt({ x: Math.max(110, Math.min(host.offsetWidth - 110, x)), y: y + 6 });
  };
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        className={`${className} is-tappable`}
        style={style}
        aria-label={explain}
        data-sfx="none"
        onPointerDown={stop}
        onPointerUp={stop}
        onClick={(e) => {
          e.stopPropagation();
          open(e.currentTarget);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          e.stopPropagation();
          open(e.currentTarget);
        }}
      >
        {children}
      </span>
      {at &&
        createPortal(
          <span className="kw-explain-catcher" onPointerDown={(e) => { e.stopPropagation(); setAt(null); }}>
            <span className="kw-explain" style={{ left: at.x, top: at.y }}>{explain}</span>
          </span>,
          overlayHost(),
        )}
    </>
  );
}
