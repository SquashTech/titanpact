// The Rival (docs/guardian-pairs.md): the Inkmaster's apprentice beside every Guardian, written
// in the Location's type that covers the Guardian, carrying a move from each chapter it has fought.
// Nothing is stored: every chapter it has met is read off the run's Locations.

import type { TypeId } from '../engine/content';
import { typeChart } from '../data/typechart';
import { resolveTypeMult } from '../engine/damage/typeMult';
import { moves } from '../data/moves';
import { enemies } from '../data/enemies';
import { spawnSlate } from '../data/titanspawn';
import { APPRENTICE_KIT, APPRENTICE_TYPES, GUIDE_KIT, PLAIN_TYPE, apprenticeId, apprentices } from '../data/apprentice';
import type { LocationDefinition } from '../data/locations';
import { locationForAct } from './locations';
import { spawnTierFor } from './difficulty';
import { MOVE_CAP } from './progression';
import type { RunState } from './state';
import { enemyOfferScore } from './enemyGen';

const TIER_RANK = { early: 0, mid: 1, late: 2 } as const;

/** The Guardian's weaknesses, and how hard each lands on a candidate: the lower, the better it covers. */
function coverScore(candidate: TypeId, guardianTypes: readonly TypeId[]): number {
  return APPRENTICE_TYPES.filter((attack) => resolveTypeMult(typeChart, attack, guardianTypes) >= 2).reduce(
    (sum, attack) => sum + resolveTypeMult(typeChart, attack, [candidate]),
    0
  );
}

/** Of the Location's types other than the Guardian's, the one that best covers it; any type when the Location offers none. */
export function rivalTypeFor(location: LocationDefinition): TypeId {
  const guardian = location.guardianFinalEnemyId ? enemies[location.guardianFinalEnemyId] : undefined;
  const guardianTypes: readonly TypeId[] = guardian?.types ?? [];
  const own = (location.spawnTypes ?? APPRENTICE_TYPES).filter((type) => APPRENTICE_TYPES.includes(type) && !guardianTypes.includes(type));
  const candidates = own.length > 0 ? own : APPRENTICE_TYPES.filter((type) => !guardianTypes.includes(type));
  // Stable: the first best in its own order.
  return candidates.reduce((best, type) => (coverScore(type, guardianTypes) < coverScore(best, guardianTypes) ? type : best));
}

/** The moves of `type` open in this chapter, strongest band first being the scorer's job. */
function slateFor(type: TypeId, actNumber: number): string[] {
  const band = TIER_RANK[spawnTierFor(actNumber)];
  return spawnSlate(type).filter((id) => TIER_RANK[moves[id].tier!] <= band);
}

function bestOf(pool: readonly string[], heroId: string, kit: readonly string[], damageOnly: boolean): string | null {
  const hero = apprentices[heroId];
  let best: { id: string; score: number } | null = null;
  for (const id of pool) {
    if (kit.includes(id) || (damageOnly && moves[id].kind !== 'damage')) continue;
    const score = enemyOfferScore(id, hero, kit);
    if (!best || score > best.score) best = { id, score };
  }
  return best?.id ?? null;
}

/** The move the Rival took from one chapter's Location, at that chapter's band: the same move whichever chapter asks. */
function chapterMove(run: Pick<RunState, 'locationIds'>, actNumber: number): string | null {
  const type = rivalTypeFor(locationForAct(run.locationIds, actNumber));
  return bestOf(slateFor(type, actNumber), apprenticeId(type), APPRENTICE_KIT, true);
}

export interface RivalBuild {
  heroId: string;
  /** Quill's own two attacks, this chapter's move, then one from each chapter before it, newest first. */
  moveIds: string[];
}

export function rivalFor(run: Pick<RunState, 'locationIds' | 'actNumber'>): RivalBuild {
  const type = rivalTypeFor(locationForAct(run.locationIds, run.actNumber));
  const heroId = apprenticeId(type);
  const kit = [...APPRENTICE_KIT];
  for (let act = run.actNumber; act >= 1 && kit.length < MOVE_CAP; act--) {
    const move = chapterMove(run, act);
    if (move && !kit.includes(move)) kit.push(move);
  }
  // Early on, what it has not yet carried away it fills from the chapter it stands in.
  while (kit.length < MOVE_CAP) {
    const move = bestOf(slateFor(type, run.actNumber), heroId, kit, false);
    if (!move) break;
    kit.push(move);
  }
  return { heroId, moveIds: kit };
}

/** The element that hits `type` for 2×: the Rival's side of the starter pick (docs/campaign.md §5). */
export function counterTypeOf(type: TypeId): TypeId {
  return APPRENTICE_TYPES.find((attack) => resolveTypeMult(typeChart, attack, [type]) >= 2) ?? type;
}

/** Quill at an interlude (docs/campaign.md §17): the counter element's body, its own attacks and the best of that element's slate. */
export function challengerFor(starterType: TypeId, actNumber: number): RivalBuild {
  return quillWritten(counterTypeOf(starterType), actNumber);
}

/** Quill as he fights early on: Basic, his own attacks and the best of the Basic slate. */
export function plainQuillFor(actNumber: number): RivalBuild {
  return quillWritten(PLAIN_TYPE, actNumber);
}

function quillWritten(type: TypeId, actNumber: number): RivalBuild {
  const heroId = apprenticeId(type);
  const kit = [...APPRENTICE_KIT];
  while (kit.length < MOVE_CAP) {
    const move = bestOf(slateFor(type, actNumber), heroId, kit, false);
    if (!move) break;
    kit.push(move);
  }
  return { heroId, moveIds: kit };
}

/** Quill walking beside a lone starter (docs/campaign.md §16): Basic, with a kit to match. */
export function guideBuild(): RivalBuild {
  return { heroId: apprenticeId(PLAIN_TYPE), moveIds: [...GUIDE_KIT] };
}
