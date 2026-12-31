import { ELEMENT_MATERIAL, type MaterialId } from './art';
import type { ParticleField, Point } from './field';

/** Where a figure stands: the middle of its body and its feet. */
export interface Spot {
  body: Point;
  foot: Point;
}

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const times = (n: number, run: (i: number) => void) => {
  for (let i = 0; i < Math.round(n); i++) run(i);
};

export const materialOf = (type: string): MaterialId => ELEMENT_MATERIAL[type] ?? 'dust';

type Recipe = (f: ParticleField, at: Spot, power: number) => void;

/** One tongue of flame, born wide and hot and climbing as it thins. */
function tongue(f: ParticleField, x: number, y: number, size: number, mat: MaterialId = 'fire', delay = 0): void {
  f.add({ mat, x, y, delay, life: rand(0.32, 0.6), vx: rand(-10, 10), vy: rand(-40, -90), gravity: -120, drag: 0.6, r: size, rEnd: size * 0.15, sway: 2.5 });
}

function embers(f: ParticleField, at: Point, n: number, mat: MaterialId = 'fire', spread = 26): void {
  times(n, () => f.add({ mat, x: at.x + rand(-spread, spread), y: at.y + rand(-14, 6), delay: rand(0, 0.3), life: rand(0.5, 1.1), vx: rand(-26, 26), vy: rand(-60, -130), gravity: -20, drag: 0.8, r: 3, rEnd: 1.4, sway: 5 }));
}

function sparks(f: ParticleField, at: Point, mat: MaterialId, n: number, speed: number, life = 0.35, gravity = 260): void {
  times(n, (i) => {
    const a = (i / n) * TAU + rand(-0.2, 0.2);
    const v = speed * rand(0.55, 1.1);
    f.add({ mat, x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life * rand(0.7, 1.2), drag: 2.4, gravity, streak: 0.07 });
  });
}

function splash(f: ParticleField, at: Point, mat: MaterialId, n: number, speed: number, floor: number, size = 5): void {
  times(n, () => {
    const a = rand(-Math.PI * 0.92, -Math.PI * 0.08);
    const v = speed * rand(0.5, 1.1);
    f.add({ mat, x: at.x + rand(-10, 10), y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 0.85), gravity: 620, r: size * rand(0.6, 1.2), rEnd: size * 0.35, floor });
  });
}

function burst(f: ParticleField, at: Point, mat: MaterialId, n: number, speed: number, size: number, life = 0.42): void {
  times(n, (i) => {
    const a = (i / n) * TAU + rand(-0.3, 0.3);
    const v = speed * rand(0.3, 1);
    f.add({ mat, x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4, life: life * rand(0.7, 1.25), r: size * rand(0.7, 1.15), rEnd: 1 });
  });
}

