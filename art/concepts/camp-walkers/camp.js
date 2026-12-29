const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const INK = '#233041';
const g = $('#scene').getContext('2d');
g.imageSmoothingEnabled = false;

const PARTY = ['cinder', 'riptide', 'sprig', 'pixie', 'crag', 'coil'];
const TODAY_AT = [[50, 262], [164, 266], [70, 314], [118, 314], [24, 306], [166, 308]];
const TREASURES = [
  { id: 'bramble', name: 'Bramble Shield', gain: '+5 Defense', cost: { bramble: 6 } },
  { id: 'amber', name: 'Amber Heart', gain: '+15 HP', cost: { amber: 8 } },
  { id: 'stone', name: 'Whetstone', gain: '+5 Attack', cost: { iron: 6 } },
];
const held = { bramble: 11, amber: 9, iron: 4 };
const shown = ['heart'];
const STANDS = [[176, 212], [181, 240], [170, 268], [152, 290]];
const FIRE = [101, 220];
const TENT = [48, 176];
const BENCH = [152, 172];
const HOME = [124, 172];
const AT_BENCH = [152, 190];

// ---- art ----
const IMG = {};
const SPRITE = {};
/** The feet: the lowest drawn row, so every view stands on the same ground. */
function feet(img) {
  const c = new OffscreenCanvas(img.width, img.height).getContext('2d');
  c.drawImage(img, 0, 0);
  const d = c.getImageData(0, 0, img.width, img.height).data;
  let top = img.height;
  let bottom = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const y = ((i - 3) / 4 / img.width) | 0; top = Math.min(top, y); bottom = y + 1; }
  return { top, bottom };
}
/** Cinder's shield turns grey half way through its walk from behind; put the wood back. */
function mendShield(img) {
  const k = new OffscreenCanvas(img.width, img.height);
  const c = k.getContext('2d');
  c.drawImage(img, 0, 0);
  const d = c.getImageData(0, 0, img.width, img.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const [r, gr, b, a] = d.data.subarray(i, i + 4);
    if (!a || (i / 4) % img.width > img.width * 0.42 || b < 60 || b < r) continue;
    const l = (r + gr + b) / 3;
    d.data.set(l > 140 ? [168, 100, 44] : l > 80 ? [136, 78, 36] : [96, 52, 26], i);
  }
  c.putImageData(d, 0, 0);
  return k;
}
async function load() {
  await Promise.all(Object.entries(ART).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); IMG[k] = i; }));
  for (const who of [...PARTY, 'tinker']) {
    SPRITE[who] = {};
    for (const dir of ['south', 'east', 'north']) {
      const still = IMG[`${who}-${dir}`];
      const walk = [];
      for (let i = 0; IMG[`${who}-${dir}-${i}`]; i++) walk.push(who === 'cinder' && dir === 'north' ? mendShield(IMG[`${who}-${dir}-${i}`]) : IMG[`${who}-${dir}-${i}`]);
      const f = walk.map(feet);
      SPRITE[who][dir] = { still, foot: feet(still), walk, base: Math.max(...f.map((x) => x.bottom)) };
    }
  }
}

// ---- the ground: a grid, so nobody walks through the tent ----
const CELL = 8;
const W = 25;
const H = 50;
const walls = [[TENT[0] - 34, 140, 68, 42], [BENCH[0] - 24, 148, 48, 26], [FIRE[0] - 15, FIRE[1] - 12, 30, 20], [HOME[0] - 8, HOME[1] - 6, 16, 10], ...STANDS.map(([x, y]) => [x - 9, y - 7, 18, 10])];
const open = (cx, cy) => {
  const x = cx * CELL + 4;
  const y = cy * CELL + 4;
  if (cx < 0 || cy < -4 || cx >= W) return false;
  const road = x > 88 && x < 116 && y < 150;
  const grass = ((x - 100) / 86) ** 2 + ((y - 222) / 82) ** 2 < 1;
  return (road || grass) && !walls.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h);
};
const cellOf = ([x, y]) => [Math.floor(x / CELL), Math.floor(y / CELL)];
const STEP = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const NAME = ['south', 'east', 'north', 'west'];
/** The corners of a walk, keeping straight for as long as it can. */
function route(from, to) {
  const goal = cellOf(to);
  const start = cellOf(from);
  if (!open(...goal)) return null;
  const id = ([x, y]) => (y + 4) * W + x;
  const dist = new Map([[id(goal), 0]]);
  const queue = [goal];
  for (let c; (c = queue.shift()); ) for (const [dx, dy] of STEP) {
    const n = [c[0] + dx, c[1] + dy];
    if (dist.has(id(n)) || !(open(...n) || id(n) === id(start))) continue;
    dist.set(id(n), dist.get(id(c)) + 1);
    queue.push(n);
  }
  if (!dist.has(id(start))) return null;
  const out = [];
  let c = start;
  let last = -1;
  while (id(c) !== id(goal)) {
    const good = [0, 1, 2, 3].filter((d) => dist.get(id([c[0] + STEP[d][0], c[1] + STEP[d][1]])) === dist.get(id(c)) - 1);
    const d = good.includes(last) ? last : good[0];
    if (d !== last) out.push(null);
    c = [c[0] + STEP[d][0], c[1] + STEP[d][1]];
    out[out.length - 1] = [c[0] * CELL + 4, c[1] * CELL + 4];
    last = d;
  }
  return out;
}

