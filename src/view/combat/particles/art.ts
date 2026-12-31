/** What a particle is made of: cel-shaded layers from its ink rim (0) to its core (last). */
export interface Material {
  layers: readonly { color: string; /** Share of the radius. */ size: number; /** How much of that share is gone by the end of its life. */ cool?: number; /** Lift, as a share of the radius: a wet highlight. */ lift?: number }[];
  alpha?: number;
  /** Drawn as a licking tongue rather than a ball. */
  tongue?: true;
}

const flame = (colors: readonly [string, string, string, string, string], tongue?: true): Material => ({
  tongue,
  layers: [
    { color: colors[0], size: 1.18 },
    { color: colors[1], size: 1 },
    { color: colors[2], size: 0.8, cool: 0.4 },
    { color: colors[3], size: 0.56, cool: 0.8 },
    { color: colors[4], size: 0.32, cool: 1.1 },
  ],
});

const wet = (rim: string, body: string, light: string, shine: string): Material => ({
  layers: [
    { color: rim, size: 1.2 },
    { color: body, size: 1 },
    { color: light, size: 0.62, lift: 0.18, cool: 0.3 },
    { color: shine, size: 0.24, lift: 0.4, cool: 0.4 },
  ],
});

const puff = (rim: string, body: string, light: string, alpha = 0.85): Material => ({
  alpha,
  layers: [
    { color: rim, size: 1.1 },
    { color: body, size: 0.95 },
    { color: light, size: 0.55, lift: 0.3 },
    { color: light, size: 0 },
  ],
});

/** Drawn in this order, so smoke sits behind flame and flame behind sparks. */
export const MATERIALS = {
  smoke: puff('#2b2230', '#51434f', '#77656c', 0.6),
  dust: puff('#6b5337', '#c4a97f', '#efdfbd'),
  steam: puff('#7fa3b8', '#dcecf4', '#ffffff', 0.7),
  shadow: flame(['#0c0718', '#241539', '#463070', '#7a58bd', '#c9aef7'], true),
  ink: wet('#07081a', '#1c1f49', '#3f4490', '#9aa0e8'),
  fire: flame(['#5c1206', '#e0360c', '#ff7d16', '#ffcb38', '#fffbd2'], true),
  water: wet('#103a7c', '#2f86ea', '#62b4fb', '#e6f6ff'),
  goo: wet('#24380d', '#5f9f22', '#a4e33d', '#f2ffc4'),
  blood: wet('#43060f', '#b5142b', '#ec4555', '#ffc4c4'),
  leaf: wet('#1c4a1f', '#46a83f', '#9be26b', '#f0ffd0'),
  light: flame(['#a85c08', '#f0a81c', '#ffd84a', '#fff2a6', '#ffffff']),
  arcane: flame(['#43095f', '#9f25cc', '#dc5df2', '#f8b4ff', '#ffffff']),
  spirit: flame(['#0a434c', '#1f9d92', '#5fdccb', '#bdfff2', '#ffffff'], true),
  steel: wet('#262d38', '#7f8c9d', '#c9d4e1', '#ffffff'),
  ice: wet('#1c5680', '#5fbfe6', '#c3f1ff', '#ffffff'),
  heal: wet('#0f4a26', '#2fae55', '#8ff0a2', '#ffffff'),
} satisfies Record<string, Material>;

export type MaterialId = keyof typeof MATERIALS;
export const MATERIAL_ORDER = Object.keys(MATERIALS) as MaterialId[];

export const ELEMENT_MATERIAL: Record<string, MaterialId> = {
  Fire: 'fire',
  Water: 'water',
  Nature: 'leaf',
  Light: 'light',
  Shadow: 'shadow',
  Arcane: 'arcane',
  Spirit: 'spirit',
  Steel: 'steel',
  Basic: 'dust',
  Ink: 'ink',
};

/** Small pictures. A digit is a layer of the material it is stamped in: 0 the rim, 3 the core. */
export const STAMPS = {
  drop: ['..0..', '.010.', '.010.', '01210', '01210', '01110', '.000.'],
  bubble: ['..000..', '.01110.', '0133110', '0130010', '0100010', '.01110.', '..000..'],
  skull: [
    '...0000000...',
    '.00111222000.',
    '0111122222210',
    '0111222222220',
    '0112222222220',
    '0100022000220',
    '0100022000220',
    '0110022000220',
    '.01222002220.',
    '..012200220..',
    '..012222220..',
    '..010202020..',
    '..012222220..',
    '...00000000..',
  ],
  star: ['...0...', '..030..', '.02320.', '0333330', '.02320.', '..030..', '...0...'],
  leaf: ['....00.', '..00220', '.012210', '0122110', '011110.', '.000...'],
  shard: ['..0..', '.030.', '.0320', '03210', '02110', '.010.', '..0..'],
  bolt: ['...00', '..030', '.0320', '03330', '.0030', '..030', '.030.', '.00..'],
  plus: ['..000..', '..020..', '0002000', '0222220', '0002000', '..020..', '..000..'],
  flake: ['...0...', '.0.3.0.', '..030..', '0330330', '..030..', '.0.3.0.', '...0...'],
  ghost: ['..00000..', '.0122210.', '012222210', '010220010', '010220010', '012222210', '012222210', '012121210', '.0.0.0.0.'],
  up: ['....0....', '...030...', '..03230..', '.0322230.', '032222230', '000121000', '..01210..', '..01210..', '..01110..', '..00000..'],
  down: ['..00000..', '..01210..', '..01210..', '..01210..', '000121000', '032222230', '.0322230.', '..03230..', '...030...', '....0....'],
  feather: ['...00', '..030', '.0320', '.0320', '0320.', '010..', '0....'],
  rune: ['....0....', '...010...', '..01310..', '.0133110.', '013131310', '.0113310.', '..01310..', '...010...', '....0....'],
} satisfies Record<string, readonly string[]>;

export type StampId = keyof typeof STAMPS;
