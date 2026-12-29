const HERO = {
  cinder: ['Cinder', 'Fire'], riptide: ['Riptide', 'Water'], sprig: ['Sprig', 'Nature'],
  crimson: ['Crimson', 'Fire'], kappa: ['Kappa', 'Water'], mordax: ['Mordax', 'Nature'],
  fang: ['Fang', 'Basic'], quill: ['Quill', 'Basic'],
};
const COLOUR = { Fire: '#e2453a', Water: '#2f86dd', Nature: '#3d9a3a', Basic: '#8a7a63' };
const STARTERS = ['cinder', 'riptide', 'sprig'];
const LOOKS_LEFT = new Set(['kappa', 'fang']);
const CAST = [...Object.keys(HERO)];

let here = [];
let props = [];
let motes = [];
let place = 'clearing';
let hero = 'cinder';
let mate = 'kappa';
let turn = 0;
const quick = location.search.includes('fast');

// ---- waiting, so that Skip can drop whatever was going on ----
class Skipped extends Error {}
const live = (mine) => { if (mine !== turn) throw new Skipped(); };
async function pause(ms) { const mine = turn; await wait(quick ? ms / 6 : ms); live(mine); }
async function there(...list) {
  const mine = turn;
  await Promise.all(list.map(walked));
  live(mine);
}
function pressed(el) {
  const mine = turn;
  return new Promise((ok, no) => el.addEventListener('click', (e) => { e.stopPropagation(); mine === turn ? ok(e) : no(new Skipped()); }, { once: true }));
}
const go = (h, speed, ...path) => Object.assign(h, { speed: quick ? speed * 5 : speed, path });
const add = (id, x, y, dir) => { const h = person(id, x, y, dir); here.push(h); return h; };

// ---- speech ----
let finish = null;
let next = null;
async function say(line, { who = 'quill', stay = false } = {}) {
  const mine = turn;
  $('#talk').classList.add('is-on');
  $('#more').classList.remove('is-on');
  $('#face').src = ART[`big-${who}`];
  $('#who').textContent = HERO[who][0];
  const p = $('#line');
  let all = false;
  finish = () => (all = true);
  for (let i = 1; i <= line.length && !all; i++) {
    p.innerHTML = `${line.slice(0, i)}<i>${line.slice(i)}</i>`;
    await wait(quick ? 1 : 26);
    live(mine);
  }
  p.textContent = line;
  finish = null;
  if (stay) return;
  $('#more').classList.add('is-on');
  await new Promise((r) => (next = r));
  live(mine);
}
const hush = () => $('#talk').classList.remove('is-on');
$('#app').addEventListener('click', () => {
  if (finish) return finish();
  const n = next;
  next = null;
  n?.();
});
async function button(word) {
  const b = $('#go');
  b.textContent = word;
  b.classList.add('is-on');
  try { await pressed(b); } finally { b.classList.remove('is-on'); }
}
const title = (words) => { $('#title').textContent = words ?? $('#title').textContent; $('#title').classList.toggle('is-on', !!words); };

// ---- picking ----
function card(id) {
  const [name, el] = HERO[id];
  const mine = turn;
  const over = $('#over');
  over.innerHTML = `<div class="card"><h2>${name}</h2><img src="${ART[`big-${id}`]}" alt="" style="background:${COLOUR[el]}"><button>Choose ${name}</button></div>`;
  over.classList.add('is-on');
  return new Promise((ok, no) => (over.onclick = (e) => {
    e.stopPropagation();
    if (e.target.closest('.card') && e.target.tagName !== 'BUTTON') return;
    over.classList.remove('is-on');
    mine === turn ? ok(e.target.tagName === 'BUTTON') : no(new Skipped());
  }));
}
async function choose(list) {
  const mine = turn;
  $('#taps').innerHTML = list.map((h, i) => `<button data-i="${i}" style="left:${h.x / 2}%;top:${h.y / 4}%"><span class="tag" style="background:${COLOUR[HERO[h.id][1]]}">${HERO[h.id][0]}</span></button>`).join('');
  try {
    for (;;) {
      const h = list[await new Promise((r) => (window.chose = r, $('#taps').onclick = (e) => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); r(+b.dataset.i); } }))];
      live(mine);
      hop(h);
      if (await card(h.id)) return h;
    }
  } finally { $('#taps').innerHTML = ''; }
}