/** An element landing on a body, sized by `power`. */
const ELEMENT_BURST: Record<string, Recipe> = {
  Fire(f, { body, foot }, p) {
    burst(f, body, 'fire', 12 * p, 170 * p, 14 * p);
    f.ring(body, 'fire', 8, 60 * p, 340);
    // The body goes on burning after the blast.
    f.stream(420 * p, 26, () => tongue(f, foot.x + rand(-26, 26) * p, foot.y + rand(-8, 2), rand(9, 14) * p), 40);
    embers(f, body, 14 * p);
    times(5 * p, () => f.add({ mat: 'smoke', x: body.x + rand(-18, 18), y: body.y - 10, delay: rand(0.28, 0.5), life: rand(0.6, 0.95), vy: rand(-40, -70), vx: rand(-10, 10), r: 7, rEnd: 13, sway: 3 }));
  },
  Water(f, { body, foot }, p) {
    burst(f, body, 'water', 10 * p, 150 * p, 12 * p, 0.36);
    splash(f, { x: body.x, y: body.y + 12 }, 'water', 20 * p, 300 * p, foot.y + 4, 6);
    f.ring(foot, 'water', 10, 62 * p, 460, 60, 0.32);
    times(7 * p, () => f.add({ mat: 'water', stamp: 'bubble', x: body.x + rand(-26, 26), y: body.y + rand(-8, 22), delay: rand(0.1, 0.4), life: rand(0.4, 0.8), vy: rand(-30, -60), sway: 4 }));
  },
  Nature(f, { body, foot }, p) {
    burst(f, body, 'leaf', 8 * p, 130 * p, 10 * p, 0.34);
    times(16 * p, (i) => {
      const a = (i / (16 * p)) * TAU;
      f.add({ mat: 'leaf', stamp: 'leaf', x: body.x, y: body.y, vx: Math.cos(a) * rand(90, 190), vy: Math.sin(a) * rand(70, 150) - 40, drag: 2.6, gravity: 90, life: rand(0.6, 1.1), spin: rand(-9, 9), sway: 5, scale: rand(0.9, 1.5) });
    });
    times(7, (i) => f.add({ mat: 'leaf', x: foot.x + (i - 3) * 9, y: foot.y, delay: i * 0.012, life: 0.42, vy: -150, drag: 5, r: 7, rEnd: 1 }));
  },
  Light(f, { body }, p) {
    burst(f, body, 'light', 9 * p, 120 * p, 13 * p, 0.32);
    f.ring(body, 'light', 6, 66 * p, 320);
    sparks(f, body, 'light', 14 * p, 330 * p, 0.42, 0);
    times(9 * p, () => f.add({ mat: 'light', stamp: 'star', x: body.x + rand(-38, 38), y: body.y + rand(-34, 30), delay: rand(0.05, 0.45), life: rand(0.25, 0.5), scale: rand(0.8, 1.7) }));
  },
  Shadow(f, { body, foot }, p) {
    // Drawn in first, then let go.
    times(14 * p, (i) => {
      const a = (i / (14 * p)) * TAU;
      f.add({ mat: 'shadow', x: body.x + Math.cos(a) * 52, y: body.y + Math.sin(a) * 44, vx: -Math.cos(a) * 260, vy: -Math.sin(a) * 220, drag: 1, life: 0.2, r: 6, rEnd: 11 });
    });
    f.after(150, () => {
      burst(f, body, 'shadow', 13 * p, 170 * p, 14 * p, 0.5);
      f.ring(body, 'shadow', 6, 58 * p, 400);
      f.stream(360 * p, 30, () => tongue(f, foot.x + rand(-28, 28), foot.y, rand(8, 12) * p, 'shadow'));
    });
  },
  Arcane(f, { body }, p) {
    burst(f, body, 'arcane', 9 * p, 140 * p, 12 * p, 0.34);
    f.ring(body, 'arcane', 4, 44 * p, 260);
    f.ring(body, 'arcane', 4, 66 * p, 380, 90);
    sparks(f, body, 'arcane', 12 * p, 290 * p, 0.4, 0);
    times(8 * p, () => f.add({ mat: 'arcane', stamp: pick(['star', 'bolt', 'rune'] as const), x: body.x + rand(-34, 34), y: body.y + rand(-32, 28), delay: rand(0.04, 0.38), life: rand(0.28, 0.55), vy: -18, scale: rand(0.8, 1.4) }));
  },
  Spirit(f, { body, foot }, p) {
    burst(f, body, 'spirit', 8 * p, 120 * p, 11 * p, 0.4);
    f.stream(380 * p, 34, (t) => tongue(f, foot.x + Math.sin(t * TAU * 2) * 28, foot.y - t * 18, rand(7, 11) * p, 'spirit'));
    times(3 * p, (i) => f.add({ mat: 'spirit', stamp: 'ghost', x: body.x + (i - 1) * 22, y: body.y + 6, delay: 0.1 + i * 0.1, life: 0.85, vy: -62, sway: 7, scale: 1.4 }));
  },
  Steel(f, { body, foot }, p) {
    sparks(f, body, 'light', 18 * p, 380 * p, 0.45, 700);
    f.ring(body, 'steel', 4, 50 * p, 240);
    times(8 * p, () => f.add({ mat: 'steel', stamp: 'shard', x: body.x, y: body.y, vx: rand(-190, 190), vy: rand(-240, -60), gravity: 720, life: rand(0.5, 0.8), spin: rand(-14, 14), scale: rand(0.9, 1.5), floor: foot.y + 4 }));
    burst(f, body, 'steel', 6 * p, 110 * p, 8 * p, 0.26);
  },
  Basic(f, { body, foot }, p) {
    burst(f, body, 'dust', 9 * p, 150 * p, 11 * p, 0.38);
    times(5 * p, () => f.add({ mat: 'light', stamp: 'star', x: body.x + rand(-30, 30), y: body.y + rand(-26, 20), delay: rand(0, 0.14), life: 0.34, scale: rand(1, 1.8) }));
    times(6 * p, (i) => f.add({ mat: 'dust', x: foot.x, y: foot.y, vx: (i % 2 ? 1 : -1) * rand(60, 170), drag: 3.4, vy: rand(-26, 0), life: rand(0.4, 0.7), r: 6, rEnd: 11 }));
  },
  Ink(f, { body, foot }, p) {
    burst(f, body, 'ink', 14 * p, 190 * p, 15 * p, 0.5);
    splash(f, body, 'ink', 20 * p, 290 * p, foot.y + 4, 7);
    times(6 * p, () => f.add({ mat: 'ink', x: body.x + rand(-30, 30), y: body.y + rand(-22, 4), delay: 0.14, life: rand(0.7, 1), vy: rand(24, 50), r: 6, rEnd: 2 }));
  },
};

