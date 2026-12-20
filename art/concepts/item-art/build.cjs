// Builds compare.html with every image inlined (node build.cjs).
const fs = require('fs');
const path = require('path');
const here = __dirname;
const root = path.join(here, '..', '..', '..');
const uri = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
const img = (n) => uri(path.join(here, n + '.png'));
const hero = (n) => uri(path.join(root, 'art', 'heroes', n + '.png'));

const ITEMS = ['sword', 'staff', 'ring', 'shield'];
const STYLES = [
  ['old', 'Now', 'The current 32px set, drawn before storybook.'],
  ['a', 'A · Storybook', 'Off the Ursa pick, the heroes’ own rendering: soft shading, dark outline.'],
  ['b', 'B · Sticker', 'Same scale, flat bright colour, one gloss, toy proportions, thick outline.'],
  ['c', 'C · Glowing loot', 'No style anchor: saturated, rim-lit, sparkles. Reads as treasure, less as storybook.'],
];

const RARITY = { common: '#b9b2a0', rare: '#4c9be8', epic: '#a66be0', legendary: '#f0a830', mythic: '#e8463e' };
const heroes = [
  { id: 'aegis', name: 'Aegis', lv: 12, type: '#e8c34a', item: 'shield', iname: 'Oak Buckler', r: 'rare' },
  { id: 'brimstone', name: 'Brimstone', lv: 12, type: '#e8663e', item: 'staff', iname: 'Ember Staff', r: 'epic' },
  { id: 'Widow', name: 'Widow', lv: 11, type: '#7a5ac8', item: null },
];

function card(h) {
  return `<div class="card" style="--type:${h.type}"><img class="spr" src="${hero(h.id)}"><div class="nm">${h.name}<small>Lv ${h.lv}</small></div></div>`;
}

const variants = [
  {
    key: 'A',
    title: 'A · Hanging socket',
    note: 'A big round socket pinned to the card’s bottom edge, its name on a ribbon. An empty seat is a dashed socket that glows when an item is in hand.',
    render: (h, style, state) => `<div class="seat va">${card(h)}
      <div class="sock ${h.item ? '' : 'empty'} ${state}" style="--r:${h.item ? RARITY[h.r] : '#fff'}">${h.item ? `<img src="${img(style + '-' + h.item)}">` : '+'}</div>
      <div class="rib">${h.item ? h.iname : 'Empty'}</div></div>`,
  },
  {
    key: 'B',
    title: 'B · Fused plate',
    note: 'The item is the bottom third of the card: a rarity-coloured band the card’s width, icon and name. Reads as “this hero IS sword-and-hero”.',
    render: (h, style, state) => `<div class="seat vb">${card(h)}
      <div class="plate ${h.item ? '' : 'empty'} ${state}" style="--r:${h.item ? RARITY[h.r] : '#fff'}">${h.item ? `<img src="${img(style + '-' + h.item)}"><span>${h.iname}</span>` : '<span>Empty seat</span>'}</div></div>`,
  },
  {
    key: 'C',
    title: 'C · Held badge',
    note: 'A large medallion over the card’s lower-right corner, like a Clash Royale level badge. Keeps the card clean; the name shows on tap.',
    render: (h, style, state) => `<div class="seat vc">${card(h)}
      <div class="medal ${h.item ? '' : 'empty'} ${state}" style="--r:${h.item ? RARITY[h.r] : '#fff'}">${h.item ? `<img src="${img(style + '-' + h.item)}">` : '+'}</div></div>`,
  },
];

