// A throwaway: is the Forbidden Forest fun to wander? Tap to walk, fog as blank paper, fights faked as lost HP.
import './explore.css';
import { W, H, SPOTS, EDGES, GATE_ART, drawLand, gateOf } from './land.js';

const files = import.meta.glob(['../../heroes/{cinder,cinderattack,cinderdamaged}.png', '../../heroes/starters/{riptide,sprig,fang,Crag}{,attack,damaged}.png', '../../heroes/unlocks/carillon{,attack,damaged}.png', '../../heroes/guardians/elderBough{,attack,damaged}.png', '../../heroes/doodles/{seedsower,burrfox,flashbug,brambleback}{,attack,damaged}.png', '../../heroes/titanspawn/{sproutling,cubling}{,attack,damaged}.png', '../../readers/dawn.png', '../../equipment/{briarSpear,dawnbell,heartLocket,bow}.png', '../../campaign/icons/{paint,fight,rest,essenceBox}.png'], { eager: true, query: '?inline', import: 'default' });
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
  elderBough: { name: 'Elder Bough', el: 'Nature', at: 'heroes/guardians/elderBough' },
};
const ITEM = { briarSpear: 'Briar Spear', dawnbell: 'Dawnbell', heartLocket: 'Heart Locket', bow: 'Bow' };
const COLOUR = { Fire: '#ff6a4a', Water: '#4aa8f0', Nature: '#52b84a', Light: '#f6c84a', Basic: '#c9b48a' };
const BEATS = { Fire: 'Nature', Nature: 'Water', Water: 'Fire' };
const PASSED = {
  brambles: { name: 'Brambles', shut: 'Too thick to push through. Fire would clear them.', go: 'Burn them!' },
  deep: { name: 'Deep water', shut: 'Something shines on the island. A Water hero could swim out.', go: 'Swim out!' },
  vine: { name: 'A withered vine', shut: 'It once reached the ledge. A Nature hero could wake it.', go: 'Wake it!' },
  dark: { name: 'The dark hollow', shut: 'Too dark to walk into. A Light hero could chase it off.', go: 'Light it up!' },
  log: { name: 'A leaning trunk', shut: "It's braced from the far side. Someone over there could push it down.", go: 'Push it over!' },
  rank2: { name: 'A sealed gate', shut: 'The Forest goes on past here. Rank II would open it.', go: '' },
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
const hero = (id, level) => ({ id, ...HERO[id], hp: 100, level });
const G = { party: [], level: 8, items: [], paint: 0, trip: 1, seen: new Set(), open: new Set(), found: new Set(), freed: new Set(), beaten: new Set(), rested: false, sealed: false, met: false };
let at = 'home', x = SPOTS.home.x, y = SPOTS.home.y, stand = null, busy = true, route = null;
const trail = [];
const cam = { x: 0, y: 0, tx: 0, ty: 0, hold: false };

// --- The page.
const app = $('#app');
app.innerHTML = `
<div class="view"><div class="world" style="width:${W}px;height:${H}px">
  <div class="land">${drawLand()}</div><div class="gates"></div><canvas class="paper"></canvas><div class="nexts"></div><div class="things"></div><div class="walkers"></div><div class="sparks"></div>
</div></div>
<div class="top"><span class="pill">Forbidden Forest</span><span class="pill purse"></span><button class="pill home">Go home</button></div>
<div class="pack"></div>
<div class="toast"></div>
<div class="dock"><div class="say"></div><div class="team"></div><button class="key"><i></i><b></b></button></div>
<div class="over"></div>`;
const view = $('.view'), world = $('.world'), things = $('.things'), walkers = $('.walkers'), sparks = $('.sparks');

// --- Unseen land is blank paper, coloured in as the party reaches it.
const SCALE = 0.5;
const paper = $('.paper');
paper.width = W * SCALE;
paper.height = H * SCALE;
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
    const g = ink.createRadialGradient(h.x * SCALE, h.y * SCALE, h.r * SCALE * 0.62, h.x * SCALE, h.y * SCALE, h.r * SCALE);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ink.fillStyle = g;
    ink.fillRect((h.x - h.r) * SCALE, (h.y - h.r) * SCALE, h.r * 2 * SCALE, h.r * 2 * SCALE);
  }
}

