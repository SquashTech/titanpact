// Packs a hero's walking frames into one sheet named by hero id: rows south, east, north; the still, then
// eight steps. Every cell stands its hero on the same ground line (docs/exploration.md §3c).
//
//   node scripts/art/walker-sheets.mjs
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, encodePng } from './png.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FROM = join(ROOT, 'art/concepts/camp-walkers/art');
const TO = join(ROOT, 'art/walkers');
const HEROES = { quill: 'quill', cinder: 'cinderKnight', riptide: 'tidecaller', sprig: 'sprig', crimson: 'crimson', kappa: 'kappa', mordax: 'mordax', fang: 'packAlpha' };
const CELL = 56;
const GROUND = 52;
const FRAMES = 9;

/** Cinder's shield turns grey half way through its walk from behind; put the wood back. */
function mendShield({ width, px }) {
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b, a] = px.subarray(i, i + 4);
    if (!a || (i / 4) % width > width * 0.42 || b < 60 || b < r) continue;
    const l = (r + g + b) / 3;
    px.set(l > 140 ? [168, 100, 44] : l > 80 ? [136, 78, 36] : [96, 52, 26], i);
  }
}
function lowest({ height, width, px }) {
  for (let y = height - 1; y >= 0; y--) for (let x = 0; x < width; x++) if (px[(y * width + x) * 4 + 3] > 40) return y + 1;
  return height;
}
mkdirSync(TO, { recursive: true });
for (const [who, id] of Object.entries(HEROES)) {
  const sheet = Buffer.alloc(CELL * FRAMES * CELL * 3 * 4);
  const put = (img, base, col, row) => {
    const left = col * CELL + ((CELL - img.width) >> 1);
    const top = row * CELL + GROUND - base;
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
      const from = (y * img.width + x) * 4;
      if (!img.px[from + 3]) continue;
      if (top + y < row * CELL || top + y >= (row + 1) * CELL) throw new Error(`${who} does not fit its cell`);
      img.px.copy(sheet, ((top + y) * CELL * FRAMES + left + x) * 4, from, from + 4);
    }
  };
  ['south', 'east', 'north'].forEach((way, row) => {
    const still = decodePng(join(FROM, `${who}-${way}.png`));
    put(still, lowest(still), 0, row);
    const steps = [];
    for (let i = 0; i < 8 && existsSync(join(FROM, `${who}-${way}-${i}.png`)); i++) steps.push(decodePng(join(FROM, `${who}-${way}-${i}.png`)));
    if (steps.length !== 8) throw new Error(`${who} ${way} has ${steps.length} steps`);
    if (who === 'cinder' && way === 'north') steps.forEach(mendShield);
    const base = Math.max(...steps.map(lowest));
    steps.forEach((s, i) => put(s, base, i + 1, row));
  });
  writeFileSync(join(TO, `${id}.png`), encodePng(CELL * FRAMES, CELL * 3, sheet));
  console.log(id);
}
