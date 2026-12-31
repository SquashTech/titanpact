import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GuideHand } from '../story/GuideHand';
import { HeroPortrait } from '../shared/HeroPortrait';
import { overlayHost } from '../shared/overlayHost';
import { APPRENTICE_NAME } from '../../data/apprentice';

export interface CoachStep {
  /** What the glove points at: the first match. */
  point: string;
  /** What a tap may land on; defaults to `point`. Every other tap is swallowed while the point is on screen. */
  allow?: string;
  /** Quill's line, when the step has one. */
  line?: string;
  /** The glove only points: the rest of the screen stays live, for a choice the player may decline. */
  free?: boolean;
  /** A press held down, not a tap. */
  hold?: boolean;
  /** No glove: the line says it, and which one is the player's pick. */
  quiet?: boolean;
}

/** The campaign's guided opening (docs/campaign-tutorial.md): a glove on the one tap, and the rest of the screen held still. */
export function Coach({ step, guideHeroId }: { step: CoachStep; guideHeroId: string | null }) {
  const allow = step.allow ?? step.point;
  useEffect(() => {
    if (step.free) return;
    const hold = (e: Event) => {
      // A point that isn't drawn never strands the player.
      if (!document.querySelector(step.point)) return;
      const target = e.target as Element | null;
      if (target?.closest?.(allow)) return;
      e.stopPropagation();
      e.preventDefault();
    };
    document.addEventListener('click', hold, true);
    return () => document.removeEventListener('click', hold, true);
  }, [step.point, allow, step.free]);
  return (
    <>
      {step.line && guideHeroId && <CoachLine heroId={guideHeroId} line={step.line} near={step.quiet ? undefined : step.point} />}
      {!step.quiet && <GuideHand selector={step.point} raised hold={step.hold} />}
    </>
  );
}

const ROW = 5;
const COLUMNS = 9;
const MARGIN = 8;
/** A spot must be this much clearer than where the bubble stands before it moves. */
const SLACK = 2;
const INTERACTIVE = 'button, a, input, select, textarea, [role="button"], [data-coach-keep]';

/** The fixed layer an element is drawn in: an overlay, or the screen itself. */
function layerOf(el: Element | null): Element | null {
  for (let at = el; at; at = at.parentElement) if (getComputedStyle(at).position === 'fixed') return at;
  return null;
}

/** The screen's own seat for the line, unless something has opened over what follows it. */
function openSeat(): Element | null {
  const seat = document.querySelector('.cmp-coach-dock');
  const below = seat?.nextElementSibling;
  if (!seat || !below) return null;
  const r = below.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return hit && layerOf(hit) === layerOf(seat) ? seat : null;
}

/** How much a point on screen matters: the glove's target most, then anything tappable, then text and pictures. */
function weightAt(x: number, y: number, near: string | undefined, hostArea: number): number {
  const el = document.elementFromPoint(x, y);
  if (!el) return 0;
  if (near && el.closest(near)) return 50;
  if (el.closest(INTERACTIVE)) return 3;
  if ([...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim() !== '')) return 2;
  if (el instanceof HTMLImageElement || el instanceof SVGElement || el instanceof HTMLCanvasElement) {
    const r = el.getBoundingClientRect();
    return r.width * r.height < hostArea * 0.3 ? 1 : 0;
  }
  return 0;
}

/** Quill's speech bubble: in the screen's own seat for it if it has one, else set down wherever it covers the least that matters, nearest the glove's target. */
export function CoachLine({ heroId, line, near }: { heroId: string; line: string; near?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState<number | null>(null);
  const [dock, setDock] = useState<Element | null>(null);

  useEffect(() => {
    const place = () => {
      const seat = openSeat();
      setDock(seat);
      const bubble = ref.current;
      if (!bubble || seat) return;
      const host = overlayHost();
      const rect = host.getBoundingClientRect();
      const scale = host.offsetWidth > 0 ? rect.width / host.offsetWidth : 1;
      const hostHeight = host.offsetHeight;
      const height = bubble.offsetHeight;
      const box = bubble.getBoundingClientRect();
      const rows = Math.floor(hostHeight / ROW);
      const rowWeight: number[] = [];
      for (let r = 0; r < rows; r += 1) {
        const y = rect.top + (r * ROW + ROW / 2) * scale;
        let sum = 0;
        for (let c = 0; c < COLUMNS; c += 1) sum += weightAt(box.left + ((c + 0.5) * box.width) / COLUMNS, y, near, rect.width * rect.height);
        rowWeight.push(sum);
      }
      const targetRect = near ? document.querySelector(near)?.getBoundingClientRect() : undefined;
      const aim = targetRect ? (targetRect.top + targetRect.height / 2 - rect.top) / scale - height / 2 : hostHeight - 118 - height;
      const span = Math.ceil(height / ROW);
      const cost = (t: number) => {
        const from = Math.floor(t / ROW);
        let sum = 0;
        for (let r = from; r < Math.min(rows, from + span); r += 1) sum += rowWeight[r];
        return sum + Math.abs(t - aim) * 0.004;
      };
      let best = MARGIN;
      for (let t = MARGIN; t <= hostHeight - height - MARGIN; t += ROW) if (cost(t) < cost(best)) best = t;
      setTop((now) => (now !== null && cost(now) <= cost(best) + SLACK ? now : best));
    };
    place();
    // Panels slide in and cards settle after a tap: keep looking rather than guess when.
    const timer = window.setInterval(place, 400);
    return () => window.clearInterval(timer);
  }, [near, line]);

  return createPortal(
    <div ref={ref} className={`cmp-coach-line${dock ? ' is-docked' : ''}`} style={dock ? undefined : top === null ? { top: 0, visibility: 'hidden' } : { top }}>
      <div className="cmp-coach-bubble" key={line}>
        <HeroPortrait heroId={heroId} className="cmp-coach-portrait" />
        <span className="cmp-coach-text">
          <span className="cmp-coach-name">{APPRENTICE_NAME}</span>
          {line}
        </span>
      </div>
    </div>,
    dock ?? overlayHost()
  );
}
