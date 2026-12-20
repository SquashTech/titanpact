const V = '../vibrant/';
const R1 = './r1/';
const typeBatch = (dir, title, heroes) => ({
  title,
  heroes: heroes.map(([id, name, note, seeds = [11, 29]]) => ({
    name,
    note,
    today: `./${dir}/${id}-0.png`,
    takes: seeds.map((seed) => ({ src: `./${dir}/${id}-s${seed}.png`, label: `seed ${seed}` })),
  })),
});
const frameBatch = (title, ids) => ({ title, heroes: ids.map((id) => ({ name: id, today: './picks/' + id + '.png', takes: [{ src: './frames/' + id + '-attack.png', label: 'attack' }, { src: './frames/' + id + '-hurt.png', label: 'hurt' }] })) });
window.BATCHES = [
  frameBatch('frames b9', ['packAlpha', 'ursa', 'coil', 'vex', 'kong', 'mellow']),
  frameBatch('frames b8', ['scallywag', 'ronin', 'ferra', 'forgewright', 'steamColossus', 'rex', 'patch', 'abacus', 'whirr']),
  frameBatch('frames b7', ['revenant', 'sorrow', 'dread', 'kitsu', 'totem', 'keen', 'ironWarden', 'valor', 'gallant']),
  frameBatch('frames b6', ['folio', 'thane', 'trove', 'mindweaver', 'lucius', 'trance', 'drift', 'motley', 'koan']),
  frameBatch('frames b5', ['widow', 'marrow', 'nightshade', 'jinx', 'murk', 'rook', 'runescribe', 'zenith', 'pixie']),
  frameBatch('frames b4', ['tixwick', 'morel', 'lotus', 'dawnwarden', 'aegis', 'empyrean', 'carillon', 'hart', 'aurum']),
  frameBatch('frames b3', ['crag', 'sentinel', 'slate', 'scree', 'dune', 'cairn', 'wildOracle', 'mordax', 'hollowbark']),
  frameBatch('frames b2', ['rimehold', 'tusk', 'hush', 'stormRanger', 'tempest', 'skyshear', 'nimbus', 'kite', 'raiju']),
  frameBatch('frames b1', ['tidecaller', 'pincer', 'leviathan', 'nautilus', 'kappa', 'selkie', 'glacialWarden', 'rime', 'cube']),
  frameBatch('fire frames', ['cinderKnight', 'crimson', 'brimstone', 'drake', 'ashwing', 'tinder']),
  typeBatch('beast', 'Beast', [
    ['packAlpha', 'Fang', ''], ['ursa', 'Ursa', ''], ['coil', 'Coil', ''], ['vex', 'Vex', ''], ['kong', 'Kong', ''], ['mellow', 'Mellow', ''],
  ]),
  typeBatch('mech', 'Mech', [
    ['forgewright', 'Clockwork', ''], ['steamColossus', 'Bellows', '', [11, 29, 47]], ['rex', 'Rex', ''], ['patch', 'Patch', ''], ['abacus', 'Abacus', ''], ['whirr', 'Whirr', ''],
  ]),
  typeBatch('iron', 'Iron', [
    ['ironWarden', 'Warden', ''], ['valor', 'Valor', ''], ['gallant', 'Gallant', ''], ['scallywag', 'Scallywag', ''], ['ronin', 'Ronin', ''], ['ferra', 'Ferra', ''],
  ]),
  typeBatch('spirit', 'Spirit', [
    ['revenant', 'Revenant', '', [11, 29, 47, 83]], ['sorrow', 'Sorrow', ''], ['dread', 'Dread', ''], ['kitsu', 'Kitsu', ''], ['totem', 'Totem', ''], ['keen', 'Keen', '', [11, 29, 47]],
  ]),
  typeBatch('mind', 'Mind', [
    ['mindweaver', 'Reverie', ''], ['lucius', 'Lucius', ''], ['trance', 'Trance', ''], ['drift', 'Drift', ''], ['motley', 'Motley', ''], ['koan', 'Koan', ''],
  ]),
  typeBatch('arcane', 'Arcane', [
    ['runescribe', 'Glyph', ''], ['zenith', 'Zenith', '', [11, 29, 47]], ['pixie', 'Pixie', ''], ['folio', 'Folio', ''], ['thane', 'Thane', ''], ['trove', 'Trove', ''],
  ]),
  typeBatch('shadow', 'Shadow', [
    ['widow', 'Widow', ''], ['marrow', 'Marrow', ''], ['nightshade', 'Nightshade', ''], ['jinx', 'Jinx', ''], ['murk', 'Murk', ''], ['rook', 'Rook', ''],
  ]),
  typeBatch('light', 'Light', [
    ['dawnwarden', 'Solace', ''], ['aegis', 'Aegis', ''], ['empyrean', 'Empyrean', ''], ['carillon', 'Carillon', ''], ['hart', 'Argent', ''], ['aurum', 'Aurum', ''],
  ]),
  typeBatch('nature', 'Nature', [
    ['wildOracle', 'Sylva', ''], ['mordax', 'Mordrax', ''], ['hollowbark', 'Hollowbark', ''], ['tixwick', 'Tixwick', ''], ['morel', 'Morel', ''], ['lotus', 'Lotus', ''],
  ]),
  typeBatch('stone', 'Stone', [
    ['crag', 'Crag', ''], ['sentinel', 'Sentinel', '', [11, 29, 47]], ['slate', 'Petra', ''], ['scree', 'Scree', '', [11, 29, 47]], ['dune', 'Dune', ''], ['cairn', 'Cairn', ''],
  ]),
  typeBatch('storm', 'Storm', [
    ['stormRanger', 'Squall', ''], ['tempest', 'Tempest', ''], ['skyshear', 'Skyshear', ''], ['nimbus', 'Nimbus', '', [11, 29, 47]], ['kite', 'Kite', ''], ['raiju', 'Raiju', ''],
  ]),
  typeBatch('frost', 'Frost', [
    ['glacialWarden', 'Flurry', ''], ['rime', 'Rime', ''], ['cube', 'Floe', ''], ['rimehold', 'Igloo', ''], ['tusk', 'Tusk', ''], ['hush', 'Hush', ''],
  ]),
  typeBatch('water', 'Water', [
    ['tidecaller', 'Riptide', 'Both pass: compact, tail curled, face reads. 29 is the cleaner of the two.'],
    ['pincer', 'Pincer', '47 passes (claws held low). 11 and 29 fail: the raised claw touches the top edge.', [11, 29, 47]],
    ['leviathan', 'Leviathan', 'Both pass: a friendly sea serpent in a splash; the splash reaching the edge is an effect, not the body.'],
    ['nautilus', 'Nautilus', 'Both pass, both very cute. 29 is the rounder.'],
    ['kappa', 'Kappa', 'All three pass the checks but stay lanky: this source resists the chibi push. Your call whether any is cartoony enough.', [11, 29, 47]],
    ['selkie', 'Selkie', '47 and 83 pass: chibi, both hands cupping the water. 83 reads as bare skin under the cloak at this size; 47 is safer. 11 and 29 fail: grown-up proportions, grey, one hand hidden.', [11, 29, 47, 83]],
  ]),
  typeBatch('fire', 'Fire', [
    ['cinderKnight', 'Cinder', 'Both pass: spear gripped, shield on the arm, face reads. 29 has the clearer grip.'],
    ['crimson', 'Crimson', '29 passes. 11 fails: the hood shadow hides her face.'],
    ['brimstone', 'Brimstone (spooky-cute)', '47 passes (wings tucked, clear margin). 11 and 29 fail: a wing and claws touch the edge.', [11, 29, 47]],
    ['drake', 'Drake', '29 passes, centred. 11 passes, its wingtips close to the sides.'],
    ['ashwing', 'Ashwing', '47 passes (compact, clear margin). 11 and 29 fail: wings and tail run to the sides.', [11, 29, 47]],
    ['tinder', 'Tinder', '47 and 83 pass: face clear, a small puff of fire, fists drawn. 11 and 29 fail: the flame covers her face.', [11, 29, 47, 83]],
  ]),
  {
    title: 'Round 1 · style lock: A gentle, B chibi',
    heroes: [
      ['drake', 'Drake', 'B. A clips its right wing on the canvas edge; B is centred, rounder, with a cream belly.'],
      ['hollowbark', 'Hollowbark', 'B. Both stay busy with leaf specks, but B reads as a friendly tree at a glance.'],
      ['dawnwarden', 'Solace', 'B, narrowly. Both are good; B is the more consistent chibi.'],
      ['pixie', 'Pixie', 'B. A touches the top and bottom edges and its legs tangle; B is clean.'],
      ['sorrow', 'Sorrow (spooky-cute)', 'B. Cuter face, teal flames; its left arm brushes the edge in both.'],
      ['steamColossus', 'Bellows', 'B, but weak: both stay a murky dark brown. A dark-palette source needs its colours lifted.'],
    ].map(([id, name, note]) => ({
      name,
      note,
      today: `${R1}${id}-0.png`,
      takes: [{ src: `${R1}${id}-a.png`, label: 'A' }, { src: `${R1}${id}-b.png`, label: 'B' }],
    })),
  },
  {
    title: 'Round 0 · the ten samples',
    heroes: [
      ['valor', 'Valor'], ['ursa', 'Ursa'], ['kong', 'Kong'], ['crag', 'Crag'], ['kitsu', 'Kitsu'],
      ['tempest', 'Tempest'], ['clockwork', 'Clockwork'], ['widow', 'Widow', true], ['revenant', 'Revenant', true], ['nightshade', 'Nightshade', true],
    ].map(([id, name, spooky]) => ({
      name,
      today: `${V}${id}-0.png`,
      takes: [{ src: `${V}${id}-c1.png`, label: 'cartoony' }, ...(spooky ? [{ src: `${V}${id}-s1.png`, label: 'spooky-cute' }] : [])],
    })),
  },
];
