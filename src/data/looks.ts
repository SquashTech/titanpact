// A Palette repaints a hero by region: its main colour, its accents and its pale parts each read their
// own ramp, dark to light, and a finish moves over the top (src/view/shared/bakeLook.ts, docs/cosmetics.md §4).

import type { StatKey } from '../engine/content';

export type LookFinish = 'glint' | 'sparkle' | 'stars' | 'molten' | 'prism';

export interface LookDefinition {
  id: string;
  name: string;
  /** In Paint. */
  price: number;
  /** What owning it adds to its hero for good, worn or not. First-pass (docs/campaign.md §8d). */
  grants: Partial<Record<StatKey, number>>;
  /** The main colour's ramp, and the whole hero's until its Palette is baked. */
  stops: readonly string[];
  accent: readonly string[];
  pale: readonly string[];
  finish?: LookFinish;
  /** The colour behind it on the Shop's card, where its main one is too dark to sell it. */
  card?: string;
}

const PLAIN = 150;
const FANCY = 300;

export const LOOKS: readonly LookDefinition[] = [
  { id: 'bubblegum',  name: 'Bubblegum',  price: PLAIN, grants: { hp: 15 }, stops: ['#5a1440', '#c23a7c', '#ff7eb0', '#ffb9d2', '#fff0f4'], accent: ['#0f4a4a', '#2aa79a', '#7ff0d4', '#e2fff4'], pale: ['#6b2a5c', '#e7a6cf', '#fff3dc', '#ffffff'] },
  { id: 'tidepool',   name: 'Tidepool',   price: PLAIN, grants: { manaPool: 5 }, stops: ['#06283d', '#0b6a86', '#19b5bd', '#7fe9d6', '#e8fff2'], accent: ['#5c1420', '#d9443f', '#ff8a5c', '#ffe0b0'], pale: ['#12405c', '#8fc7cf', '#fff0cf', '#ffffff'] },
  { id: 'bumblebee',  name: 'Bumblebee',  price: PLAIN, grants: { speed: 5 }, stops: ['#3d1f05', '#c9760c', '#ffc21f', '#ffe678', '#fffbe0'], accent: ['#0f0d14', '#25222e', '#454152', '#8d889c'], pale: ['#4a3420', '#d8c7a8', '#fff8e6', '#ffffff'] },
  { id: 'verdigris',  name: 'Verdigris',  price: PLAIN, grants: { defense: 5 }, stops: ['#0c2b2a', '#1f6a5c', '#46ab8c', '#9be0bd', '#ecfbe8'], accent: ['#3a1408', '#8f4319', '#d98242', '#ffd49a'], pale: ['#3a2417', '#a8673a', '#e8b67c', '#fff0d2'] },
  { id: 'sketch',     name: 'Sketch',     price: PLAIN, grants: { wisdom: 5 }, stops: ['#1c2f6b', '#7f98d8', '#f3efdf', '#fdfaf0', '#ffffff'], accent: ['#1c2f6b', '#3f62bd', '#8fb0ee', '#e4ecfa'], pale: ['#1c2f6b', '#b9c7e8', '#fbf8ec', '#ffffff'] },
  { id: 'gilded',     name: 'Gilded',     price: FANCY, grants: { hp: 15 }, stops: ['#3d1a04', '#a35c0c', '#eeb02a', '#ffe272', '#fffbdc'], accent: ['#4a0a1c', '#b01c38', '#f2566a', '#ffd0c8'], pale: ['#5c3a14', '#dcb468', '#fff0b8', '#ffffff'], finish: 'glint' },
  { id: 'frostglass', name: 'Frostglass', price: FANCY, grants: { wisdom: 5 }, stops: ['#12355f', '#3f86c4', '#8ed2f5', '#d3f3ff', '#ffffff'], accent: ['#2a2468', '#5f63cc', '#a9b4ff', '#eef0ff'], pale: ['#2a5a80', '#a4d8ec', '#edfbff', '#ffffff'], finish: 'sparkle' },
  { id: 'obsidian',   name: 'Obsidian',   price: FANCY, grants: { defense: 5 }, stops: ['#05060c', '#161a2a', '#2f3750', '#66779c', '#d5e4f7'], accent: ['#04262a', '#0a7f80', '#25d8c4', '#d0fff2'], pale: ['#10131f', '#444d68', '#8d9cba', '#f0f6ff'], finish: 'glint', card: '#25d8c4' },
  { id: 'molten',     name: 'Molten',     price: FANCY, grants: { attack: 5, intelligence: 5 }, stops: ['#0e0708', '#2b1718', '#4a2b28', '#77493c', '#c98a5e'], accent: ['#7a1204', '#ea3c06', '#ff9a1c', '#fff2a0'], pale: ['#241416', '#5c3a34', '#9c6a50', '#ffd08a'], finish: 'molten', card: '#ff7a1c' },
  { id: 'starlit',    name: 'Starlit',    price: FANCY, grants: { manaPool: 5 }, stops: ['#0a0f38', '#1d2c7c', '#3a55bd', '#6d9cea', '#d4f0ff'], accent: ['#0f3a5c', '#1f8fb0', '#67e0e0', '#eafff6'], pale: ['#1a2260', '#5a76cf', '#bcd6ff', '#ffffff'], finish: 'stars', card: '#5b7cf0' },
  { id: 'prism',      name: 'Prism',      price: FANCY, grants: { attack: 5, intelligence: 5 }, stops: ['#2b1f5c', '#5f7fe0', '#7fe0d0', '#ffe9a0', '#ffffff'], accent: ['#4a1a4c', '#e0609c', '#ffc07f', '#fffbe0'], pale: ['#33305c', '#b9b6e6', '#f4f2ff', '#ffffff'], finish: 'prism' },
];

/** The Inkmaster's hold on a hero, never sold (docs/campaign.md §16b). */
export const INKED_LOOK = { id: 'inked', name: 'Inked', stops: ['#0b0816', '#221a3d', '#453673', '#8b74c9', '#f0e8ff'] } as const;

export const looks: Record<string, LookDefinition> = Object.fromEntries(LOOKS.map((l) => [l.id, l]));