// ---- into a fight and back: the small figures give way to the big ones ----
const GROUND = [[[72, 162], [54, 138]], [[108, 104], [138, 124]]];
async function fight(ours, foes) {
  hush();
  await wipe(true);
  $('#ground').innerHTML = [ours, foes].flatMap((side, s) => side.map((id, i) => `<img src="${id === 'fang' ? inked(IMG['big-fang']).toDataURL() : ART[`big-${id}`]}" alt="" class="${s === 0 && LOOKS_LEFT.has(id) || s === 1 && !LOOKS_LEFT.has(id) && id !== 'seedsower' && id !== 'brambleback' ? 'is-turned' : ''}" style="left:${GROUND[s][i][0] / 1.96}%;top:${GROUND[s][i][1] / 2.28}%">`)).join('');
  $('#battle').classList.add('is-on');
  await wipe(false);
  await pressed($('#won'));
  await wipe(true);
  $('#battle').classList.remove('is-on');
}
async function wipe(shut) { $('#wipe').classList.toggle('is-shut', shut); await pause(380); }
async function fade(on, colour = '#fff') { $('#fade').style.background = colour; $('#fade').style.opacity = on ? 1 : 0; await pause(520); }

// ---- the scenes ----
const mateFor = () => ['crimson', 'kappa', 'mordax'].filter((id) => HERO[id][1] !== HERO[hero][1]);

async function arrival() {
  place = 'clearing';
  const quill = add('quill', 102, -30);
  await fade(false);
  $('#chapter').innerHTML = [...'Chapter One'].map((c, i) => `<span style="animation-delay:${i * 0.09}s">${c}</span>`).join('');
  await pause(1500);
  go(quill, 62, [102, 178]);
  await there(quill);
  quill.dir = 'south';
  await say('Ah, the Inkmaster has trapped you in here as well. This is his storybook, and the only way out is its last page.');
  hop(quill);
  await say("You're a Reader, though! The Heroes in here will fight for you. Let me call some over.");
  hush();
  $('#chapter').innerHTML = '';
  go(quill, 80, [102, 194], [60, 194], [60, 262]);
  await there(quill);
  quill.dir = 'east';
  // One sweep of the quill, and ink lands where each of the three will stand.
  const spots = [[96, 284], [130, 240], [164, 284]];
  const drops = spots.map(([x, y]) => ({ x: 72, y: 236, from: [74, 236], to: [x, y - 6], k: -1 }));
  for (let i = 0; i < 9; i++) { quill.frame = IMG[`quill-cast-${i}`]; if (i === 5) { motes = drops; drops.forEach((d) => (d.k = 0)); } await pause(85); }
  await pause(330);
  const three = [];
  for (const [i, [x, y]] of spots.entries()) { drops[i].k = 2; const h = add(STARTERS[i], x, y); h.born = now; hop(h); three.push(h); await pause(200); }
  motes = [];
  quill.frame = null;
  title('Choose your first hero');
  await say("Choose which one you'd like to take with you.", { stay: true });
  const mine = await choose(three);
  title();
  hero = mine.id;
  hop(mine); feel(mine, 'heart');
  for (const h of three) if (h !== mine) h.going = now;
  await pause(400);
  here = here.filter((h) => h === mine || h === quill);
  face(quill, mine.x, mine.y);
  await say(`${HERO[hero][0]} it is! Stay close.`);
  hush();
  go(quill, 92, [60, 194], [102, 194], [102, -30]);
  await pause(350);
  go(mine, 92, [mine.x, 246], [130, 246], [130, 194], [102, 194], [102, -30]);
  await there(quill, mine);
}

/** Quill and whoever is along, up from the foot of the road. */
async function walkOn(ids, to) {
  const line = ids.map((id, i) => add(id, (ids.length > 2 ? [74, 102, 130] : [86, 114])[i], 420 + i * 16, 'north'));
  await fade(false, '#9fdcf0');
  line.forEach((h, i) => go(h, 84, [h.x, to + [0, 4, 0][i]]));
  await there(...line);
  return line;
}
async function ambush(ids, at) {
  const foes = ids.map((id, i) => ({ id, x: at[i][0], y: at[i][1], foe: true, drop: now, hop: 0 }));
  props.push(...foes);
  await pause(360);
  return foes;
}

