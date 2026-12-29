// The Essence Box's flying pieces, on one canvas: rings, the comic-book bang, splintered wood and the essence itself.

const INK = '#1d2838';
const GRAVITY = 1900;

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  size: number;
  age: number;
  draw: (g: CanvasRenderingContext2D, size: number) => void;
}

interface Flash {
  age: number;
  life: number;
  draw: (g: CanvasRenderingContext2D, t: number) => void;
}

export interface BoxFx {
  ring(x: number, y: number, radius: number, width: number, colour: string, life?: number): void;
  bang(x: number, y: number, radius: number, colour: string): void;
  splinters(x: number, y: number, count: number, colours: readonly string[], power: number): void;
  essence(x: number, y: number, count: number, sprites: readonly CanvasImageSource[], power: number): void;
  step(dt: number): void;
}

const between = (a: number, b: number) => a + Math.random() * (b - a);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** An icon drawn once at a flying size, since a phone redraws a vector slowly. */
export function rasterise(src: string, size = 160): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const img = new Image();
  img.onload = () => canvas.getContext('2d')?.drawImage(img, 0, 0, size, size);
  img.src = src;
  return canvas;
}

function jagged(g: CanvasRenderingContext2D, radius: number, points: number, turn: number): void {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? radius * 0.62 : radius * (0.86 + 0.14 * Math.sin(i * 2.7));
    const a = turn + (i * Math.PI) / points;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
}

export function createBoxFx(canvas: HTMLCanvasElement, width: number, height: number): BoxFx {
  const g = canvas.getContext('2d')!;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * scale;
  canvas.height = height * scale;
  let pieces: Piece[] = [];
  let flashes: Flash[] = [];

  const fling = (x: number, y: number, power: number, size: number, draw: Piece['draw']) => {
    const a = between(-Math.PI * 0.95, -Math.PI * 0.05);
    const v = power * between(0.45, 1);
    pieces.push({ x, y, vx: Math.cos(a) * v * 0.8, vy: Math.sin(a) * v, turn: between(0, 6.3), spin: between(-11, 11), size, age: 0, draw });
  };

  return {
    ring(x, y, radius, line, colour, life = 0.42) {
      flashes.push({
        age: 0,
        life,
        draw: (c, t) => {
          const r = radius * easeOut(t);
          const w = line * (1 - t);
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.lineWidth = w + 7 * (1 - t);
          c.strokeStyle = INK;
          c.stroke();
          c.lineWidth = w;
          c.strokeStyle = colour;
          c.stroke();
        },
      });
    },
    bang(x, y, radius, colour) {
      const turn = between(0, 1);
      flashes.push({
        age: 0,
        life: 0.5,
        draw: (c, t) => {
          const k = t < 0.55 ? easeOut(t / 0.55) : 1 - ((t - 0.55) / 0.45) ** 2;
          c.translate(x, y);
          for (const [size, fill] of [[1, colour], [0.66, '#fff6c8'], [0.36, '#ffffff']] as const) {
            jagged(c, Math.max(0.1, radius * size * k), 13, turn + size);
            c.fillStyle = fill;
            c.fill();
            if (size === 1) {
              c.lineWidth = 9;
              c.lineJoin = 'round';
              c.strokeStyle = INK;
              c.stroke();
            }
          }
        },
      });
    },
    splinters(x, y, count, colours, power) {
      for (let i = 0; i < count; i++) {
        const colour = colours[i % colours.length];
        const ratio = between(0.3, 0.6);
        fling(x + between(-40, 40), y + between(-30, 30), power, between(16, 46), (c, s) => {
          c.fillStyle = colour;
          c.strokeStyle = INK;
          c.lineWidth = 4;
          c.lineJoin = 'round';
          c.beginPath();
          c.rect(-s / 2, (-s * ratio) / 2, s, s * ratio);
          c.fill();
          c.stroke();
        });
      }
    },
    essence(x, y, count, sprites, power) {
      for (let i = 0; i < count; i++) {
        const sprite = sprites[i % sprites.length];
        fling(x + between(-24, 24), y + between(-20, 20), power, between(34, 78), (c, s) => c.drawImage(sprite, -s / 2, -s / 2, s, s));
      }
    },
    step(dt) {
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.clearRect(0, 0, width, height);
      flashes = flashes.filter((f) => (f.age += dt) < f.life);
      for (const f of flashes) {
        g.save();
        f.draw(g, f.age / f.life);
        g.restore();
      }
      pieces = pieces.filter((p) => p.y < height + 90);
      for (const p of pieces) {
        p.age += dt;
        p.vy += GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.turn);
        p.draw(g, p.size * Math.min(1, 0.4 + p.age * 5));
        g.restore();
      }
    },
  };
}
