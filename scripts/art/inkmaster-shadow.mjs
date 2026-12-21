// The Inkmaster's shadow for the opening's desk shot, on the painting's own grid: the finale portrait's
// outline, a third its size (the desk painting is drawn at 3x), solid ink, dithering away down the page.
//
//   node scripts/art/inkmaster-shadow.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePng, encodePng } from './png.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE = join(ROOT, 'art', 'campaign', 'ending', 'inkmaster.png');
const OUT = join(ROOT, 'art', 'campaign', 'opening', 'shadow.png');

const CELL = 3;
const INK = [0x12, 0x0c, 0x22];
// Where the fade starts and where nothing is left, as shares of the height.
const FADE_FROM = 0.5;
const FADE_TO = 0.62;
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const src = decodePng(SOURCE);
const w = Math.floor(src.width / CELL);
const h = Math.floor(src.height / CELL);
const px = Buffer.alloc(w * h * 4);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    let covered = 0;
    for (let dy = 0; dy < CELL; dy++) for (let dx = 0; dx < CELL; dx++) if (src.px[((y * CELL + dy) * src.width + x * CELL + dx) * 4 + 3] > 127) covered++;
    if (covered * 2 <= CELL * CELL) continue;
    const fade = Math.min(1, Math.max(0, (y / h - FADE_FROM) / (FADE_TO - FADE_FROM)));
    if ((BAYER[y % 4][x % 4] + 0.5) / 16 < fade) continue;
    const i = (y * w + x) * 4;
    [px[i], px[i + 1], px[i + 2]] = INK;
    px[i + 3] = 255;
  }
}
writeFileSync(OUT, encodePng(w, h, px));
console.log(`wrote ${w}x${h}`);
