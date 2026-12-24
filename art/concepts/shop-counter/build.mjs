// Writes index.html, one self-contained page: node art/concepts/shop-counter/build.mjs (the pinned Node 24)
import { readFileSync, writeFileSync } from 'node:fs';
import { encodePng, paintSprite, readSprite } from '../../../src/view/shared/bakeLook.ts';
import { looks } from '../../../src/data/looks.ts';
import { decodePng } from '../../../scripts/art/png.mjs';
const url = (b) => 'data:image/png;base64,' + Buffer.from(b).toString('base64'), uri = (p) => url(readFileSync(p));
const ware = (file, name, lookId, stats) => {
  const png = decodePng('art/heroes/' + file + '.png');
  const px = { data: new Uint8ClampedArray(png.px ?? png.data), width: png.width, height: png.height };
  const l = looks[lookId];
  return { hero: name, look: l.name, price: l.price, paint: l.card ?? l.stops[2], stats, plain: uri('art/heroes/' + file + '.png'), art: url(encodePng(paintSprite(px, l, readSprite(px)), px.width, px.height)) };
};
const wares = [
  ware('starters/fang', 'Fang', 'gilded', [['HP', 15, 214]]),
  ware('starters/riptide', 'Riptide', 'molten', [['ATK', 5, 71], ['INT', 5, 96]]),
  ware('starters/glyph', 'Glyph', 'tidepool', [['MP', 5, 118]]),
  ware('starters/crimson', 'Crimson', 'bubblegum', [['HP', 15, 187]]),
  ware('brimstone', 'Brimstone', 'verdigris', [['DEF', 5, 64]]),
  ware('starters/sylva', 'Sylva', 'prism', [['ATK', 5, 48], ['INT', 5, 88]]),
];
const ic = (n) => uri(`art/campaign/icons/${n}.png`);
const icons = { paint: ic('paint'), box: ic('essenceBox'), nib: uri('art/heroes/doodles/nibbit.png'), shop: ic('tabs/shop'), party: ic('tabs/party'), camp: ic('tabs/camp'), essence: ic('tabs/essence'), book: ic('tabs/sketchbook'), fire: ic('essence/Fire'), water: ic('essence/Water') };
const read = (f) => readFileSync('art/concepts/shop-counter/' + f, 'utf8');
writeFileSync('art/concepts/shop-counter/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Shop</title><style>${read('mock.css')}</style></head><body><h1>Shop</h1><button id="size">Short phone</button><div class="g" id="g"></div><script>const S=${JSON.stringify({ wares, icons })};${read('mock.js')}</script></body></html>`);
