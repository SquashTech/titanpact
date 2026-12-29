// A throwaway: is the Forbidden Forest fun to wander? Tap to walk, fog as blank paper, fights faked as lost HP.
import './explore.css';
import { headed, pose as walkPose, views } from '../camp-walkers/kit.js';
import { W, H, TOP, SPOTS, EDGES, GATE_ART, drawLand, gateOf } from './land.js';

const files = import.meta.glob(['../../heroes/{cinder,cinderattack,cinderdamaged}.png', '../../heroes/starters/{riptide,sprig,fang,Crag,sylva}{,attack,damaged}.png', '../../heroes/unlocks/carillon{,attack,damaged}.png', '../../heroes/guardians/elderBough{,attack,damaged}.png', '../../heroes/doodles/{seedsower,burrfox,flashbug,brambleback,lampkin,edelweiss,mothlight,gloomspring,gnubble,tinker}{,attack,damaged}.png', '../../heroes/titanspawn/{sproutling,cubling,slabback,wildwood,monolith}{,attack,damaged}.png', '../../readers/dawn.png', '../../equipment/{briarSpear,dawnbell,heartLocket,bow,dragonheart,seedOfSpring,shield,emberheart,sword}.png', '../../campaign/icons/essence/{Fire,Water,Nature,Light}.png', '../../campaign/icons/{paint,fight,rest,essenceBox}.png'], { eager: true, query: '?inline', import: 'default' });
const WALKERS = ['cinder', 'riptide', 'sprig', 'fang', 'crag', 'carillon', 'sylva', 'tinker'];
const walkFiles = import.meta.glob('../camp-walkers/art/{cinder,riptide,sprig,fang,crag,carillon,sylva,tinker}-*.png', { eager: true, query: '?inline', import: 'default' });
const walkArt = Object.fromEntries(await Promise.all(Object.entries(walkFiles).map(async ([path, src]) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  return [path.split('/').pop().slice(0, -4), i];
})));
const VIEW = Object.fromEntries(WALKERS.map((id) => [id, views(walkArt, id)]));
/** A walking sprite's pixel, on the ground. */
const PX = 1.5;
/** Puts one picture of a walker on its canvas, feet on the ground. */
function dress(canvas, { img, base, flip, up = 0 }) {
  if (canvas.shown !== img || canvas.flip !== flip) {
    canvas.shown = img;
    canvas.flip = flip;
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.cssText = `width:${img.width * PX}px;height:${img.height * PX}px;left:${(-img.width * PX) / 2}px;top:${-base * PX}px`;
  }
  canvas.style.transform = `translateY(${-up * PX}px)${flip ? ' scaleX(-1)' : ''}`;
}
const stood = (id, ink) => {
  const v = VIEW[id], c = el('<canvas class="stood"></canvas>');
  dress(c, ink ? { img: v.ink.still, base: v.ink.foot.bottom } : { img: v.south.still, base: v.south.foot.bottom });
  return c;
};
const art = (path) => files[`../../${path}.png`] ?? '';
const HERO = {
  cinder: { name: 'Cinder', el: 'Fire', at: 'heroes/cinder', right: true },
  riptide: { name: 'Riptide', el: 'Water', at: 'heroes/starters/riptide' },
  sprig: { name: 'Sprig', el: 'Nature', at: 'heroes/starters/sprig' },
  fang: { name: 'Fang', el: 'Basic', at: 'heroes/starters/fang', right: true },
  crag: { name: 'Crag', el: 'Nature', at: 'heroes/starters/Crag' },
  carillon: { name: 'Carillon', el: 'Light', at: 'heroes/unlocks/carillon', right: true },
  seedsower: { name: 'Seedsower', el: 'Nature', at: 'heroes/doodles/seedsower', right: true },
  sproutling: { name: 'Sproutling', el: 'Nature', at: 'heroes/titanspawn/sproutling' },
  burrfox: { name: 'Burrfox', el: 'Nature', at: 'heroes/doodles/burrfox' },
  cubling: { name: 'Cubling', el: 'Basic', at: 'heroes/titanspawn/cubling' },
  flashbug: { name: 'Flashbug', el: 'Light', at: 'heroes/doodles/flashbug' },
  brambleback: { name: 'Brambleback', el: 'Nature', at: 'heroes/doodles/brambleback' },
  sylva: { name: 'Sylva', el: 'Nature', at: 'heroes/starters/sylva' },
  lampkin: { name: 'Lampkin', el: 'Light', at: 'heroes/doodles/lampkin' },
  edelweiss: { name: 'Edelweiss', el: 'Nature', at: 'heroes/doodles/edelweiss' },
  mothlight: { name: 'Mothlight', el: 'Light', at: 'heroes/doodles/mothlight' },
  gloomspring: { name: 'Gloomspring', el: 'Basic', at: 'heroes/doodles/gloomspring' },
  gnubble: { name: 'Gnubble', el: 'Basic', at: 'heroes/doodles/gnubble' },
  slabback: { name: 'Slabback', el: 'Nature', at: 'heroes/titanspawn/slabback' },
  wildwood: { name: 'Wildwood', el: 'Nature', at: 'heroes/titanspawn/wildwood' },
  monolith: { name: 'Monolith', el: 'Nature', at: 'heroes/titanspawn/monolith' },
  elderBough: { name: 'Elder Bough', el: 'Nature', at: 'heroes/guardians/elderBough' },
};
const ITEM = { briarSpear: 'Briar Spear', dawnbell: 'Dawnbell', heartLocket: 'Heart Locket', bow: 'Bow' };
// Two a place at most: one from its Doodles, and Gold Leaf from the hard fights anywhere.
const MATS = {
  bramble: { name: 'Bramblewood', from: 'Forbidden Forest', svg: '<path d="M5 26 C10 18 18 16 27 5" stroke="#2b2340" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M5 26 C10 18 18 16 27 5" stroke="#a0603a" stroke-width="5.5" stroke-linecap="round" fill="none"/><path d="M12 17 l-5 -5 M20 13 l7 4 M9 22 l5 5" stroke="#2b2340" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="9" r="3.6" fill="#ff5d7a" stroke="#2b2340" stroke-width="2"/>' },
  iron: { name: 'Forge Iron', from: 'Molten Foundry', svg: '<path d="M3 24 L8 11 H24 L29 24 Z" fill="#8f9ab0" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M10 14 H22" stroke="#e2e8f4" stroke-width="3" stroke-linecap="round"/>' },
  amber: { name: 'Amber', from: 'Ember Savanna', svg: '<path d="M16 3 L27 12 L23 27 H9 L5 12 Z" fill="#ffa62e" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M12 11 L16 7 L19 10" stroke="#fff0b8" stroke-width="3" stroke-linecap="round" fill="none"/>' },
  gold: { name: 'Gold Leaf', from: 'The hardest fights', svg: '<path d="M16 2 C30 10 28 24 16 30 C4 24 2 10 16 2 Z" fill="#ffd84a" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M16 9 V26 M16 16 L10 12 M16 21 L22 17" stroke="#b9862a" stroke-width="2.4" stroke-linecap="round"/>' },
};
const icon = (m) => `<svg class="mat" viewBox="0 0 32 32">${MATS[m].svg}</svg>`;
/** hp and power are what each step adds; `el` keeps it to one element. */
const TREASURES = {
  giantsHeart: { name: "Giant's Heart", art: 'dragonheart', who: 'All heroes', hp: 20, gain: '+20 HP' },
  firstAcorn: { name: 'The First Acorn', art: 'seedOfSpring', who: 'All Nature heroes', el: 'Nature', power: 0.2, gain: '+10 Attack and Intelligence' },
  brambleShield: { name: 'Bramble Shield', art: 'shield', who: 'All heroes', power: 0.06, gain: '+5 Defense', make: [{ bramble: 6 }, { bramble: 9, iron: 5 }, { bramble: 12, iron: 8, gold: 2 }] },
  amberHeart: { name: 'Amber Heart', art: 'emberheart', who: 'All heroes', hp: 15, gain: '+15 HP', make: [{ amber: 8 }, { amber: 10, bramble: 5 }, { amber: 14, bramble: 8, gold: 2 }] },
  whetstone: { name: 'Whetstone', art: 'sword', who: 'All heroes', power: 0.06, gain: '+5 Attack', make: [{ iron: 6 }, { iron: 10, amber: 5 }, { iron: 14, amber: 8, gold: 2 }] },
};
const COLOUR = { Fire: '#ff6a4a', Water: '#4aa8f0', Nature: '#52b84a', Light: '#f6c84a', Basic: '#c9b48a' };
const BEATS = { Fire: 'Nature', Nature: 'Water', Water: 'Fire' };
const PASSED = {
  brambles: { name: 'Brambles', shut: 'Too thick to push through. Fire would clear them.', go: 'Burn them!' },
  deep: { name: 'Deep water', shut: 'Something shines on the island. A Water hero could swim out.', go: 'Swim out!' },
  vine: { name: 'A withered vine', shut: 'It once reached the ledge. A Nature hero could wake it.', go: 'Wake it!' },
  dark: { name: 'The dark hollow', shut: 'Too dark to walk into. A Light hero could chase it off.', go: 'Light it up!' },
  log: { name: 'A leaning trunk', shut: "It's braced from the far side. Someone over there could push it down.", go: 'Push it over!' },
  rank2: { name: 'A sealed gate', shut: 'The Forest goes on past here, but not yet.', go: '' },
  torrent: { name: 'The torrent', shut: 'Something big glints by the falls. A Water hero might cross.', weak: 'The current would carry NAME off.', go: 'Freeze a way over!' },
  thorns: { name: 'Ironthorn', shut: 'Someone is trapped behind it. Fire might burn through.', weak: 'NAME only singes it.', go: 'Burn it down!' },
  root: { name: 'The great root', shut: 'It lies right across the short way north. A Nature hero might move it.', weak: "NAME can't make it stir.", go: 'Wake it!' },
  gloom: { name: 'The deep gloom', shut: 'Something in there is still growing. A Light hero might reach it.', weak: "NAME's light goes out.", go: 'Light it up!' },
};
const fast = new URLSearchParams(location.search).has('fast');
const wait = (ms) => new Promise((r) => setTimeout(r, fast ? ms / 40 : ms));
const $ = (sel) => document.querySelector(sel);
const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

