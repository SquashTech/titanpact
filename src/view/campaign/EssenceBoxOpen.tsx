import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../audio/sfx';
import { boxJackpotAt, boxTier } from '../../run/campaign';
import { getTypeColorRgb } from '../combat/typeColors';
import { PlateButton } from '../shared/PlateButton';
import { overlayHost } from '../shared/overlayHost';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { createBoxFx, rasterise, type BoxFx } from './boxFx';
import { essenceIcon } from './campaignIcons';
import './essenceBox.css';

const TAPS = 4;
const TURNS = [1, 1, 2, 2];
const TURN_AT_MS = 110;
const SETTLE_MS = 430;
const CHARGE_MS = 640;
const HITSTOP_MS = 90;
const FIRST_PILE_MS = 560;
const PILE_MS = 300;
/** The box's resting turn, so its side shows. */
const REST_TURN = -28;

const FACES = ['front', 'back', 'left', 'right', 'top'] as const;
/** Each colour's wood and trim, for the splinters; the box's own are in the CSS. */
const WOOD = [['#c9772e', '#8d4a1c', '#ffc83a'], ['#3f9bff', '#2468d8', '#e6f2ff'], ['#b04df0', '#7a2cc4', '#ffc83a'], ['#ffcf3a', '#f09a12', '#fff3c0']];

type Stage = 'tap' | 'charge' | 'white' | 'burst' | 'done';

const buzz = (pattern: number | number[]) => {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
};

/** Which taps turn the box a better colour: any of the four, so no tap gives the end away. */
function turningTaps(tier: number): Set<number> {
  const taps = Array.from({ length: TAPS }, (_, i) => ({ i, at: Math.random() }));
  return new Set(taps.sort((a, b) => a.at - b.at).slice(0, tier).map((t) => t.i));
}