const css = `
:root{--ink:#2b2340}
*{box-sizing:border-box}
body{margin:0;padding:20px 16px 60px;font-family:system-ui,sans-serif;background:radial-gradient(circle at 50% 0,#fff6dc,#f3e2b8 70%);color:var(--ink)}
h1{font-size:26px;margin:0 0 4px}h2{font-size:20px;margin:34px 0 4px}p.note{margin:0 0 12px;max-width:640px;font-size:14px;line-height:1.4}
img{image-rendering:pixelated}
.styles{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.style{border:3px solid var(--ink);border-radius:16px;background:#fffaf0;padding:12px;box-shadow:0 4px 0 var(--ink)}
.style b{font-size:16px}.style p{font-size:12.5px;margin:4px 0 10px}
.row{display:flex;gap:8px}
.tile{width:56px;height:56px;border:2.5px solid var(--ink);border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--r) 28%,#fff);box-shadow:inset 0 0 0 2px var(--r)}
.tile img{width:48px;height:48px}.tile img.small{width:48px;height:48px}
.big .tile{width:100px;height:100px}.big .tile img{width:96px;height:96px}
.frame{display:flex;gap:14px;flex-wrap:wrap;padding:16px 12px 22px;border:3px solid var(--ink);border-radius:18px;background:linear-gradient(180deg,#6f5fd0,#5246a8);box-shadow:inset 0 3px 0 rgba(255,255,255,.25),0 5px 0 var(--ink)}
.pick{display:inline-flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}.pick button{font:inherit;font-weight:800;border:2.5px solid var(--ink);border-radius:10px;background:#fffaf0;padding:4px 10px;cursor:pointer}.pick button.on{background:#ffd76a}
.seat{position:relative;width:104px}
.card{position:relative;width:104px;aspect-ratio:3/3.9;border:3px solid var(--ink);border-radius:12px;background:linear-gradient(180deg,color-mix(in srgb,var(--type) 55%,#fff),var(--type));overflow:hidden;box-shadow:0 3px 0 var(--ink)}
.card .spr{position:absolute;left:50%;top:8%;translate:-50% 0;width:84px;height:84px}
.card .nm{position:absolute;left:0;right:0;bottom:0;padding:3px 6px;background:rgba(43,35,64,.85);color:#fff;font-weight:900;font-size:12px;display:flex;justify-content:space-between}
.card .nm small{font-weight:700;opacity:.8}
/* A */
.va{padding-bottom:72px}
.va .sock{position:absolute;left:50%;top:calc(100% - 76px);translate:-50% 0;width:58px;height:58px;border-radius:50%;border:3px solid var(--ink);background:radial-gradient(circle at 50% 35%,#fff,color-mix(in srgb,var(--r) 45%,#fff));box-shadow:inset 0 0 0 3px var(--r),0 3px 0 var(--ink);display:grid;place-items:center;z-index:2;font-size:26px;font-weight:900;color:rgba(255,255,255,.8)}
.va .sock img{width:48px;height:48px}
.va .rib{position:absolute;left:4px;right:4px;bottom:0;text-align:center;font-weight:900;font-size:11.5px;color:#fff;text-shadow:0 1.5px 0 var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* B */
.vb .card{border-radius:12px 12px 0 0;border-bottom:0;box-shadow:none}
.vb .plate{height:46px;border:3px solid var(--ink);border-radius:0 0 12px 12px;background:linear-gradient(180deg,color-mix(in srgb,var(--r) 35%,#fff),color-mix(in srgb,var(--r) 70%,#fff));display:flex;align-items:center;gap:2px;padding:0 4px 0 0;box-shadow:0 3px 0 var(--ink);font-weight:900;font-size:10.5px;line-height:1.05}
.vb .plate img{width:44px;height:44px;flex:none}
.vb .plate span{min-width:0}
/* C */
.vc .medal{position:absolute;right:-10px;bottom:-12px;width:56px;height:56px;border-radius:50%;border:3px solid var(--ink);background:radial-gradient(circle at 50% 35%,#fff,color-mix(in srgb,var(--r) 45%,#fff));box-shadow:inset 0 0 0 3px var(--r),0 3px 0 var(--ink);display:grid;place-items:center;font-size:26px;font-weight:900;color:rgba(255,255,255,.8);z-index:2}
.vc .medal img{width:46px;height:46px}
.vc{margin-bottom:12px}
.empty{border-style:dashed!important;background:rgba(255,255,255,.14)!important;box-shadow:none!important;color:rgba(255,255,255,.85)!important}
.lit{border-color:#ffd76a!important;background:rgba(255,215,106,.35)!important;animation:glow .9s ease-in-out infinite alternate}
@keyframes glow{from{box-shadow:0 0 0 0 rgba(255,215,106,.9)}to{box-shadow:0 0 14px 4px rgba(255,215,106,.9)}}
.repl{animation:wob .5s ease-in-out infinite alternate}.repl::after{content:'✕';position:absolute;inset:0;display:grid;place-items:center;color:#e8463e;font-size:34px;font-weight:900;text-shadow:0 0 0 #fff,-2px 0 #fff,2px 0 #fff,0 2px #fff,0 -2px #fff}
.vb .plate.repl{position:relative}
@keyframes wob{from{rotate:-4deg}to{rotate:4deg}}
.cap{color:#fff;font-weight:800;font-size:12px;width:100%;margin:0 0 -6px}
`;

let html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seat item compare</title><style>${css}</style></head><body>
<h1>One item a seat</h1>
<h2>1 · Item art</h2><p class="note">Four pieces in each style, at the size a seat would draw them. Rarity colour behind each.</p>
<div class="styles">${STYLES.map(([k, t, n]) => `<div class="style"><b>${t}</b><p>${n}</p><div class="row">${ITEMS.map((it, i) => `<div class="tile" style="--r:${Object.values(RARITY)[i + 1]}"><img src="${img(k + '-' + it)}"></div>`).join('')}</div></div>`).join('')}</div>
<h2>2 · The seat’s item under a hero card</h2><p class="note">Each shown in the Roster deck frame. Third hero has an open seat. Pick an art style to see it in place; the second row is the moment an item is in hand (empty glows, a full seat wobbles with a ✕ to show it would be replaced).</p>
<div class="pick" id="pick">${STYLES.slice(1).map(([k, t], i) => `<button data-s="${k}" class="${i === 0 ? 'on' : ''}">${t}</button>`).join('')}</div>
${variants.map((v) => `<h2>${v.title}</h2><p class="note">${v.note}</p>${['a', 'b', 'c'].map((s) => `<div class="frame" data-style="${s}" style="${s === 'a' ? '' : 'display:none'}">${heroes.map((h) => v.render(h, s, '')).join('')}<div class="cap">Item in hand:</div>${heroes.map((h) => v.render(h, s, h.item ? 'repl' : 'lit')).join('')}</div>`).join('')}`).join('')}
<script>document.getElementById('pick').onclick=e=>{const s=e.target.dataset.s;if(!s)return;document.querySelectorAll('#pick button').forEach(b=>b.classList.toggle('on',b.dataset.s===s));document.querySelectorAll('.frame').forEach(f=>f.style.display=f.dataset.style===s?'':'none')}</script>
</body></html>`;
fs.writeFileSync(path.join(here, 'compare.html'), html);
console.log('wrote', (html.length / 1024).toFixed(0) + 'k');
