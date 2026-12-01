import { useLayoutEffect, useRef } from 'react';
import type { Beat } from './buildBeats';
import type { Delivery } from './moveFx';
import { getTypeColorRgb } from './typeColors';
import './moveFx.css';

/**
 * The move crossing the field (moveFx.ts): on the declaration beat the caster winds up and the
 * payload travels; on the landing beat it pays off across what it hit. Keyed per beat by
 * FightScreen, so a tap cuts whatever is still playing. Spawned nodes and Web Animations only —
 * the per-type burst on each figure (TypeFx) still plays beneath it.
 */
export function MoveFxLayer({ beat }: { beat: Beat }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = ref.current;
    const cue = cueOf(beat);
    const field = layer?.closest<HTMLElement>('.battlefield');
    if (!layer || !cue || !field) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const s = new Scene(layer, field, cue.type);
    try {
      (cue.phase === 'cast' ? CAST : LAND)[cue.delivery](s, cue);
    } catch {
      /* A figure left the field mid-beat: the burst on the card still says what happened. */
    }
    return () => s.dispose();
  }, [beat]);
  return <div ref={ref} className="move-fx" aria-hidden="true" />;
}

interface Cue {
  phase: 'cast' | 'land';
  delivery: Delivery;
  type: string;
  casterId: string;
  targetIds: readonly string[];
}

function cueOf(beat: Beat): Cue | null {
  const declared = beat.bannerMove;
  if (declared?.fx && beat.events.some((e) => e.type === 'MoveDeclared')) {
    return { phase: 'cast', ...declared.fx, casterId: declared.casterId, targetIds: declared.targetIds };
  }
  const action = beat.actionMove;
  const landed = (beat.fx ?? []).filter((f) => f.kind !== 'cannonball').map((f) => f.combatantId);
  if (action?.fx && landed.length > 0) return { phase: 'land', ...action.fx, casterId: action.casterId, targetIds: landed };
  return null;
}

interface P {
  x: number;
  y: number;
}
interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Where the body is: the middle of the sprite. */
  body: P;
  /** Where the feet are. */
  foot: P;
}

const EASE_OUT = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
const EASE_IN = 'cubic-bezier(0.6, 0, 0.9, 0.4)';

class Scene {
  private readonly els: Element[] = [];
  private readonly anims: Animation[] = [];
  private readonly origin: DOMRect;
  private readonly k: number;

  constructor(
    private readonly layer: HTMLDivElement,
    private readonly field: HTMLElement,
    type: string
  ) {
    this.origin = field.getBoundingClientRect();
    this.k = this.origin.width / (field.offsetWidth || this.origin.width) || 1;
    layer.style.setProperty('--rgb', getTypeColorRgb(type));
    layer.className = `move-fx t-${type.toLowerCase()}`;
  }

  private local(r: DOMRect) {
    return {
      left: (r.left - this.origin.left) / this.k,
      right: (r.right - this.origin.left) / this.k,
      top: (r.top - this.origin.top) / this.k,
      bottom: (r.bottom - this.origin.top) / this.k,
    };
  }

  card(id: string): HTMLElement | null {
    return this.field.querySelector<HTMLElement>(`[data-combatant="${CSS.escape(id)}"]`);
  }

  figure(id: string): Box | null {
    const stage = this.card(id)?.querySelector('.combatant-stage');
    if (!stage) return null;
    const b = this.local(stage.getBoundingClientRect());
    const cx = (b.left + b.right) / 2;
    const h = Math.min(b.bottom - b.top, 96);
    return { ...b, body: { x: cx, y: b.bottom - h * 0.45 }, foot: { x: cx, y: b.bottom - 6 } };
  }

  /** The whole side a figure stands on. */
  row(id: string): (Box & { el: HTMLElement }) | null {
    const el = this.card(id)?.closest<HTMLElement>('.team-row');
    const f = this.figure(id);
    if (!el || !f) return null;
    const b = this.local(el.getBoundingClientRect());
    return { ...b, body: { x: (b.left + b.right) / 2, y: f.body.y }, foot: { x: (b.left + b.right) / 2, y: f.foot.y }, el };
  }

