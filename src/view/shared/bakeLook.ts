// Repaints a sprite in a Palette, at the sprite's own pixel size: each pixel's region picks its ramp, its
// brightness picks the colour, and a finish is drawn over as frames of one animated PNG. No DOM in here.

import type { LookDefinition, LookFinish } from '../../data/looks';

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}
type Rgb = [number, number, number];
type Region = 'stops' | 'accent' | 'pale';

/** How one hero's sprite divides: read off its idle frame once, so every pose is painted alike. */
export interface SpriteRead {
  low: number;
  high: number;
  curve: number;
  hue: number;
  /** Which ramp the grey parts, the main hue and every other hue take, the biggest taking the main one. */
  grey: Region;
  main: Region;
  other: Region;
}

const HUE_BINS = 24;
const HUE_REACH = 27;
/** Where a sprite's middle brightness lands on the ramp, so a dark hero is not painted in the ramp's mud. */
const MIDDLE = 0.47;
const GREY_BELOW = 0.2;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const light = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
function hueSat(r: number, g: number, b: number): [number, number] {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return [0, 0];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / max];
}
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

export function readSprite({ data }: Pixels): SpriteRead {
  const lights: number[] = [];
  const bins = new Array<number>(HUE_BINS).fill(0);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    lights.push(light(data[i], data[i + 1], data[i + 2]));
    const [h, s] = hueSat(data[i], data[i + 1], data[i + 2]);
    if (s >= GREY_BELOW) bins[Math.floor(h / (360 / HUE_BINS)) % HUE_BINS] += s * Math.max(data[i], data[i + 1], data[i + 2]);
  }
  lights.sort((a, b) => a - b);
  const smooth = bins.map((n, i) => n + (bins[(i + 1) % HUE_BINS] + bins[(i + HUE_BINS - 1) % HUE_BINS]) * 0.6);
  const hue = (smooth.indexOf(Math.max(...smooth)) + 0.5) * (360 / HUE_BINS);
  const count = { grey: 0, main: 0, other: 0 };
  const low = lights[Math.floor(lights.length * 0.04)] ?? 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128 || light(data[i], data[i + 1], data[i + 2]) < low + 0.08) continue;
    count[partOf(data[i], data[i + 1], data[i + 2], hue)]++;
  }
  const order = (['main', 'other', 'grey'] as const).slice().sort((a, b) => count[b] - count[a]);
  // Grey wins the main ramp outright only when it is most of the hero; it never takes the accent's.
  const ramps: Record<'grey' | 'main' | 'other', Region> = order[0] === 'grey' ? { grey: 'stops', main: 'accent', other: 'pale' } : order[0] === 'main' ? { main: 'stops', other: 'accent', grey: 'pale' } : { other: 'stops', main: 'accent', grey: 'pale' };
  const high = lights[Math.floor(lights.length * 0.985)] ?? 1;
  const body = lights.filter((l) => l > low + 0.06);
  const middle = clamp(((body[Math.floor(body.length / 2)] ?? 0.5) - low) / Math.max(0.05, high - low));
  const curve = Math.min(1.15, Math.max(0.55, Math.log(MIDDLE) / Math.log(Math.min(0.95, Math.max(0.05, middle)))));
  return { low, high, curve, hue, ...ramps };
}

function partOf(r: number, g: number, b: number, hue: number): 'grey' | 'main' | 'other' {
  const [h, s] = hueSat(r, g, b);
  return s < GREY_BELOW ? 'grey' : hueGap(h, hue) <= HUE_REACH ? 'main' : 'other';
}

