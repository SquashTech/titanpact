// The land beside the road (docs/road-map.md "Zones"): a Location climbs through its own places,
// bottom to top, each drawn from one kit of flat props in the Location's colours and kept clear of the road.

export type ZoneKind =
  | 'farm'
  | 'river'
  | 'woods'
  | 'meadow'
  | 'rocks'
  | 'thicket'
  | 'glade'
  | 'deadwood'
  | 'graves'
  | 'ruins'
  | 'ash'
  | 'works'
  | 'beach'
  | 'crags'
  | 'clouds'
  | 'crystals'
  | 'garden'
  | 'snow';

export interface RoadLook {
  leaf: readonly [string, string];
  leafHi: string;
  pine: readonly [string, string];
  pineHi: string;
  trunk: string;
  rock: string;
  rockHi: string;
  water: string;
  waterHi: string;
  /** Deck, then rails. */
  bridge: readonly [string, string];
  flowers: readonly string[];
  crystal: readonly string[];
  snow?: boolean;
}

export interface RoadPlace {
  zones: readonly ZoneKind[];
  look: RoadLook;
}

const GREEN: RoadLook = {
  leaf: ['#5fae45', '#4f9a3e'],
  leafHi: '#86cc5e',
  pine: ['#4c9a52', '#3f8a4a'],
  pineHi: '#6cb866',
  trunk: '#8a5a3a',
  rock: '#b9b3c6',
  rockHi: '#e2dded',
  water: '#5cb8f0',
  waterHi: '#a8defc',
  bridge: ['#c98a4a', '#a0603a'],
  flowers: ['#ff8fb1', '#ffe066', '#fffaf0', '#c9a4ff'],
  crystal: ['#c9a4ff', '#8fd8ff', '#ff9be0'],
};

/** Each Location's places from the camp up to the Guardian, and the colours they wear. */
export const ROAD_PLACES: Record<string, RoadPlace> = {
  wildsEdge: { zones: ['farm', 'river', 'woods', 'meadow', 'rocks'], look: GREEN },
  forbiddenForest: {
    zones: ['thicket', 'glade', 'river', 'woods', 'ruins'],
    look: { ...GREEN, leaf: ['#3f8a4a', '#2f7a44'], leafHi: '#5fae55', pine: ['#2f7a4a', '#256a42'], pineHi: '#4f9a5a', water: '#4fb0c8', waterHi: '#9be6f0', flowers: ['#ffe066', '#9df3ff', '#ff8fb1'] },
  },
  blightedShrine: {
    zones: ['deadwood', 'meadow', 'river', 'ruins'],
    look: { ...GREEN, leaf: ['#9a86b8', '#836fa6'], leafHi: '#bba8d8', pine: ['#6e6890', '#5e5a7e'], pineHi: '#8e88b0', trunk: '#6e5470', rock: '#a69cb8', rockHi: '#d2c8e2', water: '#8a6ab8', waterHi: '#c4a8ec', bridge: ['#a69cb8', '#6e6488'], flowers: ['#c9a4ff', '#9be86a', '#ff9be0'] },
  },
  moltenFoundry: {
    zones: ['ash', 'works', 'river', 'rocks'],
    look: { ...GREEN, leaf: ['#7a8a5a', '#6a7a4e'], leafHi: '#9aa874', pine: ['#5a6050', '#4e5446'], pineHi: '#767c68', trunk: '#5a4440', rock: '#7a7088', rockHi: '#a89eb6', water: '#ff7a2a', waterHi: '#ffd166', bridge: ['#5e5a6a', '#3a3648'], flowers: ['#ffb020', '#ff7a2a'] },
  },
  stormCoast: {
    zones: ['beach', 'meadow', 'river', 'rocks'],
    look: { ...GREEN, pine: ['#3f8a6a', '#347a5e'], pineHi: '#5fae8a', water: '#3fa0e0', waterHi: '#a8defc', flowers: ['#fffaf0', '#ff8fb1', '#ffe066'] },
  },
  necropolis: {
    zones: ['deadwood', 'graves', 'river', 'ruins'],
    look: { ...GREEN, leaf: ['#7a9488', '#6a8478'], leafHi: '#9ab4a8', pine: ['#4e6a64', '#425c56'], pineHi: '#6a8a82', trunk: '#5e5060', rock: '#aaa6b8', rockHi: '#d8d4e4', water: '#5f8a8a', waterHi: '#a8d8cc', bridge: ['#aaa6b8', '#6e6a80'], flowers: ['#e8f0ff', '#9be0c8', '#c9a4ff'] },
  },
  holySanctum: {
    zones: ['meadow', 'garden', 'river', 'ruins'],
    look: { ...GREEN, leaf: ['#6fbf5a', '#5fae4e'], leafHi: '#98dc78', water: '#7fd0f5', waterHi: '#d4f0ff', rock: '#e8e2f0', rockHi: '#ffffff', bridge: ['#e8e2f0', '#b8b0c8'], flowers: ['#ffe066', '#fffaf0', '#ffb3c8'] },
  },
  dreamingSpires: {
    zones: ['meadow', 'crystals', 'clouds', 'ruins'],
    look: { ...GREEN, leaf: ['#c4a0f0', '#ae88e0'], leafHi: '#e2ccff', pine: ['#9a7ad8', '#8a6ac8'], pineHi: '#bca0f0', trunk: '#8a6a9a', rock: '#c8c0e8', rockHi: '#f0ecff', water: '#8fd8ff', waterHi: '#e0f6ff', bridge: ['#c8c0e8', '#9a90c0'], flowers: ['#ff9be0', '#8fd8ff', '#fffaf0', '#ffe066'] },
  },
  thunderAerie: {
    zones: ['woods', 'crags', 'clouds', 'crags'],
    look: { ...GREEN, leaf: ['#5f9e55', '#4f8e4a'], pine: ['#3f7a5a', '#346c50'], pineHi: '#5a9a76', rock: '#a09ab8', rockHi: '#d0cae4', flowers: ['#ffe066', '#fffaf0'] },
  },
  frozenReach: {
    zones: ['snow', 'river', 'woods', 'rocks'],
    look: { ...GREEN, pine: ['#3f7a6a', '#346c5e'], pineHi: '#5a9a88', rock: '#c8d4e8', rockHi: '#ffffff', water: '#bfe8ff', waterHi: '#ffffff', flowers: ['#bfe8ff', '#fffaf0'], snow: true },
  },
  theThreshold: {
    zones: ['ruins', 'clouds', 'rocks'],
    look: { ...GREEN, rock: '#b0aac4', rockHi: '#dcd6ec', bridge: ['#b0aac4', '#7a7490'] },
  },
};

