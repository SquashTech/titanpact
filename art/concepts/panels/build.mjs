// The panel styles side by side on the game's own screens: node art/concepts/panels/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const uri = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;
const vars = {};
const art = (p) => ((vars[p] ??= uri(resolve(root, 'art', `${p}.png`))), `<img data-s="${p}" alt="">`);
const main = readFileSync(resolve(root, 'art/concepts/explore-forest/main.js'), 'utf8').replace(/\r\n/g, '\n');
const MATS = new Function(`${main.slice(main.indexOf('const MATS'), main.indexOf('\n};', main.indexOf('const MATS')) + 3)} return MATS;`)();

const stat = (k, v) => `<b class="stat ${k.toLowerCase()}">${k} ${v}</b>`;
const mat = (m, have, need) => `<div class="mt${have >= need ? ' full' : ''}"><i style="width:${Math.min(100, (have / need) * 100)}%"></i><b>${have}/${need}</b><svg viewBox="0 0 32 32">${MATS[m].svg}</svg></div>`;
const treasure = (name, img, colour, step, gain, mats, can) => `<div class="tr${can ? ' can' : ''}" style="--c:${colour}"><div class="art">${art(`equipment/${img}`)}</div><div class="tx"><div class="nm">${name}<span class="pips">${[0, 1, 2].map((i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('')}</span></div><div>${gain}</div><div class="mats">${mats}</div>${can ? '<button class="mk">Make</button>' : ''}</div></div>`;
const treasures = () => `<div class="dim"></div><div class="dlg"><div class="hd"><b>Treasures</b></div><div class="sums"><span>All heroes</span>${stat('HP', '+15')}${stat('ATK', '+5')}</div><div class="list">
${treasure('Bramble Shield', 'shield', '#7cc36a', 0, stat('DEF', '+5'), mat('bramble', 6, 6), true)}
${treasure('Amber Heart', 'emberheart', '#f2a24a', 1, stat('HP', '+15'), mat('amber', 1, 10) + mat('bramble', 4, 5))}
${treasure('Whetstone', 'sword', '#9fb2d4', 1, stat('ATK', '+5'), mat('iron', 1, 10) + mat('amber', 1, 5))}
</div><div class="hid">${['dragonheart', 'seedOfSpring', 'warHorn', 'moonfang', 'tideShell'].map((k) => `<span>${art(`equipment/${k}`)}</span>`).join('')}</div></div>`;

const icon = (k) => art(`campaign/icons/${k}`);
const trail = () => `<div class="pl" style="left:10px;top:8px;height:34px">Forbidden Forest · Rank I</div><div class="route"><span class="st done">${icon('rest')}</span><span class="st on">${art('heroes/cinder')}</span><span class="st">${icon('fight')}</span><span class="st">${icon('rest')}</span><span class="st">${icon('elite')}</span><span class="st">${icon('fight')}</span><span class="st boss">${icon('boss')}</span></div>
<div class="card"><div class="t"><b>Fight</b></div><div class="l">${[['campaign/icons/paint', 10], ['campaign/icons/essence/Nature', 3], ['campaign/icons/essence/Light', 3]].map(([p, n]) => `<span class="lt">${art(p)}${n}</span>`).join('')}</div><i class="tip"></i></div>`;
const camp = () => `<div class="pl" style="left:10px;top:12px">☰</div><div class="pl cash" style="right:112px;top:12px">${icon('candy')}3</div><div class="pl cash" style="right:10px;top:12px">${icon('paint')}640</div>
<div class="ess">${[['Fire', 320], ['Nature', 90], ['Water', 210], ['Arcane', 0], ['Spirit', 0], ['Steel', 0], ['Light', 40], ['Shadow', 0]].map(([k, n]) => `<div class="${n ? '' : 'no'}">${icon(`essence/${k}`)}${n}</div>`).join('')}</div><div class="gift">${icon('essenceBox')}</div>`;
const road = () => `<div class="sp"><div class="f">${art('heroes/apprentice/quill')}</div><p>Doodles, already! They belong to the Inkmaster: lost drawings he never finished, and every one of them does as he says.</p><span class="w">Quill</span></div><button class="mk go">Fight</button>`;

const STYLES = [['A', 'A · Hero cards'], ['B', 'B · Night and gold'], ['C', 'C · Storybook']];
const shot = (k) => uri(resolve(here, 'shots', `${k}.png`));
const row = (name, bg, now, body) => `<h2>${name}</h2><div class="row"><figure><figcaption>Now</figcaption><div class="ph"><div class="in ${now === 'now-treasures' ? 'old' : ''}" data-b="${now}"></div></div></figure>${STYLES.map(([k, t]) => `<figure><figcaption>${t}</figcaption><div class="ph"><div class="in ${k}" data-b="${bg}">${body()}</div></div></figure>`).join('')}</div>`;
const rows = row('Treasures', 'bg-camp', 'now-treasures', treasures) + row('The map', 'bg-trail', 'now-trail', trail) + row('The Camp', 'bg-camp', 'now-camp', camp) + row('Someone speaking', 'bg-road', 'now-road', road);
const bgs = Object.fromEntries(['bg-camp', 'bg-trail', 'bg-road', 'now-treasures', 'now-trail', 'now-camp', 'now-road'].map((k) => [k, shot(k)]));
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Panel styles</title><style>${readFileSync(resolve(here, 'panels.css'), 'utf8')}</style><h1>Panel styles</h1>${rows}<script>const A=${JSON.stringify(vars)},B=${JSON.stringify(bgs)};document.querySelectorAll('[data-s]').forEach(i=>i.src=A[i.dataset.s]);document.querySelectorAll('[data-b]').forEach(e=>e.style.backgroundImage='url('+B[e.dataset.b]+')')</script></html>`;
writeFileSync(resolve(here, 'panels.html'), html);
console.log(Math.round(html.length / 1024), 'KB');
