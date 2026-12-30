// The Paint thrown at a hero to wash them: globs leave the purse, and each clears the ink where it lands.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { playSfx } from '../../audio/sfx';
import { heroArt } from '../shared/heroArt';
import { burst, pointIn, squashPunch, type Point } from '../shared/juice';
import { campaignIcon } from './campaignIcons';

export interface Wash {
  /** Paint in hand before paying, and what is paid. */
  held: number;
  price: number;
  /** Where the hero stood on the screen before, so they don't jump. */
  fromY: number;
}

const BOX = 208;
const INK = '#2b2340';
/** The Paint icon's own four. */
const PAINTS = ['#ff4b3e', '#ffc21f', '#2ea0f5', '#4cc23c'];
/** Where each glob lands, feet first, in parts of the sprite's box. The face keeps its ink for the last one. */
const LANDS = [
  { x: 0.34, y: 0.86, r: 0.2 },
  { x: 0.7, y: 0.84, r: 0.21 },
  { x: 0.14, y: 0.66, r: 0.2 },
  { x: 0.52, y: 0.68, r: 0.2 },
  { x: 0.86, y: 0.6, r: 0.2 },
  { x: 0.3, y: 0.5, r: 0.17 },
  { x: 0.76, y: 0.52, r: 0.15 },
  { x: 0.12, y: 0.26, r: 0.21 },
  { x: 0.88, y: 0.22, r: 0.21 },
];
const FACE = { x: 0.5, y: 0.34 };
/** A blot is a round and three lobes off its edge. */
const LOBES = [
  { x: 0, y: 0, r: 1 },
  { x: 0.75, y: -0.45, r: 0.48 },
  { x: -0.7, y: -0.5, r: 0.42 },
  { x: -0.2, y: 0.85, r: 0.45 },
];

const SETTLE_MS = 480;
const FLIGHT_MS = 400;
const SPREAD_MS = 360;
const HOLD_MS = 420;
const LAST_FLIGHT_MS = 480;
/** Each throw comes a little sooner than the one before. */
const THROWS = LANDS.reduce<number[]>((at, _, i) => [...at, i === 0 ? SETTLE_MS : at[i - 1] + 230 - i * 14], []);
const LAST_THROW = THROWS[THROWS.length - 1] + FLIGHT_MS + HOLD_MS;

interface PurseProps {
  wash: Wash;
  /** The hero's own, for the last glob. */
  color: string;
  root: RefObject<HTMLDivElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  /** The ink is off: played through, or tapped past. */
  out: boolean;
  onOut: () => void;
  onLand: (landed: number) => void;
}

export function PaintPurse({ wash, color, root, stage, out, onOut, onLand }: PurseProps) {
  const [thrown, setThrown] = useState(0);
  const purse = useRef<HTMLDivElement>(null);
  const calls = useRef({ onOut, onLand });
  calls.current = { onOut, onLand };

  useLayoutEffect(() => {
    if (out || !root.current || !stage.current) return;
    const dy = wash.fromY - pointIn(stage.current, root.current).y;
    stage.current.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (out) return;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const target = (x: number, y: number): Point => {
      const mid = pointIn(stage.current!, root.current!);
      return { x: mid.x + (x - 0.5) * BOX, y: mid.y + (y - 0.5) * BOX };
    };
    LANDS.forEach((land, i) => {
      const paint = PAINTS[i % PAINTS.length];
      at(THROWS[i], () => {
        setThrown(i + 1);
        squashPunch(purse.current!, 0.6);
        playSfx('loot.whoosh', { pitch: 1 + i * 0.05 });
        throwGlob(root.current!, paint, pointIn(purse.current!, root.current!), target(land.x, land.y), 26, FLIGHT_MS);
      });
      at(THROWS[i] + FLIGHT_MS, () => {
        const spot = target(land.x, land.y);
        calls.current.onLand(i + 1);
        playSfx('loot.squish', { pitch: 0.9 + i * 0.07 });
        squashPunch(stage.current!, 0.3);
        burst(root.current!, spot, INK, 6);
        burst(root.current!, spot, paint, 4);
      });
    });
    at(THROWS[0], () => playSfx('cast.Water', { gain: 0.5 }));
    at(LAST_THROW - 260, () => playSfx('box.charge', { gain: 0.6 }));
    at(LAST_THROW, () => {
      setThrown(LANDS.length + 1);
      squashPunch(purse.current!, 1.2);
      throwGlob(root.current!, color, pointIn(purse.current!, root.current!), target(FACE.x, FACE.y), 58, LAST_FLIGHT_MS);
    });
    at(LAST_THROW + LAST_FLIGHT_MS, () => calls.current.onOut());
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out]);

  const paid = out ? wash.price : Math.round((wash.price * thrown) / (LANDS.length + 1));
  return (
    <div ref={purse} className="cmp-pill hho-purse">
      <img src={campaignIcon('paint')} alt="Paint" draggable={false} />
      {wash.held - paid}
    </div>
  );
}

