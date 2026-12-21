// The Doodles' paper look (docs/doodles.md §5b): each coloured source in art/sources/<set> is mapped
// onto a paper-to-ink ramp by brightness, and only its bright, saturated pixels keep their colour, or a
// line's own accent hue (ACCENTS).
//
//   node scripts/art/paper-recolor.mjs
import { deflateSync, inflateSync } from 'node:zlib';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SETS = ['doodles', 'titanspawn'];

const SATURATION_KEPT = 0.45;
const BRIGHTNESS_KEPT = 0.97;
const KEPT_SHARE = 0.1;
const LIFT = 1.35;
/** A line's themed accent: the hue range, in degrees, its sprites keep wherever it is coloured. */
const ACCENTS = {
  seedsower: [40, 75],
  brambleback: [320, 355],
  burrfox: [290, 330],
  raincaller: [175, 200],
  tidekin: [170, 200],
  cairnguard: [15, 35],
  sandkeep: [350, 12],
  candlewick: [285, 320],
  gloomcap: [70, 100],
  hushowl: [315, 345],
  gargoylet: [175, 200],
  peekaboo: [15, 40],
  stopclock: [170, 195],
  frostbones: [195, 220],
  wailette: [120, 165],
  sorrowdrop: [200, 230],
  shivers: [180, 205],
  chimelet: [40, 60],
  haloward: [45, 65],
  psalter: [30, 50],
  hymnet: [250, 280],
  mothlight: [260, 290],
  glyphstone: [265, 295],
  menhir: [80, 130],
  rocklet: [260, 290],
  edelweiss: [70, 120],
  runepuff: [265, 300],
  arctail: [260, 300],
  aether: [260, 300],
  keyhole: [35, 60],
  lockjaw: [35, 60],
  tocklet: [260, 300],
  nibbit: [35, 60],
  gloomspring: [40, 65],
  cackle: [10, 45],
  cinderhog: [10, 45],
  kilnmound: [10, 45],
  flarekat: [10, 50],
  scarabright: [40, 65],
  pecklet: [0, 25],
};
const ACCENT_SATURATION = 0.35;
const ACCENT_BRIGHTNESS = 0.45;

const RAMP = [[0x1c, 0x18, 0x20], [0x4a, 0x42, 0x48], [0x9a, 0x90, 0x84], [0xd8, 0xcd, 0xb4], [0xf4, 0xec, 0xd8]];

function decode(file) {
  const b = readFileSync(file);
  let p = 8, w, h, ct, plte = null, trns = null;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8) throw new Error(`${file}: bit depth ${d[8]}`); }
    if (type === 'PLTE') plte = d;
    if (type === 'tRNS') trns = d;
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = { 2: 3, 6: 4, 3: 1 }[ct];
  if (!bpp) throw new Error(`${file}: colour type ${ct}`);
  const stride = w * bpp, px = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a;
      else if (f === 2) v += up;
      else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      line[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (ct === 6) line.copy(px, o, x * 4, x * 4 + 4);
      else if (ct === 2) { px[o] = line[x * 3]; px[o + 1] = line[x * 3 + 1]; px[o + 2] = line[x * 3 + 2]; px[o + 3] = 255; }
      else { const i = line[x]; px[o] = plte[i * 3]; px[o + 1] = plte[i * 3 + 1]; px[o + 2] = plte[i * 3 + 2]; px[o + 3] = trns && i < trns.length ? trns[i] : 255; }
    }
    prev = line;
  }
  return { w, h, px };
}

function crc32(buf) {
  let c = 0xffffffff;
  for (const x of buf) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; }
  return (c ^ 0xffffffff) >>> 0;
}

function encode(file, { w, h, px }) {
  const chunk = (t, d) => {
    const l = Buffer.alloc(4); l.writeUInt32BE(d.length);
    const td = Buffer.concat([Buffer.from(t), d]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td));
    return Buffer.concat([l, td, c]);
  };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

function hueOf(r, g, b) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function inHue(h, [from, to]) {
  return from <= to ? h >= from && h <= to : h >= from || h <= to;
}

function toPaper(img, accent) {
  const { px } = img;
  const glow = [];
  let opaque = 0;
  for (let k = 0; k < px.length; k += 4) {
    if (px[k + 3] === 0) continue;
    opaque++;
    const max = Math.max(px[k], px[k + 1], px[k + 2]) / 255, sat = max === 0 ? 0 : (max - Math.min(px[k], px[k + 1], px[k + 2]) / 255) / max;
    if (max >= BRIGHTNESS_KEPT && sat >= SATURATION_KEPT) glow.push([k, max * sat]);
    else if (accent && max >= ACCENT_BRIGHTNESS && sat >= ACCENT_SATURATION && inHue(hueOf(px[k], px[k + 1], px[k + 2]), accent)) glow.push([k, max * sat]);
  }
  // A body that is bright colour all over keeps only its brightest share, so it still reads as paper.
  glow.sort((a, b) => b[1] - a[1]);
  const kept = new Set(glow.slice(0, Math.floor(opaque * KEPT_SHARE)).map(([k]) => k));
  for (let k = 0; k < px.length; k += 4) {
    if (px[k + 3] === 0 || kept.has(k)) continue;
    const r = px[k] / 255, g = px[k + 1] / 255, b = px[k + 2] / 255;
    const t = Math.min(1, (0.3 * r + 0.59 * g + 0.11 * b) * LIFT) * (RAMP.length - 1);
    const i = Math.min(RAMP.length - 2, Math.floor(t)), f = t - i;
    for (let c = 0; c < 3; c++) px[k + c] = Math.round(RAMP[i][c] + (RAMP[i + 1][c] - RAMP[i][c]) * f);
  }
  return img;
}

for (const set of SETS) {
  const sources = join(ROOT, 'art', 'sources', set);
  const out = join(ROOT, 'art', 'heroes', set);
  for (const name of readdirSync(sources).filter((f) => f.endsWith('.png'))) {
    const line = name.replace(/(attack|damaged)?.png$/, '');
    encode(join(out, name), toPaper(decode(join(sources, name)), ACCENTS[line]));
    console.log(`${set}/${name}`);
  }
}
