// Writes index.html, one self-contained page: node art/concepts/sketchbook/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const H = 'art/heroes/', uri = (p) => 'data:image/png;base64,' + readFileSync(p).toString('base64');
const D = (s) => s.split(' ').map((x) => { const [id, t, dir] = x.split(':'); return { id, t, a: uri(H + (dir === 't' ? 'titanspawn/' : 'doodles/') + id + '.png') }; });
const P = (place, name, g, gn, gt, foes, drawn, done) => ({ name, bg: uri(`art/locations/${place}.png`), foes: [...D(foes), { id: g, n: gn, t: gt, g: 1, a: uri(H + 'guardians/' + g + '.png') }], drawn, done });
const pages = [
  P('wildsEdge', "Wild's Edge", 'manticore', 'Manticore', 'Basic', 'gnubble:Basic hornlet:Basic pecklet:Basic', 4, 1),
  P('forbiddenForest', 'Forbidden Forest', 'elderBough', 'Elder Bough', 'Nature', 'seedsower:Nature sproutling:Nature:t brambleback:Nature lampkin:Light burrfox:Nature cubling:Nature:t flashbug:Light scribble:Ink', 9),
  P('moltenFoundry', 'Molten Foundry', 'dragon', 'Dragon', 'Fire', 'kindler:Fire emberling:Fire:t rivetWarden:Steel boilerpop:Steel anvil:Steel tinker:Steel', 4),
  P('stormCoast', 'Storm Coast', 'kraken', 'Kraken', 'Water', 'raincaller:Water puddling:Water:t staticrab:Arcane arcling:Arcane:t cairnguard:Nature tidekin:Water sandkeep:Nature', 0),
];
const later = ['Ember Savanna', 'Necropolis', 'Clockwork Vault', 'Holy Sanctum', 'Thunder Aerie', 'Blighted Shrine'];
const ic = (n) => uri(`art/campaign/icons/${n}.png`), hero = (n) => uri(H + n + '.png');
const icons = { paint: ic('paint'), candy: ic('candy'), box: ic('essenceBox'), party: ic('tabs/party'), essence: ic('tabs/essence'), camp: ic('tabs/camp'), shop: ic('tabs/shop'), book: ic('tabs/sketchbook'), items: ic('tabs/items'), boss: ic('boss'), fight: ic('fight') };
const notes = [
  { n: 'New Form', g: 'Evolve a hero', a: hero('gallant'), h: 1, m: 1, r: 'box', c: 1, i: 0, of: 2, ready: 1, t: 'Light' },
  { n: 'Seasoned', g: 'Raise a hero to level 20', a: hero('cinder'), h: 20, m: 20, r: 'candy', c: 2, i: 0, of: 3, ready: 1, t: 'Fire' },
  { n: 'Growing Company', g: 'Rescue five heroes', a: hero('flurry'), h: 3, m: 5, r: 'candy', c: 3, i: 1, of: 3, t: 'Water' },
  { n: 'Sketch Artist', g: 'Sketch 30 Doodles', a: uri(H + 'doodles/scribble.png'), h: 17, m: 30, r: 'paint', c: 100, i: 1, of: 2, t: 'Ink' },
  { n: 'Full Party', g: 'Fill the party to six heroes', a: icons.party, h: 4, m: 6, r: 'box', c: 1, i: 0, of: 1, t: 'Steel' },
  { n: 'Well Equipped', g: 'Give every hero in the party an item', a: icons.items, h: 2, m: 4, r: 'candy', c: 2, i: 0, of: 1, t: 'Basic' },
  { n: 'Fresh Coat', g: 'Dress a hero in a Palette', a: icons.paint, h: 0, m: 1, r: 'candy', c: 1, i: 0, of: 1, t: 'Arcane' },
  { n: 'Second Reading', g: 'Clear a chapter at Rank II', a: icons.boss, h: 0, m: 1, r: 'paint', c: 75, i: 0, of: 1, t: 'Shadow' },
  { n: 'Quill Bested Again', g: "Win Quill's rematch", a: icons.fight, h: 0, m: 1, r: 'box', c: 2, i: 1, of: 3, t: 'Spirit' },
];
const readers = [['dawn', 'Light', 1], ['greta', 'Steel'], ['fitz', 'Arcane'], ['brand', 'Fire'], ['barnaby', 'Water'], ['corvin', 'Shadow'], ['fern', 'Nature'], ['edith', 'Spirit']].map(([id, t, won]) => ({ n: id[0].toUpperCase() + id.slice(1), t, won, a: uri(`art/readers/${id}.png`), e: uri(`art/campaign/icons/essence/${t}.png`) }));
const css = readFileSync('art/concepts/sketchbook/mock.css', 'utf8'), js = readFileSync('art/concepts/sketchbook/mock.js', 'utf8');
writeFileSync('art/concepts/sketchbook/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sketchbook</title><style>${css}</style></head><body><h1>Sketchbook</h1><div class="g" id="g"></div><script>const S=${JSON.stringify({ pages, later, notes, readers, icons })};${js}</script></body></html>`);
