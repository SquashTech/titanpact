// node build.cjs -> compare.html with every image inlined
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../..');
const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, p)).toString('base64');
const arena = b64('art/locations/battle/moltenFoundry.png');
const heroes = ['cinder', 'aegis'].map((h) => b64(`art/heroes/${h}.png`));
const scribble = b64('art/heroes/doodles/scribble.png');
const lines = ['kindler', 'rivetWarden', 'boilerpop', 'tinker', 'anvil'];
const sprite = (k, d) => b64(k === 'now' ? `art/heroes/doodles/${d}.png` : `art/concepts/doodle-paper/${k}-${d}.png`);
const looks = [
  ['now', 'Current', 'Fully coloured, as shipped.'],
  ['a', 'A · Paper, coloured prop', 'Paper body; only its signature piece keeps colour (torch flame, fuse, plus, lava).'],
  ['b', 'B · Half coloured in', 'Paper body with rough crayon strokes in its colours, outside the lines.'],
  ['c', 'C · Paper recolour (free, code)', 'The current sprite mapped onto paper tones; only glowing pixels keep colour.'],
];
const cards = looks.map(([k, name, note]) => `
<section class="look">
  <h2>${name}</h2>
  <div class="arena" style="background-image:url(${arena})">
    <img class="spr" src="${heroes[0]}"><img class="spr" src="${heroes[1]}"><span class="vs"></span><img class="spr" src="${sprite(k, 'kindler')}"><img class="spr" src="${sprite(k, 'anvil')}">
  </div>
  <div class="arena" style="background-image:url(${arena})">
    <img class="spr" src="${heroes[1]}"><img class="spr" src="${heroes[0]}"><span class="vs"></span><img class="spr" src="${sprite(k, 'boilerpop')}"><img class="spr" src="${scribble}">
  </div>
  <div class="row">${lines.map((d) => `<img src="${sprite(k, d)}">`).join('')}<img src="${scribble}"></div>
  <p>${note}</p>
</section>`).join('');
fs.writeFileSync(path.join(__dirname, 'compare.html'), `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Doodle paper look</title>
<style>
  body { margin: 0; padding: 16px; background: #f6efdc; color: #2a2118; font: 15px/1.4 system-ui, sans-serif; }
  h1 { margin: 0 0 12px; font-size: 22px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(460px, 1fr)); gap: 16px; }
  .look { background: #fffaf0; border: 3px solid #2a2118; border-radius: 14px; padding: 10px; }
  h2 { margin: 0 0 8px; font-size: 17px; }
  .arena { height: 150px; background-size: cover; background-position: center 70%; border: 2px solid #2a2118; border-radius: 10px; display: flex; align-items: flex-end; justify-content: center; gap: 2px; padding-bottom: 10px; margin-bottom: 8px; }
  .spr { width: 96px; height: 96px; image-rendering: pixelated; }
  .vs { width: 28px; }
  .row { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px; background: #c88e6a; border-radius: 10px; }
  .row img { width: 72px; image-rendering: pixelated; }
  p { margin: 8px 0 0; font-size: 14px; }
</style></head><body>
<h1>Doodle paper look</h1>
<div class="grid">${cards}</div>
</body></html>`);
console.log('ok');
