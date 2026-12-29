// The drawing and walking shared by the test Camp and Quill's scenes. The scene is 200 by 400.
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const INK = '#233041';
const canvas = $('#scene');
canvas.width = 800;
canvas.height = 1600;
const g = canvas.getContext('2d');
g.scale(4, 4);
g.imageSmoothingEnabled = false;
let now = 0;

const IMG = {};
const SPRITE = {};
async function load(cast) {
  await Promise.all(Object.entries(ART).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); IMG[k] = i; }));
  for (const who of cast) SPRITE[who] = views(IMG, who);
}

const person = (id, x, y, dir = 'south') => ({ id, x, y, dir, path: [], speed: 36, t: Math.random() * 9, rest: rnd(0.6, 5), hop: 0, emote: null, gone: false, ink: false, squash: 0 });
const feel = (h, what, s = 1.6) => (h.emote = { what, until: now + s });
const hop = (h) => (h.hop = 0.34);
const face = (h, x, y) => (h.dir = headed(x - h.x, y - h.y));
const walked = (h) => new Promise((r) => { const f = () => (h.path.length ? requestAnimationFrame(f) : r()); f(); });
/** Moves one walker along its corners; true on the step it arrives. */
function advance(h, dt) {
  h.t += dt;
  h.hop = Math.max(0, h.hop - dt);
  if (h.emote && h.emote.until < now) h.emote = null;
  h.moving = h.path.length > 0;
  if (!h.moving) return false;
  let left = h.speed * dt;
  while (left > 0 && h.path.length) {
    const [tx, ty] = h.path[0];
    const sideways = Math.abs(tx - h.x) > 0.01;
    const gap = sideways ? tx - h.x : ty - h.y;
    if (Math.abs(gap) > 0.01) h.dir = sideways ? (gap > 0 ? 'east' : 'west') : gap > 0 ? 'south' : 'north';
    const m = Math.min(left, Math.abs(gap));
    h[sideways ? 'x' : 'y'] += Math.sign(gap) * m;
    left -= m;
    if (Math.abs(tx - h.x) < 0.01 && Math.abs(ty - h.y) < 0.01) h.path.shift();
    else if (m === 0) break;
  }
  return !h.path.length;
}

const put = (img, x, y, flip) => {
  x = Math.round(x); y = Math.round(y);
  if (!flip) return g.drawImage(img, x, y);
  g.save(); g.translate(x + img.width, y); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore();
};
const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const shade = (x, y, w) => { for (const [i, k] of [[0, 2], [1, 0], [2, 0], [3, 2]]) box(Math.round(x) - w / 2 + k, Math.round(y) - 2 + i, w - k * 2, 1, 'rgba(35,48,65,.28)'); };
const grid = (rows, x, y, colours) => rows.forEach((r, j) => [...r].forEach((c, i) => c !== '.' && box(x + i, y + j, 1, 1, colours[c])));
const EMOTE = {
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  note: ['...##..', '...###.', '...#.#.', '...#...', '.###...', '.###...'],
  alarm: ['..###..', '..###..', '..###..', '...#...', '.......', '..###..'],
};
const EMOTE_COLOUR = { heart: '#ff4e58', note: INK, alarm: '#ff4e58' };
function drawEmote(h, top) {
  const x = Math.round(h.x) - 6;
  const y = Math.round(top) - 15;
  box(x, y, 13, 10, INK); box(x + 1, y - 1, 11, 12, INK); box(x + 1, y, 11, 10, '#fffdf6'); box(x + 5, y + 11, 3, 1, INK); box(x + 6, y + 10, 1, 1, '#fffdf6');
  grid(EMOTE[h.emote.what], x + 3, y + 2, { '#': EMOTE_COLOUR[h.emote.what] });
}
const lift = (h) => (h.hop ? Math.sin((h.hop / 0.34) * Math.PI) * 9 : 0);
function drawHero(h) {
  const v = SPRITE[h.id];
  const p = h.ink ? { img: v.ink.still, base: v.ink.foot.bottom, up: 0, tall: v.ink.foot.bottom - v.ink.foot.top } : pose(v, h);
  const up = p.up + lift(h);
  shade(h.x, h.y, h.id === 'crag' ? 28 : 20);
  put(h.frame ?? p.img, h.x - (h.frame ?? p.img).width / 2, h.y - p.base - up, p.flip);
  if (h.emote) drawEmote(h, h.y - p.tall - up);
}
function drawFire(x, y) {
  const glow = g.createRadialGradient(x, y, 2, x, y, 32);
  glow.addColorStop(0, `rgba(255,190,80,${0.5 + Math.sin(now * 7) * 0.08})`); glow.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = glow; g.fillRect(x - 35, y - 25, 70, 50);
  grid(LOGS, x - 7, y - 3, FIRE_COLOURS);
  grid(FLAME_FRAMES[Math.floor(now * 6.6) % 4], x - 6, y - 13, FIRE_COLOURS);
}
function run(each) {
  let last = performance.now();
  const frame = (t) => { const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; now += dt; each(dt); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}
