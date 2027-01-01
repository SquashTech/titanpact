// Moves the party over a map and the view with it. Written straight to the figures each frame, as the
// camp's are (useYard.ts); React only draws who is there and what stands about.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { LocationMap } from '../../../data/maps/types';
import type { CampaignState } from '../../../run/campaign';
import { standing, type Point, type WalkPlan } from '../../../run/campaignMap';
import { playSfx } from '../../../audio/sfx';
import { prefersReducedMotion } from '../../shared/reducedMotion';
import { Fog } from './fog';
import { MARGIN, WALKED, type Hole } from './sight';

type Way = 'south' | 'east' | 'west' | 'north';

const PACE = 250;
/** Ground already walked is crossed in under a second, however much of it there is. */
const DASH = 620;
const DASH_PER_POINT = 9;
/** How far each hero walks behind the one ahead, and the points of road kept for it. */
const GAP = 54;
const TRAIL = 70;
/** Stopped, the line closes up at this pace and steps in behind whoever is in front, so one figure stands for them all. */
const CLOSE = 620;
const STEP_IN = 44;
const SETTLE_MS = 180;
const GLIMPSE_MS = 1100;
/** How close the view may come, how close it starts, and the zoom under which it is a map to read. */
const NEAREST = 1.15;
const PLAY_ZOOM = 0.8;
const MAP_ZOOM = 0.6;
const FURTHEST = 0.36;
/** Screen kept clear of the bars over the top and foot of a map. */
const MAP_HEAD = 72;
const MAP_FOOT = 20;
/** A flick loses this much of its speed a second. */
const DRAG_LOSS = 4.5;
/** Figures never shrink past this share of their own size. */
const LEAST_MARK = 0.7;

/** The way a step looks, slow to turn off the way it already looks so a slanting path never flickers. */
function headed(dx: number, dy: number, was: Way): Way {
  const sideways = was === 'east' || was === 'west';
  if (Math.abs(dx) * (sideways ? 1.4 : 1) > Math.abs(dy) * (sideways ? 1 : 1.4)) return dx > 0 ? 'east' : 'west';
  return dy > 0 ? 'south' : 'north';
}

interface Route {
  plan: WalkPlan;
  next: number;
  dash: number;
  done: () => void;
}

/** The zoom the player last chose to walk at. */
let playZoom = PLAY_ZOOM;

/** `x`, `y`: the land under the middle of the screen. */
interface Camera {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  tz: number;
  vx: number;
  vy: number;
  mode: 'glimpse' | 'follow' | 'free';
  slow: boolean;
  /** Following the finger exactly. */
  held: boolean;
  ready: boolean;
}

const between = (low: number, n: number, high: number) => (low > high ? (low + high) / 2 : Math.max(low, Math.min(high, n)));

export interface WalkersInput {
  state: CampaignState;
  map: LocationMap;
  /** Everything clear of paper. */
  holes: readonly Hole[];
  /** The party in walking order. */
  order: readonly string[];
  /** Who stands for the party when it stops, if not its leader. */
  front?: string;
  /** The furthest north the view may go. */
  roof: number;
  view: RefObject<HTMLDivElement | null>;
  world: RefObject<HTMLDivElement | null>;
  paper: RefObject<HTMLCanvasElement | null>;
  /** What the party has stopped in front of, to look at. */
  ahead: Point | null;
  /** Looked at first, before the view comes down to the party. */
  glimpse: Point | null;
}