interface Spring {
  x: number;
  v: number;
  to: number;
}
const spring = (s: Spring, k: number, c: number, dt: number) => {
  s.v += (k * (s.to - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
};

/**
 * An Essence Box opened by hand: four taps knock it spinning, each may turn it a better colour, and the
 * last one blows it apart. The colour is a reading of what is already inside (`boxTier`), never a reroll.
 */
export function EssenceBoxOpen({ essence, perFoe, goLabel, onDone }: { essence: Record<string, number>; perFoe: number; goLabel: string; onDone: () => void }) {
  const piles = Object.entries(essence).sort(([, a], [, b]) => a - b);
  const tier = boxTier(essence, perFoe);
  const jackpotAt = boxJackpotAt(perFoe);
  const [stage, setStage] = useState<Stage>(() => (prefersReducedMotion() ? 'done' : 'tap'));
  const [taps, setTaps] = useState(0);
  const [colour, setColour] = useState(() => (prefersReducedMotion() ? tier : 0));
  const [landed, setLanded] = useState(() => (prefersReducedMotion() ? piles.length : 0));
  const [turning] = useState(() => turningTaps(tier));

  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const hop = useRef<HTMLDivElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const lid = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fx = useRef<BoxFx | null>(null);
  const timers = useRef<number[]>([]);
  const count = useRef(0);
  const shown = useRef(0);
  const strain = useRef(0);
  const body = useRef({
    turn: { x: REST_TURN - 200, v: 0, to: REST_TURN },
    squash: { x: 0, v: 0, to: 0 },
    tilt: { x: 0, v: 0, to: 0 },
    size: { x: 0.3, v: 0, to: 1 },
    lift: { x: 0, v: 0, to: 0 },
    y: -260,
    vy: 0,
    shake: 0,
  });
  const sprites = useRef<HTMLCanvasElement[]>([]);

  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const centre = () => ({ x: root.current!.offsetWidth / 2, y: scene.current!.offsetTop + scene.current!.offsetHeight / 2 });

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    fx.current = createBoxFx(canvas.current!, el.offsetWidth, el.offsetHeight);
    sprites.current = piles.flatMap(([type]) => rasterise(essenceIcon(type) ?? ''));
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      const b = body.current;
      for (let i = 0; i < 2; i++) {
        const h = dt / 2;
        spring(b.turn, 70, 12.5, h);
        spring(b.squash, 460, 15, h);
        spring(b.tilt, 190, 11, h);
        spring(b.size, 240, 17, h);
        spring(b.lift, 380, 15, h);
        b.vy += 3300 * h;
        b.y += b.vy * h;
        if (b.y > 0) {
          if (b.vy > 260) {
            const hard = Math.min(1, b.vy / 900);
            b.squash.v -= 9 * hard;
            b.shake = Math.max(b.shake, 9 * hard);
            playSfx('box.land', { gain: 0.5 + 0.5 * hard, pitch: 1.1 - 0.05 * count.current });
          }
          b.y = 0;
          b.vy = 0;
        }
      }
      b.shake *= Math.exp(-9 * dt);
      const s = strain.current;
      const jitter = () => (Math.random() - 0.5) * 2;
      if (hop.current) hop.current.style.transform = `translate(${jitter() * s * 7}px, ${b.y + jitter() * s * 4}px) rotate(${b.tilt.x + jitter() * s * 4}deg) scale(${b.size.x * (1 - b.squash.x * 0.75)}, ${b.size.x * (1 + b.squash.x)})`;
      if (cube.current) cube.current.style.transform = `rotateX(-22deg) rotateY(${b.turn.x}deg)`;
      if (lid.current && s >= 0) lid.current.style.transform = `translateY(${-Math.max(0, b.lift.x) - Math.random() * s * 12}px) rotateZ(${jitter() * s * 5}deg)`;
      if (shadow.current) shadow.current.style.transform = `scale(${b.size.x * Math.max(0.35, 1 + b.y / 420)})`;
      if (scene.current) scene.current.style.transform = `translate(${jitter() * b.shake}px, ${jitter() * b.shake}px)`;
      fx.current?.step(dt);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      timers.current.forEach(window.clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = () => {
    timers.current.forEach(window.clearTimeout);
    setLanded(piles.length);
    setStage('done');
  };

  const burst = () => {
    const at = centre();
    const f = fx.current!;
    const k = 1 + tier * 0.16;
    setStage('burst');
    strain.current = -1;
    cube.current!.querySelectorAll<HTMLElement>('.ebx-face, .ebx-lock').forEach((face, i) => {
      const base = getComputedStyle(face).transform;
      const out = [[0, 60, 420], [40, -260, -200], [-430, -60, 120], [430, -40, 160], [-60, -560, 60]][i % 5];
      const up = i >= 5 ? -260 : 0;
      const from = base === 'none' ? '' : base;
      face.animate(
        [
          { transform: `translate3d(0,0,0) ${from}` },
          { transform: `translate3d(${out[0] * 0.75}px,${out[1] * 0.8 + up}px,${out[2]}px) ${from} rotate3d(1,.6,.4,${260 + i * 40}deg)`, offset: 0.45, easing: 'ease-in' },
          { transform: `translate3d(${out[0] * 1.3}px,${out[1] * 0.4 + 900}px,${out[2]}px) ${from} rotate3d(1,.6,.4,${520 + i * 70}deg)` },
        ],
        { duration: 1000, easing: 'cubic-bezier(.1,.8,.4,1)', fill: 'forwards' }
      );
    });
    f.bang(at.x, at.y, 250 * k, WOOD[tier][0]);
    f.ring(at.x, at.y, 420 * k, 46, '#ffffff', 0.5);
    later(90, () => f.ring(at.x, at.y, 340 * k, 30, WOOD[tier][2], 0.5));
    f.splinters(at.x, at.y, 16 + tier * 5, WOOD[tier], 1150 * k);
    f.essence(at.x, at.y, 16 + tier * 9, sprites.current, 1250 * k);
    later(130, () => f.essence(at.x, at.y, 8 + tier * 7, sprites.current, 1050 * k));
    body.current.shake = 26 + tier * 5;
    playSfx('box.burst');
    buzz([60, 30, 90]);
    piles.forEach(([, n], i) =>
      later(FIRST_PILE_MS + i * PILE_MS, () => {
        setLanded(i + 1);
        const big = n >= jackpotAt;
        playSfx('loot.slam', { pitch: 0.95 + i * 0.12 });
        buzz(big ? [30, 30, 60] : 18);
        body.current.shake = big ? 18 : 7;
        if (big) {
          playSfx('star.reveal');
          f.ring(at.x, at.y, 420, 34, '#ffd84a', 0.5);
          f.essence(at.x, at.y, 14, [sprites.current[i]], 1100);
        }
      })
    );
    later(FIRST_PILE_MS + piles.length * PILE_MS + 180, () => setStage('done'));
  };

  const knock = (side: number) => {
    const n = count.current;
    if (n >= TAPS) return;
    count.current = n + 1;
    setTaps(n + 1);
    const b = body.current;
    b.turn.to += 360 * TURNS[n] * (side < 0 ? -1 : 1);
    b.squash.v -= 5;
    b.vy = -(460 + n * 70);
    b.tilt.v += side * (150 + n * 30);
    b.size.to += 0.05;
    b.lift.to += 4;
    b.lift.v += 160;
    playSfx('box.tap', { pitch: 0.9 + n * 0.14 });
    buzz(14 + n * 6);
    if (turning.has(n))
      later(TURN_AT_MS, () => {
        const next = (shown.current += 1);
        const at = centre();
        setColour(next);
        b.size.to += 0.06;
        b.size.v += 3.4;
        fx.current?.ring(at.x, at.y, 260 + next * 40, 34, WOOD[next][0]);
        fx.current?.splinters(at.x, at.y, 8 + next * 3, WOOD[next - 1], 820);
        b.shake = 12 + next * 3;
        playSfx('box.up', { pitch: [1, 1.19, 1.42][next - 1] });
        buzz([20, 20, 35]);
      });
    if (n + 1 < TAPS) return;
    later(SETTLE_MS, () => {
      setStage('charge');
      playSfx('box.charge');
      b.squash.to = -0.16;
      b.size.to += 0.08;
      b.lift.to = 12;
      const from = performance.now();
      const wind = () => {
        if (strain.current < 0) return;
        strain.current = Math.min(1, (performance.now() - from) / CHARGE_MS);
        if (strain.current < 1) requestAnimationFrame(wind);
      };
      wind();
    });
    later(SETTLE_MS + CHARGE_MS, () => {
      strain.current = 0;
      b.squash.to = 0.12;
      setStage('white');
    });
    later(SETTLE_MS + CHARGE_MS + HITSTOP_MS, burst);
  };

  const press = (e: PointerEvent) => {
    if (stage === 'burst' && landed > 0) return finish();
    if (stage !== 'tap') return;
    const box = root.current!.getBoundingClientRect();
    knock(Math.max(-1, Math.min(1, ((e.clientX - box.left) / box.width - 0.5) * 3)) || 0.2);
  };

  const waiting = stage === 'tap' && taps < TAPS;
  return createPortal(
    <div ref={root} className={`ebx is-${stage}`} data-colour={colour} onPointerDown={press}>
      {Array.from({ length: colour + 1 }, (_, i) => (
        <span key={i} className="ebx-sky" data-sky={i} aria-hidden="true" />
      ))}
      <span className="ebx-rays" aria-hidden="true" />
      <span className="ebx-dark" aria-hidden="true" />
      <div ref={scene} className="ebx-scene">
        {stage !== 'done' && (
          <>
            <span ref={shadow} className="ebx-shadow" aria-hidden="true" />
            <div ref={hop} className="ebx-hop">
              <span className="ebx-glow" aria-hidden="true" />
              <div ref={cube} className="ebx-cube">
                <div className="ebx-body">
                  {FACES.map((face) => (
                    <i key={face} className={`ebx-face is-${face}`} />
                  ))}
                </div>
                <div ref={lid} className="ebx-lid">
                  {FACES.map((face) => (
                    <i key={face} className={`ebx-face is-${face}`} />
                  ))}
                  <i className="ebx-lock" />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <canvas ref={canvas} className="ebx-fx" aria-hidden="true" />
      {stage === 'burst' && <span className="ebx-flash" aria-hidden="true" />}
      {landed > 0 && (
        <div className={`ebx-piles${piles.length > 4 ? ' is-many' : ''}`}>
          {piles.map(([type, n], i) => (
            <span key={type} className={`ebx-pile${i < landed ? ' is-in' : ''}${n >= jackpotAt ? ' is-jackpot' : ''}`} style={{ '--el-rgb': getTypeColorRgb(type) } as CSSProperties}>
              <img src={essenceIcon(type)} alt="" draggable={false} />
              <b>+{n}</b>
              <small>{type}</small>
            </span>
          ))}
        </div>
      )}
      {waiting && (
        <button type="button" className={`ebx-tap${taps === 0 ? ' is-first' : ''}`} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && knock(0.3)}>
          Tap!
        </button>
      )}
      {(stage === 'tap' || stage === 'charge') && (
        <span className="ebx-pips" aria-hidden="true">
          {Array.from({ length: TAPS }, (_, i) => (
            <i key={i} className={i < taps ? 'is-on' : ''} />
          ))}
        </span>
      )}
      {stage === 'done' && (
        <PlateButton className="cmp-coach-go ebx-go" onClick={onDone}>
          {goLabel}
        </PlateButton>
      )}
    </div>,
    overlayHost()
  );
}
