// Draws the interface icons and the items as vector files, sharp at any size: node scripts/art/ui-icons.mjs [icons folder] [items folder]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ITEMS, MARGIN, ROOM } from './item-drawings.mjs';
import { INK, circle, box, star, part, mark, render, SHAPE, COLOUR, INNER, drop, sword, SHIELD, heart, HEART } from './vector-kit.mjs';

const [out = 'art/campaign/icons', itemsOut = 'art/equipment'] = process.argv.slice(2);

const ICONS = {
  ...Object.fromEntries(Object.keys(SHAPE).map((k) => [`essence/${k}`, [part(SHAPE[k], COLOUR[k], { edge: 4 }), ...INNER[k]]])),
  paint: [part('M32 6C50 6 60 17 60 30C60 40 53 43 46 42C39 41 36 45 39 50C42 56 38 59 32 59C16 59 4 48 4 32C4 17 16 6 32 6Z', '#f3d5a4', { edge: 4 }), part(circle(19, 25, 6), '#ff4b3e', { line: 2 }), part(circle(35, 17, 6), '#ffc21f', { line: 2 }), part(circle(49, 27, 5.5), '#2ea0f5', { line: 2 }), part(circle(19, 42, 6), '#4cc23c', { line: 2 })],
  candy: [part('M19 26L4 15C2 27 2 37 4 49L19 38Z', '#ffd05a'), part('M45 26L60 15C62 27 62 37 60 49L45 38Z', '#ffd05a'), part(circle(32, 32, 18), '#ff7a2e', { edge: 4 }), mark('M23 18C33 22 38 31 36 49L29 50C31 35 27 26 18 22Z', '#fff1dc')],
  essenceBox: [part('M7 30C7 15 15 9 25 9H39C49 9 57 15 57 30Z', '#c9772e', { edge: 0.01 }), part(box(7, 33, 50, 24, 4), '#b4622a', { edge: 4 }), part(box(4, 27, 56, 8, 3), '#ffc83a', { edge: 2 }), part(box(12, 10, 7, 46, 1), '#ffc83a', { edge: 1.5 }), part(box(45, 10, 7, 46, 1), '#ffc83a', { edge: 1.5 }), part(box(25, 26, 14, 16, 4), '#ffe07a', { edge: 2.5 }), mark(`${circle(32, 33, 2.6)}M31 34h2l1 5h-4Z`, INK)],
  fight: [...sword('rotate(-45 32 32) translate(0 2)'), ...sword('rotate(45 32 32) translate(0 2)')],
  rest: [part(box(8, 46, 48, 9, 4.5), '#8a4a2a', { turn: 'rotate(14 32 50)' }), part(box(8, 46, 48, 9, 4.5), '#a65c33', { turn: 'rotate(-14 32 50)' }), part(SHAPE.Fire, '#ff7a2e', { turn: 'translate(9 0) scale(.72 .8)', line: 3, edge: 4 }), mark('M33 24C35 31 41 33 41 39C41 44 37 46 32 46C27 46 24 43 24 39C24 35 28 33 28 30C31 31 33 28 33 24Z', '#ffd84a')],
  elite: [part('M14 24L5 6L24 14Z', '#f6e6c4'), part('M50 24L59 6L40 14Z', '#f6e6c4'), part('M32 11C47 11 56 21 56 34C56 48 46 58 32 58C18 58 8 48 8 34C8 21 17 11 32 11Z', '#e2454a', { edge: 5 }), mark('M16 28L28 34C27 40 18 41 16 34ZM48 28L36 34C37 40 46 41 48 34Z', '#fff3b0'), mark('M20 47H44L40 52L36 48L32 53L28 48L24 52Z', '#ffffff')],
  boss: [part('M6 50L3 18L18 31L32 8L46 31L61 18L58 50Z', '#ffc21f', { edge: 5 }), part(box(6, 45, 52, 12, 4), '#ffd95e', { edge: 3 }), part(circle(32, 38, 6, 7), '#e2454a', { line: 2 }), mark(`${circle(16, 51, 2.6)}${circle(48, 51, 2.6)}`, '#2ea0f5'), mark(circle(32, 51, 2.6), '#e2454a')],
  pair: [...[['translate(27 3) scale(.6)', '#8a3fd0'], ['translate(-1 7) scale(.76)', '#b04df0']].flatMap(([turn, colour]) => [part('M17 17C7 15 3 8 6 2C12 7 18 7 25 10ZM47 17C57 15 61 8 58 2C52 7 46 7 39 10Z', '#ffc83a', { turn, edge: 2 }), part(SHIELD, '#ffc83a', { turn, edge: 4 }), part('M32 16C38 20 43 21 48 21C48 36 44 46 32 53C20 46 16 36 16 21C21 21 26 20 32 16Z', colour, { turn, edge: 4 })])],
  board: [part('M29 52V38L12 24L16 20L32 32L48 20L52 24L35 38V52Z', '#8fa3bf', { edge: 1 }), part(circle(32, 51, 10), '#ff5a2e'), part(circle(13, 20, 10), '#4cc23c'), part(circle(51, 20, 10), '#2ea0f5'), part(star(5, 32, 12, 11, 5), '#ffc83a', { edge: 2 })],
  'tabs/items': [part('M8 26L14 7H54L58 26Z', '#8d5226', { edge: 2 }), part(circle(24, 24, 9), '#ffc83a'), part('M43 12L53 21L43 33L33 21Z', '#4db4f5'), part(box(5, 29, 54, 29, 4), '#b4622a', { edge: 4 }), part(box(3, 26, 58, 8, 3), '#ffc83a', { edge: 2 }), part(box(25, 27, 14, 16, 4), '#ffe07a', { edge: 2.5 }), mark(`${circle(32, 34, 2.6)}M31 35h2l1 5h-4Z`, INK)],
  'tabs/expeditions': [part('M5 13L23 7L41 13L59 7V51L41 57L23 51L5 57Z', '#f6e2b4', { edge: 3 }), mark('M23 8.500L41 14.500V55.500L23 49.500Z', '#e0c48c'), mark('M11 42l5-3l1.500 3l-5 3ZM21 35l5-2l1.200 3l-5 2ZM31 35l5 1l-.6 3l-5-1ZM40 33l4-4l2.400 2.400l-4 4Z', '#a65c33'), mark('M43 17L46 14L50 18L54 14L57 17L53 21L57 25L54 28L50 24L46 28L43 25L47 21Z', '#e2454a')],
  'tabs/shop': [part(box(9, 26, 46, 32, 3), '#ffe3b0', { edge: 4 }), part(box(14, 34, 15, 14, 2), '#4db4f5', { edge: -2 }), part(box(35, 34, 14, 24, 2), '#a65c33', { edge: 2 }), part('M10 7H54L61 23C61 30 52 31 50 26C48 31 39 31 38 26C36 31 28 31 26 26C25 31 16 31 14 26C12 31 3 30 3 23Z', '#ff4f55', { edge: 3 }), mark('M20 8.500H29L26.500 25C24 29.500 17 29 15.500 25ZM38 8.500H46L49 25C47 29 40.500 29 39.200 25Z', '#fff7ea')],
  'tabs/party': [...sword('rotate(-45 32 32) translate(2 3) scale(.94)'), ...sword('rotate(45 32 32) translate(2 3) scale(.94)'), part(SHIELD, '#ffc83a', { turn: 'translate(6.500 9) scale(.8)', edge: 4 }), part('M32 15C38 19 43 20 48 20C48 36 44 46 32 53C20 46 16 36 16 20C21 20 26 19 32 15Z', '#ee4b4f', { turn: 'translate(6.500 9) scale(.8)', edge: 0.01 }), part(star(5, 32, 36, 9.5, 4.4), '#fff1c4', { line: 0, edge: 1 })],
  'tabs/camp': [part('M32 13V3L46 7L33 11.500Z', '#ff4f55', { edge: 1 }), part('M32 10L61 57H3Z', '#ff9330', { edge: 0.01 }), mark('M32 11.500L59 55.700H44Z', '#e06a1c'), part('M32 25L44 57H20Z', '#4a2433', { edge: -2 }), mark('M20 56.500L31 27L25.500 56.500ZM44 56.500L33 27L38.500 56.500Z', '#ffc27a')],
  'tabs/essence': [drop('Fire', 15, 1, 0.53), drop('Water', 0.5, 26, 0.54), drop('Nature', 30.500, 27.500, 0.52)],
  'tabs/sketchbook': [part(box(9, 8, 40, 50, 5), '#3f7fd8', { edge: 4 }), part(box(17, 12, 30, 41, 2), '#fff7ea', { edge: 0.01 }), mark(circle(29, 27, 6), '#ffc21f'), mark('M19 48L28 35L34 42L38 37L45 48Z', '#4cc23c'), ...[16, 26, 36, 46].map((y) => part(box(5, y, 11, 5, 2.5), '#dfe8f5', { line: 2, edge: 1 })), part('M58 10L62 14L46 44L40 48L41 40Z', '#ffb92e', { edge: 1.5 }), mark('M41 41L45.500 43.800L40.500 47.300Z', INK)],
  'treasure/bramble': [part(SHIELD, '#b9743a', { edge: 4 }), mark('M31 14h2.400v41h-2.400ZM20 19h2.400v30h-2.400ZM42 19h2.400v30h-2.400Z', '#8d5226'), part('M5 21C15 13 24 21 30 29C37 38 46 47 60 40L61 46C46 55 34 47 26 36C20 28 14 23 7 27Z', '#4cc23c', { edge: 2 }), part('M33 25C33 15 41 11 50 12C49 22 43 27 33 25Z', '#7ede5a', { edge: 2 }), part('M30 44C21 42 15 46 14 54C22 57 29 53 30 44Z', '#7ede5a', { edge: 2 }), part(circle(20, 22, 5), '#ff5f8f', { line: 2, edge: 1.5 }), part(circle(47, 46, 5), '#ff5f8f', { line: 2, edge: 1.5 })],
  'treasure/amber': [part(HEART, '#ff9a1f', { edge: 5 }), mark('M32 17L45 28L32 53L19 28Z', '#ffc654'), mark('M32 17L45 28H19Z', '#ffe6a0'), mark('M45 28L32 53L32 28Z', '#f08a10')],
  'treasure/whetstone': [part('M4 44L18 33H60L48 45V57H4Z', '#8b9bb5', { edge: 0.01 }), mark('M5.500 44.500H48V56H5.500Z', '#66758f'), mark('M18.500 34.500H57L47.500 43.500H8Z', '#b7c6de'), ...sword('translate(9 2) rotate(58 32 32) translate(7 5) scale(.74)')],
  'treasure/acorn': [part('M12 27H52C52 44 43 54 32 60C21 54 12 44 12 27Z', '#d98a3a', { edge: 5 }), part('M6 27C6 15 18 10 32 10C46 10 58 15 58 27C58 32 54 33 50 33H14C10 33 6 32 6 27Z', '#8d5226', { edge: 3 }), part('M30 11C29 7 31 4 36 2L39 6C36 7 35 9 35 11Z', '#6b3d1e', { edge: 1 })],
  'treasure/heart': [part(HEART, '#e8354a', { edge: 5 }), mark('M14 17C16 12 22 11 24 14C20 15 17 18 16 24C13 23 13 20 14 17Z', '#ffc2c8'), part('M6 28L58 28L55 38H9Z', '#ffc83a', { line: 2.4, edge: 2 }), part(box(25, 24, 14, 18, 4), '#ffe07a', { line: 2.4, edge: 2 }), mark(star(4, 32, 33, 5.5, 2.4), '#e8354a')],
  'mat/bramble': [part('M6 54C18 44 28 32 40 20L52 6L58 12L46 26C36 38 26 50 12 60Z', '#a0633a', { edge: 3 }), part('M22 38L14 26L30 30Z', '#e8c79a', { line: 2 }), part('M34 36L46 42L40 27Z', '#e8c79a', { line: 2 })],
  'mat/amber': [part('M32 4L54 20L48 52L32 60L14 50L9 20Z', '#ff9a1f', { edge: 5 }), mark('M32 9L46 20L32 30L17 20Z', '#ffd98a')],
  'mat/iron': [part('M12 20H52L61 48H3Z', '#8fa3bf', { edge: 5 }), mark('M16 24H48L50.500 32H13.500Z', '#cfdcee')],
};

for (const [folder, name, parts, margin] of [...Object.entries(ICONS).map(([n, p]) => [out, n, p, 0]), ...Object.entries(ITEMS).map(([n, p]) => [itemsOut, n, p, ROOM[n] ?? MARGIN])]) {
  const file = resolve(folder, `${name}.svg`);
  mkdirSync(resolve(file, '..'), { recursive: true });
  writeFileSync(file, render(parts, 6.5, margin));
}
console.log(Object.keys(ICONS).length, 'icons,', Object.keys(ITEMS).length, 'items');
