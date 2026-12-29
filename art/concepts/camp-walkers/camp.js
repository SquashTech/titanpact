const PARTY = ['cinder', 'riptide', 'sprig', 'pixie', 'crag', 'coil'];
const TREASURES = [
  { id: 'bramble', name: 'Bramble Shield', gain: '+5 Defense', cost: { bramble: 6 } },
  { id: 'amber', name: 'Amber Heart', gain: '+15 HP', cost: { amber: 8 } },
  { id: 'stone', name: 'Whetstone', gain: '+5 Attack', cost: { iron: 6 } },
];
const held = { bramble: 11, amber: 9, iron: 4 };
const NAMES = ['Dragonheart', 'Moonfang', 'War Horn', 'Tide Shell', 'Sun Fang', 'Grave Bell', 'Rain Chime', 'Winter Crown', 'Heartwood', 'Phoenix Plume', 'Mana Prism', 'Stone Crest', 'Night Knife', 'Ember Knife', 'Boots', 'Magnet Core', 'Moon Locket', 'Seraph Halo', 'Thorn Whip', 'Roc Talon', 'Spirit Lantern', 'Mainspring', 'Bear Claws', 'Void Orb', 'Sling', 'Tome', 'Bone Crown', 'Ring'];
const GAINS = [['HP', 15], ['Attack', 5], ['Defense', 5], ['Intelligence', 5], ['Wisdom', 5], ['Speed', 5]];
const FOUND = NAMES.map((name, i) => ({ id: `t${i}`, name, gain: `+${GAINS[i % 6][1]} ${GAINS[i % 6][0]}` }));
/** Every Treasure owned, oldest first. */
let shown = [];
/** The stall holds the newest few, however many there are. */
const SHELF = [[-12, -36], [0, -36], [12, -36], [-12, -21], [0, -21], [12, -21]];
const STALL = [156, 246];
const FIRE = [101, 220];
const TENT = [48, 176];
const BENCH = [152, 172];
const HOME = [124, 172];
const AT_BENCH = [152, 190];

// ---- the ground: a grid, so nobody walks through the tent ----
const CELL = 8;
const W = 25;
const H = 50;
const walls = [[TENT[0] - 34, 140, 68, 42], [BENCH[0] - 24, 148, 48, 26], [FIRE[0] - 15, FIRE[1] - 12, 30, 20], [HOME[0] - 8, HOME[1] - 6, 16, 10], [STALL[0] - 30, STALL[1] - 46, 60, 74]];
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
const all = [...PARTY, 'tinker'].map((id, i) => person(id, i < 6 ? [62, 104, 66, 110, 34, 146][i] : HOME[0], i < 6 ? [208, 256, 288, 302, 250, 288][i] : HOME[1]));
const party = all.slice(0, 6);
const tinker = all[6];
let calm = true;
let making = null;

function go(h, to, speed = 36) {
  const path = route([h.x, h.y], to);
  if (!path) return false;
  Object.assign(h, { path, speed, goal: to });
  return true;
}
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
  if (advance(h, dt)) {
    if (calm && h !== tinker) settle(h);
  } else if (!h.moving && calm && h !== tinker && (h.rest -= dt) < 0) { h.rest = rnd(2, 6); wander(h); }
}

// ---- drawing ----
/** Item pictures are drawn finer than the scene, so they shrink smoothly. */
function drawItem(id, x, y, size) {
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(IMG[id], x - size / 2, y - size / 2, size, size);
  g.imageSmoothingEnabled = false;
}
function drawStall() {
  const [x, y] = STALL;
  shade(x, y, 48);
  put(IMG.cart, x - 32, y - 58);
  shown.slice(-SHELF.length).reverse().forEach((t, i) => drawItem(t.id, x + SHELF[i][0], y + SHELF[i][1], 13));
}
function draw() {
  put(IMG.clearing, 0, 0);
  const things = [[TENT[1], () => { put(IMG.tent, TENT[0] - 32, TENT[1] - 58); }], [BENCH[1], () => put(IMG.bench, BENCH[0] - 24, BENCH[1] - 37)], [FIRE[1], () => drawFire(...FIRE)],
    [STALL[1], drawStall], ...all.filter((h) => !h.gone).map((h) => [h.y, () => drawHero(h)])];
  things.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  if (making) {
    const k = making.k;
    drawItem(making.id, making.from[0] + (making.to[0] - making.from[0]) * k, making.from[1] + (making.to[1] - making.from[1]) * k - Math.sin(k * Math.PI) * 34, 24);
  }
}

// ---- what the player can do ----
const canMake = () => TREASURES.some((t) => !shown.includes(t) && affords(t));
const affords = (t) => Object.entries(t.cost).every(([m, n]) => held[m] >= n);
function ask() {
  const b = $('#ask');
  b.classList.toggle('is-on', calm && canMake());
  b.style.left = `${HOME[0] / 2}%`;
  b.style.top = `${(HOME[1] - 44) / 4}%`;
}
const say = (line) => { const b = $('#banner'); b.textContent = line; b.classList.add('is-on'); clearTimeout(say.t); say.t = setTimeout(() => b.classList.remove('is-on'), 2600); };

