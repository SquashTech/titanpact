// The parts every vector drawing is built from: a 64-unit grid, one ink outline, one light from the upper left.

export const INK = '#1d2838';

export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;

export const circle = (x, y, r, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
export const box = (x, y, w, h, r = 3) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
export const star = (n, x, y, R, r, turn = 0) => `${Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + turn + (i * Math.PI) / n; const q = i % 2 ? r : R; return `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('')}Z`;
export const cog = (n, x, y, R, r) => `${Array.from({ length: n }, (_, i) => [-0.34, -0.2, 0.2, 0.34].map((o, k) => { const a = ((i + o * 1.25) * 2 * Math.PI) / n; const q = k === 0 || k === 3 ? r : R; return `${i || k ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('')).join('')}Z`;

let ids = 0;
/** A solid part: `turn` places it, `line` is the ink between parts, `edge` how deep its shade runs. */
export const part = (d, colour, { turn = '', line = 2.6, edge = 3, hole = false } = {}) => ({ d, colour, turn, line, edge, hole });
export const mark = (d, colour, turn = '') => ({ d, colour, turn, plain: true });
/** A cord, vine or stick: a line with a body. */
export const tube = (d, colour, width, turn = '') => ({ d, colour, width, turn, tube: true });

/** A line with no body: string, a crack, a spiral drawn on a face. */
export const stroke = (d, colour, width, turn = '') => ({ d, colour, width, turn, thread: true });

export function render(parts, rim = 6.5, margin = 0) {
  let defs = '';
  let body = '';
  for (const p of parts) if (p.tube) body += `<path d="${p.d}" transform="${p.turn}" fill="none" stroke="${INK}" stroke-width="${p.width + rim}"/>`;
    else if (!p.plain && !p.thread) body += `<path d="${p.d}" transform="${p.turn}" fill="${INK}" stroke="${INK}" stroke-width="${rim}"/>`;
  for (const { d, colour, turn, plain, line, edge, width, tube: cord, thread } of parts) {
    if (thread) {
      body += `<path d="${d}" transform="${turn}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
      continue;
    }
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

export const SHAPE = {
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
export const COLOUR = { Fire: '#ff5a2e', Nature: '#4cc23c', Water: '#2ea0f5', Arcane: '#c04ff0', Spirit: '#2ec9b4', Steel: '#8fa3bf', Light: '#ffc21f', Shadow: '#6a4bd0', Basic: '#c99a62' };
export const INNER = {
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
export const drop = (k, x, y, s) => part(SHAPE[k], COLOUR[k], { turn: `translate(${x} ${y}) scale(${s})`, line: 2.6 / s, edge: 4 });

export const sword = (turn, blade = '#dfe8f5', hilt = '#ffb92e') => [part('M29 5L32 1L35 5V40H29Z', blade, { turn, edge: 0.01 }), mark('M32 4L34 6.500V39H32Z', '#9fb1cc', turn), part(box(21, 38, 22, 6, 3), hilt, { turn, edge: 2 }), part(box(29, 43, 6, 12, 2.5), '#8a4a2a', { turn, edge: 2 })];
export const SHIELD = 'M32 8C39 13 46 15 54 15C55 36 48 51 32 60C16 51 9 36 10 15C18 15 25 13 32 8Z';
export const heart = (x, y, s) => `translate(${x} ${y}) scale(${s})`;
export const HEART = 'M32 58C14 45 5 34 5 21C5 12 12 6 19 6C25 6 30 9 32 15C34 9 39 6 45 6C52 6 59 12 59 21C59 34 50 45 32 58Z';

export const UP = 'rotate(45 32 32)';
export const leaf = (turn, colour = '#5fd048') => part('M0 0C1 -10 9 -15 20 -14C20 -4 12 3 0 0Z', colour, { turn, line: 2.2, edge: 2 });
export const PLATE = 'M12 7L23 4C27 11 37 11 41 4L52 7L61 18L54 28L49 44L54 58C40 64 24 64 10 58L15 44L10 28L3 18Z';
/** An element's symbol centred on a point. */
export const sym = (k, x, y, s) => [part(SHAPE[k], COLOUR[k], { turn: `translate(${x - 32 * s} ${y - 32 * s}) scale(${s})`, line: 2.6 / s, edge: 4 })];
