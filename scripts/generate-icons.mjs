// Renders the app icons: Quill on the opening's plum book, a thin gold ring and three gold sparks.
// Pure Node: the sprite is decoded and scaled whole-pixel, the shapes supersampled.
//
//   node scripts/generate-icons.mjs
import { deflateSync, inflateSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'icons');
const SPRITE = join(ROOT, 'art', 'heroes', 'apprentice', 'quill.png');

const PLUM_IN = [0x7a, 0x3a, 0x76];
const PLUM_OUT = [0x4a, 0x1f, 0x48];
const GOLD = [0xc9, 0x9a, 0x3c];
const SPARK = [0xff, 0xd2, 0x7a];
const SHADOW = [0x2b, 0x23, 0x40];
const SS = 3;

function decodePng(file) {
  const buf = readFileSync(file);
  let pos = 8;
  let width = 0;
  let height = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('expected 8-bit RGBA, not interlaced');
    } else if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= 4 ? px[y * stride + x - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0;
      const p = a + b - c;
      const pr = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c;
      px[y * stride + x] = (v + [0, a, b, (a + b) >> 1, pr][f]) & 0xff;
    }
  }
  return { width, height, px };
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(size, px) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** Signed distance to a rounded square filling the 0..1 frame, negative inside. */
function roundedSquare(x, y, r) {
  const qx = Math.abs(x - 0.5) - (0.5 - r);
  const qy = Math.abs(y - 0.5) - (0.5 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
function inDiamond(x, y, cx, cy, s) {
  return Math.abs(x - cx) + Math.abs(y - cy) <= s / 2;
}
const SPARKS = [
  [0.165, 0.185, 0.07],
  [0.865, 0.5, 0.055],
  [0.775, 0.735, 0.045],
];

/**
 * `corner`: the rounded square's radius, null for full bleed. `ring`: the gold ring's width.
 * `opaque`: fill the corners plum (iOS masks its own). `box`: the square Quill is fitted in, x y w.
 */
function render(size, { corner, ring, opaque, box, sparks }) {
  const sprite = decodePng(SPRITE);
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const nx = (x + (sx + 0.5) / SS) / size;
          const ny = (y + (sy + 0.5) / SS) / size;
          const d = corner === null ? -1 : roundedSquare(nx, ny, corner);
          if (d > 0 && !opaque) continue;
          let col = mix(PLUM_IN, PLUM_OUT, Math.min(1, Math.hypot(nx - 0.5, ny - 0.5) / 0.53));
          if (ring > 0 && d > -ring) col = GOLD;
          if (sparks && SPARKS.some(([cx, cy, s]) => inDiamond(nx, ny, cx, cy, s))) col = SPARK;
          r += col[0];
          g += col[1];
          b += col[2];
          a += 255;
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      px[i] = r / Math.max(1, a / 255);
      px[i + 1] = g / Math.max(1, a / 255);
      px[i + 2] = b / Math.max(1, a / 255);
      px[i + 3] = a / n;
    }
  }
  // Quill, whole pixels, centred in the box, a drop shadow half a pixel under him.
  const scale = Math.max(1, Math.round((box[2] * size) / sprite.width));
  const w = sprite.width * scale;
  const ox = Math.round(box[0] * size + (box[2] * size - w) / 2);
  const oy = Math.round(box[1] * size + (box[2] * size - w) / 2);
  const drop = Math.max(1, Math.round(scale / 2));
  const spriteAt = (x, y) => {
    const sx = Math.floor((x - ox) / scale);
    const sy = Math.floor((y - oy) / scale);
    if (sx < 0 || sy < 0 || sx >= sprite.width || sy >= sprite.height) return null;
    const j = (sy * sprite.width + sx) * 4;
    return sprite.px[j + 3] > 127 ? [sprite.px[j], sprite.px[j + 1], sprite.px[j + 2]] : null;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (px[i + 3] === 0) continue;
      const col = spriteAt(x, y) ?? (spriteAt(x, y - drop) ? SHADOW : null);
      if (col) [px[i], px[i + 1], px[i + 2]] = col;
    }
  }
  return encodePng(size, px);
}

const ROUND = { corner: 0.225, ring: 0.022, opaque: false, box: [0.08, 0.06, 0.84], sparks: true };
const outputs = [
  ['icon-192.png', 192, ROUND],
  ['icon-512.png', 512, ROUND],
  ['apple-touch-icon-180.png', 180, { ...ROUND, opaque: true }],
  // Maskable: full bleed, no ring (the platform's mask would cut it), Quill inside the safe circle.
  ['icon-maskable-512.png', 512, { corner: null, ring: 0, opaque: true, box: [0.14, 0.12, 0.72], sparks: false }],
];
for (const [name, size, opts] of outputs) {
  writeFileSync(join(OUT_DIR, name), render(size, opts));
  console.log(`wrote ${name}`);
}