export function elementBurst(f: ParticleField, type: string, at: Spot, power = 1): void {
  (ELEMENT_BURST[type] ?? ELEMENT_BURST.Basic)(f, at, power);
}

/** Fire and shade climb, water and ink fall away, and the rest hangs: how a loose bit of an element leaves a moving one. */
function shed(f: ParticleField, type: string, x: number, y: number, size: number): void {
  const mat = materialOf(type);
  const rises = type === 'Fire' || type === 'Shadow' || type === 'Spirit';
  const falls = type === 'Water' || type === 'Ink';
  f.add({ mat, x: x + rand(-3, 3), y: y + rand(-3, 3), life: rand(0.22, 0.42), vy: rises ? rand(-50, -20) : rand(-10, 10), vx: rand(-14, 14), gravity: rises ? -80 : falls ? 320 : 0, r: size, rEnd: 1 });
  if (Math.random() < 0.3) {
    const stamp = type === 'Nature' ? 'leaf' : type === 'Light' || type === 'Arcane' ? 'star' : null;
    if (stamp) f.add({ mat, stamp, x: x + rand(-8, 8), y: y + rand(-8, 8), life: 0.4, vy: rand(-20, 20), spin: stamp === 'leaf' ? rand(-8, 8) : 0 });
    else f.add({ mat, x: x + rand(-8, 8), y: y + rand(-8, 8), life: 0.5, vx: rand(-30, 30), vy: rises ? -70 : rand(-40, 0), gravity: falls ? 420 : -20, r: 2.6, rEnd: 1.2 });
  }
}

/** A ball of the element along a path, shedding as it goes. */
export function comet(f: ParticleField, type: string, path: readonly Point[], ms: number, delayMs: number, size: number): void {
  const along = (t: number): Point => {
    const at = Math.min(path.length - 1.001, Math.max(0, t) * (path.length - 1));
    const i = Math.floor(at);
    const k = at - i;
    return { x: path[i].x + (path[i + 1].x - path[i].x) * k, y: path[i].y + (path[i + 1].y - path[i].y) * k };
  };
  const mat = materialOf(type);
  f.stream(ms, 12, (t) => {
    const p = along(1 - (1 - t) ** 1.6);
    f.add({ mat, ...p, life: 0.07, r: size, rEnd: size * 0.9 });
    shed(f, type, p.x, p.y, size * rand(0.5, 0.85));
  }, delayMs);
}

