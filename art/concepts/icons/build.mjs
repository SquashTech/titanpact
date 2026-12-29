// The icon styles side by side on the game's own screens: node art/concepts/icons/build.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const png = (f) => `data:image/png;base64,${readFileSync(resolve(here, 'shots', f)).toString('base64')}`;
const svg = (k, n) => `data:image/svg+xml;base64,${readFileSync(resolve(here, k, `${n}.svg`)).toString('base64')}`;
const ROWS = [['camp', 'The Camp'], ['treasures', 'Treasures'], ['trail', 'The map'], ['shop', 'The Shop'], ['ess', 'Essence']];
const COLS = [['now', 'Now'], ['a', 'A · Glossy'], ['b', 'B · Tokens']];
const all = readdirSync(resolve(here, 'a'), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => resolve(e.parentPath, e.name).slice(resolve(here, 'a').length + 1, -4).replaceAll('\\', '/'));
const set = (k, t) => `<section><h3>${t}</h3><div class="set">${all.map((n) => `<img src="${svg(k, n)}" alt="">`).join('')}</div></section>`;
writeFileSync(resolve(here, 'icons.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Icon styles</title><style>
*{box-sizing:border-box;margin:0}body{background:#e9edf3;color:#1d2838;font:900 16px 'Segoe UI',system-ui,sans-serif;padding:20px 0 50px}h1,h2{padding:0 20px}h1{font-size:24px}h2{font-size:20px;padding-block:24px 10px}
.row{display:flex;gap:16px;overflow-x:auto;padding:0 20px 12px;scroll-snap-type:x mandatory;scroll-padding:20px}figure{flex:none;scroll-snap-align:start}figcaption{padding-bottom:7px}figure img{display:block;width:340px;border-radius:20px}
.sets{display:flex;flex-wrap:wrap;gap:16px;padding:0 20px}.sets section{flex:1 1 340px;padding:14px;border:3px solid #233041;border-radius:16px;background:#fbe9cd}.set{display:flex;flex-wrap:wrap;gap:12px;padding-top:12px}.set img{width:56px;height:56px}
</style><h1>Icon styles</h1>${ROWS.map(([r, t]) => `<h2>${t}</h2><div class="row">${COLS.map(([k, c]) => `<figure><figcaption>${c}</figcaption><img src="${png(`${r}-${k}.png`)}" alt=""></figure>`).join('')}</div>`).join('')}<h2>Every icon</h2><div class="sets">${set('a', 'A · Glossy')}${set('b', 'B · Tokens')}</div></html>`);
