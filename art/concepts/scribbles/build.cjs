// node build.cjs -> compare.html with every image inlined
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../..');
const b64 = (p) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, p)).toString('base64');
const here = (f) => b64(`art/concepts/scribbles/${f}`);
const arena = b64('art/locations/battle/moltenFoundry.png');
const ember = b64('art/heroes/titanspawn/emberling.png');
const rivet = b64('art/heroes/titanspawn/rivetling.png');
const looks = [
  ['A', 'Bare linework', 'a-line.png', 'See-through: the arena shows inside it.'],
  ['A2', 'Linework on paper', 'a2-paper.png', 'A, its inside filled with page.'],
  ['B', 'Cross-hatched', 'b-hatch.png', 'Pen hatching for shade, no colour.'],
  ['C', 'Half-finished', 'c-half.png', 'Coloured in front, still pencil behind.'],
  ['D', 'Indigo ink', 'd-indigo.png', 'Ink’s own colour, hatched on paper.'],
];
const cards = looks.map(([k, name, f, note]) => `
<section class="look">
  <h2>${k} · ${name}</h2>
  <div class="arena" style="background-image:url(${arena})">
    <img class="spr" src="${here(f)}"><img class="spr" src="${ember}">
  </div>
  <div class="arena" style="background-image:url(${arena})">
    <img class="spr" src="${rivet}"><img class="spr" src="${here(f)}">
  </div>
  <div class="sizes"><img src="${here(f)}" style="width:48px"><img src="${here(f)}" style="width:96px"><img src="${here(f)}" style="width:192px"></div>
  <p>${note}</p>
</section>`).join('');
fs.writeFileSync(path.join(__dirname, 'compare.html'), `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Scribble look</title>
<style>
  body { margin: 0; padding: 16px; background: #f6efdc; color: #2a2118; font: 15px/1.4 system-ui, sans-serif; }
  h1 { margin: 0 0 12px; font-size: 22px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
  .look { background: #fffaf0; border: 3px solid #2a2118; border-radius: 14px; padding: 10px; }
  h2 { margin: 0 0 8px; font-size: 17px; }
  .arena { height: 190px; background-size: cover; background-position: center 70%; border: 2px solid #2a2118; border-radius: 10px; display: flex; align-items: flex-end; justify-content: center; gap: 4px; padding-bottom: 14px; margin-bottom: 8px; image-rendering: pixelated; }
  .spr { width: 132px; height: 132px; image-rendering: pixelated; }
  .sizes { display: flex; align-items: flex-end; gap: 12px; padding: 8px; background: #e9dcb8; border-radius: 10px; }
  .sizes img { image-rendering: pixelated; }
  p { margin: 8px 0 0; font-size: 14px; }
</style></head><body>
<h1>Scribble look</h1>
<div class="grid">${cards}</div>
</body></html>`);
console.log('ok');
