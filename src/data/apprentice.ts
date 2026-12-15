// The Inkmaster's apprentice, the Rival beside every Guardian (docs/guardian-pairs.md). One
// character written into each chapter in that chapter's colours: a body a type, one name. Enemy
// only, so no hero's primary type ever changes. Name, line and signature are a first pass.

import type { HeroDefinition, MoveDefinition, TypeId } from '../engine/content';
import { TYPES } from './typechart';
import type { GrowthGrade } from '../run/growth';

export const APPRENTICE_NAME = 'Quill';
export const APPRENTICE_ROSTER_ID = 'apprentice';
export const APPRENTICE_SIGNATURE_ID = 'quillstroke';

/** Every type it can be written in: the mortal fourteen. */
export const APPRENTICE_TYPES: readonly TypeId[] = TYPES.filter((type) => type !== 'Ink');

export const apprenticeMoves: Record<string, MoveDefinition> = {
  // Takes the chapter's type, as its holder does.
  [APPRENTICE_SIGNATURE_ID]: {
    id: APPRENTICE_SIGNATURE_ID,
    name: 'Quillstroke',
    type: 'Arcane',
    typeFollowsUser: true,
    category: 'magical',
    kind: 'damage',
    basePower: 75,
    manaCost: 45,
    priority: 0,
    target: 'singleEnemy',
  },
};

export function apprenticeId(type: TypeId): string {
  return `apprentice${type}`;
}

export const apprentices: Record<string, HeroDefinition> = Object.fromEntries(
  APPRENTICE_TYPES.map((type) => [
    apprenticeId(type),
    {
      id: apprenticeId(type),
      name: APPRENTICE_NAME,
      types: [type],
      // An even mixed attacker, so a remembered move of either category hits.
      baseStats: { hp: 200, attack: 70, defense: 50, intelligence: 70, wisdom: 50, speed: 60, manaPool: 50, mpRegen: 10 },
      moveIds: [APPRENTICE_SIGNATURE_ID],
      growthGrades: { hp: 'B', attack: 'B', defense: 'B', intelligence: 'B', wisdom: 'B', speed: 'B', manaPool: 'B' } satisfies Record<string, GrowthGrade>,
    } satisfies HeroDefinition,
  ])
);

export function isApprenticeId(heroId: string): boolean {
  return heroId in apprentices;
}