export function useWalkers(input: WalkersInput) {
  const live = useRef(input);
  live.current = input;
  const figures = useRef(new Map<string, HTMLElement>());
  const ways = useRef(new Map<string, { way: Way; x: number; y: number; drawn: string }>());
  const fog = useRef<Fog | null>(null);
  const route = useRef<Route | null>(null);
  const first = useRef(standing(input.state, input.map)).current;
  const at = useRef<Point>(first);
  const trail = useRef<Point[]>([first]);
  /** How far back down the road each hero is, and how settled the party is where it stands. */
  const behind = useRef(new Map<string, number>());
  const settled = useRef(1);
  const [glimpsing, setGlimpsing] = useState(!!input.glimpse && !prefersReducedMotion());
  const cam = useRef<Camera>({ x: 0, y: 0, z: playZoom, tx: 0, ty: 0, tz: playZoom, vx: 0, vy: 0, mode: glimpsing ? 'glimpse' : 'follow', slow: false, held: false, ready: false });
  const [near, setNear] = useState('');
  const [mapped, setMapped] = useState(false);
  /** The area under the middle of the view. */
  const [over, setOver] = useState(1);
  /** The party is out of view. */
  const [away, setAway] = useState(false);
  /** Read off the page only when it changes: asking each frame would lay the whole land out again. */
  const size = useRef({ w: 1, h: 1 });
  useLayoutEffect(() => {
    const el = input.view.current!;
    const measure = () => (size.current = { w: el.clientWidth, h: el.clientHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const place = useRef(new Map<string, (el: HTMLElement | null) => void>());
  const figure = useCallback((id: string) => {
    if (!place.current.has(id))
      place.current.set(id, (el) => {
        if (el) figures.current.set(id, el);
        else figures.current.delete(id);
        ways.current.delete(id);
      });
    return place.current.get(id)!;
  }, []);

  useEffect(() => {
    if (!glimpsing) return;
    const c = cam.current;
    const timers = [
      setTimeout(() => {
        c.mode = 'follow';
        c.slow = true;
      }, GLIMPSE_MS),
      setTimeout(() => {
        c.slow = false;
        setGlimpsing(false);
      }, GLIMPSE_MS + 1900),
    ];
    return () => timers.forEach(clearTimeout);
  }, [glimpsing]);

  // Everything already seen is cut at once; what a step brings into sight spreads.
  const { map, holes } = input;
  useEffect(() => {
    if (!paperOf(input)) return;
    const fresh = !fog.current;
    fog.current ??= new Fog(input.paper.current!, -MARGIN, map.areas[map.areas.length - 1].top - MARGIN, map.width + MARGIN * 2, map.bottom - map.areas[map.areas.length - 1].top + MARGIN * 2);
    for (const hole of holes) fog.current.open(hole, fresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holes]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const went = step(dt);
      fog.current?.tick();
      drawFigures(dt, went);
      look(dt);
      frame = requestAnimationFrame(tick);
    };

    /** Walks the leader on, and says how far. */
    const step = (dt: number): number => {
      const r = route.current;
      if (!r) return 0;
      let went = 0;
      let left = dt * (prefersReducedMotion() ? 1e6 : r.plan.points[r.next]?.known ? r.dash : PACE);
      while (left > 0) {
        const to = r.plan.points[r.next];
        if (!to) {
          route.current = null;
          r.done();
          return went;
        }
        const away = Math.hypot(to.x - at.current.x, to.y - at.current.y);
        if (away > left) {
          at.current = { x: at.current.x + ((to.x - at.current.x) / away) * left, y: at.current.y + ((to.y - at.current.y) / away) * left };
          return went + left;
        }
        at.current = { x: to.x, y: to.y };
        left -= away;
        went += away;
        r.next++;
        trail.current.push(at.current);
        if (trail.current.length > TRAIL) trail.current.shift();
        if (!to.known && r.next % 6 === 0) fog.current?.open({ ...at.current, r: WALKED }, false);
      }
      return went;
    };

    const drawFigures = (dt: number, went: number) => {
      const still = prefersReducedMotion();
      const rest = !route.current;
      settled.current = still ? Number(rest) : Math.max(0, Math.min(1, settled.current + ((rest ? 1 : -1) * dt * 1000) / SETTLE_MS));
      live.current.order.forEach((id, i) => {
        const el = figures.current.get(id);
        if (!el) return;
        const back = behind.current.get(id) ?? 0;
        const now = rest ? (still ? 0 : Math.max(0, back - dt * CLOSE)) : Math.min(i * GAP, back + went);
        behind.current.set(id, now);
        const p = backAlong(at.current, trail.current, now);
        const into = Math.min(settled.current, Math.max(0, 1 - now / STEP_IN));
        const front = id === (live.current.front ?? live.current.order[0]);
        const was = ways.current.get(id) ?? { way: 'north' as Way, x: p.x, y: p.y, drawn: '' };
        const [dx, dy] = [p.x - was.x, p.y - was.y];
        const moving = (!rest || now > 0) && Math.hypot(dx, dy) > 0.05;
        const { ahead } = live.current;
        const way = moving ? headed(dx, dy, was.way) : ahead && rest ? headed(ahead.x - p.x, ahead.y - p.y, was.way) : was.way;
        const drawn = `road-walker is-${way}${moving ? ' is-walking' : ''}`;
        if (drawn !== was.drawn) {
          const sheet = el.querySelector('.road-walker');
          if (sheet) sheet.className = drawn;
        }
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
        el.style.opacity = front ? '1' : (1 - into).toFixed(2);
        el.style.zIndex = String(depth(p.y));
        ways.current.set(id, { way, x: p.x, y: p.y, drawn });
      });
    };

    let mark = '';
    const look = (dt: number) => {
      const c = cam.current;
      const { view, world, map, roof, glimpse } = live.current;
      const el = view.current;
      if (!el || !world.current) return;
      const { w, h } = size.current;
      if (c.mode !== 'free') {
        const on = c.mode === 'glimpse' && glimpse ? glimpse : at.current;
        c.tx = on.x;
        c.ty = on.y;
      } else if (!c.held) {
        c.tx += c.vx * dt;
        c.ty += c.vy * dt;
        const keep = Math.exp(-DRAG_LOSS * dt);
        c.vx *= keep;
        c.vy *= keep;
      }
      const far = c.tz < MAP_ZOOM;
      const half = { x: w / 2 / c.tz, y: h / 2 / c.tz };
      c.tx = between(half.x, c.tx, map.width - half.x);
      c.ty = between(roof + half.y - (far ? MAP_HEAD / c.tz : 0), c.ty, map.bottom - half.y + (far ? MAP_FOOT / c.tz : 0));
      const now = !c.ready || c.held;
      const pace = now ? 1 : Math.min(1, dt * (c.mode === 'free' || (route.current && route.current.plan.points[route.current.next]?.known) ? 13 : 7));
      c.z = now || Math.abs(c.z - c.tz) < 0.002 ? c.tz : c.z + (c.tz - c.z) * Math.min(1, dt * 13);
      c.x += (c.tx - c.x) * pace;
      c.y += c.slow ? Math.min(c.ty - c.y, dt * Math.max(900, (c.ty - c.y) * 1.6)) : (c.ty - c.y) * pace;
      c.ready = true;
      world.current.style.transform = `translate3d(${(w / 2 - c.z * c.x).toFixed(2)}px, ${(h / 2 - c.z * c.y).toFixed(2)}px, 0) scale(${c.z.toFixed(4)})`;
      const drawn = Math.max(1, LEAST_MARK / c.z).toFixed(2);
      if (drawn !== mark) {
        mark = drawn;
        // Not on the world itself: the land's own thousands of shapes would all be styled again.
        world.current.querySelectorAll<HTMLElement>('.xp-things, .xp-over').forEach((e) => e.style.setProperty('--mark', drawn));
      }
      setMapped(far);
      const off = { x: Math.abs(at.current.x - c.x) * c.z, y: (at.current.y - c.y) * c.z + h / 2 };
      setAway(c.mode === 'free' && (off.x > w / 2 || off.y < 60 || off.y > h * (far ? 1 : 0.74)));
      const shown = h / c.z / 2 + 260;
      const mid = c.y;
      setOver(map.areas.reduce((n, { top }, i) => (mid < top && i + 1 < map.areas.length ? i + 2 : n), 1));
      setNear(map.areas.flatMap(({ top }, i) => (mid - shown < (i ? map.areas[i - 1].top : map.bottom) && mid + shown > top ? [i + 1] : [])).join());
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = useCallback((plan: WalkPlan, done: () => void) => {
    const known = plan.points.filter((p) => p.known).length;
    playSfx('map.path', { gain: 0.6 });
    follow();
    route.current = { plan, next: 0, dash: Math.max(DASH, known * DASH_PER_POINT), done };
  }, []);

  /** The rest of the way at a run. */
  const hurry = useCallback(() => {
    for (const p of route.current?.plan.points.slice(route.current.next) ?? []) p.known = true;
  }, []);

  const skipGlimpse = useCallback(() => {
    Object.assign(cam.current, { mode: 'follow', slow: false });
    setGlimpsing(false);
  }, []);

  /** Back over the party, at the zoom the player walks at. */
  const follow = useCallback(() => {
    Object.assign(cam.current, { mode: 'follow', held: false, slow: false, tz: playZoom, vx: 0, vy: 0 });
  }, []);

  /** Holds `land` under a point of the screen, at a zoom if one is given: a drag, a pinch or a wheel. */
  const hold = useCallback((land: Point, screen: Point, zoom?: number) => {
    const c = cam.current;
    const { w, h } = size.current;
    const { map, roof } = live.current;
    c.tz = Math.max(Math.min(FURTHEST, w / map.width), h / (map.bottom - roof) / 1.2, Math.min(NEAREST, zoom ?? c.z));
    if (zoom !== undefined && c.tz >= MAP_ZOOM) playZoom = c.tz;
    Object.assign(c, { mode: 'free', held: true, vx: 0, vy: 0, tx: land.x - (screen.x - w / 2) / c.tz, ty: land.y - (screen.y - h / 2) / c.tz });
  }, []);

  /** Let go, still moving at `speed` in screen pixels a second. */
  const release = useCallback((speed: Point) => {
    const c = cam.current;
    Object.assign(c, { held: false, vx: prefersReducedMotion() ? 0 : -speed.x / c.z, vy: prefersReducedMotion() ? 0 : -speed.y / c.z });
  }, []);

  /** The whole of an area, clear of the bars. */
  const frame = useCallback((area: number) => {
    const { w, h } = size.current;
    const { map } = live.current;
    const ys = Object.values(map.spots).flatMap((s) => (s.area === area ? [s.y] : []));
    const [top, foot] = [Math.min(...ys) - 170, Math.max(...ys) + 90];
    const z = Math.min(w / map.width, (h - MAP_HEAD - MAP_FOOT) / (foot - top));
    Object.assign(cam.current, { mode: 'free', held: false, slow: false, vx: 0, vy: 0, tz: z, tx: map.width / 2, ty: (top + foot) / 2 - (MAP_HEAD - MAP_FOOT) / 2 / z });
  }, []);

  /** A point on the screen, in its own pixels, as a point on the land. */
  const toLand = useCallback((x: number, y: number): Point => {
    const c = cam.current;
    const { w, h } = size.current;
    return { x: (x - w / 2) / c.z + c.x, y: (y - h / 2) / c.z + c.y };
  }, []);

  return { figure, go, hurry, skipGlimpse, follow, hold, release, frame, toLand, camera: cam, near, over, mapped, away, glimpsing };
}

/** The land runs into negative y, so what stands further south is still in front. */
export const depth = (y: number) => Math.round(y) + 10000;

const paperOf = (input: WalkersInput) => input.paper.current;

/** The place `far` back along the road walked to `at`. */
function backAlong(at: Point, trail: readonly Point[], far: number): Point {
  let from = at;
  for (let i = trail.length - 1; i >= 0; i--) {
    const to = trail[i];
    const gap = Math.hypot(to.x - from.x, to.y - from.y);
    if (gap >= far) return gap === 0 ? from : { x: from.x + ((to.x - from.x) / gap) * far, y: from.y + ((to.y - from.y) / gap) * far };
    far -= gap;
    from = to;
  }
  return from;
}
