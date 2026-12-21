// The finale's lines (docs/the-last-page.md): each chapter the run crossed, written back at it as the
// type of the Guardian beaten there, with that type's field when it has one.

import type { FieldEffectId, InkLine, TypeId } from '../engine/content';
import type { HeroLookup } from '../engine/state';
import type { BrokenSeal } from './state';

export const LINE_FIELDS: Readonly<Partial<Record<TypeId, FieldEffectId>>> = {
  Fire: 'scorchedLand',
  Water: 'downpour',
  Nature: 'verdantEarth',
  Light: 'sanctuary',
  Arcane: 'surgingMagic',
  Spirit: 'stasisBubble',
  Steel: 'coldIron',
  Shadow: 'bloodMoon',
};

/** A run that reached the finale without seals (the Dev menu's jump) reads these. */
const FALLBACK_TYPES: readonly TypeId[] = ['Fire', 'Water', 'Nature'];

export function lineOf(type: TypeId, label: string): InkLine {
  const fieldEffectId = LINE_FIELDS[type];
  return fieldEffectId ? { type, fieldEffectId, label } : { type, label };
}

export function inkLinesFor(brokenSeals: readonly BrokenSeal[], champions: HeroLookup, placeName: (locationId: string) => string | undefined): InkLine[] {
  const lines = [...brokenSeals]
    .sort((a, b) => a.actNumber - b.actNumber)
    .flatMap((seal) => {
      const type = champions[seal.championId]?.types[0];
      return type ? [lineOf(type, placeName(seal.locationId) ?? type)] : [];
    });
  return lines.length > 0 ? lines : FALLBACK_TYPES.map((type) => lineOf(type, type));
}