// --- What stands at each spot, and what bars the paths.
const nodes = new Map();
const sprite = (h, cls = '') => `<img class="${cls}${h.right ? ' is-right' : ''}" src="${art(h.at)}" alt="${h.name}">`;
const FIRE = '<svg class="flame" viewBox="0 0 60 60"><path d="M8 52 L52 44 M8 44 L52 52" stroke="#2b2340" stroke-width="11" stroke-linecap="round"/><path d="M8 52 L52 44 M8 44 L52 52" stroke="#9a6a3c" stroke-width="6" stroke-linecap="round"/><g class="lick"><path d="M30 4 C36 16 48 22 44 36 C42 45 18 45 16 36 C13 26 26 20 30 4Z" fill="#ff7a2e" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M31 20 C34 27 39 30 37 37 C35 42 24 42 23 37 C22 31 29 28 31 20Z" fill="#ffe066"/></g></svg>';
function build() {
  things.innerHTML = '';
  nodes.clear();
  for (const [id, s] of Object.entries(SPOTS)) {
    let inner = '';
    if (s.kind === 'fight') inner = `<div class="foes">${s.foes.map((f) => sprite(HERO[f], 'foe')).join('')}</div>`;
    else if (s.kind === 'rescue') inner = `<div class="foes">${sprite(HERO[s.hero], 'lost')}</div>`;
    else if (s.kind === 'boss') inner = `<div class="foes">${sprite(HERO.elderBough, 'guardian')}</div>`;
    else if (s.kind === 'find') inner = `<img class="treat" src="${art(s.item ? `equipment/${s.item}` : 'campaign/icons/paint')}" alt="">`;
    else if (s.kind === 'rest') inner = FIRE;
    else if (s.kind === 'talk') inner = `<img class="reader" src="${art('readers/dawn')}" alt="Dawn">`;
    else if (s.kind === 'home') inner = '<svg class="tent" viewBox="0 0 90 80"><path d="M45 6 L84 74 H6 Z" fill="#ff9a4a" stroke="#2b2340" stroke-width="4" stroke-linejoin="round"/><path d="M45 6 L62 74 H28 Z" fill="#e8743a" stroke="#2b2340" stroke-width="3" stroke-linejoin="round"/><path d="M45 36 L54 74 H36 Z" fill="#4a2a3a"/></svg>';
    const node = el(`<div class="spot is-${s.kind}${s.landmark ? ' is-landmark' : ''}${s.tough ? ' is-tough' : ''}" style="left:${s.x}px;top:${s.y}px;z-index:${Math.round(s.y)}">${inner}</div>`);
    things.append(node);
    nodes.set(id, node);
    if (G.seen.has(id)) node.classList.add('is-seen');
  }
  drawGates();
  refresh();
}
function drawGates() {
  $('.gates').innerHTML = EDGES.filter((e) => e.gate).map(({ gate: g }) => {
    if (g.id === 'log') return `<div class="gate" style="left:${g.x}px;top:${g.y - 36}px"><svg class="log${G.open.has('log') ? ' is-down' : ''}" viewBox="0 0 30 86"><rect x="3" y="3" width="24" height="80" rx="9" fill="#a0603a" stroke="#2b2340" stroke-width="4"/><path d="M11 14 V70 M19 20 V60" stroke="#6e3f26" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="15" cy="10" rx="10" ry="5" fill="#e2b26a" stroke="#2b2340" stroke-width="3"/></svg></div>`;
    return `<div class="gate" data-gate="${g.id}" style="left:${g.x}px;top:${g.y}px"><svg viewBox="0 0 120 100" width="120" height="100">${GATE_ART[g.id][G.open.has(g.id) ? 1 : 0]}</svg></div>`;
  }).join('');
}
/** Beaten, freed and found things leave the ground. */
function refresh() {
  for (const [id, node] of nodes) node.classList.toggle('is-gone', done(id) && !['rest', 'talk', 'home'].includes(SPOTS[id].kind));
  nodes.get('fire').classList.toggle('is-out', G.rested);
  $('.purse').innerHTML = `<img src="${art('campaign/icons/paint')}" alt="Paint"><b>${G.paint}</b>`;
  $('.pack').innerHTML = G.items.map((i) => `<span><img src="${art(`equipment/${i}`)}" alt="${ITEM[i]}"></span>`).join('');
  team();
}
const done = (id) => {
  const s = SPOTS[id];
  return s.kind === 'fight' ? G.beaten.has(id) : s.kind === 'rescue' ? G.freed.has(id) : s.kind === 'boss' ? G.sealed : s.kind === 'find' ? G.found.has(id) : true;
};

