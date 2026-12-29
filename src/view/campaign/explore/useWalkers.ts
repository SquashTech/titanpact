// Moves the party over a map and the view with it. Written straight to the figures each frame, as the
// camp's are (useYard.ts); React only draws who is there and what stands about.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { LocationMap } from '../../../data/maps/types';
import type { CampaignState } from '../../../run/campaign';
import { standing, type Point, type WalkPlan } from '../../../run/campaignMap';
import { playSfx } from '../../../audio/sfx';
import { prefersReducedMotion } from '../../shared/reducedMotion';
import { Fog, holesFor } from './fog';

type Way = 'south' | 'east' | 'west' | 'north';

const PACE = 250;
/** Ground already walked is crossed in under a second, however much of it there is. */
const DASH = 620;
const DASH_PER_POINT = 9;
/** Points each hero walks behind the one ahead. */
const GAP = 9;
const TRAIL = 60;
/** Where the party gathers at a camp, last in line to first. */
const CAMPED = [[-52, 6], [-48, 40], [-12, 50], [26, 46], [52, 18], [0, 0]] as const;
/** The leader's height on screen, from the top. */
const EYE_LINE = 0.5;
const GLIMPSE_MS = 1100;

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

/** The line the party last stood in, kept over a fight's screens. */
let lastLine: { seed: number; at: Point; trail: Point[] } | null = null;