/** What a list of gains comes to, stat by stat. */
function sums(list) {
  const by = {};
  for (const t of list) { const [n, ...stat] = t.gain.split(' '); by[stat.join(' ')] = (by[stat.join(' ')] ?? 0) + +n; }
  return GAINS.filter(([s]) => by[s]).map(([s]) => `<b>+${by[s]} ${s}</b>`).join('');
}
/** One page for everything: what can be made first, then all that is owned. */
function bench() {
  if (!calm) return;
  tinker.dir = 'south'; hop(tinker);
  const left = TREASURES.filter((t) => !shown.includes(t)).sort((a, b) => affords(b) - affords(a));
  const rows = left.map((t) => `<div class="row"><img src="${ART[t.id]}" alt=""><div><b>${t.name}</b><span>All heroes ${t.gain}</span><div class="cost">${Object.entries(t.cost).map(([m, n]) => `<i class="${held[m] < n ? 'is-short' : ''}"><svg class="mat" viewBox="0 0 32 32">${MATS[m].svg}</svg>${held[m]}/${n}</i>`).join('')}</div></div><button data-make="${TREASURES.indexOf(t)}" ${affords(t) ? '' : 'disabled'}>Make</button></div>`).join('');
  const over = $('#over');
  over.innerHTML = `<div class="sheet"><h2>Treasures</h2><div class="sums"><span>All heroes</span>${sums(shown)}</div><div class="roll">${rows}<div class="own">${[...shown].reverse().map((t) => `<button data-own="${shown.indexOf(t)}"><img src="${ART[t.id]}" alt=""></button>`).join('')}</div></div><p id="told"></p></div>`;
  over.classList.add('is-on');
}
$('#over').addEventListener('click', (e) => {
  const t = TREASURES[e.target.dataset?.make];
  const own = e.target.closest('[data-own]');
  if (own) {
    const o = shown[own.dataset.own];
    document.querySelectorAll('.own .is-on').forEach((b) => b.classList.remove('is-on'));
    own.classList.add('is-on');
    $('#told').innerHTML = `<b>${o.name}</b> All heroes ${o.gain}`;
    return;
  }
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
  const to = [STALL[0] + SHELF[0][0], STALL[1] + SHELF[0][1]];
  making = { id: t.id, from: [BENCH[0], BENCH[1] - 30], to, k: 0 };
  const start = now;
  while ((making.k = Math.min(1, (now - start) / 0.7)) < 1) { await wait(16); }
  making = null;
  shown.push(t);
  say(`All heroes ${t.gain}`);
  party.forEach((h, i) => { face(h, ...STALL); setTimeout(() => { hop(h); feel(h, 'heart'); }, i * 60); });
  await wait(900);
  go(tinker, [HOME[0], HOME[1] + 12], 60);
  await walked(tinker);
  Object.assign(tinker, { x: HOME[0], y: HOME[1], dir: 'south' });
  calm = true; ask();
}

async function venture() {
  if (!calm) return;
  calm = false; ask();
  party.forEach((h) => { h.path = []; hop(h); });
  await wait(360);
  const order = [...party].sort((a, b) => a.y - b.y);
  await Promise.all(order.map(async (h, i) => { await wait(i * 170); go(h, [100, -20], 92); await walked(h); h.gone = true; }));
  await wait(900);
  const spots = [[68, 212], [140, 212], [36, 250], [112, 260], [76, 286], [124, 286]];
  await Promise.all(order.map(async (h, i) => { await wait(i * 260); Object.assign(h, { x: 100, y: -20, gone: false }); go(h, spots[5 - i], 64); await walked(h); settle(h); }));
  calm = true; ask();
}

$('#stage').addEventListener('pointerdown', (e) => {
  if (e.target.closest('#ask')) return bench();
  if (!calm) return;
  const r = $('#scene').getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 200;
  const y = ((e.clientY - r.top) / r.height) * 400;
  const hit = all.filter((h) => Math.abs(h.x - x) < 17 && y < h.y + 5 && y > h.y - 40).sort((a, b) => b.y - a.y)[0];
  if (hit === tinker || (!hit && Math.abs(x - STALL[0]) < 28 && y > STALL[1] - 60 && y < STALL[1] + 4) || (!hit && Math.abs(x - BENCH[0]) < 24 && y > 136 && y < 180)) return bench();
  if (hit) { hit.path = []; hit.dir = 'south'; hit.rest = 3; hop(hit); return feel(hit, 'heart'); }
  const near = [...party].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).find((h) => route([h.x, h.y], [x, y]));
  if (near) go(near, [x, y], 60);
});
$('#play').addEventListener('click', venture);
function own(n) {
  shown = n === 'few' ? FOUND.slice(0, 2) : [...FOUND];
  document.querySelectorAll('#switch button').forEach((b) => b.classList.toggle('is-on', b.dataset.own === n));
  Object.assign(held, { bramble: 11, amber: 9, iron: 4 });
  ask();
}
$('#switch').addEventListener('click', (e) => e.target.dataset.own && calm && own(e.target.dataset.own));
$('#tabs').innerHTML = ['shop', 'party', 'camp', 'essence', 'sketchbook'].map((k) => `<img src="${ART[`tab-${k}`]}" alt="">`).join('');

load([...PARTY, 'tinker']).then(() => {
  $('#ask').innerHTML = `<img src="${ART.bramble}" alt="">`;
  own('few');
  run((dt) => { all.forEach((h) => step(h, dt)); draw(); });
});
window.camp = { all, party, tinker, held, own, bench, shown: () => shown, route, open, calm: () => calm };