// --- The party.
const standing = () => G.party.filter((h) => h.hp > 0);
const lvl = () => Math.floor(G.level);
function verdict(h, foes) {
  const up = foes.some((f) => BEATS[h.el] === f), down = foes.some((f) => BEATS[f] === h.el);
  return up && !down ? 'up' : down && !up ? 'down' : '';
}
const foesOf = (s) => (s.kind === 'boss' ? ['elderBough'] : s.kind === 'rescue' ? [s.hero] : s.foes);
function team(foes) {
  $('.team').innerHTML = G.party.map((h) => {
    const v = foes ? verdict(h, foes.map((f) => HERO[f].el)) : '';
    return `<div class="card${h.hp <= 0 ? ' is-down' : ''}" style="--el:${COLOUR[h.el]}">${v ? `<em class="is-${v}">${v === 'up' ? '▲' : '▼'}</em>` : ''}<img src="${art(h.at)}" alt="${h.name}"><small>${lvl()}</small><u><s style="width:${Math.max(0, h.hp)}%;background:${h.hp > 50 ? '#4cc257' : h.hp > 22 ? '#f2b63a' : '#ee5a4a'}"></s></u></div>`;
  }).join('');
}
function dressWalkers() {
  walkers.innerHTML = '';
  for (const h of G.party) walkers.append(el(`<div class="walker"><span>${sprite(h)}</span></div>`));
}
function placeWalkers() {
  const order = [...G.party].sort((a, b) => (b.hp > 0) - (a.hp > 0));
  order.forEach((h, i) => {
    const node = walkers.children[G.party.indexOf(h)];
    const back = i === 0 ? { x, y } : trail[Math.max(0, trail.length - 1 - i * 7)] ?? { x, y };
    const spread = i === 0 ? 0 : (i % 2 ? -1 : 1) * 34;
    node.style.transform = `translate(${back.x + (route ? 0 : spread)}px, ${back.y}px)`;
    node.style.zIndex = Math.round(back.y);
    node.classList.toggle('is-walking', !!route);
    node.classList.toggle('is-down', h.hp <= 0);
    if (i > 0 ? Math.abs(back.x - (node.px ?? back.x)) > 0.2 : Math.abs(x - (node.px ?? x)) > 0.2) node.classList.toggle('is-flipped', back.x > node.px !== !!h.right);
    node.px = back.x;
  });
}