const parse = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
function ramp(stops: readonly Rgb[], at: number): Rgb {
  const x = clamp(at) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mix(stops[i], stops[i + 1], x - i);
}
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** 0–1, the same for the same place every time. */
const speck = (x: number, y: number, salt: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
function cloud(x: number, y: number, size: number, salt: number): number {
  const gx = Math.floor(x / size), gy = Math.floor(y / size);
  const fx = x / size - gx, fy = y / size - gy;
  const s = (t: number) => t * t * (3 - 2 * t);
  const top = speck(gx, gy, salt) * (1 - s(fx)) + speck(gx + 1, gy, salt) * s(fx);
  const low = speck(gx, gy + 1, salt) * (1 - s(fx)) + speck(gx + 1, gy + 1, salt) * s(fx);
  return top * (1 - s(fy)) + low * s(fy);
}
function rainbow(turn: number): Rgb {
  const at = (o: number) => 150 + 105 * Math.cos(2 * Math.PI * (turn + o));
  return [at(0), at(0.67), at(0.33)];
}
const WHITE: Rgb = [255, 255, 255];

/** Frames of a finish and how long each is held, in ms. */
const TIMING: Record<LookFinish, number[]> = {
  glint: [2200, ...new Array<number>(9).fill(60)],
  sparkle: new Array<number>(12).fill(130),
  stars: new Array<number>(12).fill(140),
  molten: new Array<number>(10).fill(130),
  prism: new Array<number>(16).fill(90),
};

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Through the loop, 0 to 1. */
  t: number;
  lit: number;
  region: Region;
}

const pulse = (t: number, phase: number) => Math.max(0, Math.cos(2 * Math.PI * (t - phase)));

const FINISHES: Record<LookFinish, (c: Rgb, s: Spot) => Rgb> = {
  glint: (c, { x, y, w, h, t, lit }) => {
    if (t === 0) return c;
    const off = Math.abs(x + y * 0.6 - t * (w + h * 0.6) * 1.05);
    return off < 2 ? mix(c, WHITE, 0.45 + lit * 0.45) : off < 4 ? mix(c, WHITE, 0.2) : c;
  },
  sparkle: (c, { x, y, t, lit }) => {
    let best = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (speck(x + dx, y + dy, 3) < 0.975) continue;
      const on = pulse(t, speck(x + dx, y + dy, 4));
      best = Math.max(best, dx || dy ? (on > 0.8 ? 0.6 : 0) : on);
    }
    return mix(c, WHITE, best * (0.35 + lit * 0.65));
  },
  stars: (c, { x, y, w, h, t, lit }) => {
    let out = mix(c, [150, 84, 214], clamp(cloud(x, y, 11, 7) * 1.7 - 0.75) * (1 - lit) * 0.75);
    out = mix(out, [40, 190, 210], clamp(cloud(x, y, 9, 21) * 1.8 - 1) * (1 - lit) * 0.6);
    if (lit > 0.08 && speck(x, y, 5) > 0.955) out = mix(out, speck(x, y, 9) > 0.7 ? [255, 236, 170] : WHITE, 0.3 + 0.7 * pulse(t, speck(x, y, 6)));
    const head = t * 3 * w;
    const along = head - x;
    if (along >= 0 && along < 9 && Math.abs(y - h * 0.25 - x * 0.45) < 0.8) out = mix(out, WHITE, 1 - along / 9);
    return out;
  },
  molten: (c, { x, y, t, lit, region }) => {
    const heat = 0.5 + 0.5 * Math.cos(2 * Math.PI * (t - cloud(x, y, 7, 2) * 1.5));
    if (region === 'accent') return mix(c, [255, 214, 92], heat * 0.45);
    const crack = Math.abs(cloud(x, y, 5, 11) - 0.5);
    if (region === 'pale' || lit < 0.1 || crack > 0.055) return c;
    return mix([214, 44, 6], [255, 196, 60], heat * (1 - crack / 0.08));
  },
  prism: (c, { x, y, t, lit }) => {
    const tint = rainbow((x + y * 1.4) / 46 - t);
    const shade = lit < 0.5 ? mix([36, 26, 78], tint, lit * 2) : mix(tint, WHITE, (lit - 0.5) * 1.5);
    return mix(c, shade, 0.82);
  },
};