// --- Sound: a few soft blips.
let audio = null;
function blip(notes, type = 'triangle', gap = 0.07, len = 0.12, gain = 0.09) {
  if (!audio) return;
  notes.forEach((f, i) => {
    const t = audio.currentTime + i * gap, o = audio.createOscillator(), g = audio.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + len);
  });
}
const sound = {
  tap: () => blip([520], 'triangle', 0, 0.06, 0.05),
  step: () => blip([170 + Math.random() * 40], 'triangle', 0, 0.05, 0.035),
  hit: () => blip([150, 90], 'square', 0.04, 0.09, 0.05),
  win: () => blip([523, 659, 784, 1047]),
  find: () => blip([784, 988, 1319], 'triangle', 0.08, 0.2),
  open: () => blip([330, 440, 554, 740], 'triangle', 0.09, 0.22),
  lose: () => blip([330, 262, 196], 'triangle', 0.16, 0.3),
};

// --- State. What the place remembers (seen, open, found, freed) outlives a trip; beaten fights and HP don't.
const hero = (id, level) => ({ id, ...HERO[id], level, max: 100 + bonusHp(HERO[id]), hp: 100 + bonusHp(HERO[id]) });
const fresh = () => ({ party: [], items: [], paint: 0, trip: 1, seen: new Set(), open: new Set(), found: new Set(), freed: new Set(), beaten: new Set(), rested: new Set(), sealed: new Set(), walked: new Set(), tried: new Set(), later: false, mats: { bramble: 0, iron: 0, amber: 0, gold: 0 }, dry: 0, treasures: {} });
const G = fresh();
const steps = (id) => G.treasures[id] ?? 0;
const sum = (h, what) => Object.entries(TREASURES).reduce((n, [id, t]) => n + (!t.el || t.el === h.el ? (t[what] ?? 0) * steps(id) : 0), 0);
const bonusHp = (h) => sum(h, 'hp');
/** The camp a trip sets out from: the newest gate reached. */
const camp = () => (G.later ? 'camp2' : 'home');
const calm = (id) => G.sealed.has(SPOTS[id].area === 2 ? 'boss2' : 'boss');
let at = 'home', x = SPOTS.home.x, y = SPOTS.home.y, stand = null, busy = true, route = null;
const trail = [];
const cam = { x: 0, y: 0, tx: 0, ty: 0, hold: false, z: 1, map: false };

// --- The page.
const app = $('#app');
app.innerHTML = `
<div class="view"><div class="world" style="width:${W}px;height:${H}px">
  <div class="land">${drawLand()}</div><div class="gates"></div><canvas class="paper"></canvas><div class="badges"></div><div class="nexts"></div><div class="things"></div><div class="walkers"></div><div class="sparks"></div>
</div></div>
<div class="top"><span class="pill">Forbidden Forest</span><span class="pill purse"></span><button class="pill home">Go home</button></div>
<div class="pack"></div>
<button class="mapkey" aria-label="Map"><svg viewBox="0 0 32 32"><path d="M3 7 L12 3 L20 7 L29 3 V25 L20 29 L12 25 L3 29 Z" fill="#ffe9a6" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M12 3 V25 M20 7 V29" stroke="#2b2340" stroke-width="2.4"/><path d="M6 20 q5 -6 10 -2 t9 -6" stroke="#ff5d5d" stroke-width="3" fill="none" stroke-dasharray="3 4" stroke-linecap="round"/></svg></button>
<div class="toast"></div>
<div class="dock"><div class="say"></div><div class="team"></div><button class="key"><i></i><b></b></button></div>
<div class="over"></div>`;
const view = $('.view'), world = $('.world'), things = $('.things'), walkers = $('.walkers'), sparks = $('.sparks');

