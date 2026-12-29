// Packs a hero's walking frames into one sheet named by hero id: rows south, east, north; the still, then
// eight steps. Every cell stands its hero on the same ground line (docs/exploration.md §3c).
//
//   node scripts/art/walker-sheets.mjs                       the sheets made from the mock-ups' loose files
//   node scripts/art/walker-sheets.mjs <heroId> <folder>     one hero, from an unzipped PixelLab character
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, encodePng } from './png.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FROM = join(ROOT, 'art/concepts/camp-walkers/art');
const TO = join(ROOT, 'art/walkers');
const LOOSE = { quill: 'quill', cinder: 'cinderKnight', riptide: 'tidecaller', sprig: 'sprig', crimson: 'crimson', kappa: 'kappa', mordax: 'mordax', fang: 'packAlpha', pixie: 'pixie', crag: 'crag', coil: 'coil', carillon: 'carillon', sylva: 'wildOracle' };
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
function mirrored(img) {
  const px = Buffer.alloc(img.px.length);
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) img.px.copy(px, (y * img.width + x) * 4, (y * img.width + img.width - 1 - x) * 4, (y * img.width + img.width - x) * 4);
  return { ...img, px };
}
/** The mock-ups' loose files, named `who-way` and `who-way-step`. */
function loose(who, way) {
  const from = existsSync(join(FROM, `${who}-${way}.png`)) ? way : 'west';
  const turn = from === way ? (img) => img : mirrored;
  const steps = [];
  for (let i = 0; i < 8 && existsSync(join(FROM, `${who}-${from}-${i}.png`)); i++) steps.push(turn(decodePng(join(FROM, `${who}-${from}-${i}.png`))));
  return { still: turn(decodePng(join(FROM, `${who}-${from}.png`))), steps };
}
/** A PixelLab character download, unzipped. */
function downloaded(folder, way) {
  const files = readdirSync(folder, { recursive: true }).map((f) => String(f).replaceAll('\\', '/'));
  const walk = (w) => files.filter((f) => new RegExp(`animations/[^/]+/${w}/frame_\\d+\\.png$`).test(f)).sort();
  const from = walk(way).length ? way : 'west';
  const turn = from === way ? (img) => img : mirrored;
  return {
    still: turn(decodePng(join(folder, files.find((f) => f.endsWith(`rotations/${from}.png`))))),
    steps: walk(from).slice(-8).map((f) => turn(decodePng(join(folder, f)))),
  };
}
function pack(id, read) {
  const sheet = Buffer.alloc(CELL * FRAMES * CELL * 3 * 4);
  const put = (img, base, col, row) => {
    const left = col * CELL + ((CELL - img.width) >> 1);
    const top = row * CELL + GROUND - base;
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
      const from = (y * img.width + x) * 4;
      if (!img.px[from + 3]) continue;
      if (top + y < row * CELL || top + y >= (row + 1) * CELL || left + x < col * CELL || left + x >= (col + 1) * CELL) throw new Error(`${id} does not fit its cell`);
      img.px.copy(sheet, ((top + y) * CELL * FRAMES + left + x) * 4, from, from + 4);
    }
  };
  ['south', 'east', 'north'].forEach((way, row) => {
    const { still, steps } = read(way);
    if (steps.length !== 8) throw new Error(`${id} ${way} has ${steps.length} steps`);
    if (id === 'cinderKnight' && way === 'north') steps.forEach(mendShield);
    put(still, lowest(still), 0, row);
    const base = Math.max(...steps.map(lowest));
    steps.forEach((s, i) => put(s, base, i + 1, row));
  });
  writeFileSync(join(TO, `${id}.png`), encodePng(CELL * FRAMES, CELL * 3, sheet));
  console.log(id);
}
mkdirSync(TO, { recursive: true });
const [heroId, folder] = process.argv.slice(2);
if (heroId) pack(heroId, (way) => downloaded(folder, way));
else for (const [who, id] of Object.entries(LOOSE)) pack(id, (way) => loose(who, way));
