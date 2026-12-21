import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { MoveDefinition } from '../../engine/content';
import { getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveStub } from '../shared/MoveStrip';
import { canvasPoint, overlayHost } from '../shared/overlayHost';
import './story.css';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What each pin names, in the order the key reads. */
const PARTS = [
  { key: 'Mana it costs', selector: '.move-detail-card .move-dossier-row .mana-gem' },
  { key: 'Base Power', selector: '.move-detail-card .move-dossier-row .move-stub-value' },
  { key: 'Who it hits, and how hard', selector: '.move-detail-card .move-dossier-row .move-seats' },
  { key: 'Damage range', selector: '.move-detail-card .move-forecast-numbers' },
] as const;
const LINE_PIN = 2;

function boxesOf(selector: string): Box[] {
  return [...document.querySelectorAll(selector)].flatMap((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) return [];
    const a = canvasPoint(rect.left, rect.top);
    const b = canvasPoint(rect.right, rect.bottom);
    return [{ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }];
  });
}

/**
 * A held move's card with its parts named, the first time a lesson holds one: a pin on each part,
 * the key beneath, and over it the line under the power read three ways off real stubs. Catches no
 * taps, so the card's own tap still closes it.
 */
export function MoveAnatomy({ held, single, typed, speakerHeroId, line }: {
  /** The move on the card: a spread. */
  held: MoveDefinition;
  /** A single-target move, for the two short lines. */
  single: MoveDefinition;
  /** A move with an element, for an arrow up and an arrow down. */
  typed: MoveDefinition;
  speakerHeroId: string;
  line: string;
}) {
  const [boxes, setBoxes] = useState<Box[][] | null>(null);
  const [stripFoot, setStripFoot] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const find = () => {
      setBoxes(PARTS.map((part) => boxesOf(part.selector)));
      const rect = strip.current?.getBoundingClientRect();
      if (rect) setStripFoot(canvasPoint(rect.left, rect.bottom).y);
    };
    find();
    // The card rises in a beat after the hold: follow it rather than guess when it settles.
    const timer = window.setInterval(find, 200);
    return () => window.clearInterval(timer);
  }, []);

  const line3 = boxes?.[LINE_PIN][0];
  const examples = [
    { move: single, seats: [1, 1], caption: 'One foe' },
    { move: held, seats: [1, 1], caption: 'Both foes', current: true },
    { move: typed, seats: [2, 0.5], caption: '▲ Hard · ▼ Soft' },
  ];

  return createPortal(
    <div className="move-anatomy" aria-hidden="true">
      <div className="move-anatomy-line">
        <HeroPortrait heroId={speakerHeroId} className="move-anatomy-face" />
        <span>{line}</span>
      </div>
      <div ref={strip} className="move-anatomy-read">
        <span className="move-anatomy-pin is-on-strip">{LINE_PIN + 1}</span>
        {examples.map((ex) => (
          <figure key={ex.caption} className={ex.current ? 'is-current' : undefined}>
            <span className="move-button has-stub move-anatomy-stub" style={{ '--move-type-rgb': getTypeColorRgb(ex.move.type) } as CSSProperties}>
              <MoveStub move={ex.move} value={ex.move.basePower ?? 0} target={ex.move.target} seats={ex.seats} />
            </span>
            <figcaption>{ex.caption}</figcaption>
          </figure>
        ))}
      </div>
      {line3 && stripFoot > 0 && <span className="move-anatomy-tie" style={{ left: line3.x + line3.w / 2, top: stripFoot, height: line3.y - 4 - stripFoot }} />}
      {boxes?.flatMap((found, i) =>
        found.map((b, n) => (
          <span key={`${i}-${n}`}>
            <span className={`move-anatomy-ring${i === LINE_PIN ? ' is-line' : ''}`} style={{ left: b.x - 4, top: b.y - 4, width: b.w + 8, height: b.h + 8 }} />
            {n === 0 && <span className="move-anatomy-pin" style={i === LINE_PIN ? { left: b.x + b.w + 6, top: b.y + b.h / 2 - 12 } : { left: b.x - 22, top: b.y - 18 }}>{i + 1}</span>}
          </span>
        ))
      )}
      <ol className="move-anatomy-key">
        {PARTS.map((part, i) => (
          <li key={part.key}>
            <span className="move-anatomy-pin">{i + 1}</span>
            {part.key}
          </li>
        ))}
      </ol>
    </div>,
    overlayHost()
  );
}
