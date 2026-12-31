import { useLayoutEffect, useRef, type MutableRefObject } from 'react';
import type { Beat } from './buildBeats';
import type { Delivery, Grandeur } from './moveFx';
import type { ParticleField, Point as P } from './particles/field';
import { FieldFrame, type FigureBox as Box } from './particles/figureBox';
import * as fx from './particles/recipes';
import { getTypeColorRgb } from './typeColors';
import './moveFx.css';

/**
 * The move crossing the field (moveFx.ts): on the declaration beat the caster winds up and the
 * payload travels; on the landing beat it pays off across what it hit. Keyed per beat by
 * FightScreen, so a tap cuts whatever is still playing. What an element is made of is particles
 * (particles/recipes.ts); blades, bolts, beams and the heroes' own movement are nodes and Web Animations.
 */
export function MoveFxLayer({ beat, particles }: { beat: Beat; particles: MutableRefObject<ParticleField | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = ref.current;
    const cue = cueOf(beat);
    const field = layer?.closest<HTMLElement>('.battlefield');
    // No particles means the player asked for less motion.
    if (!layer || !cue || !field || !particles.current) return;
    const s = new Scene(layer, field, particles.current, cue);
    try {
      if (cue.grand) (cue.phase === 'cast' ? GRAND_CAST : GRAND_LAND)[cue.grand](s, cue);
      (cue.phase === 'cast' ? CAST : LAND)[cue.delivery](s, cue);
    } catch {
      /* A figure left the field mid-beat: the burst below still says what happened. */
    }
    if (cue.phase === 'land') for (const id of cue.targetIds) s.burst(id, 0);
    return () => s.dispose();
  }, [beat, particles]);
  return <div ref={ref} className="move-fx" aria-hidden="true" />;
}

interface Cue {
  phase: 'cast' | 'land';
  delivery: Delivery;
  type: string;
  grand?: Grandeur;
  casterId: string;
  targetIds: readonly string[];
  /** The landed figures on the caster's own side: given something rather than struck. */
  granted?: ReadonlySet<string>;
}

function cueOf(beat: Beat): Cue | null {
  const declared = beat.bannerMove;
  if (declared?.fx && beat.events.some((e) => e.type === 'MoveDeclared')) {
    return { phase: 'cast', ...declared.fx, casterId: declared.casterId, targetIds: declared.targetIds };
  }
  const action = beat.actionMove;
  const landed = (beat.fx ?? []).filter((f) => f.kind !== 'cannonball');
  if (!action?.fx || landed.length === 0) return null;
  return {
    phase: 'land',
    ...action.fx,
    casterId: action.casterId,
    targetIds: landed.map((f) => f.combatantId),
    granted: new Set(landed.filter((f) => f.kind === 'buff').map((f) => f.combatantId)),
  };
}

const EASE_OUT = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
const EASE_IN = 'cubic-bezier(0.6, 0, 0.9, 0.4)';

const GRAND_POWER: Record<Grandeur, number> = { late: 1.25, signature: 1.6 };

class Scene extends FieldFrame {
  private readonly els: Element[] = [];
  private readonly anims: Animation[] = [];
  private readonly burstOn = new Set<string>();
  readonly type: string;
  readonly power: number;

  constructor(
    private readonly layer: HTMLDivElement,
    field: HTMLElement,
    readonly p: ParticleField,
    private readonly cue: Cue
  ) {
    super(field);
    this.type = cue.type;
    this.power = cue.grand ? GRAND_POWER[cue.grand] : 1;
    layer.style.setProperty('--rgb', getTypeColorRgb(cue.type));
    layer.className = `move-fx t-${cue.type.toLowerCase()}`;
  }