// --- Walking. A path stops short at whatever bars it; walking back is always allowed.
const barred = (e, from) => e.gate && !G.open.has(e.gate.id) ? e.gate : null;
const blocks = (id) => !done(id);
/** Who here could open a gate, coming at it from `side`. */
const opener = (g, side) => (g.from ? side === g.from && G.party[0] : G.party.find((h) => h.el === g.needs && h.hp > 0));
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
const STOP_SHORT = { fight: 78, rescue: 78, boss: 132, find: 0, rest: 58, talk: 66, turn: 0, home: 0, deeper: 40 };
function goTo(to) {
  if (busy) return;
  sound.tap();
  const legs = to === at && !stand ? [] : way(to);
  let pts = stand ? [...stand.back] : [];
  // Standing before the very thing tapped: nothing to walk.
  if (stand && ((stand.id === to && blocks(to)) || (stand.gate && legs[0] && barred(legs[0].e)?.id === stand.gate))) return;
  // Going on along the same path: only what is left of it.
  let walked = 0;
  if (stand && legs[0]?.e === stand.edge) (pts = []), (walked = stand.run.length);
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
    pts.push(...run.slice(walked));
    walked = 0;
    if (end) break;
    reach = next;
  }
  if (!pts.length) return arrive();
  route = { pts, i: 0, reach, end };
  stand = null;
  cam.hold = false;
  hush();
}
let stepAt = 0;
function walk(dt) {
  let d = dt * (fast ? 4000 : 190);
  while (route && d > 0) {
    const p = route.pts[route.i];
    if (!p) {
      const { end, reach } = route;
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
  if (stand?.gate) return meetGate(stand);
  const id = stand?.id ?? at, s = SPOTS[id];
  if (!stand) reveal(s.x, s.y, s.kind === 'turn' ? 130 : 150);
  else reveal(s.x, s.y, 120);
  if (['fight', 'rescue', 'boss'].includes(s.kind) && !done(id)) {
    const foes = foesOf(s);
    team(foes);
    if (s.kind === 'boss') say(`The Guardian · Lv ${s.level}`, 'Elder Bough has the whole Forest behind it.');
    else if (s.kind === 'rescue') say(`Inked ${HERO[s.hero].name} · Lv ${s.level}`, `Win, and ${HERO[s.hero].name} walks with you.`);
    else say(`${[...new Set(foes)].map((f) => HERO[f].name).join(' and ')} · Lv ${s.level}`);
    return key('Fight!', () => fight(id));
  }
  if (s.kind === 'find' && !done(id)) return take(id);
  if (s.kind === 'rest') {
    if (G.rested) return say('The campfire', 'Burned down to embers for this trip.');
    say('A campfire', 'Everyone back on their feet. It only burns once a trip.');
    return key('Rest', rest);
  }
  if (s.kind === 'talk') {
    G.met = true;
    return say('Dawn, Reader of Light', G.found.has('hollow') ? '“You lit the hollow! I felt that from here.”' : '“There\'s something in the dark hollow, to the south. It only shows itself to light.”');
  }
  if (s.kind === 'deeper') return say('Deeper in', 'Rank II would be new ground here, not the same road again.');
}
/** A soft ring under every place one walk away. */
function marks() {
  const on = EDGES.filter((e) => e.from === at || e.to === at).map((e) => (e.from === at ? e.to : e.from)).filter((id) => id !== stand?.id && SPOTS[id].kind !== 'deeper');
  $('.nexts').innerHTML = on.map((id) => `<i style="left:${SPOTS[id].x}px;top:${SPOTS[id].y + 4}px"></i>`).join('');
}
function meetGate(st) {
  const g = gateOf(st.gate), text = PASSED[g.id];
  const able = opener(g, st.start);
  say(text.name, able ? '' : text.shut);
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
  if (s.item) G.items.push(s.item);
  if (s.paint) G.paint += s.paint;
  sound.find();
  burst(s.x, s.y - 26, '#ffd84a', 18);
  toast(`<img src="${art(s.item ? `equipment/${s.item}` : 'campaign/icons/paint')}" alt="">${s.item ? ITEM[s.item] : `${s.paint} Paint`}`);
  refresh();
  if (s.lookout) {
    await wait(700);
    toast('You can see the whole Forest from here');
    for (const spot of Object.values(SPOTS)) if (spot.kind !== 'deeper') reveal(spot.x, spot.y, 128);
  }
}
async function rest() {
  G.rested = true;
  sound.open();
  for (const h of G.party) {
    h.hp = 100;
    hop(node(h));
  }
  burst(SPOTS.fire.x, SPOTS.fire.y - 30, '#ff9a4a', 20);
  refresh();
  await wait(500);
}
/** HP a fight costs: fewer heroes, a lower level or a bad element all make it dearer; items and exploring make it cheaper. */
function toll(s) {
  const foes = foesOf(s).map((f) => HERO[f].el), up = standing();
  const total = s.base * (s.level / G.level) ** 2 * (1 - 0.1 * G.items.length);
  return up.map((h) => ({ h, hp: (total / up.length) * { up: 0.6, down: 1.5, '': 1 }[verdict(h, foes)] }));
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
  const s = SPOTS[id], spot = nodes.get(id), foes = [...spot.querySelectorAll('.foes img')], names = foesOf(s);
  const share = toll(s), rounds = s.kind === 'boss' ? 5 : 3;
  const pose = (img, h, p) => (img.src = art(h.at + p) || art(h.at));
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
      pose(n.querySelector('img'), p, 'damaged');
      if (lost > 0 && !fast) {
        const num = el(`<b style="left:${n.px}px;top:${parseFloat(n.style.zIndex) - 66}px">${lost}</b>`);
        sparks.append(num);
        setTimeout(() => num.remove(), 700);
      }
    }
    view.animate([{ translate: '0 0' }, { translate: '5px 3px' }, { translate: '-4px -2px' }, { translate: '0 0' }], { duration: 170 });
    team(names);
    await wait(260);
    for (const p of ups) pose(node(p).querySelector('img'), p, '');
    pose(foe, f, '');
  }
  if (!standing().length) return defeat();
  // The last blow.
  for (const f of foes) f.classList.add('is-beaten');
  sound.win();
  burst(s.x, s.y - 40, '#ffd84a', 26);
  await wait(420);
  const was = lvl();
  G.level += s.kind === 'fight' && !s.tough ? 0.5 : 1;
  G.paint += s.kind === 'boss' ? 60 : 10;
  if (s.kind === 'fight') G.beaten.add(id);
  if (s.kind === 'rescue') {
    G.freed.add(id);
    G.party.push(hero(s.hero));
    dressWalkers();
    toast(`${HERO[s.hero].name} is free!`);
  }
  if (lvl() > was) toast(`The party is level ${lvl()}`);
  if (s.kind === 'boss') G.sealed = true;
  refresh();
  await wait(350);
  if (s.kind === 'boss') return ending();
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
  sheet('Back to camp?', ['Everyone heals and the fire is lit again.', 'Paths you opened stay open. Doodles wander back.'], [['Go home', () => trip()], ['Keep exploring', () => sheet()]]);
}
/** A new trip: healed, at the camp, the land as it was left. */
function trip() {
  G.trip += 1;
  G.beaten.clear();
  G.rested = false;
  for (const h of G.party) h.hp = 100;
  start();
}
const missed = () => [
  !G.freed.has('crag') && 'An inked hero is still out by the west bank.',
  !G.freed.has('carillon') && 'An inked hero is still out to the east.',
  !G.found.has('pocket') && 'Brambles by the camp are hiding something.',
  !G.found.has('island') && 'Something shines on the island.',
  !G.found.has('hollow') && 'The dark hollow is still dark.',
  !G.found.has('ledge') && 'Nobody has climbed to the ledge.',
].filter(Boolean);
async function ending() {
  await wait(300);
  const left = missed();
  sheet('Forbidden Forest cleared', left.length ? left.slice(0, 3) : ['There is nothing here you haven\'t found.'], [['Keep exploring', () => { sheet(); onward(); }], ['Try another hero', pick]]);
}
function sheet(title, lines = [], buttons = []) {
  const over = $('.over');
  over.innerHTML = '';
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
  const card = el('<div class="sheet"><h2>Who leads the way?</h2><div class="starters"></div></div>');
  for (const id of ['cinder', 'riptide', 'sprig']) {
    const h = HERO[id];
    const b = el(`<button style="--el:${COLOUR[h.el]}"><img src="${art(h.at)}" alt=""><b>${h.name}</b><small>${h.el}</small></button>`);
    b.onclick = () => begin(id);
    card.querySelector('.starters').append(b);
  }
  over.append(card);
}
function begin(id) {
  audio ??= window.AudioContext ? new AudioContext() : null;
  audio?.resume();
  Object.assign(G, { party: [hero(id), hero('fang')], level: 8, items: [], paint: 0, trip: 1, seen: new Set(), open: new Set(), found: new Set(), freed: new Set(), beaten: new Set(), rested: false, sealed: false });
  holes.length = 0;
  build();
  start();
  glimpse();
}
/** The first look: the Guardian at the far end, then down the Forest to the camp. */
async function glimpse() {
  if (fast) return;
  busy = cam.hold = true;
  cam.x = cam.tx = SPOTS.boss.x - view.clientWidth / 2;
  cam.y = cam.ty = 0;
  await wait(1100);
  cam.slow = true;
  cam.hold = false;
  await wait(1900);
  cam.slow = busy = false;
}
function start() {
  sheet();
  at = 'home';
  ({ x, y } = SPOTS.home);
  y += 20;
  stand = route = null;
  trail.length = 0;
  for (let i = 0; i < 40; i++) trail.push({ x: x - 34 + i * 0.8, y: y + 26 - i * 0.6 });
  dressWalkers();
  for (const node of nodes.values()) node.querySelectorAll('.is-beaten').forEach((f) => f.classList.remove('is-beaten'));
  refresh();
  hush();
  busy = false;
  cam.hold = false;
  aim(true);
  arrive();
}