/** The caster drawing its element in out of the air. */
export function gather(f: ParticleField, type: string, at: Point, ms: number, power = 1): void {
  const mat = materialOf(type);
  f.stream(ms * 0.75, 22 / power, () => {
    const a = rand(0, TAU);
    const d = rand(40, 58);
    const life = rand(0.2, 0.3);
    f.add({ mat, x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d * 0.85, vx: (-Math.cos(a) * d) / life, vy: (-Math.sin(a) * d * 0.85) / life, life, r: 5, rEnd: 2 });
  });
  f.stream(ms, 24, (t) => f.add({ mat, x: at.x + rand(-3, 3), y: at.y + rand(-3, 3), life: 0.09, r: 4 + t * 11 * power, rEnd: 3 + t * 10 * power }));
}

/** A wall of the element crossing a row. */
export function sweepWall(f: ParticleField, type: string, from: number, to: number, floor: number, height: number, ms: number): void {
  const mat = materialOf(type);
  const wet = mat === 'water' || mat === 'ink';
  f.stream(ms, 14, (t) => {
    const x = from + (to - from) * t;
    const lean = Math.sign(to - from) * 60;
    times(3, (i) => {
      const up = rand(0, 1);
      f.add({ mat, x: x + rand(-20, 20) - up * 10, y: floor - up * height * 0.45, vx: lean * rand(0.4, 1.2), vy: wet ? rand(-170, -60) : rand(-190, -80), gravity: wet ? 420 : -140, life: rand(0.34, 0.6), r: rand(10, 18) * (1 - up * 0.35), rEnd: 2, sway: i ? 3 : 0, floor: wet ? floor + 4 : undefined });
    });
    if (Math.random() < 0.6) shed(f, type, x + rand(-24, 24), floor - rand(10, height), 6);
  });
}

/** Loose matter kicked up off the ground. */
export function kick(f: ParticleField, at: Point, power = 1, delayMs = 0): void {
  times(9 * power, (i) => f.add({ mat: 'dust', x: at.x, y: at.y, delay: delayMs / 1000, vx: (i % 2 ? 1 : -1) * rand(40, 210) * power, vy: rand(-50, -6), drag: 3.6, life: rand(0.4, 0.75), r: 6 * power, rEnd: 11 * power }));
}

/** A piece of the element falling onto a spot of ground. */
export function drop(f: ParticleField, type: string, at: Point, delayMs: number): void {
  const mat = materialOf(type);
  const fall = 0.25;
  times(5, (i) => f.add({ mat, x: at.x + 26, y: -14, delay: delayMs / 1000 + i * 0.014, vx: -26 / fall, vy: (at.y + 14) / fall, life: fall, r: 8 - i * 1.3, rEnd: 8 - i * 1.3 }));
  f.after(delayMs + 250, () => {
    if (mat === 'water' || mat === 'ink') splash(f, at, mat, 5, 170, at.y + 3, 4);
    else burst(f, at, mat, 5, 90, 8, 0.3);
    if (type === 'Fire') times(3, () => tongue(f, at.x + rand(-8, 8), at.y, 8));
    if (type === 'Steel') sparks(f, at, 'light', 5, 200, 0.3, 500);
  });
}

/** The ground opening under a spot. */
export function geyser(f: ParticleField, type: string, at: Point, height: number, ms: number, delayMs = 0, width = 14): void {
  const mat = materialOf(type);
  const climb = height * 2.6;
  f.stream(ms, 13, () => {
    f.add({ mat, x: at.x + rand(-width, width), y: at.y, vx: rand(-26, 26), vy: -climb * rand(0.6, 1), drag: 1.2, gravity: mat === 'fire' ? 60 : 420, life: rand(0.32, 0.55), r: rand(8, 14), rEnd: 3 });
    if (Math.random() < 0.4) shed(f, type, at.x + rand(-width, width) * 1.6, at.y - rand(0, height * 0.7), 5);
  }, delayMs);
}