// --- Unseen land is blank paper, coloured in as the party reaches it.
const SCALE = 0.5;
const paper = $('.paper');
paper.width = W * SCALE;
paper.height = (H - TOP) * SCALE;
paper.style.cssText = `top:${TOP}px;width:${W}px;height:${H - TOP}px`;
const ink = paper.getContext('2d');
const holes = [];
let growing = false;
function reveal(hx, hy, r) {
  if (holes.some((h) => Math.hypot(h.x - hx, h.y - hy) < 26 && h.to >= r)) return;
  holes.push({ x: hx, y: hy, r: 0, to: r });
  growing = true;
  for (const [id, node] of nodes) if (!G.seen.has(id) && Math.hypot(SPOTS[id].x - hx, SPOTS[id].y - hy) < r * 0.8) show(id, node);
}
function show(id, node) {
  G.seen.add(id);
  node.classList.add('is-seen');
}
function drawPaper() {
  ink.globalCompositeOperation = 'source-over';
  ink.clearRect(0, 0, paper.width, paper.height);
  ink.fillStyle = 'rgba(247,238,214,0.9)';
  ink.fillRect(0, 0, paper.width, paper.height);
  ink.globalCompositeOperation = 'destination-out';
  growing = false;
  for (const h of holes) {
    if (h.r < h.to) {
      h.r = Math.min(h.to, h.r + Math.max(1.2, (h.to - h.r) * 0.09));
      growing = growing || h.r < h.to;
    }
    const g = ink.createRadialGradient(h.x * SCALE, (h.y - TOP) * SCALE, h.r * SCALE * 0.62, h.x * SCALE, (h.y - TOP) * SCALE, h.r * SCALE);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ink.fillStyle = g;
    ink.fillRect((h.x - h.r) * SCALE, (h.y - h.r - TOP) * SCALE, h.r * 2 * SCALE, h.r * 2 * SCALE);
  }
}

// --- What stands at each spot, and what bars the paths.
const nodes = new Map();
const prize = (s) => art(s.item ? `equipment/${s.item}` : s.treasure ? `equipment/${TREASURES[s.treasure].art}` : 'campaign/icons/paint');
const depth = (yy) => Math.round(yy) + 3000;
const sprite = (h, cls = '') => `<img class="${cls}${h.right ? ' is-right' : ''}" src="${art(h.at)}" alt="${h.name}">`;
const FIRE = '<svg class="flame" viewBox="0 0 60 60"><path d="M8 52 L52 44 M8 44 L52 52" stroke="#2b2340" stroke-width="11" stroke-linecap="round"/><path d="M8 52 L52 44 M8 44 L52 52" stroke="#9a6a3c" stroke-width="6" stroke-linecap="round"/><g class="lick"><path d="M30 4 C36 16 48 22 44 36 C42 45 18 45 16 36 C13 26 26 20 30 4Z" fill="#ff7a2e" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M31 20 C34 27 39 30 37 37 C35 42 24 42 23 37 C22 31 29 28 31 20Z" fill="#ffe066"/></g></svg>';
function build() {
  things.innerHTML = '';
  nodes.clear();
  for (const [id, s] of Object.entries(SPOTS)) {
    let inner = '';
    if (s.kind === 'nest') inner = `<svg class="den" viewBox="0 0 190 74"><g fill="none" stroke-linecap="round"><path d="M14 46 C40 78 150 78 176 46 M8 38 C44 66 146 66 182 38 M20 56 L6 30 M170 56 L186 28 M60 66 L44 48 M128 66 L146 48" stroke="#2b2340" stroke-width="15"/><path d="M14 46 C40 78 150 78 176 46 M8 38 C44 66 146 66 182 38 M20 56 L6 30 M170 56 L186 28 M60 66 L44 48 M128 66 L146 48" stroke="#9a6a3c" stroke-width="8"/></g></svg><div class="foes">${s.foes.map((f) => sprite(HERO[f], 'foe')).join('')}</div><div class="drop">${icon('bramble')}</div>`;
    else if (s.kind === 'fight') inner = `<div class="foes">${s.foes.map((f) => sprite(HERO[f], 'foe')).join('')}</div>`;
    else if (s.kind === 'rescue') inner = `<div class="foes is-inked"></div>`;
    else if (s.kind === 'boss') inner = `<div class="foes">${sprite(HERO[s.foes[0]], 'guardian')}</div>`;
    else if (s.kind === 'find') inner = `<img class="treat" src="${prize(s)}" alt="">`;
    if (s.mats) inner = `<div class="treat">${icon(Object.keys(s.mats)[0])}</div>`;
    else if (s.kind === 'rest') inner = FIRE;
    else if (s.kind === 'talk') inner = s.who === 'dawn' ? `<img class="reader" src="${art('readers/dawn')}" alt="Dawn">` : '';
    else if (s.kind === 'home') inner = '<svg class="tent" viewBox="0 0 90 80"><path d="M45 6 L84 74 H6 Z" fill="#ff9a4a" stroke="#2b2340" stroke-width="4" stroke-linejoin="round"/><path d="M45 6 L62 74 H28 Z" fill="#e8743a" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M45 36 L54 74 H36 Z" fill="#4a2a3a"/></svg>';
    const node = el(`<div class="spot is-${s.kind}${s.landmark ? ' is-landmark' : ''}${s.tough ? ' is-tough' : ''}${s.treasure ? ' is-treasure' : ''}" style="left:${s.x}px;top:${s.y}px;z-index:${depth(s.y)}">${inner}</div>`);
    if (s.kind === 'rescue') node.firstElementChild.append(stood(s.hero, true));
    if (s.who === 'tinker') node.append(stood('tinker'));
    things.append(node);
    nodes.set(id, node);
    if (G.seen.has(id)) node.classList.add('is-seen');
  }
  drawGates();
  refresh();
}
/** The strongest hero of the element a gate asks for, and whether that is strong enough. */
const best = (g) => G.party.filter((h) => h.el === g.needs).sort((a, b) => b.level - a.level)[0];
const ready = (g) => !!best(g) && best(g).level >= (g.lv ?? 0);
/** What each barred way asks for, over the paper once the party has laid eyes on it. */
function drawBadges() {
  $('.badges').innerHTML = EDGES.filter(({ gate: g }) => g?.needs && !G.open.has(g.id) && holes.some((h) => Math.hypot(h.x - g.x, h.y - g.y) < h.to * 0.8)).map(({ gate: g }) => `<div class="badge${ready(g) ? ' is-ready' : ''}" style="left:${g.x}px;top:${g.y - (g.needs === 'Light' ? 112 : 66)}px"><img src="${art(`campaign/icons/essence/${g.needs}`)}" alt="${g.needs}">${g.lv ? `<b>Lv ${g.lv}</b>` : ''}</div>`).join('');
}
function drawGates() {
  $('.gates').innerHTML = EDGES.filter((e) => e.gate).map(({ gate: g }) => {
    if (g.id === 'log') return `<div class="gate" style="left:${g.x}px;top:${g.y - 36}px"><svg class="log${G.open.has('log') ? ' is-down' : ''}" viewBox="0 0 30 86"><rect x="3" y="3" width="24" height="80" rx="9" fill="#a0603a" stroke="#2b2340" stroke-width="4"/><path d="M11 14 V70 M19 20 V60" stroke="#6e3f26" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="15" cy="10" rx="10" ry="5" fill="#e2b26a" stroke="#2b2340" stroke-width="3"/></svg></div>`;
    return `<div class="gate" data-gate="${g.id}" style="left:${g.x}px;top:${g.y}px"><svg viewBox="0 0 120 100" width="120" height="100">${GATE_ART[g.id][G.open.has(g.id) ? 1 : 0]}</svg></div>`;
  }).join('');
  drawBadges();
}
/** Beaten, freed and found things leave the ground. */
function refresh() {
  for (const [id, node] of nodes) node.classList.toggle('is-gone', done(id) && !['rest', 'talk', 'home'].includes(SPOTS[id].kind));
  for (const id of ['fire', 'fire2']) nodes.get(id).classList.toggle('is-out', G.rested.has(id));
  $('.purse').innerHTML = `<img src="${art('campaign/icons/paint')}" alt="Paint"><b>${G.paint}</b>`;
  $('.pack').innerHTML = G.items.map((i) => `<span><img src="${art(`equipment/${i}`)}" alt="${ITEM[i]}"></span>`).join('');
  team();
}
const done = (id) => {
  const s = SPOTS[id];
  return s.kind === 'nest' ? false : s.kind === 'fight' ? G.beaten.has(id) || calm(id) : s.kind === 'rescue' ? G.freed.has(id) : s.kind === 'boss' ? G.sealed.has(id) : s.kind === 'find' ? G.found.has(id) : true;
};