// --- Camera: follows the party, a drag looks around, a tap walks.
function bounds() {
  const w = view.clientWidth, h = view.clientHeight;
  return { w, h, x: Math.max(0, W - w), y: Math.max(0, H - h) };
}
function aim(now) {
  const b = bounds();
  cam.tx = x - b.w / 2;
  cam.ty = y - b.h * 0.52;
  if (now) (cam.x = cam.tx), (cam.y = cam.ty);
}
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
  cam.x = cam.tx = drag.x - dx;
  cam.y = cam.ty = drag.y - dy;
});
view.addEventListener('pointerup', (e) => {
  const d = drag;
  drag = null;
  if (!d || d.moved || busy || route) return;
  const r = view.getBoundingClientRect(), wx = e.clientX - r.left + cam.x, wy = e.clientY - r.top + cam.y;
  let best = null, near = 96;
  for (const [id, s] of Object.entries(SPOTS)) {
    const reach = Math.hypot(s.x - wx, (s.kind === 'turn' ? s.y : s.y - 24) - wy);
    if (reach < near && (G.seen.has(id) || s.landmark)) (best = id), (near = reach);
  }
  // A gate can be tapped itself: walk to it on the way to what it hides.
  for (const g of EDGES) {
    if (!g.gate || G.open.has(g.gate.id)) continue;
    const reach = Math.hypot(g.gate.x - wx, g.gate.y - 30 - wy);
    if (reach < Math.min(near, 60) && holes.some((h) => Math.hypot(h.x - g.gate.x, h.y - g.gate.y) < h.to)) (best = g.from === at ? g.to : g.gate.from ? (at === g.gate.from ? g.from : g.to) : g.to), (near = reach);
  }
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
  cam.tx = Math.max(0, Math.min(b.x, cam.tx));
  cam.ty = Math.max(0, Math.min(b.y, cam.ty));
  cam.x += (cam.tx - cam.x) * Math.min(1, dt * 7);
  cam.y += cam.slow ? Math.min(cam.ty - cam.y, dt * 900) : (cam.ty - cam.y) * Math.min(1, dt * 7);
  world.style.transform = `translate3d(${-cam.x}px, ${-cam.y}px, 0)`;
  if (G.party.length) placeWalkers();
  requestAnimationFrame(frame);
}
build();
drawPaper();
pick();
aim(true);
requestAnimationFrame(frame);

// For the play-through check only.
window.forest = { G, SPOTS, EDGES, begin, goTo, trip, idle: () => !busy && !route, here: () => ({ at, stand: stand && (stand.id ?? stand.gate) }), press: () => $('.key.is-on') && ($('.key').click(), true), over: () => $('.over.is-on h2')?.textContent, tapOver: (i) => document.querySelectorAll('.over button')[i].click() };