export interface SceneryStop {
  x: number;
  y: number;
}

export interface SceneryInput {
  W: number;
  H: number;
  topY: number;
  rowGap: number;
  rowY: (r: number) => number;
  /** Each row's stops, bottom row first. */
  rows: readonly (readonly SceneryStop[])[];
  camp: SceneryStop;
  /** Points along every road, which no prop may stand on. */
  roadPoints: readonly SceneryStop[];
  rnd: () => number;
}

/** SVG markup: what lies flat under the road, and what stands beside it (drawn over the road, sorted by foot). */
export interface Scenery {
  under: string;
  props: string;
}

const INK = '#2b2340';
const R = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const K = 1.35;
let L: RoadLook = GREEN;

/** An inked line: the ink drawn wide, the colour narrow over it. */
const inked = (d: string, w: number, c: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shadow = (x: number, y: number, rx: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.32}" fill="${INK}" opacity="0.18"/>`;
const oak = (x: number, y: number, s0 = 1, tone = 0) => {
  const s = s0 * K;
  const c = L.leaf[tone];
  const hi = L.leafHi;
  return (
    shadow(x, y + 2, 22 * s) +
    `<path d="M${x - 4 * s} ${y + 2} Q${x - 3 * s} ${y - 14 * s} ${x - 6 * s} ${y - 22 * s} L${x + 6 * s} ${y - 22 * s} Q${x + 3 * s} ${y - 14 * s} ${x + 4 * s} ${y + 2} Z" fill="${L.trunk}" ${R(2.4)}/>` +
    `<path d="M${x - 20 * s} ${y - 24 * s} C${x - 30 * s} ${y - 26 * s} ${x - 28 * s} ${y - 44 * s} ${x - 16 * s} ${y - 44 * s} C${x - 16 * s} ${y - 58 * s} ${x + 4 * s} ${y - 62 * s} ${x + 10 * s} ${y - 50 * s} C${x + 24 * s} ${y - 54 * s} ${x + 32 * s} ${y - 38 * s} ${x + 22 * s} ${y - 28 * s} C${x + 26 * s} ${y - 16 * s} ${x + 8 * s} ${y - 12 * s} ${x + 2 * s} ${y - 18 * s} C${x - 6 * s} ${y - 12 * s} ${x - 20 * s} ${y - 14 * s} ${x - 20 * s} ${y - 24 * s} Z" fill="${c}" ${R()}/>` +
    `<path d="M${x - 14 * s} ${y - 38 * s} C${x - 14 * s} ${y - 48 * s} ${x - 2 * s} ${y - 52 * s} ${x + 4 * s} ${y - 46 * s}" fill="none" stroke="${hi}" stroke-width="${5 * s}" stroke-linecap="round"/>` +
    `<circle cx="${x + 12 * s}" cy="${y - 30 * s}" r="${2.2 * s}" fill="${hi}"/><circle cx="${x - 8 * s}" cy="${y - 24 * s}" r="${1.8 * s}" fill="${hi}"/>`
  );
};
const pine = (x: number, y: number, s0 = 1, tone = 0) => {
  const s = s0 * K;
  const c = L.pine[tone];
  let out = shadow(x, y + 2, 14 * s) + `<rect x="${x - 3 * s}" y="${y - 8 * s}" width="${6 * s}" height="${10 * s}" rx="1.5" fill="#7a4f2c" ${R(2.2)}/>`;
  for (let k = 0; k < 3; k++) {
    const w = (17 - k * 4) * s;
    const top = y - (22 + k * 13) * s;
    const bot = y - (6 + k * 13) * s;
    out += `<path d="M${x} ${top - 8 * s} L${x + w} ${bot} Q${x} ${bot + 5 * s} ${x - w} ${bot} Z" fill="${c}" ${R()}/>`;
    out += L.snow
      ? `<path d="M${x} ${top - 8 * s} L${x + w * 0.5} ${top + 1 * s} Q${x + w * 0.2} ${top + 4 * s} ${x} ${top + 1 * s} Q${x - w * 0.25} ${top + 5 * s} ${x - w * 0.5} ${top + 1 * s} Z" fill="#ffffff" ${R(2)}/>`
      : `<path d="M${x - 2 * s} ${top - 2 * s} L${x - w * 0.55} ${bot - 2 * s}" stroke="${L.pineHi}" stroke-width="${2.6 * s}" stroke-linecap="round"/>`;
  }
  return out;
};
const bush = (x: number, y: number, s0 = 1, berries = false) => {
  const s = s0 * K;
  return (
    shadow(x, y + 1, 14 * s) +
    `<path d="M${x - 15 * s} ${y} C${x - 20 * s} ${y - 10 * s} ${x - 10 * s} ${y - 17 * s} ${x - 4 * s} ${y - 12 * s} C${x - 2 * s} ${y - 21 * s} ${x + 12 * s} ${y - 19 * s} ${x + 10 * s} ${y - 9 * s} C${x + 18 * s} ${y - 10 * s} ${x + 19 * s} ${y} ${x + 13 * s} ${y} Z" fill="${L.leaf[0]}" ${R(2.6)}/>` +
    `<path d="M${x - 9 * s} ${y - 9 * s} Q${x - 5 * s} ${y - 13 * s} ${x - 1 * s} ${y - 10 * s}" fill="none" stroke="${L.leafHi}" stroke-width="${2.6 * s}" stroke-linecap="round"/>` +
    (berries ? [[-6, -5], [4, -9], [8, -3]].map(([dx, dy]) => `<circle cx="${x + dx * s}" cy="${y + dy * s}" r="${2 * s}" fill="${L.flowers[0]}" stroke="${INK}" stroke-width="1.2"/>`).join('') : '')
  );
};
const rock = (x: number, y: number, s0 = 1) => {
  const s = s0 * K;
  return (
    shadow(x, y + 1, 12 * s) +
    `<path d="M${x - 12 * s} ${y} L${x - 10 * s} ${y - 9 * s} L${x - 3 * s} ${y - 14 * s} L${x + 7 * s} ${y - 12 * s} L${x + 12 * s} ${y - 4 * s} L${x + 11 * s} ${y} Z" fill="${L.rock}" ${R(2.6)}/>` +
    `<path d="M${x - 6 * s} ${y - 9 * s} L${x - 1 * s} ${y - 11.5 * s}" stroke="${L.rockHi}" stroke-width="${2.4 * s}" stroke-linecap="round"/>` +
    (L.snow ? `<path d="M${x - 10 * s} ${y - 9 * s} L${x - 3 * s} ${y - 14 * s} L${x + 7 * s} ${y - 12 * s} L${x + 9 * s} ${y - 8 * s} Q${x} ${y - 6 * s} ${x - 10 * s} ${y - 9 * s} Z" fill="#ffffff" ${R(2)}/>` : '')
  );
};
const flowers = (x: number, y: number, n: number, seed: number) => {
  const cols = L.flowers;
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = (seed * 7 + i * 2.4) % 6.28;
    const d = 4 + ((i * 13 + seed) % 11);
    const fx = x + Math.cos(a) * d * 1.6;
    const fy = y + Math.sin(a) * d * 0.7;
    out += `<path d="M${fx} ${fy + 6} V${fy + 1}" stroke="#4f9a3e" stroke-width="1.6"/><circle cx="${fx}" cy="${fy}" r="3.4" fill="${cols[(i + seed) % cols.length]}" stroke="${INK}" stroke-width="1.4"/><circle cx="${fx}" cy="${fy}" r="1" fill="#ffb020"/>`;
  }
  return out;
};
const tuft = (x: number, y: number) =>
  `<path d="M${x - 6} ${y} Q${x - 4} ${y - 7} ${x - 1} ${y - 1} Q${x} ${y - 10} ${x + 2} ${y - 1} Q${x + 5} ${y - 6} ${x + 6} ${y}" fill="none" style="stroke:var(--road-ground-dark)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
const mushroom = (x: number, y: number, s = 1) =>
  `<rect x="${x - 2.4 * s}" y="${y - 8 * s}" width="${4.8 * s}" height="${8 * s}" rx="1.5" fill="#fffaf0" ${R(1.6)}/><path d="M${x - 8 * s} ${y - 7 * s} Q${x} ${y - 19 * s} ${x + 8 * s} ${y - 7 * s} Z" fill="#e8554a" ${R(1.8)}/><circle cx="${x - 2.4 * s}" cy="${y - 12 * s}" r="${1.4 * s}" fill="#fff"/><circle cx="${x + 3.4 * s}" cy="${y - 9.6 * s}" r="${1.1 * s}" fill="#fff"/>`;
const stump = (x: number, y: number) =>
  shadow(x, y + 1, 11) + `<path d="M${x - 10} ${y} V${y - 11} H${x + 10} V${y} Z" fill="#a0603a" ${R(2.4)}/><ellipse cx="${x}" cy="${y - 11}" rx="10" ry="4" fill="#e2b26a" ${R(2.4)}/><ellipse cx="${x}" cy="${y - 11}" rx="4.4" ry="1.6" fill="none" stroke="#a0603a" stroke-width="1.2"/>`;
const hay = (x: number, y: number) =>
  shadow(x, y + 1, 16) + `<path d="M${x - 16} ${y} Q${x - 17} ${y - 26} ${x} ${y - 28} Q${x + 17} ${y - 26} ${x + 16} ${y} Z" fill="#f0cf6a" ${R(2.6)}/><path d="M${x - 10} ${y - 9} Q${x} ${y - 14} ${x + 10} ${y - 9}" fill="none" stroke="#d9ac3f" stroke-width="2.4" stroke-linecap="round"/>`;
const fence = (x1: number, x2: number, y: number, rail = '#c98a4a', post = '#b8743a') => {
  let out = `<path d="M${x1} ${y - 13} H${x2} M${x1} ${y - 5} H${x2}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${x1} ${y - 13} H${x2} M${x1} ${y - 5} H${x2}" stroke="${rail}" stroke-width="2.6" stroke-linecap="round"/>`;
  const n = Math.max(1, Math.round((x2 - x1) / 22));
  for (let i = 0; i <= n; i++) out += `<rect x="${x1 + ((x2 - x1) * i) / n - 3}" y="${y - 19}" width="6" height="20" rx="1.5" fill="${post}" ${R(2.2)}/>`;
  return out;
};
const sign = (x: number, y: number) =>
  `<rect x="${x - 2.5}" y="${y - 28}" width="5" height="28" rx="1.5" fill="#a0603a" ${R(2)}/><path d="M${x - 17} ${y - 30} H${x + 12} L${x + 18} ${y - 24} L${x + 12} ${y - 18} H${x - 17} Z" fill="#e2b26a" ${R(2.4)}/><path d="M${x - 11} ${y - 24} H${x + 6}" stroke="#a0603a" stroke-width="1.6" stroke-linecap="round"/>`;
const wheat = (x: number, y: number, w: number, h: number) => {
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#f0cf6a" ${R(3)}/>`;
  for (let yy = y + 10; yy < y + h - 5; yy += 11) out += `<path d="M${x + 9} ${yy} H${x + w - 9}" stroke="#d9ac3f" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>`;
  return out;
};
const pond = (x: number, y: number, rx: number, ry: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${L.water}" ${R()}/>` +
  `<ellipse cx="${x - rx * 0.25}" cy="${y - ry * 0.3}" rx="${rx * 0.35}" ry="${ry * 0.15}" fill="${L.waterHi}"/>` +
  (L.snow ? '' : `<ellipse cx="${x + rx * 0.35}" cy="${y + ry * 0.25}" rx="6" ry="4" fill="${L.leaf[0]}" ${R(1.6)}/><path d="M${x + rx * 0.35 - 2} ${y + ry * 0.1} q2 -4 5 -1" fill="none" stroke="${L.flowers[0]}" stroke-width="2.6" stroke-linecap="round"/>`);
const river = (y: number, W: number) => {
  const d = `M-20 ${y} C${W * 0.15} ${y - 24} ${W * 0.3} ${y + 22} ${W / 2} ${y} C${W * 0.7} ${y - 22} ${W * 0.85} ${y + 24} ${W + 20} ${y}`;
  return (
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="42" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${L.water}" stroke-width="35" stroke-linecap="round"/>` +
    `<path d="${d}" fill="none" stroke="${L.waterHi}" stroke-width="3" stroke-dasharray="${L.snow ? '18 40' : '10 26'}" stroke-linecap="round" transform="translate(0 -6)"/>`
  );
};
const riverY = (y: number, x: number, W: number) => {
  // The river's centre line at x (the same two cubic halves as `river`), close enough for the bridge.
  const t = x < W / 2 ? (x + 20) / (W / 2 + 20) : (x - W / 2) / (W / 2 + 20);
  const [c1, c2] = x < W / 2 ? [-24, 22] : [-22, 24];
  return y + 3 * (1 - t) * (1 - t) * t * c1 + 3 * (1 - t) * t * t * c2;
};
const bridge = (x: number, y: number) =>
  `<rect x="${x - 22}" y="${y - 28}" width="44" height="56" rx="3" fill="${L.bridge[0]}" ${R(3)}/>` +
  [-16, -6, 4, 14].map((dy) => `<path d="M${x - 22} ${y + dy} H${x + 22}" stroke="${INK}" stroke-width="1.6" opacity="0.4"/>`).join('') +
  `<path d="M${x - 25} ${y - 28} V${y + 28} M${x + 25} ${y - 28} V${y + 28}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${x - 25} ${y - 28} V${y + 28} M${x + 25} ${y - 28} V${y + 28}" stroke="${L.bridge[1]}" stroke-width="3.4" stroke-linecap="round"/>`;
const blob = (x: number, y: number, rx: number, ry: number, tone: 'light' | 'mid' | 'pale') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" style="fill:var(--road-ground-${tone === 'pale' ? 'light' : tone})" opacity="${tone === 'pale' ? 0.7 : 0.45}"/>`;
const deadTree = (x: number, y: number, s0 = 1) => {
  const s = s0 * K;
  const p = (dx: number, dy: number) => `${x + dx * s} ${y + dy * s}`;
  return (
    shadow(x, y + 2, 14 * s) +
    inked(`M${p(-6, -18)} L${p(-14, -32)} L${p(-20, -40)} M${p(-14, -32)} L${p(-10, -44)} M${p(4, -24)} L${p(14, -36)} L${p(12, -48)} M${p(14, -36)} L${p(22, -40)}`, 3.4 * s, L.trunk) +
    `<path d="M${p(-6, 2)} Q${p(-3, -20)} ${p(-2, -40)} L${p(2, -40)} Q${p(4, -20)} ${p(6, 2)} Z" fill="${L.trunk}" ${R(2.6)}/>`
  );
};
const tombstone = (x: number, y: number, s0 = 1, cross = false) => {
  const s = s0 * K;
  return (
    shadow(x, y + 1, 11 * s) +
    (cross
      ? `<path d="M${x - 3 * s} ${y} V${y - 18 * s} H${x - 9 * s} V${y - 24 * s} H${x - 3 * s} V${y - 30 * s} H${x + 3 * s} V${y - 24 * s} H${x + 9 * s} V${y - 18 * s} H${x + 3 * s} V${y} Z" fill="${L.rock}" ${R(2.4)}/>`
      : `<path d="M${x - 9 * s} ${y} V${y - 16 * s} Q${x - 9 * s} ${y - 26 * s} ${x} ${y - 26 * s} Q${x + 9 * s} ${y - 26 * s} ${x + 9 * s} ${y - 16 * s} V${y} Z" fill="${L.rock}" ${R(2.4)}/><path d="M${x - 5 * s} ${y - 17 * s} Q${x - 5 * s} ${y - 22 * s} ${x - 1 * s} ${y - 22.5 * s}" fill="none" stroke="${L.rockHi}" stroke-width="${2 * s}" stroke-linecap="round"/><path d="M${x - 4 * s} ${y - 11 * s} H${x + 4 * s} M${x - 4 * s} ${y - 7 * s} H${x + 2 * s}" stroke="${INK}" stroke-width="1.4" opacity="0.45" stroke-linecap="round"/>`) +
    tuft(x + 8 * s, y + 1)
  );
};
const column = (x: number, y: number, s0 = 1, broken = false) => {
  const s = s0 * K;
  const top = y - (broken ? 22 : 36) * s;
  const shaft = broken
    ? `<path d="M${x - 7 * s} ${y - 5 * s} V${top + 4 * s} L${x - 3 * s} ${top} L${x} ${top + 5 * s} L${x + 4 * s} ${top - 2 * s} L${x + 7 * s} ${top + 3 * s} V${y - 5 * s} Z" fill="${L.rock}" ${R(2.4)}/>`
    : `<rect x="${x - 7 * s}" y="${top}" width="${14 * s}" height="${y - 5 * s - top}" fill="${L.rock}" ${R(2.4)}/><rect x="${x - 11 * s}" y="${top - 6 * s}" width="${22 * s}" height="${6 * s}" rx="1.5" fill="${L.rock}" ${R(2.4)}/>`;
  return (
    shadow(x, y + 1, 13 * s) +
    shaft +
    `<path d="M${x - 2.4 * s} ${y - 8 * s} V${top + 7 * s} M${x + 2.4 * s} ${y - 8 * s} V${top + 7 * s}" stroke="${INK}" stroke-width="1.3" opacity="0.35"/>` +
    `<rect x="${x - 11 * s}" y="${y - 6 * s}" width="${22 * s}" height="${6 * s}" rx="1.5" fill="${L.rock}" ${R(2.4)}/>`
  );
};
const lantern = (x: number, y: number, s0 = 1) => {
  const s = s0 * K;
  return (
    shadow(x, y + 1, 10 * s) +
    `<rect x="${x - 7 * s}" y="${y - 5 * s}" width="${14 * s}" height="${5 * s}" rx="1" fill="${L.rock}" ${R(2.2)}/>` +
    `<rect x="${x - 3 * s}" y="${y - 16 * s}" width="${6 * s}" height="${11 * s}" fill="${L.rock}" ${R(2.2)}/>` +
    `<rect x="${x - 7 * s}" y="${y - 27 * s}" width="${14 * s}" height="${11 * s}" rx="1.5" fill="${L.rock}" ${R(2.2)}/><rect x="${x - 3.6 * s}" y="${y - 24 * s}" width="${7.2 * s}" height="${6 * s}" fill="#ffd166" ${R(1.4)}/>` +
    `<path d="M${x - 11 * s} ${y - 27 * s} L${x} ${y - 35 * s} L${x + 11 * s} ${y - 27 * s} Z" fill="${L.rock}" ${R(2.2)}/>`
  );
};
const crystal = (x: number, y: number, s0 = 1, c = '#c9a4ff') => {
  const s = s0 * K;
  const shard = (dx: number, h: number, w: number, lean: number) =>
    `<path d="M${x + dx * s - w * s} ${y} L${x + (dx + lean) * s - w * s} ${y - h * s} L${x + (dx + lean) * s} ${y - (h + 7) * s} L${x + (dx + lean) * s + w * s} ${y - h * s} L${x + dx * s + w * s} ${y} Z" fill="${c}" ${R(2.4)}/><path d="M${x + (dx + lean) * s} ${y - (h + 4) * s} L${x + dx * s} ${y - 3 * s}" stroke="#ffffff" stroke-width="${1.8 * s}" opacity="0.7" stroke-linecap="round"/>`;
  return shadow(x, y + 1, 12 * s) + shard(-7, 12, 4, -4) + shard(7, 10, 3.6, 4) + shard(0, 22, 5, 0);
};
const chimney = (x: number, y: number) =>
  shadow(x, y + 1, 16) +
  `<circle cx="${x + 4}" cy="${y - 58}" r="8" fill="#d8d2e0" ${R(2.2)}/><circle cx="${x + 12}" cy="${y - 70}" r="6" fill="#d8d2e0" ${R(2.2)}/><circle cx="${x + 18}" cy="${y - 80}" r="4.4" fill="#d8d2e0" ${R(2)}/>` +
  `<path d="M${x - 11} ${y} V${y - 44} H${x + 11} V${y} Z" fill="#b85a4a" ${R(2.6)}/><rect x="${x - 14}" y="${y - 50}" width="28" height="8" rx="2" fill="#5e5a6a" ${R(2.4)}/>` +
  `<path d="M${x - 11} ${y - 30} H${x + 11} M${x - 11} ${y - 16} H${x + 11} M${x - 3} ${y - 44} V${y - 30} M${x + 4} ${y - 30} V${y - 16}" stroke="${INK}" stroke-width="1.4" opacity="0.4"/>`;
const crate = (x: number, y: number) =>
  shadow(x, y + 1, 13) + `<rect x="${x - 12}" y="${y - 22}" width="24" height="22" rx="2" fill="#c98a4a" ${R(2.4)}/><path d="M${x - 12} ${y - 22} L${x + 12} ${y} M${x + 12} ${y - 22} L${x - 12} ${y}" stroke="#8a5a3a" stroke-width="2.4"/><rect x="${x - 12}" y="${y - 22}" width="24" height="22" rx="2" fill="none" ${R(2.4)}/>`;
const anvil = (x: number, y: number) =>
  shadow(x, y + 1, 14) +
  `<path d="M${x - 8} ${y} L${x - 5} ${y - 9} H${x + 5} L${x + 8} ${y} Z" fill="#5e5a6a" ${R(2.4)}/><path d="M${x - 18} ${y - 18} H${x + 14} Q${x + 14} ${y - 10} ${x + 6} ${y - 9} H${x - 6} Q${x - 10} ${y - 13} ${x - 18} ${y - 18} Z" fill="#6e6a7a" ${R(2.4)}/><path d="M${x - 12} ${y - 16} H${x + 10}" stroke="#a8a2b6" stroke-width="2" stroke-linecap="round"/>`;
const embers = (x: number, y: number) =>
  [[0, 0, 3], [9, -5, 2.2], [-8, -9, 1.8], [4, -14, 1.4]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r + 2.4}" fill="#ffb020" opacity="0.35"/><circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="#ffd166" stroke="#ff7a2a" stroke-width="1"/>`).join('');
const shell = (x: number, y: number) =>
  `<path d="M${x - 7} ${y} Q${x - 8} ${y - 10} ${x} ${y - 11} Q${x + 8} ${y - 10} ${x + 7} ${y} Z" fill="#ffb3c8" ${R(1.8)}/><path d="M${x} ${y - 1} V${y - 10} M${x - 4} ${y - 1} L${x - 3} ${y - 9} M${x + 4} ${y - 1} L${x + 3} ${y - 9}" stroke="${INK}" stroke-width="1" opacity="0.5"/>`;
const driftwood = (x: number, y: number) => shadow(x, y + 1, 18) + inked(`M${x - 18} ${y - 3} Q${x} ${y - 9} ${x + 18} ${y - 4} M${x + 6} ${y - 6} L${x + 12} ${y - 14}`, 5, '#c8a888');
const nest = (x: number, y: number) =>
  `<ellipse cx="${x - 4}" cy="${y - 10}" rx="5" ry="6" fill="#fffaf0" ${R(1.8)}/><ellipse cx="${x + 5}" cy="${y - 9}" rx="4.6" ry="5.6" fill="#a8defc" ${R(1.8)}/>` +
  `<path d="M${x - 15} ${y - 8} Q${x} ${y + 6} ${x + 15} ${y - 8} Q${x + 12} ${y - 1} ${x} ${y} Q${x - 12} ${y - 1} ${x - 15} ${y - 8} Z" fill="#a0703a" ${R(2.2)}/><path d="M${x - 11} ${y - 5} L${x + 9} ${y - 2} M${x - 8} ${y - 1} L${x + 12} ${y - 6}" stroke="#d9a860" stroke-width="1.6" stroke-linecap="round"/>`;
const hedge = (x: number, y: number, w = 40) =>
  shadow(x, y + 1, w * 0.55) + `<rect x="${x - w / 2}" y="${y - 22}" width="${w}" height="22" rx="10" fill="${L.leaf[1]}" ${R(2.6)}/><path d="M${x - w / 2 + 7} ${y - 15} H${x + w / 2 - 12}" stroke="${L.leafHi}" stroke-width="3" stroke-linecap="round"/>`;
const lamp = (x: number, y: number) =>
  shadow(x, y + 1, 8) + `<rect x="${x - 2}" y="${y - 36}" width="4" height="36" fill="#5e5a6a" ${R(1.8)}/><circle cx="${x}" cy="${y - 41}" r="9" fill="#ffd166" opacity="0.35"/><path d="M${x - 6} ${y - 36} H${x + 6} L${x + 4} ${y - 46} H${x - 4} Z" fill="#ffe9a0" ${R(2)}/><path d="M${x - 6} ${y - 46} H${x + 6} L${x} ${y - 51} Z" fill="#5e5a6a" ${R(1.8)}/>`;
const fountain = (x: number, y: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="36" ry="20" fill="${L.rock}" ${R()}/><ellipse cx="${x}" cy="${y - 2}" rx="27" ry="13" fill="${L.water}" ${R(2.2)}/>` +
  `<rect x="${x - 4}" y="${y - 22}" width="8" height="20" fill="${L.rock}" ${R(2.2)}/><path d="M${x} ${y - 22} Q${x - 12} ${y - 34} ${x - 16} ${y - 6} M${x} ${y - 22} Q${x + 12} ${y - 34} ${x + 16} ${y - 6}" fill="none" stroke="${L.waterHi}" stroke-width="2.6" stroke-linecap="round"/>`;
const snowman = (x: number, y: number) =>
  shadow(x, y + 1, 13) +
  `<circle cx="${x}" cy="${y - 11}" r="12" fill="#ffffff" ${R(2.6)}/><circle cx="${x}" cy="${y - 29}" r="8" fill="#ffffff" ${R(2.6)}/>` +
  `<circle cx="${x - 3}" cy="${y - 31}" r="1.3" fill="${INK}"/><circle cx="${x + 3}" cy="${y - 31}" r="1.3" fill="${INK}"/><path d="M${x} ${y - 28} L${x + 7} ${y - 27} L${x} ${y - 26} Z" fill="#ff9a3a" stroke="${INK}" stroke-width="1"/>` +
  `<path d="M${x - 8} ${y - 22} Q${x} ${y - 18} ${x + 8} ${y - 22}" fill="none" stroke="#e8554a" stroke-width="4" stroke-linecap="round"/>`;
/** A cloud bank: every puff inked first, then filled, so only the outer edge carries a line. */
const cloudBank = (puffs: readonly [number, number, number][]) =>
  puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${INK}"/>`).join('') + puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf0"/>`).join('') + puffs.map(([x, y, r]) => `<circle cx="${x - r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.45}" fill="#ffffff"/>`).join('');

/** The props, for land drawn outside the trail; `wear` sets the colours the next ones take. */
export const props = { INK, R, inked, shadow, oak, pine, bush, rock, flowers, tuft, mushroom, stump, hay, fence, sign, wheat, pond, river, riverY, bridge, blob, deadTree, tombstone, column, lantern, crystal, chimney, crate, anvil, embers, shell, driftwood, nest, hedge, lamp, fountain, snowman, cloudBank };
export const wear = (look: RoadLook) => {
  L = look;
};

interface Placed {
  x: number;
  y: number;
  r: number;
}

export function buildScenery(place: RoadPlace, input: SceneryInput): Scenery {
  const { W, H, topY, rowGap, rowY, rows, camp, roadPoints, rnd } = input;
  const { zones } = place;
  L = place.look;
  const R0 = rows.length;
  const taken: Placed[] = [...rows.flat().flatMap((s) => [{ x: s.x, y: s.y, r: 46 }, { x: s.x, y: s.y + 44, r: 30 }]), { x: camp.x, y: camp.y - 20, r: 56 }];
  const under: string[] = [];
  const props: [number, string][] = [];
  const clear = (x: number, y: number, r: number) =>
    x > r * 0.4 && x < W - r * 0.4 && [0, 1.2, 2.4].every((h) => roadPoints.every((p) => Math.hypot(p.x - x, p.y - (y - r * h)) > r + 18) && taken.every((t) => Math.hypot(t.x - x, t.y - (y - r * h)) > r + t.r));
  /** Scatter up to n props in [y0, y1], each tried a few times until it lands clear. */
  const scatter = (n: number, y0: number, y1: number, r: number, draw: (x: number, y: number) => string, edgeBias = 0) => {
    for (let i = 0, placed = 0; i < n * 14 && placed < n; i++) {
      let x = rnd() * W;
      if (edgeBias && rnd() < edgeBias) x = rnd() < 0.5 ? rnd() * 60 : W - rnd() * 60;
      const y = y0 + rnd() * (y1 - y0);
      if (!clear(x, y, r)) continue;
      taken.push({ x, y, r });
      props.push([y, draw(x, y)]);
      placed++;
    }
  };
  const rowsIn = (r0: number, r1: number) => [...Array(Math.max(0, r1 - r0 + 1)).keys()].map((i) => r0 + i);

  const n = zones.length;
  zones.forEach((kind, k) => {
    const r0 = Math.floor((k * R0) / n);
    const r1 = Math.floor(((k + 1) * R0) / n) - 1;
    const yBottom = k === 0 ? H : rowY(r0) + rowGap / 2;
    const yTop = k === n - 1 ? topY - 40 : rowY(r1) - rowGap / 2;
    const yMid = (yTop + yBottom) / 2;
    const tone = () => (rnd() < 0.5 ? 1 : 0);
    const loop = rowsIn(r0, r1).find((rr) => rows[rr].length === 2);
    switch (kind) {
      case 'farm': {
        for (const side of [0, 1]) {
          for (let i = 0; i < 16; i++) {
            const w = 84 + rnd() * 30;
            const h = 60 + rnd() * 22;
            const x = side ? W - w - 10 : 10;
            const y = rowY(r0) - 120 + rnd() * 200;
            const cx = x + w / 2;
            const cy = y + h / 2;
            const fits = roadPoints.every((p) => Math.abs(p.x - cx) > w / 2 + 18 || Math.abs(p.y - cy) > h / 2 + 18) && taken.every((t) => Math.abs(t.x - cx) > w / 2 + t.r || Math.abs(t.y - cy) > h / 2 + t.r);
            if (!fits) continue;
            under.push(wheat(x, y, w, h));
            taken.push({ x: cx, y: cy, r: Math.max(w, h) / 2 });
            break;
          }
        }
        scatter(3, yTop, yBottom, 20, hay);
        scatter(1, yTop, rowY(r0) + 40, 52, (x, y) => fence(x - 38, x + 38, y));
        scatter(1, yTop, rowY(r0) + 40, 34, (x, y) => sign(x, y));
        scatter(5, yTop, yBottom, 24, (x, y) => bush(x, y, 0.8, rnd() < 0.5), 0.6);
        scatter(4, yTop, yBottom, 30, (x, y) => oak(x, y, 0.8, tone()), 0.8);
        scatter(3, yTop, yBottom, 16, (x, y) => flowers(x, y, 5, Math.floor(rnd() * 9)));
        break;
      }
      case 'river': {
        // Across the trunk above a single-lane row, where one bridge carries the only road.
        const r = rowsIn(r0, r1).find((rr) => rows[rr].length === 1 && rr + 1 < R0) ?? r0;
        const x = rows[r][0].x;
        const y = rowY(r) - rowGap * 0.34;
        const cy = riverY(y, x, W);
        under.push(river(y + (y - cy), W));
        props.push([y - 30, bridge(x, y)]);
        taken.push({ x: W / 2, y, r: 0 });
        for (let xx = 0; xx <= W; xx += 30) taken.push({ x: xx, y: riverY(y + (y - cy), xx, W), r: 24 });
        if (L.snow) {
          scatter(4, yTop, yBottom, 22, (px, py) => pine(px, py, 0.85, tone()), 0.7);
          scatter(4, yTop, yBottom, 16, (px, py) => rock(px, py, 0.7));
        } else {
          scatter(5, yTop, yBottom, 22, (px, py) => bush(px, py, 0.8, rnd() < 0.3), 0.5);
          scatter(3, yTop, yBottom, 30, (px, py) => oak(px, py, 0.85, tone()), 0.8);
          scatter(3, yTop, yBottom, 16, (px, py) => rock(px, py, 0.7));
        }
        break;
      }
      case 'woods': {
        under.push(blob(30, yMid, 70, (yBottom - yTop) / 2, 'mid'), blob(W - 30, yMid, 70, (yBottom - yTop) / 2, 'mid'));
        scatter(Math.round((yBottom - yTop) / 30), yTop, yBottom, 22, (x, y) => pine(x, y, 0.85 + rnd() * 0.3, tone()), 0.7);
        if (L.snow) scatter(3, yTop, yBottom, 16, (x, y) => rock(x, y, 0.7));
        else {
          scatter(3, yTop, yBottom, 12, (x, y) => mushroom(x, y));
          scatter(2, yTop, yBottom, 14, stump);
        }
        break;
      }
      case 'thicket': {
        under.push(blob(20, yMid, 80, (yBottom - yTop) / 2, 'mid'), blob(W - 20, yMid, 80, (yBottom - yTop) / 2, 'mid'));
        scatter(Math.round((yBottom - yTop) / 34), yTop, yBottom, 30, (x, y) => oak(x, y, 0.85 + rnd() * 0.25, tone()), 0.9);
        scatter(5, yTop, yBottom, 22, (x, y) => bush(x, y, 0.8, rnd() < 0.3), 0.6);
        scatter(2, yTop, yBottom, 14, stump);
        scatter(3, yTop, yBottom, 12, (x, y) => mushroom(x, y));
        break;
      }
      case 'glade': {
        const gy = loop !== undefined ? rowY(loop) : yMid;
        under.push(blob(W / 2, gy, 150, 86, 'light'));
        if (loop !== undefined) {
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2;
            props.push([gy + Math.sin(a) * 14 + 6, mushroom(W / 2 + Math.cos(a) * 24, gy + Math.sin(a) * 14 + 6, 0.8)]);
          }
          taken.push({ x: W / 2, y: gy, r: 34 });
        }
        scatter(3, yTop, yBottom, 18, (x, y) => mushroom(x, y, 1.8), 0.5);
        scatter(5, yTop, yBottom, 16, (x, y) => flowers(x, y, 5, Math.floor(rnd() * 9)));
        scatter(4, yTop, yBottom, 30, (x, y) => oak(x, y, 0.85, tone()), 0.85);
        scatter(6, yTop, yBottom, 6, (x, y) => `<circle cx="${x}" cy="${y - 20}" r="5" fill="#fff6a0" opacity="0.35"/><circle cx="${x}" cy="${y - 20}" r="1.8" fill="#fff6a0"/>`);
        break;
      }
      case 'meadow': {
        if (loop !== undefined) {
          const y = rowY(loop);
          under.push(blob(W / 2, y, 140, 80, 'light'), pond(W / 2, y, 30, 20));
          taken.push({ x: W / 2, y, r: 34 });
        }
        scatter(6, yTop, yBottom, 16, (x, y) => flowers(x, y, 5, Math.floor(rnd() * 9)));
        scatter(4, yTop, yBottom, 30, (x, y) => oak(x, y, 0.85 + rnd() * 0.2, tone()), 0.8);
        scatter(4, yTop, yBottom, 22, (x, y) => bush(x, y, 0.8, rnd() < 0.4), 0.5);
        break;
      }
      case 'rocks': {
        under.push(blob(W / 2, yTop + 40, 260, 110, 'pale'));
        scatter(7, yTop, yBottom, 18, (x, y) => rock(x, y, 0.7 + rnd() * 0.6));
        scatter(6, yTop, yBottom, 8, tuft);
        scatter(2, yTop + 60, yBottom, 24, (x, y) => (L.snow ? pine(x, y, 0.7, tone()) : bush(x, y, 0.7)), 0.8);
        break;
      }
      case 'crags': {
        under.push(blob(W / 2, yMid, 240, (yBottom - yTop) / 2, 'pale'));
        scatter(4, yTop, yBottom, 28, (x, y) => rock(x, y, 1.3 + rnd() * 0.4), 0.6);
        scatter(2, yTop, yBottom, 18, nest, 0.5);
        scatter(5, yTop, yBottom, 16, (x, y) => rock(x, y, 0.7));
        scatter(2, yTop, yBottom, 22, (x, y) => pine(x, y, 0.8, tone()), 0.8);
        break;
      }
      case 'deadwood': {
        under.push(blob(40, yMid, 90, (yBottom - yTop) / 2.4, 'mid'), blob(W - 40, yMid, 90, (yBottom - yTop) / 2.4, 'mid'));
        scatter(6, yTop, yBottom, 24, (x, y) => deadTree(x, y, 0.8 + rnd() * 0.3), 0.7);
        scatter(3, yTop, yBottom, 22, (x, y) => bush(x, y, 0.75), 0.5);
        scatter(2, yTop, yBottom, 14, stump);
        scatter(3, yTop, yBottom, 12, (x, y) => mushroom(x, y));
        break;
      }
      case 'graves': {
        under.push(blob(W / 2, yMid, 220, (yBottom - yTop) / 2.2, 'pale'));
        scatter(9, yTop, yBottom, 18, (x, y) => tombstone(x, y, 0.8 + rnd() * 0.25, rnd() < 0.3));
        scatter(1, yTop, yBottom, 52, (x, y) => fence(x - 38, x + 38, y, '#6e6a80', '#5e5a6a'));
        scatter(2, yTop, yBottom, 24, (x, y) => deadTree(x, y, 0.8), 0.8);
        scatter(3, yTop, yBottom, 16, (x, y) => flowers(x, y, 3, Math.floor(rnd() * 9)));
        break;
      }
      case 'ruins': {
        under.push(blob(W / 2, yTop + 50, 250, 110, 'pale'));
        scatter(5, yTop, yBottom, 22, (x, y) => column(x, y, 0.85, rnd() < 0.6), 0.4);
        scatter(2, yTop, yBottom, 18, (x, y) => lantern(x, y, 0.85));
        scatter(4, yTop, yBottom, 16, (x, y) => rock(x, y, 0.6 + rnd() * 0.3));
        scatter(3, yTop, yBottom, 22, (x, y) => (L.snow ? pine(x, y, 0.75, tone()) : bush(x, y, 0.75)), 0.7);
        break;
      }
      case 'ash': {
        under.push(blob(W / 2, yMid, 240, (yBottom - yTop) / 2, 'mid'));
        scatter(5, yTop, yBottom, 24, (x, y) => deadTree(x, y, 0.8), 0.7);
        scatter(6, yTop, yBottom, 18, (x, y) => rock(x, y, 0.7 + rnd() * 0.5));
        scatter(7, yTop, yBottom, 10, embers);
        break;
      }
      case 'works': {
        scatter(3, yTop, yBottom, 30, chimney, 0.7);
        scatter(4, yTop, yBottom, 16, crate);
        scatter(2, yTop, yBottom, 18, anvil);
        scatter(4, yTop, yBottom, 10, embers);
        scatter(3, yTop, yBottom, 16, (x, y) => rock(x, y, 0.7));
        break;
      }
      case 'beach': {
        // The sea along the left edge, the sand between it and the road.
        const sea = `M-10 ${yTop} C40 ${yTop + 60} 10 ${yMid - 40} 46 ${yMid} C70 ${yMid + 50} 20 ${yBottom - 50} 40 ${yBottom} L-10 ${yBottom} Z`;
        const sand = `M-10 ${yTop} C80 ${yTop + 50} 50 ${yMid - 40} 96 ${yMid} C120 ${yMid + 60} 70 ${yBottom - 60} 90 ${yBottom} L-10 ${yBottom} Z`;
        under.push(`<path d="${sand}" fill="#f2d991" ${R()}/><path d="${sea}" fill="${L.water}" ${R()}/>`);
        under.push(`<path d="M8 ${yTop + 50} q10 -6 20 0 M14 ${yMid + 50} q10 -6 20 0 M4 ${yBottom - 80} q10 -6 20 0" fill="none" stroke="${L.waterHi}" stroke-width="3" stroke-linecap="round"/>`);
        for (let yy = yTop; yy < yBottom; yy += 24) taken.push({ x: 30, y: yy, r: 28 });
        scatter(5, yTop, yBottom, 10, shell);
        scatter(2, yTop, yBottom, 22, driftwood);
        scatter(4, yTop, yBottom, 16, (x, y) => rock(x, y, 0.7 + rnd() * 0.4));
        scatter(6, yTop, yBottom, 8, (x, y) => `<path d="M${x - 6} ${y} Q${x - 4} ${y - 9} ${x - 1} ${y - 1} Q${x} ${y - 12} ${x + 2} ${y - 1} Q${x + 5} ${y - 8} ${x + 6} ${y}" fill="none" stroke="#4f9a3e" stroke-width="2.2" stroke-linecap="round"/>`);
        break;
      }
      case 'clouds': {
        const bank = (side: number) => {
          const puffs: [number, number, number][] = [];
          for (let yy = yTop + 20; yy < yBottom - 10; yy += 26) {
            const r = 20 + rnd() * 14;
            const x = side ? W + 6 - rnd() * 30 : -6 + rnd() * 30;
            puffs.push([x, yy, r]);
          }
          for (const [x, y, r] of puffs) taken.push({ x, y, r: r + 6 });
          return cloudBank(puffs);
        };
        under.push(bank(0), bank(1));
        scatter(4, yTop, yBottom, 16, (x, y) => rock(x, y, 0.7 + rnd() * 0.4));
        scatter(3, yTop, yBottom, 22, (x, y) => (L.crystal === GREEN.crystal ? bush(x, y, 0.7) : crystal(x, y, 0.8, L.crystal[Math.floor(rnd() * L.crystal.length)])), 0.4);
        break;
      }
      case 'crystals': {
        under.push(blob(W / 2, yMid, 230, (yBottom - yTop) / 2.2, 'light'));
        scatter(6, yTop, yBottom, 22, (x, y) => crystal(x, y, 0.8 + rnd() * 0.5, L.crystal[Math.floor(rnd() * L.crystal.length)]), 0.5);
        scatter(3, yTop, yBottom, 30, (x, y) => oak(x, y, 0.85, tone()), 0.8);
        scatter(4, yTop, yBottom, 16, (x, y) => flowers(x, y, 5, Math.floor(rnd() * 9)));
        break;
      }
      case 'garden': {
        if (loop !== undefined) {
          const y = rowY(loop);
          under.push(blob(W / 2, y, 140, 80, 'light'));
          props.push([y, fountain(W / 2, y + 8)]);
          taken.push({ x: W / 2, y, r: 40 });
        }
        scatter(5, yTop, yBottom, 26, (x, y) => hedge(x, y, 36 + rnd() * 14));
        scatter(3, yTop, yBottom, 16, lamp);
        scatter(5, yTop, yBottom, 16, (x, y) => flowers(x, y, 6, Math.floor(rnd() * 9)));
        scatter(2, yTop, yBottom, 30, (x, y) => oak(x, y, 0.8, tone()), 0.9);
        break;
      }
      case 'snow': {
        for (let i = 0; i < 5; i++) under.push(`<ellipse cx="${rnd() * W}" cy="${yTop + rnd() * (yBottom - yTop)}" rx="${50 + rnd() * 40}" ry="${18 + rnd() * 10}" fill="#ffffff" opacity="0.7"/>`);
        scatter(1, yTop, yBottom, 20, snowman);
        scatter(5, yTop, yBottom, 22, (x, y) => pine(x, y, 0.8 + rnd() * 0.3, tone()), 0.8);
        scatter(4, yTop, yBottom, 16, (x, y) => rock(x, y, 0.7 + rnd() * 0.3));
        break;
      }
    }
    if (kind !== 'beach') scatter(4, yTop, yBottom, 8, tuft);
  });

  return { under: under.join(''), props: props.sort((a, b) => a[0] - b[0]).map((p) => p[1]).join('') };
}