// ---- who is here ----
const all = [...PARTY, 'tinker'].map((id, i) => ({
  id, x: i < 6 ? [62, 138, 72, 126, 36, 160][i] : HOME[0], y: i < 6 ? [216, 216, 284, 286, 252, 256][i] : HOME[1],
  dir: 'south', path: [], t: Math.random() * 9, rest: rnd(0.6, 5), hop: 0, emote: null, gone: false,
}));
const party = all.slice(0, 6);
const tinker = all[6];
let mode = 'new';
let calm = true;
let making = null;

const face = (h, x, y) => { const dx = x - h.x; const dy = y - h.y; h.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north'; };
const feel = (h, what, s = 1.6) => (h.emote = { what, until: now + s });
const hop = (h) => (h.hop = 0.34);
let now = 0;

function go(h, to, speed = 36) {
  const path = route([h.x, h.y], to);
  if (!path) return false;
  Object.assign(h, { path, speed, goal: to });
  return true;
}
const walked = (h) => new Promise((r) => { const f = () => (h.path.length ? requestAnimationFrame(f) : r()); f(); });

const spot = (h) => (h.path.length ? h.goal : [h.x, h.y]);
const BY_FIRE = [[68, 220], [132, 220], [84, 252], [116, 252], [84, 196]];
function wander(h) {
  for (let n = 0; n < 12; n++) {
    const fire = Math.random() < 0.3 && party.filter((o) => o !== h && Math.hypot(spot(o)[0] - FIRE[0], spot(o)[1] - FIRE[1]) < 44).length < 3;
    const to = fire ? BY_FIRE[(Math.random() * BY_FIRE.length) | 0] : [rnd(24, 176), rnd(200, 300)];
    if (all.some((o) => o !== h && Math.hypot(spot(o)[0] - to[0], spot(o)[1] - to[1]) < (n < 9 ? 42 : 34))) continue;
    if (go(h, to)) return;
  }
}
function settle(h) {
  const near = party.find((o) => o !== h && !o.path.length && Math.hypot(o.x - h.x, o.y - h.y) < 48);
  if (Math.hypot(h.x - FIRE[0], h.y - FIRE[1]) < 44) face(h, ...FIRE);
  else if (near) { face(h, near.x, near.y); face(near, h.x, h.y); feel(Math.random() < 0.5 ? h : near, Math.random() < 0.5 ? 'heart' : 'note'); }
  else if (Math.random() < 0.6) h.dir = 'south';
  h.rest = rnd(2.5, 8);
}

function step(h, dt) {
  h.t += dt;
  h.hop = Math.max(0, h.hop - dt);
  if (h.emote && h.emote.until < now) h.emote = null;
  if (h.path.length) {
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
    if (!h.path.length && calm && h !== tinker) settle(h);
  } else if (calm && h !== tinker && (h.rest -= dt) < 0) { h.rest = rnd(2, 6); wander(h); }
}

// ---- drawing: 200 by 400, each pixel two across ----
const put = (img, x, y, flip) => {
  x = Math.round(x) * 2; y = Math.round(y) * 2;
  if (!flip) return g.drawImage(img, x, y, img.width * 2, img.height * 2);
  g.save(); g.translate(x + img.width * 2, y); g.scale(-1, 1); g.drawImage(img, 0, 0, img.width * 2, img.height * 2); g.restore();
};
const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * 2, y * 2, w * 2, h * 2); };
const shade = (x, y, w) => { for (const [i, k] of [[0, 2], [1, 0], [2, 0], [3, 2]]) box(Math.round(x) - w / 2 + k, Math.round(y) - 2 + i, w - k * 2, 1, 'rgba(35,48,65,.28)'); };
const grid = (rows, x, y, colours) => rows.forEach((r, j) => [...r].forEach((c, i) => c !== '.' && box(x + i, y + j, 1, 1, colours[c])));
const EMOTE = {
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  note: ['...##..', '...###.', '...#.#.', '...#...', '.###...', '.###...'],
};
const FLOATS = { pixie: 5 };
const ALWAYS = { pixie: 9, coil: 5 };

