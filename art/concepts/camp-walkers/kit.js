// The walking sprites, shared by the test Camp, Quill's scenes and the Forest.
/** Heroes whose better side is their left. */
const LEFTIES = new Set(['sylva']);
const FLOATS = { pixie: 5 };
const ALWAYS = { pixie: 9, coil: 5 };
const INKS = [[27, 20, 48], [58, 38, 104], [98, 70, 168], [158, 128, 226]];

function pixelsOf(img) {
  const k = document.createElement('canvas');
  k.width = img.width;
  k.height = img.height;
  const c = k.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0);
  return { k, c, d: c.getImageData(0, 0, img.width, img.height) };
}
/** The highest and lowest drawn rows, so every view stands on the same ground. */
function feet(img) {
  const { d } = pixelsOf(img);
  let top = img.height, bottom = 0;
  for (let i = 3; i < d.data.length; i += 4) if (d.data[i] > 40) { const y = ((i - 3) / 4 / img.width) | 0; top = Math.min(top, y); bottom = y + 1; }
  return { top, bottom };
}
function repaint(img, paint) {
  const { k, c, d } = pixelsOf(img);
  for (let i = 0; i < d.data.length; i += 4) {
    if (!d.data[i + 3]) continue;
    const to = paint(d.data[i], d.data[i + 1], d.data[i + 2], (i / 4) % img.width);
    if (to) d.data.set(to, i);
  }
  c.putImageData(d, 0, 0);
  return k;
}
/** A hero in the Inkmaster's hold: its own light and dark, in ink. */
const inked = (img) => repaint(img, (r, g, b) => INKS[Math.min(3, ((r * 0.3 + g * 0.6 + b * 0.1) / 60) | 0)]);
/** Cinder's shield turns grey half way through its walk from behind; put the wood back. */
const mendShield = (img) => repaint(img, (r, g, b, x) => {
  if (x > img.width * 0.42 || b < 60 || b < r) return null;
  const l = (r + g + b) / 3;
  return l > 140 ? [168, 100, 44] : l > 80 ? [136, 78, 36] : [96, 52, 26];
});

/** Every view of one hero, out of a bag of images named `who-direction` and `who-direction-frame`. */
export function views(img, who) {
  const out = {};
  for (const dir of ['south', 'side', 'north']) {
    const name = `${who}-${dir === 'side' ? (LEFTIES.has(who) ? 'west' : 'east') : dir}`;
    const walk = [];
    for (let i = 0; img[`${name}-${i}`]; i++) walk.push(who === 'cinder' && dir === 'north' ? mendShield(img[`${name}-${i}`]) : img[`${name}-${i}`]);
    const still = img[name];
    out[dir] = { still, foot: feet(still), walk, base: Math.max(...walk.map((w) => feet(w).bottom)) };
  }
  out.ink = { still: inked(out.south.still), foot: out.south.foot };
  return out;
}
/** The picture to draw now: `base` is the row its feet stand on, `up` how far off the ground it floats. */
export function pose(v, h) {
  const s = v[h.dir === 'east' || h.dir === 'west' ? 'side' : h.dir];
  const flip = LEFTIES.has(h.id) ? h.dir === 'east' : h.dir === 'west';
  const rate = h.moving ? h.rate ?? 11 : ALWAYS[h.id];
  const up = FLOATS[h.id] ? FLOATS[h.id] + Math.sin(h.t * 2.4) * 1.5 : 0;
  const tall = s.foot.bottom - s.foot.top;
  return rate ? { img: s.walk[Math.floor(h.t * rate) % s.walk.length], base: s.base, flip, up, tall } : { img: s.still, base: s.foot.bottom, flip, up, tall };
}
export const headed = (dx, dy, bias = 0) => (Math.abs(dx) + bias > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north');
