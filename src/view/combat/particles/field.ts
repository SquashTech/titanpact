import { MATERIALS, MATERIAL_ORDER, STAMPS, type Material, type MaterialId, type StampId } from './art';

/** Stage pixels to one drawn pixel: the canvas is this much coarser than the screen, so effects sit in the sprites' grid. */
const GRAIN = 2;
const MAX_PIECES = 460;

export interface Point {
  x: number;
  y: number;
}

export interface Piece extends Point {
  mat: MaterialId;
  /** Seconds. */
  life: number;
  delay?: number;
  vx?: number;
  vy?: number;
  /** Stage pixels a second, a second; negative rises. */
  gravity?: number;
  /** Share of its speed lost a second. */
  drag?: number;
  /** Radius from birth to death. */
  r?: number;
  rEnd?: number;
  /** Side-to-side drift, in stage pixels. */
  sway?: number;
  /** A small picture instead of a blob. */
  stamp?: StampId;
  scale?: number;
  spin?: number;
  /** A line dragged behind it instead of a blob, in seconds of its own travel. */
  streak?: number;
  /** It stops dead at this height and sits. */
  floor?: number;
}

interface Live extends Piece {
  age: number;
  phase: number;
  vx: number;
  vy: number;
}

interface Ring extends Point {
  mat: MaterialId;
  from: number;
  to: number;
  flat: number;
  width: number;
  life: number;
  age: number;
}

interface Stream {
  age: number;
  ms: number;
  every: number;
  due: number;
  emit: (t: number) => void;
}

const cache = new Map<string, HTMLCanvasElement>();

function sheet(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let el = cache.get(key);
  if (!el) {
    el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    paint(el.getContext('2d')!);
    cache.set(key, el);
  }
  return el;
}

/** A hard-edged disc `r` drawn pixels across its radius. */
function disc(color: string, r: number): HTMLCanvasElement {
  const d = r * 2 + 1;
  return sheet(`${color}${r}`, d, d, (c) => {
    c.fillStyle = color;
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt((r + 0.3) ** 2 - y * y));
      c.fillRect(r - half, y + r, half * 2 + 1, 1);
    }
  });
}

/** A tongue of flame: a disc at its root drawn up into a point, leaning one of two ways. */
function lick(color: string, r: number, lean: 0 | 1): HTMLCanvasElement {
  const w = r * 2 + 1;
  const up = Math.round(r * 2.3);
  return sheet(`${color}${r}lick${lean}`, w, up + r + 1, (c) => {
    c.fillStyle = color;
    for (let y = -up; y <= r; y++) {
      const t = -y / up;
      const half = y >= 0 ? Math.floor(Math.sqrt((r + 0.3) ** 2 - y * y)) : Math.floor(r * (1 - t) ** 0.9 * (1 + 0.25 * Math.sin(t * 6)));
      const bend = y < 0 ? Math.round(Math.sin(t * 3.6) * r * 0.45 * (lean ? 1 : -1)) : 0;
      c.fillRect(r - Math.min(half, r) + bend, y + up, Math.min(half, r) * 2 + 1, 1);
    }
  });
}

function stampOf(id: StampId, mat: MaterialId): HTMLCanvasElement {
  const rows: readonly string[] = STAMPS[id];
  const { layers } = MATERIALS[mat];
  return sheet(`${id}|${mat}`, rows[0].length, rows.length, (c) => {
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '.') return;
        c.fillStyle = layers[Math.min(layers.length - 1, Number(ch))].color;
        c.fillRect(x, y, 1, 1);
      })
    );
  });
}

/**
 * The arena's loose matter: flame, water, venom, sparks. One coarse canvas over the battlefield that
 * outlives the beat, so a tap hurries the fight without snuffing a fire. Idle, it draws nothing.
 */
