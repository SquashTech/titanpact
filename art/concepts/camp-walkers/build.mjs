// Builds the test Camp and Quill's scenes, one file each: node art/concepts/camp-walkers/build.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const read = (f) => readFileSync(resolve(here, f), 'utf8').replace(/\r\n/g, '\n');
const uri = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;
const cut = (s, from, to) => s.slice(s.indexOf(from), s.indexOf(to, s.indexOf(from)));

// The fire and the materials are the ones already drawn for the Camp and the Forest.
const fire = cut(read('../../../src/view/campaign/CampScene.tsx'), 'const FLAME_FRAMES', 'function pixels').replace(': Record<string, string>', '');
const mats = `${cut(read('../explore-forest/main.js'), 'const MATS', '\n};')}\n};`;
const shared = `${fire}\n${read('kit.js').replaceAll('export ', '')}\n${read('stage.js')}`;

function page(name, cast, props, game, css, js) {
  const art = {};
  for (const f of readdirSync(resolve(here, 'art'))) if (props.includes(f.slice(0, -4)) || cast.includes(f.split('-')[0])) art[f.slice(0, -4)] = uri(resolve(here, 'art', f));
  for (const [k, p] of Object.entries(game)) art[k] = uri(resolve(root, 'art', `${p}.png`));
  const html = read(name.html)
    .replace('/*CSS*/', () => css.map(read).join('\n'))
    .replace('/*JS*/', () => `const ART = ${JSON.stringify(art)};\n${shared}\n${js}`);
  writeFileSync(resolve(here, name.out), html);
  console.log(name.out, Math.round(html.length / 1024), 'KB');
}

const FOUND = ['dragonheart', 'moonfang', 'warHorn', 'tideShell', 'sunFang', 'graveBell', 'rainChime', 'winterCrown', 'heartwood', 'phoenixPlume', 'manaPrism', 'crest', 'nightKnife', 'emberKnife', 'boots', 'magnetCore', 'moonLocket', 'seraphHalo', 'thornWhip', 'rocTalon', 'spiritLantern', 'mainspring', 'bearClaws', 'voidOrb', 'sling', 'tome', 'boneCrown', 'ring'];
page({ html: 'index.html', out: 'camp-walkers.html' }, ['cinder', 'riptide', 'sprig', 'pixie', 'crag', 'coil', 'tinker'], ['clearing', 'tent', 'bench', 'cart'], {
  bramble: 'equipment/shield', amber: 'equipment/emberheart', stone: 'equipment/sword',
  ...Object.fromEntries(FOUND.map((f, i) => [`t${i}`, `equipment/${f}`])),
  ...Object.fromEntries(['shop', 'party', 'camp', 'essence', 'sketchbook'].map((t) => [`tab-${t}`, `campaign/icons/tabs/${t}`])),
}, ['camp.css'], `${mats}\n${read('camp.js')}`);

page({ html: 'opening.html', out: 'quill-scenes.html' }, ['quill', 'cinder', 'riptide', 'sprig', 'crimson', 'kappa', 'mordax', 'fang'], ['clearing', 'road', 'tent'], {
  painting: 'locations/battle/wildsEdge',
  'big-quill': 'heroes/apprentice/quill', 'big-cinder': 'heroes/cinder', 'big-riptide': 'heroes/starters/riptide', 'big-sprig': 'heroes/starters/sprig',
  'big-crimson': 'heroes/starters/crimson', 'big-kappa': 'heroes/unlocks/kappa', 'big-mordax': 'heroes/mordax', 'big-fang': 'heroes/starters/fang',
  'big-seedsower': 'heroes/doodles/seedsower', 'big-brambleback': 'heroes/doodles/brambleback',
  ...Object.fromEntries(['Fire', 'Water', 'Nature'].map((e) => [`ess-${e}`, `campaign/icons/essence/${e}`])),
}, ['camp.css', 'opening.css'], read('opening.js'));
