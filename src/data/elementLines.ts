// Each element's line, its mark and its field: the type chart's readout and How to Play read these
// (docs/element-verbs.md §3).

import type { TypeId } from '../engine/content';

export interface ElementLine {
  /** What the element does, in a sentence. */
  line: string;
  /** The status only its moves put on a foe. */
  mark?: string;
  /** The field it sets. */
  field?: string;
}

export const ELEMENT_LINES: Readonly<Partial<Record<TypeId, ElementLine>>> = {
  Fire: { line: 'Hits hard now, and burns them down after.', mark: 'Burn', field: 'scorchedLand' },
  Water: { line: 'Slows the foe and outlasts it.', mark: 'Freeze', field: 'downpour' },
  Nature: { line: 'Heals its side slowly, and poisons theirs.', mark: 'Poison', field: 'verdantEarth' },
  Arcane: { line: 'Writes Runes on its foes, then sets them all off at once.', mark: 'Rune', field: 'surgingMagic' },
  Spirit: { line: 'Haunts its foes, then runs out the clock on them.', mark: 'Haunt', field: 'stasisBubble' },
  Steel: { line: 'Big, tough and hits hard, and nothing the foe builds stands up to it.', mark: 'Sunder' },
  Light: { line: "Keeps its side standing, and takes the foe's turns.", mark: 'Daze', field: 'sanctuary' },
  Shadow: { line: "Strikes from cover, and leaves wounds that won't close.", mark: 'Bleed', field: 'bloodMoon' },
  Basic: { line: 'Plain strength: nothing hits it hard, and it hits nothing hard.' },
  Ink: { line: "The Inkmaster's own. It hits every element twice as hard.", field: 'witheringGaze' },
};

/** The element whose mark a status is, if it is one. */
export function markOwner(statusId: string): TypeId | undefined {
  return (Object.keys(ELEMENT_LINES) as TypeId[]).find((type) => ELEMENT_LINES[type]?.mark === statusId);
}

/** The element that sets a field. */
export function fieldOwner(fieldId: string): TypeId | undefined {
  return (Object.keys(ELEMENT_LINES) as TypeId[]).find((type) => ELEMENT_LINES[type]?.field === fieldId);
}
