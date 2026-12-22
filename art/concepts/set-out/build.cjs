// node art/concepts/set-out/build.cjs: folds the game's art into index.html so it opens anywhere.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..');
const find = (names) => { for (const n of names) if (fs.existsSync(path.join(root, 'art', n))) return n; throw new Error('missing ' + names.join(', ')); };
const evo = fs.readdirSync(path.join(root, 'art/evolutions')).filter((f) => !/attack|damaged/.test(f));
const hero = (id, form) => find(form ? [`evolutions/${form}.png`] : [`heroes/${id}.png`, `heroes/starters/${id}.png`, `heroes/unlocks/${id}.png`, `evolutions/${evo.find((f) => f.startsWith(id + '-'))}`]);
const art = {
  map: 'locations/map/moltenFoundry.png', hall: 'locations/hall/moltenFoundry.png', dragon: 'heroes/guardians/dragon.png',
  riptide: hero('tidecaller', 'tidecaller-tidecaller'), selkie: hero('selkie'), valor: hero('valor'), crimson: hero('crimson'), kappa: hero('kappa'), mordrax: hero('mordax'),
  fire: 'campaign/icons/essence/Fire.png', steel: 'campaign/icons/essence/Steel.png', water: 'campaign/icons/essence/Water.png', nature: 'campaign/icons/essence/Nature.png',
  dragonheart: 'equipment/dragonheart.png', shield: 'equipment/bastionShield.png', claws: 'equipment/bearClaws.png', caster: 'equipment/boltCaster.png',
};
const uris = Object.fromEntries(Object.entries(art).map(([k, f]) => [k, 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'art', f)).toString('base64')]));
console.log(art);
fs.writeFileSync(path.join(__dirname, 'index.html'), fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8').replace('/*ART*/', JSON.stringify(uris)));