  spawn(cls: string, at: P, style: Record<string, string | number> = {}): HTMLElement {
    const el = document.createElement('i');
    el.className = `mfx-${cls}`;
    el.style.left = `${at.x}px`;
    el.style.top = `${at.y}px`;
    for (const [key, v] of Object.entries(style)) el.style.setProperty(key, typeof v === 'number' ? `${v}px` : v);
    this.layer.appendChild(el);
    this.els.push(el);
    return el;
  }

  play(el: Element | null | undefined, frames: Keyframe[], ms: number, delay = 0, easing = 'linear', fill: FillMode = 'both'): void {
    if (!el) return;
    this.anims.push(el.animate(frames, { duration: ms, delay, easing, fill }));
  }

  /** A jagged bolt between two points, drawn as SVG over the field. */
  bolt(a: P, b: P, delay: number, ms = 260): void {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mfx-svg');
    const pts = [a];
    const steps = 7;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const jitter = (i % 2 ? 1 : -1) * (8 + ((i * 7) % 9));
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      pts.push({ x: a.x + dx * t + (-dy / len) * jitter, y: a.y + dy * t + (dx / len) * jitter });
    }
    pts.push(b);
    const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    svg.innerHTML = `<polyline class="glow" points="${line}"/><polyline class="core" points="${line}"/>`;
    this.layer.appendChild(svg);
    this.els.push(svg);
    this.play(svg, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], ms, delay);
  }

  /** The figure goes white for a frame or two — the hit is felt before it is read. */
  hitstop(id: string, delay: number): void {
    const portrait = this.card(id)?.querySelector('.combatant-portrait');
    this.play(portrait, [{ filter: 'brightness(4) saturate(0)' }, { filter: 'brightness(4) saturate(0)', offset: 0.7 }, { filter: 'none' }], 120, delay, 'linear', 'none');
    const f = this.figure(id);
    if (!f) return;
    const flash = this.spawn('flash', f.body);
    this.play(flash, [{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }], 360, delay, EASE_OUT);
    const ring = this.spawn('ring', f.body);
    this.play(ring, [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], 420, delay + 30, EASE_OUT);
  }

  shake(el: Element | null | undefined, delay: number, px = 4): void {
    this.play(
      el,
      [0, px, -px, px * 0.6, -px * 0.6, px * 0.3, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? -px * 0.4 : 0}px)` })),
      300,
      delay,
      'linear',
      'none'
    );
  }

  /** Moves a figure (its ground and all) by an offset, holding there or returning from it. */
  lunge(id: string, to: P, ms: number, delay: number, back = false): void {
    const stage = this.card(id)?.querySelector('.combatant-stage');
    const there = `translate(${to.x}px, ${to.y}px) scale(1.06)`;
    this.play(stage, back ? [{ transform: there }, { transform: 'none' }] : [{ transform: 'none' }, { transform: there }], ms, delay, back ? EASE_OUT : EASE_IN, back ? 'backwards' : 'both');
  }

  dispose(): void {
    for (const a of this.anims) a.cancel();
    for (const el of this.els) el.remove();
  }
}

type Play = (s: Scene, cue: Cue) => void;

/** The caster gathers its element: a glow swelling over it, motes drawn in. */
function windup(s: Scene, id: string, ms = 380): Box | null {
  const f = s.figure(id);
  if (!f) return null;
  s.play(s.spawn('glow', f.body), [{ transform: 'scale(0.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.9, offset: 0.7 }, { transform: 'scale(0.6)', opacity: 0 }], ms + 120, 0, EASE_OUT);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const from = `translate(${Math.cos(a) * 46}px, ${Math.sin(a) * 40}px)`;
    s.play(s.spawn('mote', f.body), [{ transform: `${from} scale(1.2)`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(0, 0) scale(0.4)', opacity: 0 }], ms, i * 25, EASE_IN);
  }
  return f;
}

function arc(a: P, b: P, lift: number, steps = 10): P[] {
  const mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - lift };
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return { x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * mid.y + t * t * b.y };
  });
}

/** Short of the target by `gap` px, along the line from `a`. */
function shortOf(a: P, b: P, gap: number): P {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: b.x - ((b.x - a.x) / d) * gap, y: b.y - ((b.y - a.y) / d) * gap };
}

function rowOf(s: Scene, cue: Cue) {
  return s.row(cue.targetIds[0]);
}

/** Every target in left-to-right order, so a sweep reaches them as it passes. */
function leftToRight(s: Scene, cue: Cue): { id: string; f: Box }[] {
  return cue.targetIds
    .map((id) => ({ id, f: s.figure(id) }))
    .filter((t): t is { id: string; f: Box } => !!t.f)
    .sort((a, b) => a.f.body.x - b.f.body.x);
}

function flyTo(s: Scene, cls: string, a: P, b: P, lift: number, ms: number, delay: number, trail: number): void {
  const path = arc(a, b, lift);
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const frames = path.map((p) => ({ transform: `translate(${p.x - a.x}px, ${p.y - a.y}px) rotate(${angle}deg)` }));
  for (let i = trail; i >= 0; i--) {
    const el = s.spawn(i === 0 ? cls : `${cls} is-trail`, a);
    s.play(el, frames.map((f) => ({ ...f, opacity: i === 0 ? 1 : 0.5 - i * 0.07 })), ms, delay + i * 28, EASE_OUT);
  }
}

const CAST: Record<Delivery, Play> = {
  orb(s, cue) {
    const c = windup(s, cue.casterId);
    cue.targetIds.forEach((id, n) => {
      const t = s.figure(id);
      if (!c || !t) return;
      flyTo(s, 'orb', c.body, shortOf(c.body, t.body, 14), 70, 360, 300 + n * 90, 5);
    });
  },
  shot(s, cue) {
    const c = windup(s, cue.casterId, 300);
    cue.targetIds.forEach((id, n) => {
      const t = s.figure(id);
      if (!c || !t) return;
      flyTo(s, 'shot', c.body, shortOf(c.body, t.body, 10), 16, 200, 300 + n * 80, 3);
    });
  },
  dash(s, cue) {
    const c = s.figure(cue.casterId);
    const t = s.figure(cue.targetIds[0]);
    if (!c || !t) return;
    s.lunge(cue.casterId, { x: (t.body.x - c.body.x) * 0.55, y: (t.body.y - c.body.y) * 0.55 }, 220, 220);
    s.play(s.spawn('glow', c.body), [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(0.9)', opacity: 0.7 }, { opacity: 0 }], 300, 0, EASE_OUT);
  },
  beam(s, cue) {
    const c = windup(s, cue.casterId, 420);
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!c || !t) continue;
      const len = Math.hypot(t.body.x - c.body.x, t.body.y - c.body.y);
      const aim = s.spawn('aim', c.body, { width: len, rotate: `${(Math.atan2(t.body.y - c.body.y, t.body.x - c.body.x) * 180) / Math.PI}deg` });
      s.play(aim, [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 0.8, transform: 'scaleX(1)', offset: 0.4 }, { opacity: 0.3 }, { opacity: 0.8 }], 500, 260, EASE_OUT);
    }
  },
  smite(s, cue) {
    windup(s, cue.casterId, 300);
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      const above = { x: t.body.x, y: Math.max(14, t.top - 26) };
      s.play(s.spawn('cloud', above), [{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 420, 240, EASE_OUT);
    }
  },
  erupt(s, cue) {
    windup(s, cue.casterId, 320);
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      s.play(s.spawn('scar', t.foot), [{ transform: 'scaleX(0.1)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.6 }, { transform: 'scaleX(1)', opacity: 0.6 }], 480, 260, EASE_OUT);
    }
  },
  fall(s, cue) {
    windup(s, cue.casterId, 300);
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      s.play(s.spawn('shade', t.foot), [{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 560, 200, EASE_OUT);
      s.play(s.spawn('rock is-big', { x: t.body.x, y: 18 }), [{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, transform: 'scale(1)' }], 300, 300);
    }
  },
  wall(s, cue) {
    windup(s, cue.casterId, 420);
    const r = rowOf(s, cue);
    if (!r) return;
    const h = r.bottom - r.top;
    s.play(s.spawn('wall', { x: r.left - 10, y: r.foot.y }, { height: Math.min(h, 120) }), [{ opacity: 0, transform: 'scaleY(0.2)' }, { opacity: 0.9, transform: 'scaleY(1)' }], 420, 300, EASE_OUT);
  },
  wave(s, cue) {
    windup(s, cue.casterId, 420);
    const r = rowOf(s, cue);
    if (!r) return;
    const h = r.bottom - r.top;
    s.play(s.spawn('wave', { x: r.left - 20, y: r.foot.y }, { height: Math.min(h * 0.8, 100) }), [{ opacity: 0, transform: 'scaleY(0.1)' }, { opacity: 1, transform: 'scaleY(0.75)' }], 460, 280, EASE_OUT);
  },
  chain(s, cue) {
    const c = windup(s, cue.casterId, 380);
    if (!c) return;
    for (let i = 0; i < 3; i++) s.bolt(c.body, { x: c.body.x + (i - 1) * 26, y: c.top + 6 }, 120 + i * 110, 160);
  },
  rain(s, cue) {
    windup(s, cue.casterId, 380);
    const r = rowOf(s, cue);
    if (!r) return;
    for (const x of rainXs(r)) s.play(s.spawn('shade is-small', { x, y: r.foot.y - ((x * 7) % 10) }), [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 400, 200 + ((x * 13) % 200), EASE_OUT);
  },
  quake(s, cue) {
    windup(s, cue.casterId, 380);
    const r = rowOf(s, cue);
    if (!r) return;
    s.play(s.spawn('scar is-long', r.foot, { width: r.right - r.left - 30 }), [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 0.8 }], 480, 260, EASE_OUT);
    s.shake(r.el, 360, 2);
  },
  pulse(s, cue) {
    const c = windup(s, cue.casterId, 480);
    if (!c) return;
    s.play(s.spawn('ring', c.body), [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(0.4)', opacity: 0.9 }], 420, 200, EASE_IN);
  },
  sweep(s, cue) {
    const c = s.figure(cue.casterId);
    const r = rowOf(s, cue);
    if (!c || !r) return;
    s.lunge(cue.casterId, { x: (r.body.x - c.body.x) * 0.45, y: (r.body.y - c.body.y) * 0.45 }, 240, 200);
    s.play(s.spawn('glow', c.body), [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.7 }, { opacity: 0 }], 320, 0, EASE_OUT);
  },
  rise(s, cue) {
    windup(s, cue.casterId, 420);
  },
  ring(s, cue) {
    windup(s, cue.casterId, 420);
  },
};

/** Where a rain's pieces land along a row: evenly spread, a little scattered, never random so a replay matches. */
function rainXs(r: Box): number[] {
  const n = 11;
  const span = r.right - r.left - 24;
  return Array.from({ length: n }, (_, i) => r.left + 12 + (span * (i + 0.5)) / n + (((i * 37) % 13) - 6));
}

/** When a sweep moving from `from` to `to` over `ms` reaches x. */
function reachedAt(x: number, from: number, to: number, ms: number, delay = 0): number {
  return delay + Math.max(0, Math.min(1, (x - from) / (to - from || 1))) * ms;
}

const LAND: Record<Delivery, Play> = {
  orb(s, cue) {
    cue.targetIds.forEach((id, n) => s.hitstop(id, n * 70));
  },
  shot(s, cue) {
    cue.targetIds.forEach((id, n) => {
      s.hitstop(id, n * 60);
      s.shake(s.card(id)?.querySelector('.combatant-stage'), n * 60, 3);
    });
  },
  dash(s, cue) {
    const c = s.figure(cue.casterId);
    const t = s.figure(cue.targetIds[0]);
    if (!c || !t) return;
    const held = { x: (t.body.x - c.body.x) * 0.55, y: (t.body.y - c.body.y) * 0.55 };
    const claws = cue.type === 'Beast' ? 3 : 1;
    for (let i = 0; i < claws; i++) {
      const off = (i - (claws - 1) / 2) * 16;
      const el = s.spawn(claws > 1 ? 'slash is-claw' : 'slash', { x: t.body.x + off, y: t.body.y + off * 0.3 }, { rotate: claws > 1 ? '-58deg' : '-32deg' });
      s.play(el, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.45 }, { transform: 'scaleX(1.1)', opacity: 0 }], 300, i * 50, EASE_OUT);
    }
    s.hitstop(cue.targetIds[0], 40);
    s.shake(s.card(cue.targetIds[0])?.querySelector('.combatant-stage'), 60, 5);
    s.lunge(cue.casterId, held, 300, 140, true);
  },
  beam(s, cue) {
    const c = s.figure(cue.casterId);
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!c || !t) continue;
      const len = Math.hypot(t.body.x - c.body.x, t.body.y - c.body.y);
      const beam = s.spawn('beam', c.body, { width: len, rotate: `${(Math.atan2(t.body.y - c.body.y, t.body.x - c.body.x) * 180) / Math.PI}deg` });
      s.play(beam, [{ transform: 'scale(0, 0.4)', opacity: 1 }, { transform: 'scale(1, 1)', opacity: 1, offset: 0.25 }, { transform: 'scale(1, 1.2)', opacity: 1, offset: 0.6 }, { transform: 'scale(1, 0)', opacity: 0 }], 480, 0, EASE_OUT);
      s.hitstop(id, 110);
    }
  },
  smite(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      if (cue.type === 'Storm') {
        s.bolt({ x: t.body.x + 14, y: -10 }, t.body, 0, 320);
        s.bolt({ x: t.body.x - 10, y: -10 }, t.foot, 60, 260);
      } else {
        s.play(s.spawn('column is-sky', t.foot, { height: t.foot.y + 20 }), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1.2)', opacity: 1, offset: 0.3 }, { transform: 'scaleX(0)', opacity: 0 }], 520, 0, EASE_OUT);
      }
      s.hitstop(id, 50);
      s.shake(s.card(id)?.closest('.team-row'), 60, 3);
    }
  },
  erupt(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      for (let i = 0; i < 5; i++) {
        const x = t.foot.x + (i - 2) * 14;
        const tall = 46 + (2 - Math.abs(i - 2)) * 18;
        s.play(s.spawn('spike', { x, y: t.foot.y }, { height: tall }), [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.1)', offset: 0.3 }, { transform: 'scaleY(1)', offset: 0.7, opacity: 1 }, { transform: 'scaleY(0.2)', opacity: 0 }], 560, Math.abs(i - 2) * 40, EASE_OUT);
      }
      s.hitstop(id, 60);
      s.shake(s.card(id)?.closest('.team-row'), 40, 3);
    }
  },
  fall(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      const drop = t.body.y - 18;
      s.play(s.spawn('rock is-big', { x: t.body.x, y: 18 }), [{ transform: 'translateY(0) rotate(0deg)' }, { transform: `translateY(${drop}px) rotate(160deg)`, offset: 0.8 }, { transform: `translateY(${drop - 6}px) rotate(170deg) scale(1.25)`, opacity: 0 }], 280, 0, 'cubic-bezier(0.5, 0, 1, 0.7)');
      s.play(s.spawn('dust', t.foot), [{ transform: 'scale(0.3)', opacity: 0.9 }, { transform: 'scale(1.6, 1)', opacity: 0 }], 520, 220, EASE_OUT);
      s.hitstop(id, 220);
      s.shake(s.card(id)?.closest('.team-row'), 230, 5);
    }
  },
  wall(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    const h = r.bottom - r.top;
    const from = r.left - 10;
    const to = r.right + 50;
    s.play(s.spawn('wall', { x: from, y: r.foot.y }, { height: Math.min(h, 120) }), [{ transform: 'translateX(0) scaleY(1)', opacity: 0.9 }, { transform: `translateX(${to - from}px) scaleY(1.15)`, opacity: 0.9, offset: 0.85 }, { transform: `translateX(${to - from + 20}px) scaleY(0.4)`, opacity: 0 }], 620, 0, 'ease-in-out');
    for (let i = 0; i < 9; i++) {
      const x = from + ((to - from) * i) / 8;
      s.play(s.spawn('mote is-ember', { x, y: r.foot.y - 10 }), [{ transform: 'translate(0, 0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${((i * 11) % 17) - 8}px, -${50 + ((i * 23) % 40)}px)`, opacity: 0 }], 700, (i / 8) * 520, EASE_OUT);
    }
    for (const { id, f } of leftToRight(s, cue)) s.hitstop(id, reachedAt(f.body.x, from, to, 530));
    s.shake(r.el, 200, 3);
    s.play(s.spawn('scorch', r.foot, { width: r.right - r.left }), [{ opacity: 0 }, { opacity: 0.6, offset: 0.3 }, { opacity: 0 }], 1400, 300);
  },
  wave(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    const h = r.bottom - r.top;
    const from = r.left - 20;
    const to = r.right + 40;
    s.play(s.spawn('wave', { x: from, y: r.foot.y }, { height: Math.min(h * 0.8, 100) }), [{ transform: 'translateX(0) scaleY(0.75)', opacity: 1 }, { transform: `translateX(${(to - from) * 0.5}px) scaleY(1.15)`, opacity: 1 }, { transform: `translateX(${to - from}px) scaleY(0.5)`, opacity: 0 }], 700, 0, 'ease-in-out');
    for (let i = 0; i < 12; i++) {
      const x = from + ((to - from) * i) / 11;
      s.play(s.spawn('mote is-drop', { x, y: r.foot.y - h * 0.6 }), [{ transform: 'translate(0, 0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${((i * 13) % 21) - 4}px, -${24 + ((i * 17) % 30)}px)`, offset: 0.5 }, { transform: `translate(${((i * 13) % 21) + 6}px, 20px)`, opacity: 0 }], 600, (i / 11) * 600, EASE_OUT);
    }
    for (const { id, f } of leftToRight(s, cue)) s.hitstop(id, reachedAt(f.body.x, from, to, 640));
    s.shake(r.el, 260, 3);
  },
  chain(s, cue) {
    const c = s.figure(cue.casterId);
    const ts = leftToRight(s, cue);
    if (!c || ts.length === 0) return;
    let from = c.body;
    ts.forEach(({ id, f }, n) => {
      s.bolt(from, f.body, n * 170, 300);
      s.bolt(from, f.body, n * 170 + 60, 220);
      s.hitstop(id, n * 170 + 30);
      from = f.body;
    });
    s.play(s.spawn('veil', { x: 0, y: 0 }), [{ opacity: 0 }, { opacity: 0.5, offset: 0.1 }, { opacity: 0 }], 260, 0);
    s.shake(s.card(ts[0].id)?.closest('.team-row'), 40, 3);
  },
  rain(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    rainXs(r).forEach((x, i) => {
      const land = r.foot.y - ((x * 7) % 10);
      const delay = i * 48 + ((i * 29) % 70);
      s.play(s.spawn('rock', { x: x + 24, y: -16 }), [{ transform: 'translate(0, 0)', opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: `translate(-24px, ${land + 16}px)`, opacity: 1, offset: 0.92 }, { transform: `translate(-24px, ${land + 16}px) scale(1.4)`, opacity: 0 }], 340, delay, 'cubic-bezier(0.4, 0, 1, 0.8)');
      s.play(s.spawn('dust is-small', { x, y: land }), [{ transform: 'scale(0.3)', opacity: 0.8 }, { transform: 'scale(1.4, 1)', opacity: 0 }], 380, delay + 270, EASE_OUT);
    });
    for (const { id } of leftToRight(s, cue)) s.hitstop(id, 300);
    s.shake(r.el, 220, 4);
  },
  quake(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    s.play(s.spawn('scar is-long', r.foot, { width: r.right - r.left - 10 }), [{ transform: 'scaleX(0.2)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.3 }, { opacity: 0 }], 700, 0, EASE_OUT);
    const span = r.right - r.left - 30;
    for (let i = 0; i < 9; i++) {
      const x = r.left + 15 + (span * i) / 8;
      const tall = 30 + ((i * 23) % 38);
      s.play(s.spawn('spike', { x, y: r.foot.y }, { height: tall }), [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.1)', offset: 0.3 }, { transform: 'scaleY(1)', offset: 0.7, opacity: 1 }, { transform: 'scaleY(0.2)', opacity: 0 }], 560, 80 + Math.abs(i - 4) * 35, EASE_OUT);
    }
    for (const { id } of leftToRight(s, cue)) s.hitstop(id, 110);
    s.shake(r.el, 60, 6);
  },
  pulse(s, cue) {
    const c = s.figure(cue.casterId);
    const r = rowOf(s, cue);
    if (!c || !r) return;
    for (let i = 0; i < 2; i++) {
      s.play(s.spawn('ring is-wide', r.body, { width: r.right - r.left }), [{ transform: 'scale(0.15)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 0 }], 620, i * 140, EASE_OUT);
    }
    s.play(s.spawn('veil', { x: 0, y: 0 }), [{ opacity: 0 }, { opacity: 0.35, offset: 0.2 }, { opacity: 0 }], 500, 0);
    for (const { id } of leftToRight(s, cue)) s.hitstop(id, 160);
  },
  sweep(s, cue) {
    const c = s.figure(cue.casterId);
    const r = rowOf(s, cue);
    if (!c || !r) return;
    const held = { x: (r.body.x - c.body.x) * 0.45, y: (r.body.y - c.body.y) * 0.45 };
    const cres = s.spawn('crescent', r.body, { width: r.right - r.left + 20 });
    s.play(cres, [{ transform: 'rotate(-35deg) scale(0.6)', opacity: 0 }, { transform: 'rotate(-5deg) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'rotate(20deg) scale(1.05)', opacity: 0 }], 380, 0, EASE_OUT);
    for (const { id, f } of leftToRight(s, cue)) s.hitstop(id, reachedAt(f.body.x, r.left, r.right, 200));
    s.shake(r.el, 80, 4);
    s.lunge(cue.casterId, held, 320, 160, true);
  },
  rise(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      s.play(s.spawn('column', t.foot, { height: t.bottom - t.top + 30 }), [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 0.85, offset: 0.3 }, { transform: 'scaleX(0.2)', opacity: 0 }], 700, 0, EASE_OUT);
      for (let i = 0; i < 6; i++) {
        s.play(s.spawn('mote', { x: t.foot.x + (i - 2.5) * 12, y: t.foot.y }), [{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translateY(-${70 + ((i * 19) % 30)}px)`, opacity: 0 }], 760, i * 60, EASE_OUT);
      }
    }
  },
  ring(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    s.play(s.spawn('ring is-ground', r.foot, { width: r.right - r.left }), [{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.1)', opacity: 0 }], 820, 0, EASE_OUT);
    const span = r.right - r.left - 20;
    for (let i = 0; i < 12; i++) {
      s.play(s.spawn('mote', { x: r.left + 10 + (span * i) / 11, y: r.foot.y }), [{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translateY(-${60 + ((i * 29) % 50)}px)`, opacity: 0 }], 800, 80 + ((i * 47) % 300), EASE_OUT);
    }
    LAND.rise(s, cue);
  },
};