async function doodles() {
  place = 'road';
  const [quill, mine] = await walkOn(['quill', hero], 262);
  await pause(250);
  await ambush(['seedsower', 'brambleback'], [[84, 172], [124, 182]]);
  for (const h of [quill, mine]) { hop(h); feel(h, 'alarm', 1.1); }
  await pause(900);
  await say('Doodles, already! They belong to the Inkmaster: lost drawings he never finished, and every one of them does as he says.', { stay: true });
  await button('Fight');
  await fight([hero], ['seedsower', 'brambleback']);
}

async function twoMore() {
  place = 'road';
  const quill = add('quill', 86, 262, 'north');
  const mine = add(hero, 114, 268, 'north');
  $('#fade').style.opacity = 0;
  await wipe(false);
  await pause(300);
  const [a, b] = mateFor().map((id, i) => add(id, i ? 216 : -16, 184, i ? 'west' : 'east'));
  feel(quill, 'alarm', 1);
  go(a, 58, [70, 184]);
  go(b, 58, [132, 184]);
  await there(a, b);
  a.dir = b.dir = 'south';
  title('Choose who comes with you');
  await say('Look who was hiding in there! They both want to come. Take whichever you like: two elements have an answer for more foes.', { stay: true });
  const pick = await choose([a, b]);
  const other = pick === a ? b : a;
  mate = pick.id;
  title();
  hop(pick); feel(pick, 'heart');
  go(other, 58, [other === a ? -20 : 220, 184]);
  go(pick, 70, [pick.x, 216], [142, 216], [142, 264]);
  await there(pick);
  pick.dir = 'south';
  title(`${HERO[mate][0]} joins you!`);
  hush();
  await pause(1500);
  title();
  pick.dir = 'north';
  await ambush(['brambleback', 'seedsower'], [[82, 160], [122, 170]]);
  for (const h of [quill, mine, pick]) { hop(h); feel(h, 'alarm', 1); }
  await pause(800);
  await say(`More Doodles! Good timing. Let's see what you can do, ${HERO[mate][0]}.`, { stay: true });
  await button('Fight');
  await fight([hero, mate], ['brambleback', 'seedsower']);
}

async function rescue() {
  place = 'road';
  const fang = add('fang', 102, 168);
  const [quill, mine, pal] = await walkOn(['quill', hero, mate], 268);
  feel(quill, 'alarm', 1);
  await say("Wait, I know that one. That's Fang, a hero like the others!");
  // The ink takes hold in front of them.
  for (let i = 0; i < 6; i++) { fang.ink = i % 2 === 0; await pause(90); }
  fang.ink = true;
  for (const h of [quill, mine, pal]) hop(h);
  await say("Oh no. The Inkmaster's ink has hold of Fang, and it makes a hero far tougher than any Doodle.");
  await say("Win, and the ink lets go. Fang will follow you from there, but won't be fit to fight.");
  await say('Then beat the Guardian, and Fang is free for good. Fall before that, and the ink takes Fang back.', { stay: true });
  await button('Fight');
  await fight([hero, mate], ['fang']);
  fang.ink = false;
  await wipe(false);
  await pause(300);
  hop(fang); feel(fang, 'heart', 2);
  go(fang, 80, [102, 226]);
  await there(fang);
  title('Fang follows you!');
  await pause(1500);
  title();
  fang.dir = 'north';
  await Promise.all(here.map(async (h, i) => { await pause(i * 90); go(h, 92, [h.x, -30]); await walked(h); }));
}