/** Along a straight line at once: a beam's spray, a blade's sparks. */
export function spray(f: ParticleField, type: string, from: Point, to: Point, n: number, delayMs = 0): void {
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const nx = -(to.y - from.y) / len;
  const ny = (to.x - from.x) / len;
  times(n, () => {
    const t = Math.random();
    const side = Math.random() < 0.5 ? -1 : 1;
    f.add({ mat: materialOf(type), delay: delayMs / 1000 + rand(0, 0.12), x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, vx: nx * side * rand(30, 130), vy: ny * side * rand(30, 130), drag: 2, life: rand(0.25, 0.5), r: rand(4, 8), rEnd: 1 });
  });
}

/** Something good settling on an ally: the element rising round it. */
export function grant(f: ParticleField, type: string, at: Spot): void {
  const mat = materialOf(type);
  f.ring(at.foot, mat, 8, 44, 420, 0, 0.32);
  f.stream(460, 24, (t) => {
    const a = t * TAU * 2.2;
    const y = at.foot.y - t * 74;
    for (const s of [0, Math.PI]) f.add({ mat, x: at.foot.x + Math.cos(a + s) * 30, y: y + Math.sin(a + s) * 7, life: 0.34, vy: -18, r: 5.5, rEnd: 1 });
  });
}

const STATUS_TICK: Record<string, Recipe> = {
  /** The fire catches again from the feet up and climbs the whole body. */
  Burn(f, { body, foot }) {
    f.ring(foot, 'fire', 6, 40, 300, 0, 0.32);
    f.stream(640, 17, (t) => {
      const up = t * 34;
      tongue(f, foot.x + rand(-28, 28), foot.y - rand(0, up), rand(9, 15) * (1 - t * 0.35));
    });
    f.after(180, () => {
      times(3, (i) => f.add({ mat: 'fire', x: foot.x + (i - 1) * 17, y: foot.y - 10, vy: -170, drag: 1.6, gravity: -40, life: 0.55, r: 15, rEnd: 3, sway: 4 }));
      embers(f, body, 16);
    });
    times(6, () => f.add({ mat: 'smoke', x: body.x + rand(-16, 16), y: body.y - 24, delay: rand(0.35, 0.75), life: rand(0.6, 1), vy: rand(-36, -62), r: 6, rEnd: 13, sway: 4 }));
  },
  /** Venom wells up, bubbles, and bursts over the head as a skull. */
  Poison(f, { body, foot }) {
    f.stream(420, 24, () => f.add({ mat: 'goo', x: foot.x + rand(-26, 26), y: foot.y + rand(-4, 3), vy: rand(-24, -54), life: rand(0.35, 0.6), r: rand(7, 12), rEnd: 3 }));
    times(13, () => f.add({ mat: 'goo', stamp: 'bubble', x: body.x + rand(-28, 28), y: foot.y - rand(0, 26), delay: rand(0, 0.5), life: rand(0.4, 0.8), vy: rand(-50, -95), sway: 5, scale: rand(0.9, 1.7) }));
    f.after(340, () => {
      burst(f, { x: body.x, y: body.y - 6 }, 'goo', 11, 150, 11, 0.4);
      splash(f, body, 'goo', 14, 250, foot.y + 4, 5);
      f.ring(body, 'goo', 6, 50, 360);
      f.add({ mat: 'goo', stamp: 'skull', x: body.x, y: body.y - 14, vy: -46, life: 1, scale: 1.7, sway: 2 });
    });
  },
  /** Two cuts reopen, and it runs down. */
  Bleed(f, { body, foot }) {
    for (const [n, dir] of [-1, 1].entries()) {
      f.stream(90, 6, (t) => f.add({ mat: 'blood', x: body.x + dir * (t - 0.5) * 54, y: body.y - 20 + t * 38, life: 0.34, r: 5, rEnd: 1 }), n * 110);
      f.after(60 + n * 110, () => splash(f, body, 'blood', 12, 260, foot.y + 5, 5));
    }
    f.stream(520, 46, () => f.add({ mat: 'blood', stamp: 'drop', x: body.x + rand(-22, 22), y: body.y + rand(-10, 14), life: 0.75, vy: 24, gravity: 480, floor: foot.y + 3, scale: rand(1, 1.6) }), 160);
    f.after(220, () => times(7, () => f.add({ mat: 'blood', x: foot.x + rand(-24, 24), y: foot.y + 4, life: rand(0.5, 0.8), r: 6, rEnd: 1 })));
  },
  /** Leaves and light winding up around it. */
  Renew(f, { body, foot }) {
    f.ring(foot, 'heal', 6, 44, 420, 0, 0.32);
    f.stream(620, 20, (t) => {
      const a = t * TAU * 2.4;
      for (const s of [0, Math.PI]) f.add({ mat: 'heal', x: foot.x + Math.cos(a + s) * 32 * (1 - t * 0.3), y: foot.y - t * 84 + Math.sin(a + s) * 8, life: 0.4, vy: -14, r: 6, rEnd: 1 });
    });
    times(8, () => f.add({ mat: 'leaf', stamp: 'leaf', x: body.x + rand(-28, 28), y: foot.y, delay: rand(0, 0.45), life: rand(0.7, 1), vy: rand(-70, -120), sway: 9, spin: rand(-6, 6), scale: 1.3 }));
    times(6, () => f.add({ mat: 'heal', stamp: 'plus', x: body.x + rand(-28, 28), y: body.y + rand(-10, 26), delay: rand(0.12, 0.5), life: rand(0.5, 0.8), vy: -52, scale: rand(1, 1.6) }));
  },
};

