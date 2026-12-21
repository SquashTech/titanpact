// Draws the campaign's Bookmark icon: a swallowtail ribbon with a gold band, 24px doubled to 48 like the other stickers.
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.mjs';

const N = 24;
const SCALE = 2;
const OUTLINE = [42, 26, 30];
const BASE = [214, 64, 60];
const LIGHT = [242, 122, 106];
const SHADE = [160, 40, 46];
const GOLD = [245, 200, 74];
const GOLD_SHADE = [196, 150, 42];
const SHINE = [255, 236, 226];

const left = 7;
const right = 16;
const bottom = (x) => 22 - Math.min(x - left, right - x);
const inside = (x, y) => x >= left && x <= right && y >= 2 && y <= bottom(x);

const grid = Array.from({ length: N }, () => Array(N).fill(null));
for (let y = 0; y < N; y++) {
  for (let x = 0; x < N; x++) {
    if (inside(x, y)) {
      const band = y === 5 || y === 6;
      grid[y][x] = band ? (x === right ? GOLD_SHADE : GOLD) : x === left ? LIGHT : x === right ? SHADE : BASE;
    } else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(x + dx, y + dy))) {
      grid[y][x] = OUTLINE;
    }
  }
}
grid[3][8] = SHINE;

const size = N * SCALE;
const px = Buffer.alloc(size * size * 4);
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const c = grid[Math.floor(y / SCALE)][Math.floor(x / SCALE)];
    if (!c) continue;
    const i = (y * size + x) * 4;
    px[i] = c[0];
    px[i + 1] = c[1];
    px[i + 2] = c[2];
    px[i + 3] = 255;
  }
}
writeFileSync(new URL('../../art/campaign/icons/bookmark.png', import.meta.url), encodePng(size, size, px));