async function home() {
  place = 'clearing';
  const line = [hero, mate, 'fang'].map((id, i) => add(id, 102, -20 - i * 26));
  const quill = add('quill', 102, -190);
  await fade(false, '#9fdcf0');
  const to = [[62, 236], [76, 284], [134, 262]];
  line.forEach((h, i) => go(h, 84, [102, 194], [to[i][0], 194], to[i]));
  await there(...line);
  line.forEach((h) => face(h, 101, 220));
  feel(line[2], 'heart');
  go(quill, 74, [102, 194], [140, 194], [140, 214]);
  await there(quill);
  quill.dir = 'south';
  const el = HERO[hero][1];
  $('#taps').innerHTML = `<button class="gift" style="left:${quill.x / 2}%;top:${(quill.y - 44) / 4}%"><img src="${ART[`ess-${el}`]}" alt="A gift from Quill"></button>`;
  await pressed($('#taps button'));
  $('#taps').innerHTML = '';
  hop(quill);
  await say(`I've been saving this ${el} essence for ${HERO[hero][0]}. Any other ${el} Hero you meet can use all of it too! Take it, and I'll show you what it does.`, { stay: true });
  await button('Again');
}

const SCENES = [arrival, doodles, twoMore, rescue, home];
let at = 0;
async function play(i) {
  turn++;
  at = i % SCENES.length;
  here = []; props = []; motes = [];
  finish = next = null;
  hush(); title();
  $('#chapter').innerHTML = $('#taps').innerHTML = '';
  for (const s of ['#go', '#over', '#battle', '#more']) $(s).classList.remove('is-on');
  if (at === 0) $('#wipe').classList.remove('is-shut');
  $('#fade').style.transition = 'none';
  $('#fade').style.background = at ? '#9fdcf0' : '#fff';
  $('#fade').style.opacity = 1;
  if (at !== 2) $('#wipe').classList.remove('is-shut');
  $('#fade').offsetWidth;
  $('#fade').style.transition = '';
  try {
    await SCENES[at]();
    if (SCENES[at] !== doodles) await fade(true, SCENES[at] === home ? '#fff' : '#9fdcf0');
    play(at + 1);
  } catch (e) { if (!(e instanceof Skipped)) throw e; }
}
$('#skip').addEventListener('click', (e) => { e.stopPropagation(); play(at + 1); });

// ---- drawing ----
const DROP = 0.32;
function drawFoe(f) {
  const k = Math.min(1, (now - f.drop) / DROP);
  const img = IMG[`big-${f.id}`];
  shade(f.x, f.y, 30);
  put(img, f.x - img.width / 2, f.y - feetOf(img) - (1 - k * k) * 70);
}
const FEET = new Map();
const feetOf = (img) => FEET.get(img) ?? (FEET.set(img, feet(img).bottom), FEET.get(img));
function blot(x, y, k) {
  if (k >= 1) return;
  g.globalAlpha = 1 - k;
  g.fillStyle = '#4b2f86';
  g.beginPath(); g.arc(x, y - 16, 8 + k * 20, 0, 7); g.fill();
  g.globalAlpha = 1;
}
function draw() {
  put(IMG[place], 0, 0);
  const list = [...here.map((h) => [h.y, () => {
    const out = h.going ? Math.min(1, (now - h.going) / 0.35) : 0;
    if (h.born) blot(h.x, h.y, (now - h.born) / 0.5);
    if (out) { blot(h.x, h.y, out); if (out > 0.4) return; }
    drawHero(h);
  }]), ...props.map((f) => [f.y, () => drawFoe(f)])];
  if (place === 'clearing') list.push([176, () => put(IMG.tent, 16, 118)], [220, () => drawFire(101, 220)]);
  list.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  for (const m of motes) if (m.k >= 0 && m.k <= 1) {
    const x = m.from[0] + (m.to[0] - m.from[0]) * m.k;
    const y = m.from[1] + (m.to[1] - m.from[1]) * m.k - Math.sin(m.k * Math.PI) * 26;
    box(x - 3, y - 2, 6, 4, '#1b1430'); box(x - 2, y - 3, 4, 6, '#1b1430'); box(x - 1, y - 2, 2, 2, '#8a6ce0');
  }
}
$('#wipe').innerHTML = '<i></i>'.repeat(8);
$('#ground').style.backgroundImage = `url(${ART.painting})`;
load(CAST).then(() => {
  run((dt) => { here.forEach((h) => advance(h, dt)); motes.forEach((m) => m.k >= 0 && (m.k += dt / 0.5)); draw(); });
  play(0);
});
window.opening = { play, at: () => at, say: () => $('#line').textContent, here: () => here, choose: (i) => window.chose(i), next: () => (finish ? finish() : next?.()), talking: () => !!finish, waiting: () => !!next };