function drawHero(h) {
  const west = h.dir === 'west';
  const s = SPRITE[h.id][west ? 'east' : h.dir];
  const moving = h.path.length > 0;
  const rate = moving ? 11 : ALWAYS[h.id];
  const img = rate ? s.walk[Math.floor(h.t * rate) % s.walk.length] : s.still;
  const base = rate ? s.base : s.foot.bottom;
  const up = (FLOATS[h.id] ? FLOATS[h.id] + Math.sin(h.t * 2.4) * 1.5 : 0) + (h.hop ? Math.sin((h.hop / 0.34) * Math.PI) * 9 : 0);
  shade(h.x, h.y, h.id === 'crag' ? 28 : 20);
  put(img, h.x - img.width / 2, h.y - base - up, west);
  if (h.emote) {
    const y = Math.round(h.y - (s.foot.bottom - s.foot.top) - up - 15);
    const x = Math.round(h.x) - 6;
    box(x, y, 13, 10, INK); box(x + 1, y - 1, 11, 12, INK); box(x + 1, y, 11, 10, '#fffdf6'); box(x + 5, y + 11, 3, 1, INK); box(x + 6, y + 10, 1, 1, '#fffdf6');
    grid(EMOTE[h.emote.what], x + 3, y + 2, { '#': h.emote.what === 'heart' ? '#ff4e58' : INK });
  }
}
function drawFire(x, y) {
  const glow = g.createRadialGradient(x * 2, y * 2, 4, x * 2, y * 2, 64);
  glow.addColorStop(0, `rgba(255,190,80,${0.5 + Math.sin(now * 7) * 0.08})`); glow.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = glow; g.fillRect(x * 2 - 70, y * 2 - 50, 140, 100);
  grid(LOGS, x - 7, y - 3, FIRE_COLOURS);
  grid(FLAME_FRAMES[Math.floor(now * 6.6) % 4], x - 6, y - 13, FIRE_COLOURS);
}
function drawStand([x, y], id) {
  if (!id) return;
  shade(x, y, 20);
  box(x - 8, y - 9, 16, 9, INK); box(x - 7, y - 8, 14, 3, '#d9b98a'); box(x - 7, y - 5, 14, 4, '#a8794c');
  const i = IMG[id];
  g.drawImage(i, x * 2 - i.width / 2, y * 2 - 14 - i.height);
}
function draw() {
  if (mode === 'today') {
    put(IMG.today, 0, 0);
    drawFire(84, 256);
    [...party.map((h, i) => [h.id, ...TODAY_AT[i]]), ['tinker', 118, 266]].sort((a, b) => a[2] - b[2]).forEach(([id, x, y]) => put(IMG[`big-${id}`], x - 24, y - 42, x > 84));
    return;
  }
  put(IMG.clearing, 0, 0);
  const things = [[TENT[1], () => { put(IMG.tent, TENT[0] - 32, TENT[1] - 58); }], [BENCH[1], () => put(IMG.bench, BENCH[0] - 24, BENCH[1] - 37)], [FIRE[1], () => drawFire(...FIRE)],
    ...STANDS.map((s, i) => [s[1], () => drawStand(s, shown[i])]), ...all.filter((h) => !h.gone).map((h) => [h.y, () => drawHero(h)])];
  things.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  if (making) {
    const i = IMG[making.id];
    const k = making.k;
    g.drawImage(i, (making.from[0] + (making.to[0] - making.from[0]) * k) * 2 - i.width / 2, (making.from[1] + (making.to[1] - making.from[1]) * k - Math.sin(k * Math.PI) * 34) * 2 - i.height / 2);
  }
}

// ---- what the player can do ----
const canMake = () => TREASURES.some((t) => !shown.includes(t.id) && affords(t));
const affords = (t) => Object.entries(t.cost).every(([m, n]) => held[m] >= n);
function ask() {
  const b = $('#ask');
  b.classList.toggle('is-on', mode === 'new' && calm && canMake());
  b.style.left = `${HOME[0] / 2}%`;
  b.style.top = `${(HOME[1] - 44) / 4}%`;
}
const say = (line) => { const b = $('#banner'); b.textContent = line; b.classList.add('is-on'); clearTimeout(say.t); say.t = setTimeout(() => b.classList.remove('is-on'), 2600); };