const STATUS_LAND: Record<string, Recipe> = {
  Burn(f, { body, foot }) {
    f.stream(360, 18, () => tongue(f, foot.x + rand(-24, 24), foot.y, rand(9, 14)));
    embers(f, body, 8);
  },
  Poison(f, { body, foot }) {
    burst(f, body, 'goo', 9, 140, 12, 0.36);
    splash(f, body, 'goo', 14, 240, foot.y + 4, 6);
    times(6, () => f.add({ mat: 'goo', stamp: 'bubble', x: body.x + rand(-24, 24), y: body.y + rand(-4, 24), delay: rand(0.1, 0.4), life: 0.6, vy: -46, sway: 4, scale: 1.3 }));
  },
  Bleed: STATUS_TICK.Bleed,
  Renew: STATUS_TICK.Renew,
  /** Ice closing over it from the ground. */
  Freeze(f, { body, foot }) {
    times(15, (i) => f.add({ mat: 'ice', stamp: 'shard', x: foot.x + ((i % 5) - 2) * 14 + rand(-3, 3), y: foot.y - Math.floor(i / 5) * 24, delay: Math.floor(i / 5) * 0.07, life: rand(0.65, 0.9), scale: rand(2, 3) }));
    times(12, () => f.add({ mat: 'ice', stamp: 'flake', x: body.x + rand(-40, 40), y: body.y - rand(10, 44), delay: rand(0, 0.35), life: rand(0.7, 1.1), vy: rand(20, 48), sway: 6, scale: rand(0.9, 1.6) }));
    f.ring(foot, 'ice', 8, 54, 420, 0, 0.32);
    times(5, () => f.add({ mat: 'steam', x: foot.x + rand(-30, 30), y: foot.y, delay: 0.1, life: 0.8, vx: rand(-26, 26), r: 6, rEnd: 12 }));
  },
  /** Stars wheeling round the head. */
  Daze(f, { body }) {
    f.ring({ x: body.x, y: body.y - 30 }, 'light', 4, 34, 260);
    f.stream(860, 30, (t) => {
      const a = t * TAU * 1.8;
      times(3, (i) => f.add({ mat: 'light', stamp: 'star', x: body.x + Math.cos(a + (i * TAU) / 3) * 30, y: body.y - 34 + Math.sin(a + (i * TAU) / 3) * 9, life: 0.1, scale: 1.5 }));
    });
  },
  /** Something rises behind it and takes hold. */
  Haunt(f, { body, foot }) {
    f.stream(420, 28, () => tongue(f, foot.x + rand(-28, 28), foot.y, rand(8, 12), 'shadow'));
    f.add({ mat: 'spirit', stamp: 'ghost', x: body.x, y: body.y + 12, vy: -58, life: 1.05, sway: 6, scale: 3.2 });
    times(2, (i) => f.add({ mat: 'spirit', stamp: 'ghost', x: body.x + (i ? 28 : -28), y: body.y + 18, delay: 0.16 + i * 0.1, vy: -50, life: 0.8, sway: 7, scale: 1.6 }));
  },
  Rune(f, { body }) {
    f.ring(body, 'arcane', 40, 10, 260);
    f.add({ mat: 'arcane', stamp: 'rune', x: body.x, y: body.y - 4, life: 0.7, scale: 2.6 });
    sparks(f, body, 'arcane', 8, 200, 0.35, 0);
  },
  /** Its guard cracks off it. */
  Sunder(f, { body, foot }) {
    f.ring(body, 'steel', 8, 52, 280);
    times(13, () => f.add({ mat: 'steel', stamp: 'shard', x: body.x + rand(-14, 14), y: body.y + rand(-18, 14), vx: rand(-180, 180), vy: rand(-220, -30), gravity: 720, spin: rand(-14, 14), life: rand(0.6, 0.9), scale: rand(1.2, 2), floor: foot.y + 4 }));
    sparks(f, body, 'light', 8, 280, 0.3);
  },
  /** A shell closing round it. */
  Shield(f, { body }) {
    f.ring(body, 'ice', 66, 40, 300);
    f.ring(body, 'steel', 40, 46, 420, 220, 1, 4);
    f.stream(320, 20, (t) => {
      const a = -Math.PI / 2 + t * Math.PI;
      for (const s of [1, -1]) f.add({ mat: 'ice', stamp: 'star', x: body.x + Math.cos(a) * 42 * s, y: body.y + Math.sin(a) * 42, life: 0.36, scale: 1.2 });
    }, 200);
  },
};
STATUS_LAND.IceShell = STATUS_LAND.Freeze;
STATUS_LAND.Barrier = STATUS_LAND.Shield;

