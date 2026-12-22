import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { canvasPoint, overlayHost } from '../shared/overlayHost';
import './story.css';

// A pointing glove, drawn pixel by pixel (picked off art/concepts/pointer-hand/): 'o' outline, 'w' glove,
// 's' its shade, 'c' the gold cuff, 'd' the cuff's shade. The fingertip is the top of columns 6–7.
const HAND = [
  '......oo........',
  '.....owwo.......',
  '.....owso.......',
  '.....owso.......',
  '.....owsooo.....',
  '.....owsowsoo...',
  '..oo.owsowsowo..',
  '.owwoowsowsowso.',
  '.owwsowwwwwwwso.',
  '..owsswwwwwwwso.',
  '...owwwwwwwwwso.',
  '...owwwwwwwwsso.',
  '....owwwwwwsso..',
  '....owwwwwwsso..',
  '....occcccccdo..',
  '....occcccccdo..',
  '....oooooooooo..',
];
const COLORS: Readonly<Record<string, string>> = { o: '#1b1206', w: '#fffaf0', s: '#d8c9a8', c: '#e0a63c', d: '#9c6a1e' };
const PIXEL = 3;
const TIP_X = 6.5 * PIXEL;
const HEIGHT = HAND.length * PIXEL;

const CELLS = HAND.flatMap((row, y) => [...row].flatMap((c, x) => (c === '.' ? [] : [{ x, y, c }])));

/** Where on the element the fingertip rests, as fractions of its box. */
const AIM_X = 0.62;
const AIM_Y = 0.42;

/**
 * The Story's tap guide (docs/stories.md §5): a hand that bobs at the one thing to tap next, a ring
 * spreading from its fingertip on each press, found by `selector` and re-found as the console
 * changes under it. Above everything, catching nothing.
 */
export function GuideHand({ selector, raised = false, hold = false, missed = 0 }: { /** Several: the first that finds something. */ selector: string | readonly string[]; /** Over the full-screen scenes too. */ raised?: boolean; /** A long press, not a tap. */ hold?: boolean; /** Quick taps given where a hold was asked. */ missed?: number }) {
  const key = typeof selector === 'string' ? selector : selector.join('|');
  const [at, setAt] = useState<{ x: number; y: number; above: boolean } | null>(null);
  useEffect(() => {
    const find = () => {
      const el = (typeof selector === 'string' ? [selector] : selector).map((s) => document.querySelector(s)).find((found) => found !== null);
      const rect = el?.getBoundingClientRect();
      if (!rect || rect.width === 0) return setAt(null);
      const point = canvasPoint(rect.left + rect.width * AIM_X, rect.top + rect.height * AIM_Y);
      // At the canvas's foot the hand would hang off it, so it reaches down from above instead.
      setAt({ x: point.x, y: point.y, above: point.y + HEIGHT > overlayHost().offsetHeight });
    };
    find();
    // The panels slide in and the cards settle a beat after a tap: follow them rather than guess when.
    const timer = window.setInterval(find, 200);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!at) return null;
  return createPortal(
    <>
      <span className={`guide-hand-ring${raised ? ' is-raised' : ''}${hold ? ' is-hold' : ''}`} style={{ left: at.x, top: at.y }} aria-hidden="true" />
      <div className={`guide-hand${raised ? ' is-raised' : ''}${hold ? ' is-hold' : ''}${at.above ? ' is-from-above' : ''}`} style={{ left: at.x - TIP_X, top: at.above ? at.y - HEIGHT : at.y }} aria-hidden="true">
        <svg width={HAND[0].length * PIXEL} height={HEIGHT} viewBox={`0 0 ${HAND[0].length} ${HAND.length}`} shapeRendering="crispEdges">
          {CELLS.map(({ x, y, c }) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[c]} />
          ))}
        </svg>
      </div>
      {hold && (
        <span key={missed} className={`guide-hand-hold${missed > 0 ? ' is-missed' : ''}`} style={{ left: at.x, top: at.y - 24 }}>
          {missed > 0 ? 'Keep holding' : 'Hold'}
        </span>
      )}
    </>,
    overlayHost()
  );
}