function bench() {
  if (!calm) return;
  tinker.dir = 'south'; hop(tinker);
  const over = $('#over');
  over.innerHTML = `<div class="sheet"><h2>Treasures</h2>${TREASURES.map((t, i) => `<div class="row"><img src="${ART[t.id]}" alt=""><div><b>${t.name}</b><span>All heroes ${t.gain}</span>${shown.includes(t.id) ? '' : `<div class="cost">${Object.entries(t.cost).map(([m, n]) => `<i class="${held[m] < n ? 'is-short' : ''}"><svg class="mat" viewBox="0 0 32 32">${MATS[m].svg}</svg>${held[m]}/${n}</i>`).join('')}</div>`}</div>${shown.includes(t.id) ? '<em>Made</em>' : `<button data-make="${i}" ${affords(t) ? '' : 'disabled'}>Make</button>`}</div>`).join('')}</div>`;
  over.classList.add('is-on');
}
$('#over').addEventListener('click', (e) => {
  const t = TREASURES[e.target.dataset?.make];
  if (e.target.closest('.sheet') && !t) return;
  $('#over').classList.remove('is-on');
  if (t) make(t);
});

async function make(t) {
  calm = false; ask();
  for (const [m, n] of Object.entries(t.cost)) held[m] -= n;
  party.forEach((h) => (h.path = []));
  go(tinker, AT_BENCH, 60);
  await walked(tinker);
  tinker.dir = 'north';
  party.forEach((h) => face(h, ...BENCH));
  for (let i = 0; i < 3; i++) { hop(tinker); await wait(380); }
  const to = STANDS[shown.length];
  making = { id: t.id, from: [BENCH[0], BENCH[1] - 30], to: [to[0], to[1] - 16], k: 0 };
  const start = now;
  while ((making.k = Math.min(1, (now - start) / 0.7)) < 1) { await wait(16); }
  making = null;
  shown.push(t.id);
  say(`All heroes ${t.gain}`);
  party.forEach((h, i) => { face(h, ...to); setTimeout(() => { hop(h); feel(h, 'heart'); }, i * 60); });
  await wait(900);
  go(tinker, [HOME[0], HOME[1] + 12], 60);
  await walked(tinker);
  Object.assign(tinker, { x: HOME[0], y: HOME[1], dir: 'south' });
  calm = true; ask();
}

async function venture() {
  if (!calm || mode === 'today') return;
  calm = false; ask();
  party.forEach((h) => { h.path = []; hop(h); });
  await wait(360);
  const order = [...party].sort((a, b) => a.y - b.y);
  await Promise.all(order.map(async (h, i) => { await wait(i * 170); go(h, [100, -20], 92); await walked(h); h.gone = true; }));
  await wait(900);
  const spots = [[68, 212], [140, 212], [36, 250], [156, 252], [76, 286], [124, 286]];
  await Promise.all(order.map(async (h, i) => { await wait(i * 260); Object.assign(h, { x: 100, y: -20, gone: false }); go(h, spots[5 - i], 64); await walked(h); settle(h); }));
  calm = true; ask();
}

$('#stage').addEventListener('pointerdown', (e) => {
  if (e.target.closest('#ask')) return bench();
  if (mode === 'today' || !calm) return;
  const r = $('#scene').getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 200;
  const y = ((e.clientY - r.top) / r.height) * 400;
  const hit = all.filter((h) => Math.abs(h.x - x) < 17 && y < h.y + 5 && y > h.y - 40).sort((a, b) => b.y - a.y)[0];
  if (hit === tinker || (!hit && Math.abs(x - BENCH[0]) < 24 && y > 136 && y < 180)) return bench();
  if (hit) { hit.path = []; hit.dir = 'south'; hit.rest = 3; hop(hit); return feel(hit, 'heart'); }
  const near = [...party].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).find((h) => route([h.x, h.y], [x, y]));
  if (near) go(near, [x, y], 60);
});
$('#play').addEventListener('click', venture);
$('#switch').addEventListener('click', (e) => {
  if (!e.target.dataset.mode) return;
  mode = e.target.dataset.mode;
  document.querySelectorAll('#switch button').forEach((b) => b.classList.toggle('is-on', b === e.target));
  ask();
});
$('#tabs').innerHTML = ['shop', 'party', 'camp', 'essence', 'sketchbook'].map((k) => `<img src="${ART[`tab-${k}`]}" alt="">`).join('');

load().then(() => {
  $('#ask').innerHTML = `<img src="${ART.bramble}" alt="">`;
  ask();
  let last = performance.now();
  const frame = (t) => { const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; now += dt; all.forEach((h) => step(h, dt)); draw(); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
});
window.camp = { all, party, tinker, held, shown, route, open, calm: () => calm };