// --- The party.
const standing = () => G.party.filter((h) => h.hp > 0);
function verdict(h, foes) {
  const up = foes.some((f) => BEATS[h.el] === f), down = foes.some((f) => BEATS[f] === h.el);
  return up && !down ? 'up' : down && !up ? 'down' : '';
}
const foesOf = (s) => (s.kind === 'rescue' ? [s.hero] : s.foes);
function team(foes) {
  $('.team').innerHTML = G.party.map((h) => {
    const v = foes ? verdict(h, foes.map((f) => HERO[f].el)) : '';
    return `<div class="card${h.hp <= 0 ? ' is-down' : ''}" style="--el:${COLOUR[h.el]}">${v ? `<em class="is-${v}">${v === 'up' ? '▲' : '▼'}</em>` : ''}<img src="${art(h.at)}" alt="${h.name}"><small>${Math.floor(h.level)}</small><u style="width:${Math.min(48, 0.3 * h.max)}px"><s style="width:${Math.max(0, (100 * h.hp) / h.max)}%;background:${h.hp > h.max * 0.5 ? '#4cc257' : h.hp > h.max * 0.22 ? '#f2b63a' : '#ee5a4a'}"></s></u></div>`;
  }).join('');
}
function dressWalkers() {
  walkers.innerHTML = '';
  for (const h of G.party) walkers.append(el(`<div class="walker"><span><canvas></canvas></span></div>`));
}
const GAP = 9;
/** What the party has stopped in front of. */
const facing = () => (stand.gate ? EDGES.find((e) => e.gate?.id === stand.gate).gate : SPOTS[stand.id]);
function placeWalkers(dt) {
  const order = [...G.party].sort((a, b) => (b.hp > 0) - (a.hp > 0));
  order.forEach((h, i) => {
    const node = walkers.children[G.party.indexOf(h)];
    // One behind another, where the leader has just been; they stop in the line they walked in.
    const back = i === 0 ? { x, y } : trail[Math.max(0, trail.length - 1 - i * GAP)] ?? { x, y };
    const dx = back.x - (node.px ?? back.x), dy = back.y - (node.py ?? back.y), moving = !!route && Math.hypot(dx, dy) > 0.05;
    if (moving) node.way = headed(dx, dy, node.way === 'east' || node.way === 'west' ? 0.4 : -0.4);
    else if (!route && stand) node.way = headed(facing().x - back.x, facing().y - back.y);
    node.t = (node.t ?? i) + dt;
    dress(node.querySelector('canvas'), walkPose(VIEW[h.id], { id: h.id, dir: (node.way ??= 'north'), moving, rate: route?.dash ? 20 : 12, t: node.t }));
    node.style.transform = `translate(${back.x}px, ${back.y}px)`;
    node.style.zIndex = depth(back.y);
    node.py = back.y;
    node.classList.toggle('is-down', h.hp <= 0);
    node.px = back.x;
  });
}

// --- Walking. A path stops short at whatever bars it; walking back is always allowed.
const barred = (e, from) => e.gate && !G.open.has(e.gate.id) ? e.gate : null;
const blocks = (id) => !done(id);
/** Who here could open a gate, coming at it from `side`. */
const opener = (g, side) => (g.from ? side === g.from && G.party[0] : ready(g) && best(g));
function way(to) {
  const cost = { [at]: 0 }, prev = {}, left = new Set(Object.keys(SPOTS));
  while (left.size) {
    const id = [...left].reduce((a, b) => ((cost[a] ?? 1e9) <= (cost[b] ?? 1e9) ? a : b));
    left.delete(id);
    if (cost[id] === undefined || id === to) break;
    for (const e of EDGES) {
      if (e.from !== id && e.to !== id) continue;
      const next = e.from === id ? e.to : e.from;
      if (!G.seen.has(next)) continue;
      const c = cost[id] + e.pts.length + (barred(e) && !opener(e.gate, id) ? 9000 : 0) + (blocks(next) && next !== to && SPOTS[next].kind !== 'find' ? 5000 : 0);
      if (c < (cost[next] ?? 1e9)) {
        cost[next] = c;
        prev[next] = { id, e };
      }
    }
  }
  const legs = [];
  for (let id = to; prev[id]; id = prev[id].id) legs.unshift({ e: prev[id].e, to: id });
  return legs;
}
const STOP_SHORT = { nest: 84, fight: 78, rescue: 78, boss: 132, find: 0, rest: 58, talk: 66, turn: 0, home: 0 };
function goTo(to) {
  if (busy) return;
  sound.tap();
  const legs = to === at && !stand ? [] : way(to);
  let pts = stand ? [...stand.back] : [];
  const known = pts.map(() => true), done = [];
  // Standing before the very thing tapped: nothing to walk.
  if (stand && ((stand.id === to && blocks(to)) || (stand.gate && legs[0] && barred(legs[0].e)?.id === stand.gate))) return;
  // Going on along the same path: only what is left of it.
  let walked = 0;
  if (stand && legs[0]?.e === stand.edge) (pts = []), (known.length = 0), (walked = stand.run.length);
  let end = null, reach = at;
  for (const { e, to: next } of legs) {
    let run = e.from === reach ? e.pts : [...e.pts].reverse();
    const start = reach;
    const gate = barred(e);
    const short = gate ? null : blocks(next) || ['rest', 'talk'].includes(SPOTS[next].kind) ? STOP_SHORT[SPOTS[next].kind] : 0;
    if (gate) {
      const gx = gate.id === 'vine' ? 30 : gate.id === 'log' ? 52 : 58;
      run = run.slice(0, run.findIndex((p) => Math.hypot(p.x - gate.x, p.y - gate.y) < gx) + 1);
      end = { gate: gate.id, edge: e, start, run };
    } else if (short) {
      const cut = run.findIndex((p) => Math.hypot(p.x - SPOTS[next].x, p.y - SPOTS[next].y) < short);
      if (blocks(next)) {
        run = run.slice(0, cut + 1);
        end = { id: next, edge: e, start, run };
      } else if (next === to) run = run.slice(0, cut + 1);
    }
    const more = run.slice(walked);
    pts.push(...more);
    known.push(...more.map(() => G.walked.has(e.i)));
    if (!end) done.push(e.i);
    walked = 0;
    if (end) break;
    reach = next;
  }
  if (!pts.length) return arrive();
  // New ground is walked. Ground already walked is crossed in under a second, however much of it there is.
  route = { pts, i: 0, reach, end, known, done, quick: Math.max(620, known.filter(Boolean).length * 9) };
  stand = null;
  cam.hold = false;
  hush();
}
let stepAt = 0;
function walk(dt) {
  if (route) route.dash = route.known[route.i];
  let d = dt * (fast ? 4000 : route?.dash ? route.quick : 250);
  while (route && d > 0) {
    const p = route.pts[route.i];
    if (!p) {
      const { end, reach, done } = route;
      for (const i of done) G.walked.add(i);
      route = null;
      at = end ? end.start : reach;
      stand = end ? { ...end, back: [...end.run].reverse() } : null;
      arrive();
      return;
    }
    const gap = Math.hypot(p.x - x, p.y - y);
    if (gap <= d) {
      x = p.x;
      y = p.y;
      d -= gap;
      route.i++;
      trail.push({ x, y });
      if (trail.length > 60) trail.shift();
      if (route.i % 6 === 0) reveal(x, y, 96);
    } else {
      x += ((p.x - x) / gap) * d;
      y += ((p.y - y) / gap) * d;
      d = 0;
    }
  }
  stepAt += dt;
  if (stepAt > 0.24) {
    stepAt = 0;
    sound.step();
  }
}

