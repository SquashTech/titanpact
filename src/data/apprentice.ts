// The Inkmaster's apprentice, the Rival beside every Guardian (docs/guardian-pairs.md). One
// character written into each chapter in that chapter's colours: a body a type, one name. Enemy
// only, so no hero's primary type ever changes. Name, line and signature are a first pass.

import type { HeroDefinition, MoveDefinition, TypeId } from '../engine/content';
import { WHEEL_ELEMENTS } from './typechart';
import type { GrowthGrade } from '../run/growth';

export const APPRENTICE_NAME = 'Quill';
export const APPRENTICE_ROSTER_ID = 'apprentice';
export const APPRENTICE_SIGNATURE_ID = 'quillstroke';
export const APPRENTICE_JAB_ID = 'nibThrust';
/** The guide's spread: the move the practice fight holds to show how a move reads. */
export const GUIDE_SPREAD_ID = 'inkSplash';
/** Quill's own two attacks, ahead of whatever a chapter teaches it. */
export const APPRENTICE_KIT: readonly string[] = [APPRENTICE_SIGNATURE_ID, APPRENTICE_JAB_ID];
/** Quill walking beside a lone starter: nothing elemental, so it never hits its partner's weakness (docs/campaign.md §16). */
export const GUIDE_KIT: readonly string[] = [...APPRENTICE_KIT, GUIDE_SPREAD_ID, 'howl'];

/** Every element it can be written in: the wheel's eight. */
export const APPRENTICE_TYPES: readonly TypeId[] = WHEEL_ELEMENTS;
/** Quill before the Inkmaster writes him in an element (docs/campaign.md §16). */
export const PLAIN_TYPE: TypeId = 'Basic';

export const apprenticeMoves: Record<string, MoveDefinition> = {
  // Ink lands 2x on every element, so its power is set to what the old STAB'd hit dealt.
  [APPRENTICE_SIGNATURE_ID]: {
    id: APPRENTICE_SIGNATURE_ID,
    name: 'Quillstroke',
    type: 'Ink',
    category: 'magical',
    kind: 'damage',
    basePower: 45,
    manaCost: 45,
    priority: 0,
    target: 'singleEnemy',
  },
  [APPRENTICE_JAB_ID]: {
    id: APPRENTICE_JAB_ID,
    name: 'Nib Thrust',
    type: 'Basic',
    category: 'physical',
    kind: 'damage',
    basePower: 50,
    manaCost: 15,
    priority: 0,
    target: 'singleEnemy',
  },
  // Quick, so the practice's hire never drops a Doodle before the splash promised to reach both.
  [GUIDE_SPREAD_ID]: {
    id: GUIDE_SPREAD_ID,
    name: 'Ink Splash',
    type: 'Basic',
    category: 'physical',
    kind: 'damage',
    basePower: 30,
    manaCost: 30,
    priority: 1,
    target: 'bothEnemies',
  },
};

export function apprenticeId(type: TypeId): string {
  return `apprentice${type}`;
}

export const apprentices: Record<string, HeroDefinition> = Object.fromEntries(
  [...APPRENTICE_TYPES, PLAIN_TYPE].map((type) => [
    apprenticeId(type),
    {
      id: apprenticeId(type),
      name: APPRENTICE_NAME,
      types: [type],
      // An even mixed attacker, so a remembered move of either category hits.
      baseStats: { hp: 200, attack: 70, defense: 50, intelligence: 70, wisdom: 50, speed: 60, manaPool: 50, mpRegen: 10 },
      moveIds: [...APPRENTICE_KIT],
      growthGrades: { hp: 'B', attack: 'B', defense: 'B', intelligence: 'B', wisdom: 'B', speed: 'B', manaPool: 'B' } satisfies Record<string, GrowthGrade>,
    } satisfies HeroDefinition,
  ])
);

export function isApprenticeId(heroId: string): boolean {
  return heroId in apprentices;
}

/** Quill as a hero, written into the margin at the true ending (docs/campaign.md §13): the book's own Ink, never fielded in PvP. */
export const QUILL_HERO_ID = 'quill';

/** His moves by level, off the Ink slate; never the Hands' own (Inkwork, Underline, Strike Through, Blotter). */
export const QUILL_POOL: readonly string[] = ['runicBlast', 'squiggle', 'smudge', 'wardingSigil', 'transfix', 'forgottenCurse', 'erode', 'weightOfAges', 'oblivion', 'raiseTheStandard', 'abide'];

export const quillHero: HeroDefinition = {
  ...apprentices[apprenticeId('Fire')],
  id: QUILL_HERO_ID,
  types: ['Ink'],
};

/** Heroes no PvP mode may field. */
export const PVP_BANNED_HERO_IDS: readonly string[] = [QUILL_HERO_ID];