export interface WalkersInput {
  state: CampaignState;
  map: LocationMap;
  /** The party in walking order. */
  order: readonly string[];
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
  const seed = input.state.expedition!.seed;
  const kept = useRef(lastLine?.seed === seed ? lastLine : null).current;
  const first = useRef(standing(input.state, input.map)).current;
  const at = useRef<Point>(first);
  const trail = useRef<Point[]>(kept && Math.hypot(kept.at.x - first.x, kept.at.y - first.y) < 4 ? kept.trail : camped(first));
  const [glimpsing, setGlimpsing] = useState(!!input.glimpse && !prefersReducedMotion());
  const cam = useRef({ x: 0, y: 0, tx: 0, ty: 0, z: 1, held: glimpsing, slow: false, map: false, ready: false });
  const [near, setNear] = useState('');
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
        c.held = false;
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
  const { state, map } = input;
  useEffect(() => {
    if (!paperOf(input)) return;
    const fresh = !fog.current;
    fog.current ??= new Fog(input.paper.current!, map.areas[map.areas.length - 1].top, map.width, map.bottom - map.areas[map.areas.length - 1].top);
    for (const hole of holesFor(state, map)) fog.current.open(hole, fresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.maps, state.expedition?.walk]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      step(dt);
      fog.current?.tick();
      drawFigures();
      look(dt);
      frame = requestAnimationFrame(tick);
    };

    const step = (dt: number) => {
      const r = route.current;
      if (!r) return;
      let left = dt * (prefersReducedMotion() ? 1e6 : r.plan.points[r.next]?.known ? r.dash : PACE);
      while (left > 0) {
        const to = r.plan.points[r.next];
        if (!to) {
          route.current = null;
          return r.done();
        }
        const away = Math.hypot(to.x - at.current.x, to.y - at.current.y);
        if (away > left) {
          at.current = { x: at.current.x + ((to.x - at.current.x) / away) * left, y: at.current.y + ((to.y - at.current.y) / away) * left };
          return;
        }
        at.current = { x: to.x, y: to.y };
        left -= away;
        r.next++;
        trail.current.push(at.current);
        if (trail.current.length > TRAIL) trail.current.shift();
        if (!to.known && r.next % 6 === 0) fog.current?.open({ ...at.current, r: 96 }, false);
      }
    };

    const drawFigures = () => {
      const line = trail.current;
      live.current.order.forEach((id, i) => {
        const el = figures.current.get(id);
        if (!el) return;
        const p = i === 0 ? at.current : line[Math.max(0, line.length - 1 - i * GAP)] ?? at.current;
        const was = ways.current.get(id) ?? { way: 'north' as Way, x: p.x, y: p.y, drawn: '' };
        const [dx, dy] = [p.x - was.x, p.y - was.y];
        const moving = !!route.current && Math.hypot(dx, dy) > 0.05;
        const { ahead } = live.current;
        const way = moving ? headed(dx, dy, was.way) : ahead && !route.current ? headed(ahead.x - p.x, ahead.y - p.y, was.way) : was.way;
        const drawn = `road-walker is-${way}${moving ? ' is-walking' : ''}`;
        if (drawn !== was.drawn) {
          const sheet = el.querySelector('.road-walker');
          if (sheet) sheet.className = drawn;
        }
        el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
        el.style.zIndex = String(depth(p.y));
        ways.current.set(id, { way, x: p.x, y: p.y, drawn });
      });
      lastLine = { seed, at: at.current, trail: line };
    };

    const look = (dt: number) => {
      const c = cam.current;
      const { view, world, map, roof, glimpse } = live.current;
      const el = view.current;
      if (!el || !world.current) return;
      const { w, h } = size.current;
      const zoom = w / map.width;
      if (!c.ready) {
        c.x = c.tx = (c.held && glimpse ? glimpse.x : at.current.x) - w / 2;
        c.y = c.ty = c.held && glimpse ? glimpse.y - h * 0.45 : at.current.y - h * EYE_LINE;
      }
      if (!c.held) {
        c.tx = c.map ? (map.width - w) / 2 : at.current.x - w / 2;
        c.ty = at.current.y - h * (c.map ? 0.5 : EYE_LINE);
      }
      if (c.map) {
        // Pulled clear of the bars over the top and foot of the land.
        const half = h / 2 / zoom;
        c.ty = Math.max(roof + half - 150 - h / 2, Math.min(map.bottom - half + 220 - h / 2, c.ty));
      } else {
        c.tx = Math.max(0, Math.min(Math.max(0, map.width - w), c.tx));
        c.ty = Math.max(roof, Math.min(map.bottom - h, c.ty));
      }
      const pace = c.ready ? Math.min(1, dt * (c.map || (route.current && route.current.plan.points[route.current.next]?.known) ? 13 : 7)) : 1;
      c.z += ((c.map ? zoom : 1) - c.z) * (c.ready ? Math.min(1, dt * 13) : 1);
      if (Math.abs(c.z - (c.map ? zoom : 1)) < 0.002) c.z = c.map ? zoom : 1;
      c.x += (c.tx - c.x) * pace;
      c.y += c.slow ? Math.min(c.ty - c.y, dt * Math.max(900, (c.ty - c.y) * 1.6)) : (c.ty - c.y) * pace;
      c.ready = true;
      world.current.style.transform = `translate3d(${(w / 2 - c.z * (c.x + w / 2)).toFixed(2)}px, ${(h / 2 - c.z * (c.y + h / 2)).toFixed(2)}px, 0) scale(${c.z.toFixed(4)})`;
      const shown = h / c.z / 2 + 260;
      const mid = c.y + h / 2;
      setNear(map.areas.flatMap(({ top }, i) => (mid - shown < (i ? map.areas[i - 1].top : map.bottom) && mid + shown > top ? [i + 1] : [])).join());
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = useCallback((plan: WalkPlan, done: () => void) => {
    const known = plan.points.filter((p) => p.known).length;
    playSfx('map.path', { gain: 0.6 });
    cam.current.held = false;
    cam.current.map = false;
    route.current = { plan, next: 0, dash: Math.max(DASH, known * DASH_PER_POINT), done };
  }, []);

  const drag = useCallback((by: { x: number; y: number }, from: { x: number; y: number }) => {
    const c = cam.current;
    c.held = true;
    if (!c.map) c.x = c.tx = from.x - by.x;
    c.y = c.ty = from.y - by.y / c.z;
  }, []);

  const setMap = useCallback((on: boolean) => {
    cam.current.map = on;
    cam.current.held = false;
  }, []);

  /** A point on the screen, in its own pixels, as a point on the land. */
  const toLand = useCallback((x: number, y: number): Point => {
    const c = cam.current;
    const { w, h } = size.current;
    return { x: (x - w / 2) / c.z + c.x + w / 2, y: (y - h / 2) / c.z + c.y + h / 2 };
  }, []);

  return { figure, go, drag, setMap, toLand, camera: cam, near, glimpsing };
}

/** The land runs into negative y, so what stands further south is still in front. */
export const depth = (y: number) => Math.round(y) + 10000;

const paperOf = (input: WalkersInput) => input.paper.current;

function camped(at: Point): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < CAMPED.length - 1; i++)
    for (let k = i ? 1 : 0; k <= GAP; k++) points.push({ x: at.x + CAMPED[i][0] + ((CAMPED[i + 1][0] - CAMPED[i][0]) * k) / GAP, y: at.y + CAMPED[i][1] + ((CAMPED[i + 1][1] - CAMPED[i][1]) * k) / GAP });
  return points;
}