// --- Arriving: what is here, and the one press it asks for.
function say(title, line = '', extra = '') {
  $('.say').innerHTML = `<div class="bubble"><h3>${title}</h3>${line ? `<p>${line}</p>` : ''}${extra}</div>`;
}
function hush() {
  $('.nexts').innerHTML = '';
  $('.say').innerHTML = '';
  $('.key').className = 'key';
  $('.key').onclick = null;
  team();
}
function key(word, act) {
  const k = $('.key');
  k.querySelector('b').textContent = word;
  k.className = 'key is-on';
  k.onclick = async () => {
    if (busy) return;
    busy = true;
    sound.tap();
    hush();
    await act();
    busy = false;
  };
}
function arrive() {
  for (const e of EDGES) {
    if (e.from !== at && e.to !== at) continue;
    const next = SPOTS[e.from === at ? e.to : e.from];
    if (!stand && !barred(e)) reveal(next.x, next.y, 74);
    else if (!stand) {
      // What a barred path hides can be seen from here, all but what sits in the dark.
      const id = e.from === at ? e.to : e.from;
      reveal(e.gate.x, e.gate.y, 76);
      if (e.gate.id === 'dark') G.seen.add(id);
      else show(id, nodes.get(id));
    }
  }
  marks();
  drawBadges();
  if (stand?.gate) return meetGate(stand);
  const id = stand?.id ?? at, s = SPOTS[id];
  if (!stand) reveal(s.x, s.y, s.kind === 'turn' ? 130 : 150);
  else reveal(s.x, s.y, 120);
  if (s.kind === 'home' && G.later && id === 'camp2') return key('Treasures', shelf);
  if (['fight', 'nest', 'rescue', 'boss'].includes(s.kind) && !done(id)) {
    const foes = foesOf(s);
    team(foes);
    if (id === 'boss') say(`The Guardian · Lv ${s.level}`, 'Elder Bough has the whole Forest behind it.');
    else if (id === 'boss2') say(`The Guardian · Lv ${s.level}`, 'Monolith has not moved in a hundred years.');
    else if (s.kind === 'nest') say(`A Doodle nest · Lv ${s.level}`, 'They never run out of Bramblewood.');
    else if (s.kind === 'rescue') say(`Inked ${HERO[s.hero].name} · Lv ${s.level}`, `Win, and ${HERO[s.hero].name} ${G.party.length < 6 ? 'walks with you' : 'comes home to camp'}.`);
    else say(`${[...new Set(foes)].map((f) => HERO[f].name).join(' and ')} · Lv ${s.level}`);
    return key(s.kind === 'nest' && G.nested === G.trip ? 'Again!' : 'Fight!', () => fight(id));
  }
  if (s.kind === 'find' && !done(id)) return take(id);
  if (s.kind === 'rest') {
    if (G.rested.has(id)) return say('The campfire', 'Burned down to embers for this trip.');
    say('A campfire', 'Everyone back on their feet. It only burns once a trip.');
    return key('Rest', () => rest(id));
  }
  if (s.kind === 'talk') {
    if (s.who === 'tinker') {
      say('Tinker', '“Bring me what you find out there. I\'ll make something the whole party can use.”');
      return key('Treasures', shelf);
    }
    return say('Dawn, Reader of Light', G.found.has('hollow') ? '“You lit the hollow! I felt that from here.”' : '“There\'s something in the dark hollow, to the south. It only shows itself to light.”');
  }
}
/** A soft ring under every place one walk away. */
function marks() {
  const on = EDGES.filter((e) => e.from === at || e.to === at).map((e) => (e.from === at ? e.to : e.from)).filter((id) => id !== stand?.id && (G.later || SPOTS[id].area !== 2));
  $('.nexts').innerHTML = on.map((id) => `<i style="left:${SPOTS[id].x}px;top:${SPOTS[id].y + 4}px"></i>`).join('');
}
function meetGate(st) {
  const g = gateOf(st.gate), text = PASSED[g.id];
  const able = opener(g, st.start);
  G.tried.add(g.id);
  const near = best(g);
  say(text.name, able ? '' : near ? `${text.weak.replace('NAME', near.name)} It would take level ${g.lv}.` : text.shut);
  if (able) key(text.go, () => openGate(g, able));
}