  /** The element going off on a figure, once a landing, when the delivery reaches it. */
  burst(id: string, delay: number): void {
    const f = this.figure(id);
    if (!f || this.burstOn.has(id)) return;
    this.burstOn.add(id);
    this.p.after(delay, () => (this.cue.granted?.has(id) ? fx.grant(this.p, this.type, f) : fx.elementBurst(this.p, this.type, f, this.power)));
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

  play(el: Element | null | undefined, frames: Keyframe[], ms: number, delay = 0, easing = 'linear', fill: FillMode = 'forwards'): void {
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
    this.burst(id, delay);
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

  /** A fading copy of a figure's sprite, for afterimages along a charge. */
  ghost(id: string, by: P, ms: number, delay: number): void {
    const img = this.card(id)?.querySelector<HTMLImageElement>('img.combatant-portrait');
    if (!img) return;
    const b = this.local(img.getBoundingClientRect());
    const el = document.createElement('img');
    el.src = img.src;
    el.className = 'mfx-ghost';
    el.style.left = `${(b.left + b.right) / 2}px`;
    el.style.top = `${(b.top + b.bottom) / 2}px`;
    el.style.width = `${b.right - b.left}px`;
    el.style.height = `${b.bottom - b.top}px`;
    if (new DOMMatrix(getComputedStyle(img).transform === 'none' ? undefined : getComputedStyle(img).transform).a < 0) el.style.scale = '-1 1';
    this.layer.appendChild(el);
    this.els.push(el);
    this.play(el, [{ transform: 'translate(0, 0)', opacity: 0.55 }, { transform: `translate(${by.x}px, ${by.y}px)`, opacity: 0 }], ms, delay, EASE_OUT);
  }

  /** The whole arena jolts: kept for a signature landing. */
  quakeField(delay: number, px = 7): void {
    this.shake(this.field, delay, px);
  }

  dispose(): void {
    for (const a of this.anims) a.cancel();
    for (const el of this.els) el.remove();
  }
}

type Play = (s: Scene, cue: Cue) => void;

/** The caster draws its element in out of the air. */
function windup(s: Scene, id: string, ms = 380): Box | null {
  const f = s.figure(id);
  if (f) fx.gather(s.p, s.type, f.body, ms, s.power);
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

/** A ball of the element thrown from `a` to `b`, `size` px across its middle. */
function flyTo(s: Scene, a: P, b: P, lift: number, ms: number, delay: number, size: number): void {
  fx.comet(s.p, s.type, arc(a, b, lift), ms, delay, size);
}

type SignatureDelivery = 'meteor' | 'pillar' | 'vortex' | 'barrage' | 'maw' | 'gaze' | 'shockwave' | 'blades' | 'charge' | 'bloom' | 'nova' | 'halo';

/** Every figure the cue names that is still on the field. */
function targetsOf(s: Scene, cue: Cue): { id: string; f: Box }[] {
  return cue.targetIds.map((id) => ({ id, f: s.figure(id) })).filter((t): t is { id: string; f: Box } => !!t.f);
}

function rowShake(s: Scene, id: string, delay: number, px: number): void {
  s.shake(s.card(id)?.closest('.team-row'), delay, px);
}

const meteorStart = (f: Box): P => ({ x: f.body.x + 80, y: 8 });

/** A spiral's path: `turns` circles closing from `r0` to nothing around `c`, begun `from` of the way round. */
function spiral(c: P, r0: number, turns: number, from: number, steps = 24): P[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const a = (t * turns + from) * Math.PI * 2;
    const r = r0 * (1 - t);
    return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * 0.55 };
  });
}

