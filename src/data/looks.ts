// A look is a gradient map: each pixel keeps its brightness and is repainted from the ramp, dark to light (docs/cosmetics.md).

export interface LookDefinition {
  id: string;
  name: string;
  stops: readonly string[];
}

export const LOOKS: readonly LookDefinition[] = [
  { id: 'gilded', name: 'Gilded', stops: ['#1c1105', '#5a3a10', '#b8862b', '#f0cc6a', '#fff7dc'] },
  { id: 'frostglass', name: 'Frostglass', stops: ['#1a2f4a', '#4f7fa8', '#9cc9e6', '#d9f0fb', '#ffffff'] },
  { id: 'obsidian', name: 'Obsidian', stops: ['#060609', '#1a1d24', '#373e4b', '#77828f', '#d8dee6'] },
  { id: 'verdigris', name: 'Verdigris', stops: ['#0e1d19', '#1f4a40', '#3f8a72', '#8fd1b0', '#e6f6ea'] },
];

/** The Inkmaster's hold on a hero, never sold (docs/campaign.md §16b). */
export const INKED_LOOK: LookDefinition = { id: 'inked', name: 'Inked', stops: ['#0b0816', '#221a3d', '#453673', '#8b74c9', '#f0e8ff'] };

export const looks: Record<string, LookDefinition> = Object.fromEntries(LOOKS.map((l) => [l.id, l]));