const GOOD = new Set(['Edge', 'Aim', 'Grace', 'Crescendo', 'Poised', 'DrawnBlade', 'Ambush', 'Provoke']);

export function statusTick(f: ParticleField, statusId: string, at: Spot): void {
  STATUS_TICK[statusId]?.(f, at, 1);
}

export function statusLand(f: ParticleField, statusId: string, at: Spot): void {
  const own = STATUS_LAND[statusId];
  if (own) own(f, at, 1);
  else if (GOOD.has(statusId)) grant(f, 'Light', at);
}

/** Beats with a look of their own that no element or status owns. */
export const MOMENTS = {
  heal(f, { body, foot }) {
    f.ring(foot, 'heal', 8, 48, 440, 0, 0.32);
    f.stream(420, 18, () => f.add({ mat: 'heal', x: foot.x + rand(-28, 28), y: foot.y, vy: rand(-90, -170), drag: 1, life: rand(0.35, 0.6), r: rand(4, 7), rEnd: 1 }));
    times(9, () => f.add({ mat: 'heal', stamp: 'plus', x: body.x + rand(-32, 32), y: body.y + rand(-14, 28), delay: rand(0.05, 0.45), life: rand(0.5, 0.85), vy: -58, scale: rand(1, 2) }));
  },
  crit(f, { body }, p) {
    f.ring(body, 'light', 10, 84 * p, 300, 0, 1, 5);
    sparks(f, body, 'light', 16 * p, 460, 0.45, 0);
    times(6, (i) => f.add({ mat: 'light', stamp: 'star', x: body.x + Math.cos((i / 6) * TAU) * 40, y: body.y + Math.sin((i / 6) * TAU) * 34, delay: 0.05 + i * 0.03, life: 0.36, scale: 2.2 }));
  },
  soak(f, { body }) {
    f.ring(body, 'ice', 36, 52, 260);
    sparks(f, body, 'ice', 9, 220, 0.3);
  },
  shatter(f, { body, foot }) {
    f.ring(body, 'ice', 30, 78, 340, 0, 1, 4);
    times(20, (i) => {
      const a = (i / 20) * TAU;
      f.add({ mat: 'ice', stamp: 'shard', x: body.x + Math.cos(a) * 34, y: body.y + Math.sin(a) * 34, vx: Math.cos(a) * rand(80, 220), vy: Math.sin(a) * rand(80, 200) - 90, gravity: 680, spin: rand(-14, 14), life: rand(0.6, 0.95), scale: rand(1.2, 2.2), floor: foot.y + 6 });
    });
  },
  detonate(f, { body }) {
    elementBurst(f, 'Arcane', { body, foot: { x: body.x, y: body.y + 40 } }, 1.5);
    sparks(f, body, 'light', 10, 380, 0.35, 0);
  },
  faint(f, { body, foot }) {
    times(16, () => f.add({ mat: 'dust', x: body.x + rand(-20, 20), y: foot.y - rand(0, 44), vx: rand(-110, 110), vy: rand(-60, 0), drag: 3, life: rand(0.5, 0.85), r: rand(9, 14), rEnd: 4 }));
    f.ring(foot, 'dust', 10, 66, 420, 0, 0.34);
    times(6, (i) => f.add({ mat: 'light', stamp: 'star', x: body.x, y: body.y - 6, vx: (i - 2.5) * 54, vy: rand(-230, -160), gravity: 420, life: 0.85, spin: 5, scale: 1.7 }));
  },
  douse(f, { body, foot }) {
    f.stream(420, 30, () => f.add({ mat: 'steam', x: body.x + rand(-26, 26), y: foot.y - rand(0, 30), vy: rand(-60, -110), life: rand(0.5, 0.9), r: 6, rEnd: 14, sway: 4 }));
  },
  cleanse(f, { body }) {
    f.ring(body, 'light', 10, 56, 380);
    times(10, () => f.add({ mat: 'light', stamp: 'star', x: body.x + rand(-34, 34), y: body.y + rand(-34, 34), delay: rand(0, 0.35), life: 0.4, vy: -30, scale: rand(1, 1.9) }));
  },
  rest(f, { body, foot }) {
    f.ring(foot, 'water', 50, 8, 420, 0, 0.32);
    f.stream(480, 20, () => {
      const a = rand(0, TAU);
      f.add({ mat: 'water', x: body.x + Math.cos(a) * 48, y: body.y + Math.sin(a) * 40, vx: -Math.cos(a) * 130, vy: -Math.sin(a) * 110, life: 0.34, r: 5, rEnd: 2 });
    });
  },
  raise(f, { body, foot }) {
    times(5, (i) => f.add({ mat: 'light', stamp: 'up', x: body.x + (i - 2) * 15, y: foot.y - rand(4, 18), delay: i * 0.05, life: 0.7, vy: -100, scale: 1.2 }));
  },
  lower(f, { body }) {
    times(5, (i) => f.add({ mat: 'arcane', stamp: 'down', x: body.x + (i - 2) * 15, y: body.y - rand(22, 36), delay: i * 0.05, life: 0.7, vy: 90, scale: 1.2 }));
  },
} satisfies Record<string, Recipe>;

export type MomentId = keyof typeof MOMENTS;
