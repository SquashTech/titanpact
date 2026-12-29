// Draws the interface icons and the items as vector files, sharp at any size: node scripts/art/ui-icons.mjs [icons folder] [items folder]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const INK = '#1d2838';
const [out = 'art/campaign/icons', itemsOut = 'art/equipment'] = process.argv.slice(2);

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
/** A cord, vine or stick: a line with a body. */
const tube = (d, colour, width, turn = '') => ({ d, colour, width, turn, tube: true });

function render(parts, rim = 6.5, margin = 0) {
  let defs = '';
  let body = '';
  for (const p of parts) if (p.tube) body += `<path d="${p.d}" transform="${p.turn}" fill="none" stroke="${INK}" stroke-width="${p.width + rim}"/>`;
    else if (!p.plain) body += `<path d="${p.d}" transform="${p.turn}" fill="${INK}" stroke="${INK}" stroke-width="${rim}"/>`;
  for (const { d, colour, turn, plain, line, edge, width, tube: cord } of parts) {
    if (cord) {
      const stroke = (c, w, by = '') => `<path d="${d}" transform="${turn}${by}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
      body += stroke(INK, width + 2.6) + stroke(mix(colour, '#2a1450', 0.34), width) + stroke(colour, width * 0.68, ` translate(${-width * 0.1} ${-width * 0.14})`) + stroke(mix(colour, '#fff6d8', 0.55), width * 0.2, ` translate(${-width * 0.2} ${-width * 0.26})`);
      continue;
    }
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-margin} ${-margin} ${64 + margin * 2} ${64 + margin * 2}" width="64" height="64" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${body}</svg>`;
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

const UP = 'rotate(45 32 32)';
const leaf = (turn, colour = '#5fd048') => part('M0 0C1 -10 9 -15 20 -14C20 -4 12 3 0 0Z', colour, { turn, line: 2.2, edge: 2 });

/** Named by item id; each one is the thing its name says. */
const ITEMS = {
  heartLocket: [tube('M7 4C12 12 22 16 32 17C42 16 52 12 57 4', '#ffc83a', 3.4), part(circle(32, 17, 5), '#ffe07a', { edge: 1.5 }), part(HEART, '#ffc83a', { turn: 'translate(6.4 15) scale(.8 .77)', line: 3.2, edge: 5 }), part(HEART, '#ff4f86', { turn: 'translate(16.600 24) scale(.48)', line: 5, edge: 6 }), mark('M24 32C25 29.500 28 29 29 31C27 31.500 26 33 25.500 35C24 34.500 23.500 33.500 24 32Z', '#ffd6e2')],
  dawnBlade: [part('M24 36V5L32 -6L40 5V36Z', '#ffe25a', { turn: UP, edge: 0.01 }), mark('M32 -3.500L38.700 5.500V36H32Z', '#ffb224', UP), mark('M29 6L32 1V34H29Z', '#fffbe0', UP), part(box(28, 46, 8, 16, 3), '#fff1dc', { turn: UP, edge: 2.5 }), part(circle(32, 65, 5), '#ffc83a', { turn: UP, edge: 2 }), part(star(9, 32, 41, 15, 10), '#ff9330', { turn: UP, edge: 2.5 }), part(circle(32, 41, 6.5), '#ffe25a', { turn: UP, line: 2.2, edge: 2 })],
  pebbleSling: [part('M26 58V39L11 23L10 8H21L22 18L32 29L42 18L43 8H54L53 23L38 39V58C38 62 26 62 26 58Z', '#b9743a', { edge: 3.5 }), part(box(25, 44, 14, 9, 3), '#4cc23c', { edge: 2 }), tube('M15 11C19 26 27 29 32 29C37 29 45 26 49 11', '#ff6b4a', 4.5), part(circle(32, 19, 11, 10), '#a9b7cb', { edge: 4 }), mark(circle(28, 15, 3, 2), '#eef4fc'), part(box(8, 6, 15, 7, 3), '#ffe0b0', { edge: 1.5 }), part(box(41, 6, 15, 7, 3), '#ffe0b0', { edge: 1.5 })],
  bedrockBuckler: [part('M21 5H43L59 21V43L43 59H21L5 43V21Z', '#94a2b8', { edge: 5 }), mark('M31 7h2v12h-2ZM31 45h2v12h-2ZM7 31h12v2H7ZM45 31h12v2H45ZM13 14.500l1.500 -1.500l8 8l-1.500 1.500ZM49.500 13l1.500 1.500l-8 8l-1.500 -1.500ZM13 49.500l8 -8l1.500 1.500l-8 8ZM51 49.500l-1.500 1.500l-8 -8l1.500 -1.500Z', INK), part(circle(32, 32, 15), '#c3cede', { edge: 3.5 }), part('M32 21L42 28L38 41H26L22 28Z', '#4cc23c', { line: 2.4, edge: 3 }), mark('M32 23.500L38.500 28.200L32 31L25.500 28.200Z', '#c8f5a8'), part('M22 3C30 -1 42 1 45 5C47 11 41 9 39 12C36 15 33 9 30 11C26 14 18 9 22 3Z', '#5fd048', { edge: 2 })],
  thornwhip: [part('M22 33L7 31L22 22Z', '#fff1dc', { line: 2 }), part('M55 13L65 21L55 29Z', '#fff1dc', { line: 2 }), part('M35 12L41 -1L48 9Z', '#fff1dc', { line: 2 }), tube('M19 46C31 35 17 20 30 11C43 3 59 13 54 28C50 40 34 38 35 28C36 21 45 21 45 27', '#3fb53a', 6.5), leaf('translate(27 38) rotate(38)'), leaf('translate(26 14) rotate(-108) scale(.8)', '#8be05e'), part(box(26, 47, 12, 22, 4), '#a65c33', { turn: UP, edge: 2.5 }), part(box(24, 44, 16, 7, 3), '#ffc83a', { turn: UP, edge: 2 }), part(circle(32, 68, 5.5), '#ffc83a', { turn: UP, edge: 2 })],
  seedPouch: [tube('M32 26C32 18 33 14 32 10', '#4cc23c', 4), part('M31 14C22 16 13 12 10 3C21 -1 31 4 31 14Z', '#5fd048', { edge: 2.5 }), part('M33 12C34 3 43 -1 55 4C53 14 43 18 33 12Z', '#8be05e', { edge: 2.5 }), part('M15 22C21 20 24 25 28 21C31 25 36 25 38 21C42 25 45 20 50 22L44 35H20Z', '#e8a95a', { edge: 2 }), part('M20 34C7 40 3 53 11 59C18 63 46 63 53 59C61 53 57 40 44 34Z', '#d98a3a', { edge: 5 }), part(box(17, 29.5, 30, 7.5, 3.7), '#ff5f6e', { edge: 2 }), part('M32 40C39 45 39 52 32 57C25 52 25 45 32 40Z', '#ffe7ae', { line: 2.2, edge: 2.5 })],
  wolfFang: [tube('M20 15C6 9 12 1 32 2C52 1 58 9 44 15', '#a65c33', 4), part('M17 20H48C51 38 40 55 17 63C26 50 19 36 17 20Z', '#fff4dc', { edge: 5 }), mark('M24 27C25 37 28 44 26 52C33 44 32 35 30 27Z', '#ffffff'), part(box(13, 12, 39, 12, 4), '#ffc83a', { edge: 3 }), part(circle(32.5, 18, 4), '#e2454a', { line: 2, edge: 1.5 })],
  warDrum: [part('M8 24L13 53C22 62 42 62 51 53L56 24Z', '#e2454a', { edge: 5 }), tube('M11 30L20 54L28 32L37 57L45 32L51 50', '#ffe0b0', 2.6), part('M12 47C23 56 41 56 52 47L51 54.500C42 63 22 63 13 54.500Z', '#ffc83a', { edge: 2 }), part(circle(32, 23, 26, 11), '#ffc83a', { edge: 3 }), part(circle(32, 21.5, 20.5, 7.5), '#fff1d6', { line: 2.2, edge: -1.5 }), tube('M34 19L54 5', '#a65c33', 4.5), part(circle(32.5, 19.5, 5.5), '#fffaf0', { line: 2.4, edge: 2 })],
  emberKnife: [part('M24 39C17 27 29 21 23 7C32 9 36 1 33 -8C46 3 47 25 40 39Z', '#ff5a2e', { turn: UP, edge: 3 }), mark('M28.500 38C25 29 33 25 30.500 14C39 19 40 30 36 38Z', '#ffc21f', UP), mark('M31 38C30 33 33 30 33 25C36 29 36 34 34.500 38Z', '#fff3b0', UP), part(box(27.5, 44, 9, 18, 3), '#5b3346', { turn: UP, edge: 2 }), mark('M29 49h6v2h-6ZM29 54h6v2h-6Z', '#a35a5f', UP), part(circle(32, 65, 5.2), '#ffc83a', { turn: UP, edge: 2 }), part(box(18, 37, 28, 8, 4), '#ffc83a', { turn: UP, edge: 2.5 })],
  ironGauntlet: [part('M16 41H48L55 59C42 64 22 64 9 59Z', '#8fa3bf', { edge: 4 }), part('M11 53C24 58 40 58 53 53L55.500 60C42 65 22 65 8.500 60Z', '#ffc83a', { edge: 2 }), part(box(11, 18, 41, 27, 8), '#a9bad3', { edge: 4 }), ...[0, 1, 2, 3].map((i) => part(box(9.5 + i * 11, 5 + [3, 0, 0.5, 4][i], 12, 22, 5.5), '#c3d0e4', { edge: 3 })), ...[0, 1, 2, 3].map((i) => mark(circle(15.5 + i * 11, 21.5 + [2, 0, 0, 2.5][i], 2.2), '#ffc83a')), part('M9 31C17 27 32 28 38 32C42 36 38 42 32 41C24 39 17 42 11 41C6 39 6 33 9 31Z', '#dbe5f3', { edge: 3 })],
};

for (const [folder, name, parts, margin] of [...Object.entries(ICONS).map(([n, p]) => [out, n, p, 0]), ...Object.entries(ITEMS).map(([n, p]) => [itemsOut, n, p, 4.5])]) {
  const file = resolve(folder, `${name}.svg`);
  mkdirSync(resolve(file, '..'), { recursive: true });
  writeFileSync(file, render(parts, 6.5, margin));
}
console.log(Object.keys(ICONS).length, 'icons,', Object.keys(ITEMS).length, 'items');