export class ParticleField {
  private readonly ctx: CanvasRenderingContext2D;
  private pieces: Live[] = [];
  private rings: Ring[] = [];
  private streams: Stream[] = [];
  private frame = 0;
  private last = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.ceil(width / GRAIN));
    const h = Math.max(1, Math.ceil(height / GRAIN));
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
  }

  add(p: Piece): void {
    if (this.pieces.length >= MAX_PIECES) return;
    this.pieces.push({ ...p, age: -(p.delay ?? 0), vx: p.vx ?? 0, vy: p.vy ?? 0, phase: Math.random() * Math.PI * 2 });
    this.wake();
  }

  /** A shockwave of solid pixels. `flat` below 1 lays it on the ground. */
  ring(at: Point, mat: MaterialId, from: number, to: number, ms: number, delayMs = 0, flat = 1, width = 3): void {
    this.rings.push({ ...at, mat, from, to, flat, width, life: ms / 1000, age: -delayMs / 1000 });
    this.wake();
  }

  /** Calls `emit` every `every` ms for `ms`, with how far through it is. */
  stream(ms: number, every: number, emit: (t: number) => void, delayMs = 0): void {
    this.streams.push({ age: -delayMs, ms, every, due: 0, emit });
    this.wake();
  }

  after(delayMs: number, run: () => void): void {
    this.stream(1, 1000, run, delayMs);
  }

  /** Drops what has not been thrown yet; what is already in the air finishes. */
  cut(): void {
    this.streams = [];
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.pieces = [];
    this.rings = [];
    this.streams = [];
  }

  private wake(): void {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    // A stalled frame plays slow rather than skipping the effect.
    const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000);
    this.last = now;
    this.step(dt);
    this.draw();
    this.frame = this.pieces.length + this.rings.length + this.streams.length > 0 ? requestAnimationFrame(this.tick) : 0;
  };

  private step(dt: number): void {
    const streams = this.streams;
    this.streams = [];
    for (const s of streams) {
      s.age += dt * 1000;
      while (s.due <= s.age && s.due < s.ms) {
        s.emit(s.due / s.ms);
        s.due += s.every;
      }
      if (s.due < s.ms) this.streams.push(s);
    }
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    for (const p of this.pieces) {
      p.age += dt;
      if (p.age <= 0) continue;
      const keep = Math.max(0, 1 - (p.drag ?? 0) * dt);
      p.vx *= keep;
      p.vy = p.vy * keep + (p.gravity ?? 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.floor !== undefined && p.y > p.floor) {
        p.y = p.floor;
        p.vx = 0;
        p.vy = 0;
      }
    }
    this.pieces = this.pieces.filter((p) => p.age < p.life);
  }

  private draw(): void {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const mat of MATERIAL_ORDER) {
      const { layers, alpha, tongue }: Material = MATERIALS[mat];
      const blobs = this.pieces.filter((p) => p.mat === mat && p.age > 0 && !p.stamp && p.streak === undefined);
      if (blobs.length === 0) continue;
      ctx.globalAlpha = alpha ?? 1;
      // Rim first across them all: neighbours melt into one shape with one outline.
      for (const layer of layers) {
        const { size, color, cool = 0, lift = 0 } = layer;
        for (const p of blobs) {
          const t = p.age / p.life;
          const grown = ((p.r ?? 6) + ((p.rEnd ?? 0) - (p.r ?? 6)) * t) / GRAIN;
          const r = Math.round(grown * Math.max(0, size - cool * t));
          if (r < 1) continue;
          const x = Math.round(this.xOf(p) / GRAIN - r);
          if (tongue && r > 1) {
            const img = lick(color, r, Math.floor(p.phase + p.age * 9) % 2 ? 1 : 0);
            ctx.drawImage(img, x, Math.round(p.y / GRAIN) + r + 1 - img.height);
          } else ctx.drawImage(disc(color, r), x, Math.round(p.y / GRAIN - r - grown * lift));
        }
      }
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) if (r.age > 0) this.drawRing(r);
    for (const p of this.pieces) {
      if (p.age <= 0) continue;
      if (p.stamp) this.drawStamp(p, p.stamp);
      else if (p.streak !== undefined) this.drawStreak(p, p.streak);
    }
  }

  private xOf(p: Live): number {
    return p.sway ? p.x + Math.sin(p.phase + p.age * 7) * p.sway : p.x;
  }

  private drawStamp(p: Live, id: StampId): void {
    const { ctx } = this;
    const img = stampOf(id, p.mat);
    const t = p.age / p.life;
    // Pops in, holds, and shrinks out: nothing fades, so it stays crisp.
    const s = (p.scale ?? 1) * Math.min(1, 0.4 + t * 6, (1 - t) * 4);
    if (s < 0.2) return;
    ctx.save();
    ctx.translate(Math.round(this.xOf(p) / GRAIN), Math.round(p.y / GRAIN));
    if (p.spin) ctx.rotate(p.spin * p.age);
    ctx.scale(s, s);
    ctx.drawImage(img, -Math.floor(img.width / 2), -Math.floor(img.height / 2));
    ctx.restore();
  }

  private drawStreak(p: Live, seconds: number): void {
    const { ctx } = this;
    const { layers }: Material = MATERIALS[p.mat];
    const t = p.age / p.life;
    const left = 1 - t;
    const dx = (-p.vx * seconds * left) / GRAIN;
    const dy = (-p.vy * seconds * left) / GRAIN;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    const x = p.x / GRAIN;
    const y = p.y / GRAIN;
    ctx.fillStyle = layers[0].color;
    for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x + (dx * i) / n) - 1, Math.round(y + (dy * i) / n) - 1, 3, 3);
    for (let i = 0; i <= n; i++) {
      ctx.fillStyle = layers[i < n * 0.35 ? layers.length - 1 : i < n * 0.7 ? 2 : 1].color;
      ctx.fillRect(Math.round(x + (dx * i) / n), Math.round(y + (dy * i) / n), 1, 1);
    }
  }

  private drawRing(r: Ring): void {
    const { ctx } = this;
    const { layers } = MATERIALS[r.mat];
    const t = r.age / r.life;
    const out = 1 - (1 - t) ** 3;
    const radius = (r.from + (r.to - r.from) * out) / GRAIN;
    const width = Math.round(r.width * (1 - t * 1.25));
    if (width < 1) return;
    const steps = Math.max(16, Math.ceil(radius * 7));
    const cx = r.x / GRAIN;
    const cy = r.y / GRAIN;
    const lap = (color: string, rad: number, w: number) => {
      ctx.fillStyle = color;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * rad - w / 2), Math.round(cy + Math.sin(a) * rad * r.flat - w / 2), w, w);
      }
    };
    lap(layers[0].color, radius, width + 2);
    lap(layers[2].color, radius, width);
    if (width > 1) lap(layers[layers.length - 1].color, radius, width - 1);
  }
}
