// Builds the test Camp into one file: node art/concepts/camp-walkers/build.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const uri = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;
const art = Object.fromEntries(readdirSync(resolve(here, 'art')).map((f) => [f.slice(0, -4), uri(resolve(here, 'art', f))]));
const game = {
  today: 'campaign/camp', 'big-cinder': 'heroes/cinder', 'big-riptide': 'heroes/starters/riptide', 'big-sprig': 'heroes/starters/sprig', 'big-pixie': 'heroes/pixie',
  'big-crag': 'heroes/starters/Crag', 'big-coil': 'heroes/coil', 'big-tinker': 'heroes/doodles/tinker',
  heart: 'equipment/dragonheart', bramble: 'equipment/shield', amber: 'equipment/emberheart', stone: 'equipment/sword',
  ...Object.fromEntries(readdirSync(resolve(root, 'art/campaign/icons/tabs')).filter((f) => f.endsWith('.png')).map((f) => [`tab-${f.slice(0, -4)}`, `campaign/icons/tabs/${f.slice(0, -4)}`])),
};
for (const [k, p] of Object.entries(game)) art[k] = uri(resolve(root, 'art', `${p}.png`));

// The fire and the materials are the ones already drawn for the Camp and the Forest.
const camp = readFileSync(resolve(root, 'src/view/campaign/CampScene.tsx'), 'utf8').replace(/\r\n/g, '\n');
const cut = (s, from, to) => s.slice(s.indexOf(from), s.indexOf(to, s.indexOf(from)));
const fire = cut(camp, 'const FLAME_FRAMES', 'function pixels').replace(': Record<string, string>', '');
const forest = readFileSync(resolve(here, '../explore-forest/main.js'), 'utf8').replace(/\r\n/g, '\n');
const mats = `${cut(forest, 'const MATS', '\n};')}\n};`;

const page = readFileSync(resolve(here, 'index.html'), 'utf8')
  .replace('/*CSS*/', () => readFileSync(resolve(here, 'camp.css'), 'utf8'))
  .replace('/*JS*/', () => `const ART = ${JSON.stringify(art)};\n${fire}\n${mats}\n${readFileSync(resolve(here, 'camp.js'), 'utf8')}`);
writeFileSync(resolve(here, 'camp-walkers.html'), page);
console.log('camp-walkers.html', Math.round(page.length / 1024), 'KB', Object.keys(game).filter((k) => k.startsWith('tab')).join(' '));
