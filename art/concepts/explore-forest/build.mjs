// Builds the mock-up into one file: node art/concepts/explore-forest/build.mjs
// props.ts is lifted out of the game's own roadScenery.ts, so the Forest is drawn by the same trees.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(resolve(here, '../../../src/view/run/roadScenery.ts'), 'utf8').replace(/\r\n/g, '\n');
const kit = src.slice(src.indexOf("const INK = '#2b2340'"), src.indexOf('interface Placed')).replace(/let L\b.*= GREEN;/, 'let L: RoadLook = {};');
writeFileSync(resolve(here, 'props.ts'), `type RoadLook = any;\n${kit}\nexport const wear = (look: RoadLook) => { L = look; };\nexport { INK, R, inked, shadow, oak, pine, bush, rock, flowers, tuft, mushroom, stump, sign, riverY, bridge, blob, column, lantern };\n`);
const out = await build({ root: here, configFile: false, logLevel: 'warn', build: { write: false, assetsInlineLimit: 1e9, cssCodeSplit: false, modulePreload: false } });
const files = (Array.isArray(out) ? out[0] : out).output;
const js = files.find((f) => f.type === 'chunk').code.replace(/<\/script/g, '<\\/script');
const css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n');
const page = readFileSync(resolve(here, 'index.html'), 'utf8')
  .replace('</head>', () => `<style>${css}</style>\n</head>`)
  .replace('<script type="module" src="./main.js"></script>', () => `<script type="module">${js}</script>`);
rmSync(resolve(here, 'props.ts'));
writeFileSync(resolve(here, 'explore-forest.html'), page);
console.log('explore-forest.html', Math.round(page.length / 1024), 'KB');