// --- Doing things.
const node = (h) => walkers.children[G.party.indexOf(h)];
function hop(target) {
  target?.firstElementChild?.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(0)' }], { duration: 360, easing: 'ease-out' });
}
function burst(bx, by, colour, n = 14) {
  if (fast) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random(), d = 34 + Math.random() * 44;
    const s = el(`<i style="left:${bx}px;top:${by}px;background:${colour}"></i>`);
    sparks.append(s);
    s.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(0)` }], { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => s.remove();
  }
}
function toast(html) {
  const t = el(`<div class="note">${html}</div>`);
  $('.toast').append(t);
  setTimeout(() => t.remove(), fast ? 10 : 2400);
}
async function openGate(g, h) {
  hop(node(h));
  sound.open();
  await wait(260);
  burst(g.x, g.y - 30, COLOUR[g.needs] ?? '#c98a4a', 22);
  G.open.add(g.id);
  if (g.id === 'log') {
    $('.log').classList.add('is-down');
    await wait(620);
    sound.hit();
    toast('A shortcut, for good');
  } else {
    const box = $(`[data-gate="${g.id}"]`);
    box.classList.add('is-opening');
    await wait(300);
    drawGates();
  }
  await wait(350);
  onward();
}
/** On past whatever just gave way. */
function onward() {
  busy = false;
  goTo(stand.edge.from === stand.start ? stand.edge.to : stand.edge.from);
}
async function take(id) {
  const s = SPOTS[id];
  G.found.add(id);
  if (s.treasure) {
    refresh();
    return gain(s.treasure, true);
  }
  if (s.mats) for (const [m, n] of Object.entries(s.mats)) (G.mats[m] += n), toast(`${icon(m)}+${n} ${MATS[m].name}`);
  if (s.item) G.items.push(s.item);
  if (s.paint) G.paint += s.paint;
  sound.find();
  burst(s.x, s.y - 26, '#ffd84a', 18);
  if (!s.mats) toast(`<img src="${prize(s)}" alt="">${s.item ? ITEM[s.item] : `${s.paint} Paint`}`);
  refresh();
  if (s.lookout) {
    await wait(700);
    toast('You can see the whole Forest from here');
    for (const spot of Object.values(SPOTS)) if (spot.area !== 2) reveal(spot.x, spot.y, 128);
  }
}
async function rest(id) {
  G.rested.add(id);
  sound.open();
  for (const h of G.party) {
    h.hp = h.max;
    hop(node(h));
  }
  burst(SPOTS[id].x, SPOTS[id].y - 30, '#ff9a4a', 20);
  refresh();
  await wait(500);
}
/** HP a fight costs: fewer heroes, a lower level or a bad element all make it dearer; items and exploring make it cheaper. */
function toll(s) {
  const foes = foesOf(s).map((f) => HERO[f].el), up = standing();
  const total = s.base * (1 - 0.1 * G.items.length);
  return up.map((h) => ({ h, hp: (total / up.length) * (s.level / h.level) ** 2 * (1 - sum(h, 'power')) * { up: 0.6, down: 1.5, '': 1 }[verdict(h, foes)] }));
}
function strike(share) {
  let spill = 0;
  for (const { h, hp } of share) {
    const loss = Math.min(Math.max(0, h.hp), hp);
    spill += hp - loss;
    h.hp -= loss;
  }
  const up = standing();
  for (const h of up) h.hp -= spill / up.length;
  for (const h of G.party) if (h.hp < 1) h.hp = 0;
}
async function fight(id) {
  const s = SPOTS[id], spot = nodes.get(id), foes = [...spot.querySelectorAll('.foes img, .foes canvas')], names = foesOf(s);
  const share = toll(s), rounds = s.kind === 'boss' ? 5 : 3;
  const pose = (img, h, p) => img?.src && (img.src = art(h.at + p) || art(h.at));
  const pull = (n, dx, dy) => n.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px`, offset: 0.45 }, { translate: '0 0' }], { duration: 330, easing: 'ease-in-out' });
  for (let r = 0; r < rounds; r++) {
    const ups = standing();
    if (!ups.length) break;
    const h = ups[r % ups.length], mine = node(h), img = mine.querySelector('img'), foe = foes[r % foes.length], f = HERO[names[r % names.length]];
    const ang = Math.atan2(s.y - y, s.x - x);
    pose(img, h, 'attack');
    pull(mine.firstElementChild, Math.cos(ang) * 44, Math.sin(ang) * 44);
    await wait(170);
    pose(foe, f, 'damaged');
    sound.hit();
    burst(s.x, s.y - 40, '#fff', 9);
    await wait(230);
    pose(img, h, '');
    pose(foe, f, 'attack');
    pull(foe, -Math.cos(ang) * 40, -Math.sin(ang) * 40);
    await wait(170);
    const before = new Map(G.party.map((p) => [p, p.hp]));
    strike(share.map((p) => ({ h: p.h, hp: p.hp / rounds })));
    sound.hit();
    for (const p of ups) {
      const lost = Math.round(before.get(p) - p.hp);
      const n = node(p);
      n.classList.add('is-hurt');
      if (lost > 0 && !fast) {
        const num = el(`<b style="left:${n.px}px;top:${n.py - 66}px">${lost}</b>`);
        sparks.append(num);
        setTimeout(() => num.remove(), 700);
      }
    }
    view.animate([{ translate: '0 0' }, { translate: '5px 3px' }, { translate: '-4px -2px' }, { translate: '0 0' }], { duration: 170 });
    team(names);
    await wait(260);
    for (const p of ups) node(p).classList.remove('is-hurt');
    pose(foe, f, '');
  }
  if (!standing().length) return defeat();
  // The last blow.
  for (const f of foes) f.classList.add('is-beaten');
  sound.win();
  burst(s.x, s.y - 40, '#ffd84a', 26);
  await wait(420);
  const was = new Map(G.party.map((h) => [h, Math.floor(h.level)])), could = new Set(waiting().filter(ready).map((g) => g.id));
  // The lower a hero stands under the fight, the faster it climbs.
  for (const h of G.party) h.level += (s.kind === 'boss' ? 1.2 : s.tough || s.kind === 'rescue' ? 0.9 : 0.6) * Math.min(3, (s.level / h.level) ** 3);
  if (s.area === 2) spoils(s);
  G.paint += s.kind === 'boss' ? 60 : 10;
  if (s.kind === 'fight') G.beaten.add(id);
  if (s.kind === 'rescue') {
    G.freed.add(id);
    if (G.party.length < 6) G.party.push(hero(s.hero, Math.max(s.level, Math.floor(G.party[0].level) - 2)));
    dressWalkers();
    toast(`${HERO[s.hero].name} is free!`);
  }
  const up = G.party.filter((h) => was.has(h) && Math.floor(h.level) > was.get(h));
  if (up.length) toast(up.length > 2 ? `${up.length} heroes levelled up` : up.map((h) => `${h.name} is level ${Math.floor(h.level)}`).join(', '));
  for (const g of waiting()) if (ready(g) && !could.has(g.id)) toast(`<img src="${art(`campaign/icons/essence/${g.needs}`)}" alt="">${best(g).name} can open the way at ${PASSED[g.id].name.replace(/^The/, 'the')}`);
  if (s.kind === 'boss') G.sealed.add(id);
  refresh();
  drawGates();
  if (s.kind === 'nest') {
    G.nested = G.trip;
    await wait(250);
    for (const f of foes) f.classList.remove('is-beaten');
    busy = false;
    return arrive();
  }
  await wait(350);
  if (s.kind === 'boss') return ending(id);
  onward();
}
async function defeat() {
  sound.lose();
  await wait(700);
  const spilled = Math.floor(G.paint / 2);
  G.paint -= spilled;
  sheet('Defeated', [`Everything you found and opened stays that way.${spilled ? ` You spilled ${spilled} Paint on the way out.` : ''}`], [['Head back in', () => trip()]]);
}
function goHome() {
  if (busy || route) return;
  sheet('Back to camp?', ['Everyone heals.', calm(camp()) ? 'The Forest is quiet now.' : 'Paths you opened stay open. Doodles wander back.'], [['Go home', () => trip()], ['Keep exploring', () => sheet()]]);
}
/** A new trip: healed, at the camp, the land as it was left. */
function trip() {
  G.trip += 1;
  G.beaten.clear();
  G.rested.clear();
  for (const h of G.party) h.hp = h.max;
  start();
}
const missed = (id) => id === 'boss2' ? [
  !G.found.has('falls') && 'Something big still glints by the falls.',
  !G.freed.has('burrow') && 'Someone is still trapped behind the ironthorn.',
  !G.found.has('hush') && 'Something is still growing in the gloom.',
  !G.found.has('lone') && 'Nobody has walked the old north-west path.',
].filter(Boolean) : [
  !G.freed.has('crag') && 'An inked hero is still out by the west bank.',
  !G.freed.has('carillon') && 'An inked hero is still out to the east.',
  !G.found.has('pocket') && 'Brambles by the camp are hiding something.',
  !G.found.has('island') && 'Something shines on the island.',
  !G.found.has('hollow') && 'The dark hollow is still dark.',
  !G.found.has('ledge') && 'Nobody has climbed to the ledge.',
].filter(Boolean);
async function ending(id) {
  await wait(300);
  const left = missed(id);
  sheet(id === 'boss2' ? 'The Old Wood cleared' : 'Forbidden Forest cleared', left.length ? left.slice(0, 3) : ['There is nothing here you haven\'t found.'], [...(id === 'boss' ? [['Come back two chapters later', later]] : []), ['Keep exploring', () => { sheet(); if (id === 'boss2') arrive(); else onward(); }], ['Start over', pick]]);
}
function sheet(title, lines = [], buttons = []) {
  const over = $('.over');
  over.innerHTML = '';
  over.classList.remove('is-shelf');
  over.onclick = null;
  over.classList.toggle('is-on', !!title);
  if (!title) return;
  const card = el(`<div class="sheet"><h2>${title}</h2>${lines.map((l) => `<p>${l}</p>`).join('')}</div>`);
  buttons.forEach(([word, act], i) => {
    const b = el(`<button class="big${i ? ' is-quiet' : ''}"><b>${word}</b></button>`);
    b.onclick = () => {
      sound.tap();
      act();
    };
    card.append(b);
  });
  over.append(card);
}
function pick() {
  const over = $('.over');
  over.classList.add('is-on');
  over.innerHTML = '';
  const card = el('<div class="sheet"><h2>Who leads the way?</h2><div class="starters"></div><label class="skip"><input type="checkbox"><span>Start at the return visit</span></label></div>');
  for (const id of ['cinder', 'riptide', 'sprig']) {
    const h = HERO[id];
    const b = el(`<button style="--el:${COLOUR[h.el]}"><img src="${art(h.at)}" alt=""><b>${h.name}</b><small>${h.el}</small></button>`);
    b.onclick = () => {
      const skip = card.querySelector('input').checked;
      begin(id, skip);
    };
    card.querySelector('.starters').append(b);
  }
  over.append(card);
}
function begin(id, skip) {
  audio ??= window.AudioContext ? new AudioContext() : null;
  audio?.resume();
  Object.assign(G, fresh());
  G.party = [hero(id, 8), hero('fang', 8)];
  holes.length = 0;
  sheet();
  if (skip) {
    // As a first visit usually ends: both heroes freed, the far corners left for later.
    G.sealed.add('boss');
    for (const h of ['crag', 'carillon']) G.freed.add(h), G.party.push(hero(h, 10));
    for (const g of ['log', 'vine']) G.open.add(g);
    for (const f of ['ring', 'ledge']) G.found.add(f);
    G.items.push('bow');
    G.paint = 120;
    for (const [k, s] of Object.entries(SPOTS)) if (s.area !== 2) G.seen.add(k), holes.push({ x: s.x, y: s.y, r: 150, to: 150 });
    for (const e of EDGES) if (SPOTS[e.to].area !== 2 && !(e.gate && !G.open.has(e.gate.id))) {
      G.walked.add(e.i);
      e.pts.forEach((p, i) => i % 8 === 0 && holes.push({ x: p.x, y: p.y, r: 96, to: 96 }));
    }
    return later();
  }
  build();
  start();
  glimpse('boss');
}
/** The first look: the Guardian at the far end, then down the Forest to the camp. */
async function glimpse(id) {
  if (fast) return;
  busy = cam.hold = true;
  cam.x = cam.tx = SPOTS[id].x - view.clientWidth / 2;
  cam.y = cam.ty = SPOTS[id].y - 400;
  await wait(1100);
  cam.slow = true;
  cam.hold = false;
  await wait(1900);
  cam.slow = busy = false;
}
function start() {
  sheet();
  at = camp();
  ({ x, y } = SPOTS[at]);
  y += 20;
  stand = route = null;
  trail.length = 0;
  // Gathered round the camp, each a stop along the line they will walk off in.
  const camped = [[-52, 6], [-48, 40], [-12, 50], [26, 46], [52, 18], [0, 0]];
  for (let i = 0; i < 5; i++) for (let k = i ? 1 : 0; k <= GAP; k++) {
    const [[ax, ay], [bx, by]] = [camped[i], camped[i + 1]];
    trail.push({ x: x + ax + ((bx - ax) * k) / GAP, y: y + ay + ((by - ay) * k) / GAP });
  }
  dressWalkers();
  for (const node of nodes.values()) node.querySelectorAll('.is-beaten').forEach((f) => f.classList.remove('is-beaten'));
  refresh();
  hush();
  busy = false;
  cam.hold = false;
  aim(true);
  arrive();
}
/** The return visit: the party has grown and widened elsewhere, and the gate at the north end is open. */
function later() {
  sheet();
  G.later = true;
  G.trip += 1;
  G.sealed.add('boss');
  G.open.add('rank2');
  const own = (id, level) => {
    const h = G.party.find((p) => p.id === id);
    if (h) h.level = Math.max(h.level, level);
    else G.party.push(hero(id, level));
  };
  own(G.party[0].id, 14);
  own('fang', 14);
  for (const id of ['crag', 'carillon']) if (G.freed.has(id)) own(id, id === 'crag' ? 13 : 12);
  for (const id of ['cinder', 'riptide', 'sprig']) own(id, 11);
  Object.assign(G.mats, { bramble: 2, iron: 7, amber: 9 });
  G.rested.clear();
  for (const h of G.party) h.hp = h.max;
  build();
  start();
  toast('Two chapters later');
  glimpse('boss2');
}
/** Shut gates the party has stood at. */
const waiting = () => EDGES.filter((e) => e.gate?.needs && G.tried.has(e.gate.id) && !G.open.has(e.gate.id)).map((e) => e.gate);
/** Bramblewood every time; Gold Leaf by luck, likelier with every miss, and always from a Guardian. */
function spoils(s) {
  const n = s.kind === 'boss' ? 6 : s.tough ? 4 : 2 + Math.floor(Math.random() * 3);
  G.mats.bramble += n;
  toast(`${icon('bramble')}+${n} Bramblewood`);
  if (s.kind !== 'boss' && Math.random() > (s.tough ? 0.5 : 0.08) + 0.07 * G.dry) return void (G.dry += 1);
  G.dry = 0;
  G.mats.gold += 1;
  toast(`${icon('gold')}Gold Leaf!`);
}
/** A Treasure lands on the whole party at once: no choice, no menu. */
function gain(id, found) {
  const t = TREASURES[id];
  G.treasures[id] = steps(id) + 1;
  sound.win();
  const lift = () => {
    for (const h of G.party) {
      if (t.el && t.el !== h.el) continue;
      h.max += t.hp ?? 0;
      if (h.hp > 0) h.hp += t.hp ?? 0;
    }
    refresh();
    G.party.forEach((h, i) => {
      if (t.el && t.el !== h.el) return;
      const card = $('.team').children[i], tag = el(`<span class="lift">${t.gain.split(' ')[0]}</span>`);
      card.append(tag);
      card.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.12)' }, { transform: 'none' }], { duration: 420, delay: fast ? 0 : i * 60, easing: 'ease-out' });
      hop(node(h));
      setTimeout(() => tag.remove(), fast ? 10 : 1500);
    });
  };
  if (!found) return lift();
  const over = $('.over');
  over.classList.add('is-on');
  over.innerHTML = `<div class="grand"><img src="${art(`equipment/${t.art}`)}" alt=""><h2>${t.name}</h2><p>${t.who}</p><strong>${t.gain}</strong><small>Tap anywhere</small></div>`;
  over.onclick = () => {
    sheet();
    lift();
  };
}
const affords = (cost) => Object.entries(cost).every(([m, n]) => G.mats[m] >= n);
function make(id) {
  const cost = TREASURES[id].make[steps(id)];
  if (!cost || !affords(cost)) return false;
  for (const [m, n] of Object.entries(cost)) G.mats[m] -= n;
  gain(id);
  shelf();
  return true;
}
/** The camp's shelf: what the party has, and what it is short of. */
function shelf() {
  const over = $('.over');
  over.className = 'over is-on is-shelf';
  const row = ([id, t]) => {
    const have = steps(id), cost = t.make?.[have], can = cost && affords(cost);
    if (!t.make) return `<div class="slot${have ? '' : ' is-empty'}"><img src="${art(`equipment/${t.art}`)}" alt=""><div><b>${have ? t.name : 'Not found yet'}</b><p>${have ? `${t.who} ${t.gain}` : 'In the Old Wood'}</p></div></div>`;
    const bill = cost ? Object.entries(cost).map(([m, n]) => `<span class="${G.mats[m] >= n ? 'is-met' : ''}">${icon(m)}<b>${Math.min(G.mats[m], 99)}/${n}</b><small>${MATS[m].from}</small></span>`).join('') : '';
    return `<div class="slot${have ? '' : ' is-new'}"><img src="${art(`equipment/${t.art}`)}" alt=""><div><b>${t.name}<i>${'●'.repeat(have)}${'○'.repeat(3 - have)}</i></b><p>${t.who} ${have && cost ? t.gain.replace(' ', ' more ') : t.gain}</p>${bill ? `<div class="bill">${bill}</div>` : ''}</div>${cost ? `<button data-make="${id}" ${can ? '' : 'disabled'}>${have ? 'Improve' : 'Make'}</button>` : '<em>Finished</em>'}</div>`;
  };
  over.innerHTML = `<div class="sheet shelf"><h2>Treasures</h2><div class="pair">${Object.entries(TREASURES).filter(([, t]) => !t.make).map(row).join('')}</div>${Object.entries(TREASURES).filter(([, t]) => t.make).map(row).join('')}</div><small class="hint">Tap anywhere to close</small>`;
  over.onclick = (e) => {
    const b = e.target.closest('button');
    if (b) return void (b.disabled || make(b.dataset.make));
    sheet();
    arrive();
  };
}