const SIGNATURE_CAST: Record<SignatureDelivery, Play> = {
  meteor(s, cue) {
    windup(s, cue.casterId, 360);
    for (const { f } of targetsOf(s, cue)) {
      s.play(s.spawn('shade', f.foot), [{ transform: 'scale(0.1)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1 }], 640, 160, EASE_OUT);
      s.p.after(240, () => fx.gather(s.p, s.type, meteorStart(f), 520, 2));
    }
  },
  pillar(s, cue) {
    windup(s, cue.casterId, 380);
    for (const { id, f } of targetsOf(s, cue)) {
      s.play(s.spawn('scar', f.foot, { width: 110 }), [{ transform: 'scaleX(0.1)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1 }], 500, 220, EASE_OUT);
      rowShake(s, id, 380, 2);
    }
  },
  vortex(s, cue) {
    windup(s, cue.casterId, 380);
    for (const { f } of targetsOf(s, cue)) {
      for (let i = 0; i < 2; i++) {
        s.play(s.spawn('spiral', f.body), [{ transform: 'rotate(0deg) scale(1.5)', opacity: 0 }, { transform: 'rotate(200deg) scale(1.2)', opacity: 0.8 }], 640, 200 + i * 120, EASE_OUT);
      }
    }
  },
  barrage(s, cue) {
    const c = windup(s, cue.casterId, 420);
    if (!c) return;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const at = { x: c.body.x + Math.cos(a) * 36, y: c.body.y + Math.sin(a) * 28 };
      s.p.after(180 + i * 30, () => fx.gather(s.p, s.type, at, 380, 0.5));
    }
  },
  maw(s, cue) {
    windup(s, cue.casterId, 340);
    for (const { f } of targetsOf(s, cue)) {
      s.play(s.spawn('jaw is-top', { x: f.body.x, y: f.body.y - 46 }), [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380, 220, EASE_OUT);
      s.play(s.spawn('jaw is-bottom', { x: f.body.x, y: f.body.y + 46 }), [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 380, 220, EASE_OUT);
    }
  },
  gaze(s, cue) {
    windup(s, cue.casterId, 340);
    s.play(s.spawn('veil is-dark', { x: 0, y: 0 }), [{ opacity: 0 }, { opacity: 0.25 }], 400, 100);
    for (const { f } of targetsOf(s, cue)) {
      s.play(s.spawn('eye', { x: f.body.x, y: Math.max(18, f.top - 10) }), [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(0.15)', opacity: 1, offset: 0.4 }, { transform: 'scaleY(1)', opacity: 1 }], 560, 200, EASE_OUT);
    }
  },
  shockwave(s, cue) {
    windup(s, cue.casterId, 300);
    s.lunge(cue.casterId, { x: 0, y: -28 }, 260, 160);
  },
  blades(s, cue) {
    CAST.dash(s, cue);
    const c = s.figure(cue.casterId);
    if (c) s.play(s.spawn('slash', c.body, { rotate: '-60deg' }), [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(0.6)', opacity: 0.8 }, { opacity: 0 }], 300, 120, EASE_OUT);
  },
  charge(s, cue) {
    const c = s.figure(cue.casterId);
    const t = targetsOf(s, cue)[0]?.f;
    if (!c || !t) return;
    const back = { x: (c.body.x - t.body.x) * 0.12, y: (c.body.y - t.body.y) * 0.12 };
    s.lunge(cue.casterId, back, 300, 120);
    fx.gather(s.p, s.type, c.body, 520, s.power);
    for (let i = 0; i < 4; i++) fx.kick(s.p, c.foot, 0.6, 180 + i * 90);
  },
  bloom(s, cue) {
    windup(s, cue.casterId, 360);
    for (const { f } of targetsOf(s, cue)) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        s.play(s.spawn('petal', { x: f.body.x + Math.cos(a) * 30, y: f.body.y + Math.sin(a) * 22 }), [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: `scale(0.7) rotate(${60 * i}deg)`, opacity: 0.9 }], 380, 220 + i * 40, EASE_OUT);
      }
    }
  },
  nova(s, cue) {
    windup(s, cue.casterId, 380);
    for (const { f } of targetsOf(s, cue)) {
      s.p.after(200, () => fx.gather(s.p, s.type, f.body, 520, 2.2));
    }
  },
  halo(s, cue) {
    windup(s, cue.casterId, 400);
    for (const { f } of targetsOf(s, cue)) {
      s.p.after(200, () => fx.gather(s.p, s.type, { x: f.body.x, y: f.top - 4 }, 460));
    }
  },
};

const SIGNATURE_LAND: Record<SignatureDelivery, Play> = {
  meteor(s, cue) {
    targetsOf(s, cue).forEach(({ id, f }, n) => {
      const from = meteorStart(f);
      const d = n * 110;
      flyTo(s, from, f.body, -20, 240, d, 26);
      const hit = d + 230;
      s.play(s.spawn('flash is-big', f.body), [{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], 460, hit, EASE_OUT);
      s.play(s.spawn('ring is-ground', f.foot, { width: 150 }), [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 0 }], 520, hit, EASE_OUT);
      fx.kick(s.p, f.foot, 1.6, hit);
      fx.geyser(s.p, s.type, f.foot, 90, 260, hit, 24);
      s.hitstop(id, hit);
      rowShake(s, id, hit, 7);
    });
  },
  pillar(s, cue) {
    targetsOf(s, cue).forEach(({ id, f }, n) => {
      const d = n * 90;
      fx.geyser(s.p, s.type, f.foot, f.foot.y + 20, 520, d, 24);
      fx.kick(s.p, f.foot, 1.4, d);
      s.hitstop(id, d + 90);
      rowShake(s, id, d + 60, 6);
    });
  },
  vortex(s, cue) {
    for (const { id, f } of targetsOf(s, cue)) {
      for (let i = 0; i < 3; i++) {
        s.play(s.spawn('spiral', f.body), [{ transform: 'rotate(0deg) scale(1.5)', opacity: 0.9 }, { transform: 'rotate(620deg) scale(0.2)', opacity: 0.9, offset: 0.85 }, { transform: 'rotate(700deg) scale(0)', opacity: 0 }], 640, i * 70, 'cubic-bezier(0.5, 0, 0.9, 0.6)');
      }
      for (let i = 0; i < 4; i++) fx.comet(s.p, s.type, spiral(f.body, 78, 1.5, i / 4), 560, i * 20, 9);
      s.play(s.spawn('flash is-big', f.body), [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 0 }], 380, 560, EASE_OUT);
      s.hitstop(id, 560);
    }
  },
  barrage(s, cue) {
    const c = s.figure(cue.casterId);
    const ts = targetsOf(s, cue);
    if (!c || ts.length === 0) return;
    for (let i = 0; i < 8; i++) {
      const { id, f } = ts[i % ts.length];
      const jitter = { x: f.body.x + (((i * 23) % 30) - 15), y: f.body.y + (((i * 17) % 24) - 12) };
      flyTo(s, { x: c.body.x + (((i * 13) % 20) - 10), y: c.body.y - 6 }, jitter, 26 + (i % 3) * 14, 170, i * 60, 8);
      s.play(s.spawn('flash is-small', jitter), [{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], 220, i * 60 + 150, EASE_OUT);
      if (i < ts.length) s.hitstop(id, 150);
      if (i % 2 === 0) s.shake(s.card(id)?.querySelector('.combatant-stage'), i * 60 + 150, 3);
    }
  },
  maw(s, cue) {
    targetsOf(s, cue).forEach(({ id, f }, n) => {
      const d = n * 80;
      const snap = (cls: string, dy: number) =>
        s.play(s.spawn(cls, { x: f.body.x, y: f.body.y + dy }), [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-dy * 0.82}px)`, opacity: 1, offset: 0.3 }, { transform: `translateY(${-dy * 0.82}px)`, opacity: 1, offset: 0.7 }, { transform: `translateY(${-dy * 0.6}px)`, opacity: 0 }], 520, d, EASE_IN);
      snap('jaw is-top', -46);
      snap('jaw is-bottom', 46);
      s.hitstop(id, d + 150);
      s.shake(s.card(id)?.querySelector('.combatant-stage'), d + 160, 7);
    });
  },
  gaze(s, cue) {
    s.play(s.spawn('veil is-dark', { x: 0, y: 0 }), [{ opacity: 0.25 }, { opacity: 0 }], 600, 200);
    for (const { id, f } of targetsOf(s, cue)) {
      const eye = { x: f.body.x, y: Math.max(18, f.top - 10) };
      s.play(s.spawn('eye', eye), [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.2, 0)', opacity: 0 }], 620, 0, EASE_OUT);
      s.play(s.spawn('beam', eye, { width: f.body.y - eye.y, rotate: '90deg' }), [{ transform: 'scale(0, 0.5)', opacity: 1 }, { transform: 'scale(1, 1)', opacity: 1, offset: 0.3 }, { transform: 'scale(1, 0)', opacity: 0 }], 460, 90, EASE_OUT);
      s.hitstop(id, 160);
    }
  },
  shockwave(s, cue) {
    const c = s.figure(cue.casterId);
    if (!c) return;
    s.lunge(cue.casterId, { x: 0, y: -28 }, 140, 0, true);
    fx.kick(s.p, c.foot, 1.5, 110);
    const steps = 5;
    for (const { id, f } of targetsOf(s, cue)) {
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const at = { x: c.foot.x + (f.foot.x - c.foot.x) * t, y: c.foot.y + (f.foot.y - c.foot.y) * t };
        s.play(s.spawn('ring is-ground', at, { width: 80 + k * 16 }), [{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], 420, 110 + k * 60, EASE_OUT);
        fx.geyser(s.p, s.type, at, 30 + k * 8, 110, 110 + k * 60, 12);
      }
      const len = Math.hypot(f.foot.x - c.foot.x, f.foot.y - c.foot.y);
      const angle = (Math.atan2(f.foot.y - c.foot.y, f.foot.x - c.foot.x) * 180) / Math.PI;
      s.play(s.spawn('crack', c.foot, { width: len, rotate: `${angle}deg` }), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.55 }, { transform: 'scaleX(1)', opacity: 0 }], 620, 110, EASE_OUT);
      const hit = 110 + steps * 60;
      fx.geyser(s.p, s.type, f.foot, 90, 260, hit, 22);
      s.hitstop(id, hit);
      rowShake(s, id, hit, 6);
    }
  },
  blades(s, cue) {
    const c = s.figure(cue.casterId);
    const ts = targetsOf(s, cue);
    if (!c || ts.length === 0) return;
    for (const { id, f } of ts) {
      for (const [i, angle] of [-38, 38].entries()) {
        s.play(s.spawn('slash is-big', f.body, { rotate: `${angle}deg` }), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.35 }, { transform: 'scaleX(1.05)', opacity: 1, offset: 0.7 }, { transform: 'scale(1.1, 0)', opacity: 0 }], 420, i * 110, EASE_OUT);
      }
      s.play(s.spawn('flash is-big', f.body), [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 0 }], 320, 230, EASE_OUT);
      fx.spray(s.p, s.type, { x: f.body.x - 60, y: f.body.y - 40 }, { x: f.body.x + 60, y: f.body.y + 40 }, 16, 40);
      fx.spray(s.p, s.type, { x: f.body.x - 60, y: f.body.y + 40 }, { x: f.body.x + 60, y: f.body.y - 40 }, 16, 150);
      s.hitstop(id, 230);
      s.shake(s.card(id)?.querySelector('.combatant-stage'), 240, 7);
    }
    const t = ts[0].f;
    s.lunge(cue.casterId, { x: (t.body.x - c.body.x) * 0.55, y: (t.body.y - c.body.y) * 0.55 }, 300, 320, true);
  },
  charge(s, cue) {
    const c = s.figure(cue.casterId);
    const ts = targetsOf(s, cue);
    const stage = s.card(cue.casterId)?.querySelector('.combatant-stage');
    if (!c || ts.length === 0) return;
    const aim = ts.length > 1 ? { x: ts.reduce((a, t) => a + t.f.body.x, 0) / ts.length, y: ts[0].f.body.y } : ts[0].f.body;
    const to = { x: (aim.x - c.body.x) * 0.92, y: (aim.y - c.body.y) * 0.92 };
    const back = { x: (c.body.x - aim.x) * 0.12, y: (c.body.y - aim.y) * 0.12 };
    s.play(stage, [{ transform: `translate(${back.x}px, ${back.y}px)` }, { transform: `translate(${to.x}px, ${to.y}px) scale(1.1)`, offset: 0.28 }, { transform: `translate(${to.x}px, ${to.y}px) scale(1.1)`, offset: 0.5 }, { transform: 'none' }], 640, 0, 'cubic-bezier(0.3, 0, 0.3, 1)', 'none');
    for (let i = 0; i < 4; i++) s.ghost(cue.casterId, { x: to.x * ((i + 1) / 5), y: to.y * ((i + 1) / 5) }, 300, i * 30);
    fx.comet(s.p, s.type, [c.foot, { x: c.foot.x + to.x, y: c.foot.y + to.y }], 180, 0, 13);
    fx.kick(s.p, { x: c.foot.x + to.x, y: c.foot.y + to.y }, 1.5, 170);
    for (const { id } of ts) {
      s.hitstop(id, 170);
      s.shake(s.card(id)?.querySelector('.combatant-stage'), 180, 8);
    }
    s.play(s.spawn('flash is-big', aim), [{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], 420, 170, EASE_OUT);
  },
  bloom(s, cue) {
    for (const { id, f } of targetsOf(s, cue)) {
      s.play(s.spawn('ring', f.body), [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], 520, 0, EASE_OUT);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const dist = 56 + ((i * 29) % 34);
        s.play(s.spawn('petal', f.body), [{ transform: 'translate(0, 0) scale(0.3) rotate(0deg)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist * 0.7}px) scale(1) rotate(${180 + i * 40}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${Math.cos(a) * dist * 1.1}px, ${Math.sin(a) * dist * 0.7 + 30}px) scale(0.8) rotate(${300 + i * 40}deg)`, opacity: 0 }], 900, (i % 3) * 30, EASE_OUT);
      }
      s.hitstop(id, 60);
    }
  },
  nova(s, cue) {
    targetsOf(s, cue).forEach(({ id, f }, n) => {
      const d = n * 90;
      s.play(s.spawn('flash is-huge', f.body), [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], 560, d, EASE_OUT);
      for (let i = 0; i < 3; i++) s.play(s.spawn('ring', f.body), [{ transform: 'scale(0.2)', opacity: 1 }, { transform: `scale(${1.6 + i * 0.5})`, opacity: 0 }], 520, d + i * 90, EASE_OUT);
      for (let i = 0; i < 12; i++) s.play(s.spawn('ray', f.body, { rotate: `${i * 30 + ((i * 7) % 11)}deg` }), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.4 }, { transform: 'scaleX(1.2)', opacity: 0 }], 480, d + 20, EASE_OUT);
      s.hitstop(id, d + 20);
      rowShake(s, id, d + 30, 6);
    });
  },
  halo(s, cue) {
    for (const { f } of targetsOf(s, cue)) {
      s.play(s.spawn('halo', { x: f.body.x, y: f.top - 4 }), [{ transform: 'translateY(0) scale(0.6)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.25 }, { transform: `translateY(${f.foot.y - f.top}px) scale(1.4)`, opacity: 0.9, offset: 0.8 }, { transform: `translateY(${f.foot.y - f.top}px) scale(1.8)`, opacity: 0 }], 900, 0, 'ease-in-out');
      for (let i = 0; i < 8; i++) {
        const x = f.body.x + (((i * 37) % 60) - 30);
        s.play(s.spawn('feather', { x, y: f.top - 10 }), [{ transform: 'translate(0, 0) rotate(-20deg)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${(i % 2 ? 12 : -12)}px, ${50 + ((i * 13) % 30)}px) rotate(25deg)`, opacity: 0 }], 900, 150 + i * 50, 'ease-in-out');
      }
    }
    LAND.rise(s, cue);
  },
};

/** What a signature or a Late move adds over its own picture: the field stops for a signature. */
const GRAND_CAST: Record<Grandeur, Play> = {
  signature(s, cue) {
    const c = s.figure(cue.casterId);
    const spot: Record<string, string> = c ? { '--hx': `${c.body.x}px`, '--hy': `${c.body.y}px` } : {};
    s.play(s.spawn(c ? 'veil is-dark is-spot' : 'veil is-dark', { x: 0, y: 0 }, spot), [{ opacity: 0 }, { opacity: 0.5 }], 300, 0, EASE_OUT);
    if (!c) return;
    s.play(s.spawn('sunburst', c.body), [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(40deg)', opacity: 0.9, offset: 0.5 }, { transform: 'scale(1.15) rotate(80deg)', opacity: 0.75 }], 760, 60, EASE_OUT);
  },
  late(s, cue) {
    const c = s.figure(cue.casterId);
    if (c) s.play(s.spawn('ring', c.body), [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(0.5)', opacity: 0.9 }, { transform: 'scale(0.3)', opacity: 0 }], 520, 100, EASE_IN);
  },
};

const GRAND_LAND: Record<Grandeur, Play> = {
  signature(s) {
    s.play(s.spawn('veil is-dark', { x: 0, y: 0 }), [{ opacity: 0.42 }, { opacity: 0.42, offset: 0.2 }, { opacity: 0 }], 700, 0, 'ease-out');
    s.play(s.spawn('veil is-tint', { x: 0, y: 0 }), [{ opacity: 0 }, { opacity: 0.35, offset: 0.15 }, { opacity: 0 }], 520, 120, 'ease-out');
    s.quakeField(140, 7);
  },
  late(s, cue) {
    for (const { f } of targetsOf(s, cue)) s.play(s.spawn('ring is-wide', f.body, { width: 140 }), [{ transform: 'scale(0.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], 560, 100, EASE_OUT);
  },
};

const CAST: Record<Delivery, Play> = {
  orb(s, cue) {
    const c = windup(s, cue.casterId);
    cue.targetIds.forEach((id, n) => {
      const t = s.figure(id);
      if (!c || !t) return;
      flyTo(s, c.body, shortOf(c.body, t.body, 14), 70, 340, 280 + n * 90, 13 * s.power);
    });
  },
  shot(s, cue) {
    const c = windup(s, cue.casterId, 300);
    cue.targetIds.forEach((id, n) => {
      const t = s.figure(id);
      if (!c || !t) return;
      flyTo(s, c.body, shortOf(c.body, t.body, 10), 16, 200, 300 + n * 80, 7 * s.power);
    });
  },
  dash(s, cue) {
    const c = s.figure(cue.casterId);
    const t = s.figure(cue.targetIds[0]);
    if (!c || !t) return;
    s.lunge(cue.casterId, { x: (t.body.x - c.body.x) * 0.55, y: (t.body.y - c.body.y) * 0.55 }, 220, 220);
    fx.gather(s.p, s.type, c.body, 200);
    fx.kick(s.p, c.foot, 0.8, 220);
    fx.comet(s.p, s.type, [c.foot, { x: c.foot.x + (t.body.x - c.body.x) * 0.5, y: c.foot.y + (t.body.y - c.body.y) * 0.5 }], 200, 250, 8);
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
      s.p.after(240, () => fx.gather(s.p, s.type, { x: t.body.x, y: 18 }, 360, 1.3));
    }
  },
  wall(s, cue) {
    windup(s, cue.casterId, 420);
    const r = rowOf(s, cue);
    if (!r) return;
    fx.geyser(s.p, s.type, { x: r.left + 6, y: r.foot.y }, 80, 320, 280, 20);
  },
  wave(s, cue) {
    windup(s, cue.casterId, 420);
    const r = rowOf(s, cue);
    if (!r) return;
    fx.geyser(s.p, s.type, { x: r.left + 6, y: r.foot.y }, 90, 320, 280, 26);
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
    fx.gather(s.p, s.type, c.body, 220);
    fx.kick(s.p, c.foot, 1, 200);
  },
  rise(s, cue) {
    windup(s, cue.casterId, 420);
  },
  ring(s, cue) {
    windup(s, cue.casterId, 420);
  },
  ...SIGNATURE_CAST,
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

/** Elements that come out of the ground as something solid; the rest gush. */
const GROWS_SPIKES: ReadonlySet<string> = new Set(['Nature', 'Steel', 'Basic']);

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
    const claws = cue.type === 'Nature' ? 3 : 1;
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
      fx.spray(s.p, s.type, c.body, t.body, 26, 60);
      s.hitstop(id, 110);
    }
  },
  smite(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      if (cue.type === 'Arcane') {
        s.bolt({ x: t.body.x + 14, y: -10 }, t.body, 0, 320);
        s.bolt({ x: t.body.x - 10, y: -10 }, t.foot, 60, 260);
      } else {
        s.play(s.spawn('column is-sky', t.foot, { height: t.foot.y + 20 }), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1.2)', opacity: 1, offset: 0.3 }, { transform: 'scaleX(0)', opacity: 0 }], 520, 0, EASE_OUT);
        fx.comet(s.p, s.type, [{ x: t.body.x, y: -10 }, t.body], 110, 0, 14);
      }
      fx.spray(s.p, s.type, { x: t.body.x, y: 0 }, t.foot, 16, 40);
      s.hitstop(id, 50);
      s.shake(s.card(id)?.closest('.team-row'), 60, 3);
    }
  },
  erupt(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      if (GROWS_SPIKES.has(s.type)) {
        for (let i = 0; i < 5; i++) {
          const x = t.foot.x + (i - 2) * 14;
          const tall = 46 + (2 - Math.abs(i - 2)) * 18;
          s.play(s.spawn('spike', { x, y: t.foot.y }, { height: tall }), [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1.1)', offset: 0.3 }, { transform: 'scaleY(1)', offset: 0.7, opacity: 1 }, { transform: 'scaleY(0.2)', opacity: 0 }], 560, Math.abs(i - 2) * 40, EASE_OUT);
        }
      } else fx.geyser(s.p, s.type, t.foot, 96, 380, 0, 18);
      fx.kick(s.p, t.foot);
      s.hitstop(id, 60);
      s.shake(s.card(id)?.closest('.team-row'), 40, 3);
    }
  },
  fall(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      flyTo(s, { x: t.body.x, y: 10 }, t.body, 0, 220, 0, 20);
      fx.kick(s.p, t.foot, 1.4, 210);
      s.hitstop(id, 220);
      s.shake(s.card(id)?.closest('.team-row'), 230, 5);
    }
  },
  wall(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    const from = r.left - 10;
    const to = r.right + 10;
    fx.sweepWall(s.p, s.type, from, to, r.foot.y, Math.min(r.bottom - r.top, 120), 530);
    for (const { id, f } of leftToRight(s, cue)) s.hitstop(id, reachedAt(f.body.x, from, to, 530));
    s.shake(r.el, 200, 3);
    s.play(s.spawn('scorch', r.foot, { width: r.right - r.left }), [{ opacity: 0 }, { opacity: 0.6, offset: 0.3 }, { opacity: 0 }], 1400, 300);
  },
  wave(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    const from = r.left - 20;
    const to = r.right + 20;
    fx.sweepWall(s.p, s.type, from, to, r.foot.y, Math.min(r.bottom - r.top, 130), 640);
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
      fx.drop(s.p, s.type, { x, y: r.foot.y - ((x * 7) % 10) }, i * 48 + ((i * 29) % 70));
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
      const at = 80 + Math.abs(i - 4) * 35;
      if (GROWS_SPIKES.has(s.type)) s.play(s.spawn('spike', { x, y: r.foot.y }, { height: tall }), [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1.1)', offset: 0.3 }, { transform: 'scaleY(1)', offset: 0.7, opacity: 1 }, { transform: 'scaleY(0.2)', opacity: 0 }], 560, at, EASE_OUT);
      else fx.geyser(s.p, s.type, { x, y: r.foot.y }, tall, 200, at, 8);
      if (i % 2 === 0) fx.kick(s.p, { x, y: r.foot.y }, 0.8, at);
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
    s.p.ring(r.body, fx.materialOf(s.type), 10, (r.right - r.left) / 2, 520, 0, 0.55, 5);
    s.p.ring(r.body, fx.materialOf(s.type), 10, (r.right - r.left) / 2, 560, 140, 0.55, 4);
    for (const { id } of leftToRight(s, cue)) s.hitstop(id, 160);
  },
  sweep(s, cue) {
    const c = s.figure(cue.casterId);
    const r = rowOf(s, cue);
    if (!c || !r) return;
    const held = { x: (r.body.x - c.body.x) * 0.45, y: (r.body.y - c.body.y) * 0.45 };
    const cres = s.spawn('crescent', r.body, { width: r.right - r.left + 20 });
    s.play(cres, [{ transform: 'rotate(-35deg) scale(0.6)', opacity: 0 }, { transform: 'rotate(-5deg) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'rotate(20deg) scale(1.05)', opacity: 0 }], 380, 0, EASE_OUT);
    fx.comet(s.p, s.type, arc({ x: r.left + 10, y: r.body.y + 10 }, { x: r.right - 10, y: r.body.y + 10 }, 26), 220, 20, 12);
    for (const { id, f } of leftToRight(s, cue)) s.hitstop(id, reachedAt(f.body.x, r.left, r.right, 200));
    s.shake(r.el, 80, 4);
    s.lunge(cue.casterId, held, 320, 160, true);
  },
  rise(s, cue) {
    for (const id of cue.targetIds) {
      const t = s.figure(id);
      if (!t) continue;
      s.play(s.spawn('column', t.foot, { height: t.bottom - t.top + 30 }), [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 0.85, offset: 0.3 }, { transform: 'scaleX(0.2)', opacity: 0 }], 700, 0, EASE_OUT);
    }
  },
  ring(s, cue) {
    const r = rowOf(s, cue);
    if (!r) return;
    s.play(s.spawn('ring is-ground', r.foot, { width: r.right - r.left }), [{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.1)', opacity: 0 }], 820, 0, EASE_OUT);
    for (let i = 0; i < 5; i++) fx.geyser(s.p, s.type, { x: r.left + 24 + ((r.right - r.left - 48) * i) / 4, y: r.foot.y }, 46, 200, i * 50, 10);
    LAND.rise(s, cue);
  },
  ...SIGNATURE_LAND,
};
