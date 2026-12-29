// Draws the interface icons as vector files, sharp at any size: node scripts/art/ui-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const INK = '#1d2838';
const [out = 'art/campaign/icons'] = process.argv.slice(2);

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;

const circle = (x, y, r, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
const box = (x, y, w, h, r = 3) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const star = (n, x, y, R, r, turn = 0) => `${Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + turn + (i * Math.PI) / n; const q = i % 2 ? r : R; return `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('')}Z`;
const cog = (n, x, y, R, r) => `${Array.from({ length: n }, (_, i) => [-0.34, -0.2, 0.2, 0.34].map((o, k) => { const a = ((i + o * 1.25) * 2 * Math.PI) / n; const q = k === 0 || k === 3 ? r : R; return `${i || k ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('')).join('')}Z`;

let ids = 0;
/** A solid part: `turn` places it, `line` is the ink between parts, `edge` how deep its shade runs. */
const part = (d, colour, { turn = '', line = 2.6, edge = 3, hole = false } = {}) => ({ d, colour, turn, line, edge, hole });
const mark = (d, colour, turn = '') => ({ d, colour, turn, plain: true });

function render(parts, rim = 6.5) {
  let defs = '';
  let body = '';
  for (const p of parts) if (!p.plain) body += `<path d="${p.d}" transform="${p.turn}" fill="${INK}" stroke="${INK}" stroke-width="${rim}"/>`;
  for (const { d, colour, turn, plain, line, edge } of parts) {
    if (plain) {
      body += `<path d="${d}" transform="${turn}" fill="${colour}"/>`;
      continue;
    }
    const c = `c${(ids += 1)}`;
    const [lit, dark] = [mix(colour, '#fff6d8', 0.55), mix(colour, '#2a1450', 0.34)];
    defs += `<clipPath id="${c}"><path d="${d}"/></clipPath><clipPath id="${c}s"><path d="${d}" transform="translate(${-edge * 0.6} ${-edge})"/></clipPath>`;
    defs += `<linearGradient id="${c}g" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${mix(colour, '#ffffff', 0.26)}"/><stop offset="0.7" stop-color="${colour}"/></linearGradient>`;
    const face = `<g clip-path="url(#${c}s)"><path d="${d}" fill="${lit}"/><path d="${d}" transform="translate(1.7 2.1)" fill="url(#${c}g)"/></g>`;
    body += `<g transform="${turn}"><g clip-path="url(#${c})"><path d="${d}" fill="${dark}"/>${face}</g>${line ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${line}"/>` : ''}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${body}</svg>`;
}

const SHAPE = {
  Fire: 'M33 5C35 15 45 20 50 31C56 46 47 59 32 59C17 59 8 47 13 33C15 27 19 24 21 18C24 21 26 24 26 28C31 22 34 14 33 5Z',
  Nature: 'M56 7C59 34 47 55 25 55C13 55 7 46 9 35C12 17 32 9 56 7Z',
  Water: 'M32 4C40 17 52 27 52 41C52 52 43 60 32 60C21 60 12 52 12 41C12 27 24 17 32 4Z',
  Arcane: 'M32 3C35 22 42 29 61 32C42 35 35 42 32 61C29 42 22 35 3 32C22 29 29 22 32 3Z',
  Spirit: 'M32 6C46 6 53 16 53 29V56C49 60 46 53 42.500 53C39 53 36 60 32 60C28 60 25 53 21.500 53C18 53 15 60 11 56V29C11 16 18 6 32 6Z',
  Steel: cog(8, 32, 32, 28, 20),
  Light: star(10, 32, 32, 29, 20),
  Shadow: 'M41 5C27 5 8 16 8 35C8 50 20 60 34 60C46 60 55 53 58 43C42 49 27 40 28 25C28 16 33 9 41 5Z',
  Basic: `${circle(32, 43, 15, 13)}${circle(13, 28, 6.5, 8)}${circle(51, 28, 6.5, 8)}${circle(24, 14, 6.5, 8.5)}${circle(40, 14, 6.5, 8.5)}`,
};
const COLOUR = { Fire: '#ff5a2e', Nature: '#4cc23c', Water: '#2ea0f5', Arcane: '#c04ff0', Spirit: '#2ec9b4', Steel: '#8fa3bf', Light: '#ffc21f', Shadow: '#6a4bd0', Basic: '#c99a62' };
const INNER = {
  Fire: [mark('M33 32C35 38 42 41 42 48C42 54 38 57 32 57C26 57 22 53 22 48C22 43 26 41 27 37C31 38 33 36 33 32Z', '#ffd84a')],
  Nature: [mark('M7 60C14 44 26 31 44 19C30 34 21 45 14 60Z', mix('#4cc23c', '#0c3a2a', 0.55))],
  Water: [mark('M20 40C20 48 25 53 32 54C24 57 15 51 16 41C16 38 20 36 20 40Z', '#d4f1ff')],
  Arcane: [mark(circle(32, 32, 5.5), '#ffe9ff')],
  Spirit: [mark(circle(24, 28, 4, 5.5), INK), mark(circle(40, 28, 4, 5.5), INK)],
  Steel: [part(circle(32, 32, 8.5), '#3b4a63', { line: 2.6, edge: -2 })],
  Light: [part(circle(32, 32, 14.5), '#ffe25a', { line: 0, edge: 2.5 })],
  Shadow: [mark(star(5, 47, 22, 6.5, 2.8), '#ffe25a')],
  Basic: [],
};
const drop = (k, x, y, s) => part(SHAPE[k], COLOUR[k], { turn: `translate(${x} ${y}) scale(${s})`, line: 2.6 / s, edge: 4 });

const sword = (turn, blade = '#dfe8f5', hilt = '#ffb92e') => [part('M29 5L32 1L35 5V40H29Z', blade, { turn, edge: 0.01 }), mark('M32 4L34 6.500V39H32Z', '#9fb1cc', turn), part(box(21, 38, 22, 6, 3), hilt, { turn, edge: 2 }), part(box(29, 43, 6, 12, 2.5), '#8a4a2a', { turn, edge: 2 })];
const SHIELD = 'M32 8C39 13 46 15 54 15C55 36 48 51 32 60C16 51 9 36 10 15C18 15 25 13 32 8Z';
const heart = (x, y, s) => `translate(${x} ${y}) scale(${s})`;
const HEART = 'M32 58C14 45 5 34 5 21C5 12 12 6 19 6C25 6 30 9 32 15C34 9 39 6 45 6C52 6 59 12 59 21C59 34 50 45 32 58Z';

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

for (const [name, parts] of Object.entries(ICONS)) {
  const file = resolve(out, `${name}.svg`);
  mkdirSync(resolve(file, '..'), { recursive: true });
  writeFileSync(file, render(parts));
}
console.log(Object.keys(ICONS).length);
