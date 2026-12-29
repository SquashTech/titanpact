// Moves everyone at camp: home up the road after a trip, then strolling round the fire. Written straight to
// the figures each frame, so React only draws who is here.
import { useCallback, useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { FIRE, gap, ROAD_END, route, strollSpot, VISITOR_SPOT, wayTo, type Spot, type Way } from './campYard';

export const VISITOR = 'visitor';
/** The party is through the gap in the trees and the visitor behind it. */
export const ARRIVE_MS = 3300;
const HOME_PACE = 100;
const STROLL_PACE = 34;
const VISITOR_WALK: readonly Spot[] = [{ x: 102, y: 186 }, { x: 128, y: 186 }, { x: 128, y: VISITOR_SPOT.y }, VISITOR_SPOT];

/** Behind the visitor's gift, where nobody would be seen. */
const GIFT_SPOT: Spot = { x: VISITOR_SPOT.x, y: VISITOR_SPOT.y - 54 };

interface Figure extends Spot {
  way: Way;
  path: Spot[];
  pace: number;
  /** Seconds before it sets off again. */
  rest: number;
  drawn: string;
}

const seconds = (from: number, to: number) => from + Math.random() * (to - from);
const goalOf = (f: Figure): Spot => f.path[f.path.length - 1] ?? f;

function heart(el: HTMLElement | undefined) {
  el?.querySelector('.yard-heart')?.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0', offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1500 });
}
function hop(el: HTMLElement | undefined) {
  el?.querySelector('.yard-body')?.animate([{ translate: '0 0' }, { translate: '0 -18px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 320, easing: 'ease-out' });
}

/** `fresh`: just back from a trip, so everyone walks in. `visitor` names the one here, null for nobody. */
export function useYard(party: readonly { id: string; home: Spot }[], visitor: string | null, fresh: boolean, arrived: boolean) {
  const els = useRef(new Map<string, HTMLElement>());
  const figures = useRef(new Map<string, Figure>());
  const comingHome = useRef(fresh && !prefersReducedMotion());
  const here = useRef(arrived);
  here.current = arrived;

  const refs = useRef(new Map<string, (el: HTMLElement | null) => void>());
  const place = useCallback((id: string) => {
    if (!refs.current.has(id))
      refs.current.set(id, (el) => {
        if (el) els.current.set(id, el);
        else els.current.delete(id);
        const figure = figures.current.get(id);
        if (figure) figure.drawn = '';
      });
    return refs.current.get(id)!;
  }, []);

  const names = party.map((p) => p.id).join();
  useEffect(() => {
    const all = figures.current;
    for (const id of [...all.keys()]) if (id !== VISITOR && !party.some((p) => p.id === id)) all.delete(id);
    // The deepest spots are walked to first, so nobody passes through anybody.
    const order = [...party].sort((a, b) => b.home.y - a.home.y);
    order.forEach(({ id, home }, i) => {
      if (all.has(id)) return;
      const start = comingHome.current ? { x: ROAD_END.x, y: ROAD_END.y - i * 30 } : home;
      const path = comingHome.current ? [{ x: ROAD_END.x, y: 4 }, ...(route({ x: ROAD_END.x, y: 4 }, home) ?? [home])] : [];
      all.set(id, { ...start, way: 'south', path, pace: HOME_PACE, rest: seconds(1, 6), drawn: '' });
    });
    comingHome.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names]);

  useEffect(() => {
    if (!visitor) return void figures.current.delete(VISITOR);
    const walks = !here.current && !prefersReducedMotion();
    figures.current.set(VISITOR, { ...(walks ? { x: ROAD_END.x, y: ROAD_END.y - 70 } : VISITOR_SPOT), way: 'south', path: walks ? [...VISITOR_WALK] : [], pace: HOME_PACE + 20, rest: Infinity, drawn: '' });
  }, [visitor]);

  useEffect(() => {
    const still = prefersReducedMotion();
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const everyone = [...figures.current];
      for (const [id, f] of everyone) {
        const wasMoving = f.path.length > 0;
        walk(f, dt);
        if (id !== VISITOR && !still) {
          if (wasMoving && f.path.length === 0) settle(id, f, everyone);
          else if (!wasMoving && (f.rest -= dt) < 0) {
            f.rest = seconds(2, 6);
            const taken = everyone.filter(([o]) => o !== id).map(([, o]) => goalOf(o));
            const to = strollSpot(figures.current.has(VISITOR) ? [...taken, GIFT_SPOT] : taken, Math.random);
            const path = to && route(f, to);
            if (path) Object.assign(f, { path, pace: STROLL_PACE });
          }
        }
        draw(els.current.get(id), f);
      }
      frame = requestAnimationFrame(tick);
    };
    const settle = (id: string, f: Figure, everyone: [string, Figure][]) => {
      f.rest = seconds(3, 9);
      const friend = everyone.find(([o, g]) => o !== id && o !== VISITOR && g.path.length === 0 && gap(g, f) < 48);
      if (gap(f, FIRE) < 44) f.way = wayTo(f, FIRE);
      else if (friend) {
        f.way = wayTo(f, friend[1]);
        friend[1].way = wayTo(friend[1], f);
        if (Math.random() < 0.6) heart(els.current.get(id));
      } else if (Math.random() < 0.6) f.way = 'south';
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  /** A tapped hero stops, turns and is pleased. */
  const greet = useCallback((id: string) => {
    const f = figures.current.get(id);
    if (!f) return;
    if (id !== VISITOR) Object.assign(f, { path: [], way: 'south', rest: 3 });
    hop(els.current.get(id));
    heart(els.current.get(id));
  }, []);

  /** A tap on the grass calls the nearest hero over. */
  const call = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const to = { x: ((e.clientX - r.left) / r.width) * 200, y: ((e.clientY - r.top) / r.height) * 400 };
    const near = [...figures.current].filter(([id]) => id !== VISITOR).sort(([, a], [, b]) => gap(a, to) - gap(b, to));
    for (const [, f] of near) {
      const path = route(f, to);
      if (path) return void Object.assign(f, { path, pace: 64 });
    }
  }, []);

  return { place, greet, call };
}

function walk(f: Figure, dt: number) {
  let left = f.pace * dt;
  while (left > 0 && f.path.length > 0) {
    const to = f.path[0];
    const away = gap(f, to);
    if (away > 0.01) f.way = wayTo(f, to);
    if (away <= left) {
      f.x = to.x;
      f.y = to.y;
      f.path.shift();
    } else {
      f.x += ((to.x - f.x) / away) * left;
      f.y += ((to.y - f.y) / away) * left;
    }
    left -= away;
  }
}

function draw(el: HTMLElement | undefined, f: Figure) {
  const stage = el?.parentElement;
  if (!el || !stage) return;
  const moving = f.path.length > 0;
  const unit = stage.offsetWidth / 200;
  const now = `${f.x.toFixed(2)},${f.y.toFixed(2)},${f.way},${moving},${unit}`;
  if (now === f.drawn) return;
  f.drawn = now;
  el.style.transform = `translate(${f.x * unit}px, ${f.y * unit}px)`;
  el.style.zIndex = `${Math.round(f.y) + 100}`;
  el.classList.toggle('is-moving', moving);
  const sprite = el.querySelector('.road-walker');
  if (sprite) sprite.className = `road-walker is-${f.way}${moving ? ' is-walking' : ''}`;
}