/** The hero's own colours over the inked one, showing only where Paint has landed. */
export function WashedHero({ heroId, landed }: { heroId: string; landed: number }) {
  const mask = useRef<SVGMaskElement>(null);
  const splats = useRef<SVGGElement>(null);
  const spread = useRef(0);

  useEffect(() => {
    const fresh = Array.from({ length: landed - spread.current }, (_, k) => spread.current + k);
    spread.current = landed;
    for (const i of fresh) {
      const start = performance.now();
      const blot = mask.current!.children[i];
      const splat = splats.current!.children[i] as SVGGElement;
      const grow = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / SPREAD_MS));
        const k = 1 - (1 - t) ** 3;
        for (const [j, lobe] of LOBES.entries()) {
          const r = LANDS[i].r * BOX * lobe.r;
          blot.children[j].setAttribute('r', String(r * k));
          splat.children[j].setAttribute('r', String(r * k * 0.8));
        }
        splat.style.opacity = String(Math.min(1, 2.2 * (1 - t)));
        if (t < 1) requestAnimationFrame(grow);
      };
      requestAnimationFrame(grow);
    }
  }, [landed]);

  const blots = LANDS.map((land, i) => (
    <g key={i} fill={PAINTS[i % PAINTS.length]}>
      {LOBES.map((lobe, j) => (
        <circle key={j} cx={(land.x + lobe.x * land.r) * BOX} cy={(land.y + lobe.y * land.r) * BOX} r="0" />
      ))}
    </g>
  ));
  return (
    <svg className="hho-washed" viewBox={`0 0 ${BOX} ${BOX}`} aria-hidden="true">
      <mask ref={mask} id="hho-wash-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={BOX} height={BOX} style={{ maskType: 'alpha' }}>
        {blots}
      </mask>
      <image href={heroArt[heroId]} width={BOX} height={BOX} preserveAspectRatio="none" mask="url(#hho-wash-mask)" />
      <g ref={splats}>{blots}</g>
    </svg>
  );
}

/** How far through the wash is, 0 to 1. */
export const washShare = (landed: number) => landed / LANDS.length;

function throwGlob(root: HTMLElement, paint: string, from: Point, to: Point, size: number, ms: number): void {
  const glob = document.createElement('i');
  glob.dataset.juice = '';
  Object.assign(glob.style, {
    position: 'absolute',
    left: `${-size / 2}px`,
    top: `${-size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '50%',
    background: `radial-gradient(circle at 34% 28%, rgba(255,255,255,.85) 0 13%, transparent 15%), ${paint}`,
    border: '3px solid #233041',
    pointerEvents: 'none',
    zIndex: '30',
  });
  root.appendChild(glob);
  const side = to.x < from.x ? -1 : 1;
  const bend = { x: (from.x + to.x) / 2 + side * (50 + Math.random() * 50), y: from.y + (to.y - from.y) * 0.25 };
  const frames = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const u = 1 - t;
    const x = u * u * from.x + 2 * u * t * bend.x + t * t * to.x;
    const y = u * u * from.y + 2 * u * t * bend.y + t * t * to.y;
    const turn = Math.atan2(u * (bend.y - from.y) + t * (to.y - bend.y), u * (bend.x - from.x) + t * (to.x - bend.x));
    const grow = Math.min(1, 0.4 + t * 2);
    return { transform: `translate(${x}px,${y}px) rotate(${turn}rad) scale(${grow * (1 + 0.3 * t)},${grow * (1 - 0.15 * t)})` };
  });
  const gone = () => glob.remove();
  glob.animate(frames, { duration: ms, easing: 'cubic-bezier(.45,.05,.8,.6)', fill: 'forwards' }).finished.then(gone, gone);
}