// --- Camera: follows the party, a drag looks around, a tap walks.
function bounds() {
  const w = view.clientWidth, h = view.clientHeight;
  return { w, h, x: Math.max(0, W - w), y: Math.max(0, H - h), top: G.later ? TOP : 0 };
}
function aim(now) {
  const b = bounds();
  if (cam.map) {
    cam.tx = (W - b.w) / 2;
    cam.ty = y - b.h / 2;
    return;
  }
  cam.tx = x - b.w / 2;
  cam.ty = y - b.h * 0.52;
  if (now) (cam.x = cam.tx), (cam.y = cam.ty);
}
/** The map: the Forest's full width on screen, dragged up and down. Tap a place to be there. */
const mapZoom = () => view.clientWidth / W;
function openMap(on) {
  if (on && (busy || route)) return;
  cam.map = on;
  cam.hold = false;
  app.classList.toggle('is-map', on);
}
$('.mapkey').onclick = () => {
  sound.tap();
  openMap(!cam.map);
};
let drag = null;
view.addEventListener('pointerdown', (e) => {
  drag = { px: e.clientX, py: e.clientY, x: cam.x, y: cam.y, moved: false };
  view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.px, dy = e.clientY - drag.py;
  if (!drag.moved && Math.hypot(dx, dy) < 9) return;
  drag.moved = cam.hold = true;
  if (!cam.map) cam.x = cam.tx = drag.x - dx;
  cam.y = cam.ty = drag.y - dy / cam.z;
});
view.addEventListener('pointerup', (e) => {
  const d = drag;
  drag = null;
  if (!d || d.moved || busy || route) return;
  const r = view.getBoundingClientRect(), b = bounds();
  const wx = (e.clientX - r.left - b.w / 2) / cam.z + cam.x + b.w / 2, wy = (e.clientY - r.top - b.h / 2) / cam.z + cam.y + b.h / 2;
  let best = null, near = cam.map ? 130 : 96;
  for (const [id, s] of Object.entries(SPOTS)) {
    const reach = Math.hypot(s.x - wx, (s.kind === 'turn' ? s.y : s.y - 24) - wy);
    if (reach < near && (G.later || s.area !== 2) && (G.seen.has(id) || s.landmark)) (best = id), (near = reach);
  }
  // A gate can be tapped itself: walk to it on the way to what it hides.
  for (const g of EDGES) {
    if (!g.gate || G.open.has(g.gate.id)) continue;
    const reach = Math.hypot(g.gate.x - wx, g.gate.y - 30 - wy);
    if (reach < Math.min(near, cam.map ? 80 : 60) && holes.some((h) => Math.hypot(h.x - g.gate.x, h.y - g.gate.y) < h.to)) (best = g.from === at ? g.to : g.gate.from ? (at === g.gate.from ? g.from : g.to) : g.to), (near = reach);
  }
  openMap(false);
  if (!best) return;
  if (!G.seen.has(best)) return toast('No path there yet');
  const ring = el(`<i class="ring" style="left:${SPOTS[best].x}px;top:${SPOTS[best].y}px"></i>`);
  sparks.append(ring);
  setTimeout(() => ring.remove(), 500);
  goTo(best);
});
$('.home').onclick = goHome;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (route) walk(dt);
  if (growing) drawPaper();
  if (!cam.hold) aim(false);
  const b = bounds();
  if (cam.map) {
    // The bars top and bottom cover some of the land, so the map may be pulled clear of them.
    const half = b.h / 2 / mapZoom();
    cam.ty = Math.max(b.top + half - 130 - b.h / 2, Math.min(H - half + 210 - b.h / 2, cam.ty));
  } else {
    cam.tx = Math.max(0, Math.min(b.x, cam.tx));
    cam.ty = Math.max(b.top, Math.min(b.y, cam.ty));
  }
  const pace = Math.min(1, dt * (route?.dash || cam.map ? 13 : 7));
  cam.z += ((cam.map ? mapZoom() : 1) - cam.z) * Math.min(1, dt * 13);
  cam.x += (cam.tx - cam.x) * pace;
  cam.y += cam.slow ? Math.min(cam.ty - cam.y, dt * 900) : (cam.ty - cam.y) * pace;
  world.style.transform = `translate3d(${b.w / 2 - cam.z * (cam.x + b.w / 2)}px, ${b.h / 2 - cam.z * (cam.y + b.h / 2)}px, 0) scale(${cam.z})`;
  if (G.party.length) placeWalkers(dt);
  requestAnimationFrame(frame);
}
build();
drawPaper();
pick();
aim(true);
requestAnimationFrame(frame);

// For the play-through check only.
window.forest = { G, SPOTS, EDGES, TREASURES, begin, later, shelf, make, openMap, cam, waiting, ready, goTo, trip, idle: () => !busy && !route, here: () => ({ at, stand: stand && (stand.id ?? stand.gate) }), press: () => $('.key.is-on') && ($('.key').click(), true), over: () => $('.over.is-on h2')?.textContent, tapOver: (i) => document.querySelectorAll('.over button')[i].click() };