/** The sprite repainted: one frame, or every frame of its finish unless `still`. */
export function paintSprite(src: Pixels, look: LookDefinition, read: SpriteRead, still = false): { frames: Uint8ClampedArray[]; delays: number[] } {
  const { data, width: w, height: h } = src;
  const ramps = { stops: look.stops.map(parse), accent: look.accent.map(parse), pale: look.pale.map(parse) };
  const delays = look.finish && !still ? TIMING[look.finish] : [0];
  const frames = delays.map((_, f) => {
    const out = new Uint8ClampedArray(data.length);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const lit = clamp((light(data[i], data[i + 1], data[i + 2]) - read.low) / Math.max(0.05, read.high - read.low)) ** read.curve;
      const region = read[partOf(data[i], data[i + 1], data[i + 2], read.hue)];
      // The outline is one ink all round, whatever hue its darkest pixels happened to hold.
      let c = ramp(ramps[lit < 0.06 ? 'stops' : region], lit);
      if (look.finish) c = FINISHES[look.finish](c, { x: (i / 4) % w, y: Math.floor(i / 4 / w), w, h, t: f / delays.length, lit, region });
      out.set([c[0], c[1], c[2], data[i + 3]], i);
    }
    return out;
  });
  return { frames, delays };
}

const CRC = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(body.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, body.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(body, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < body.length + 8; i++) crc = CRC[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(body.length + 8, (crc ^ 0xffffffff) >>> 0);
  return out;
}

/** Rows as an uncompressed zlib stream: the frames are tiny, and it keeps the bake synchronous. */
function rows(frame: Uint8ClampedArray, w: number, h: number): Uint8Array {
  const raw = new Uint8Array((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) raw.set(frame.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  const blocks = Math.ceil(raw.length / 65535);
  const out = new Uint8Array(raw.length + blocks * 5 + 6);
  out.set([0x78, 0x01]);
  let at = 2;
  for (let b = 0; b < blocks; b++) {
    const part = raw.subarray(b * 65535, (b + 1) * 65535);
    out.set([b === blocks - 1 ? 1 : 0, part.length & 255, part.length >> 8, ~part.length & 255, (~part.length >> 8) & 255], at);
    out.set(part, at + 5);
    at += part.length + 5;
  }
  let a = 1, s = 0;
  for (const byte of raw) {
    a = (a + byte) % 65521;
    s = (s + a) % 65521;
  }
  new DataView(out.buffer).setUint32(at, ((s << 16) | a) >>> 0);
  return out;
}

/** One PNG, animated when there is more than one frame. */
export function encodePng({ frames, delays }: { frames: Uint8ClampedArray[]; delays: number[] }, w: number, h: number): Uint8Array {
  const pack = (size: number, fill: (v: DataView) => void) => {
    const body = new Uint8Array(size);
    fill(new DataView(body.buffer));
    return body;
  };
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', pack(13, (v) => {
      v.setUint32(0, w);
      v.setUint32(4, h);
      v.setUint8(8, 8);
      v.setUint8(9, 6);
    })),
  ];
  const moving = frames.length > 1;
  if (moving) parts.push(chunk('acTL', pack(8, (v) => v.setUint32(0, frames.length))));
  let order = 0;
  frames.forEach((frame, i) => {
    if (moving) parts.push(chunk('fcTL', pack(26, (v) => {
      v.setUint32(0, order++);
      v.setUint32(4, w);
      v.setUint32(8, h);
      v.setUint16(20, delays[i]);
      v.setUint16(22, 1000);
    })));
    const body = rows(frame, w, h);
    if (i === 0) parts.push(chunk('IDAT', body));
    else {
      const numbered = new Uint8Array(body.length + 4);
      new DataView(numbered.buffer).setUint32(0, order++);
      numbered.set(body, 4);
      parts.push(chunk('fdAT', numbered));
    }
  });
  parts.push(chunk('IEND', new Uint8Array(0)));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
