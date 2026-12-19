// Evolution Classes (docs/evolution-classes.md): a path is a Class, and a Class always pays one kind of move.

import { statusApplicationsOf, type HeroDefinition, type MoveDefinition, type StatusId } from '../engine/content';
import { moves } from '../data/moves';
import { spawnSlate } from '../data/titanspawn';
import type { EvolutionPath } from './progression';

export type EvolutionClassId = 'striker' | 'blaster' | 'burner' | 'hexer' | 'bulwark' | 'mender' | 'trickster' | 'berserker';

export const EVOLUTION_CLASS_IDS: readonly EvolutionClassId[] = ['striker', 'blaster', 'burner', 'hexer', 'bulwark', 'mender', 'trickster', 'berserker'];

const AFFLICTIONS: readonly StatusId[] = ['Burn', 'Poison', 'Bleed', 'Haunt'];
// Every element's mark: a Burner lands one, whichever its type.
const MARKS: readonly StatusId[] = [...AFFLICTIONS, 'Freeze', 'Rune', 'Sunder', 'Daze'];
const HEXES: readonly StatusId[] = ['Daze', 'Freeze', 'Rune', 'Sunder'];
const GUARDS: readonly StatusId[] = ['Shield', 'Provoke', 'Barrier', 'IceShell'];

/** A rider that is the move's point: on a foe, and landing at least half the time. */
const onFoe = (move: MoveDefinition, ids: readonly StatusId[]) =>
  statusApplicationsOf(move).some(
    (a) => ids.includes(a.statusId) && (a.target === 'moveTarget' || a.target === 'randomEnemy') && (a.chance ?? 1) >= 0.5 && move.target !== 'self' && move.target !== 'singleAlly' && move.target !== 'bothAllies'
  );
const lands = (move: MoveDefinition, ids: readonly StatusId[]) => statusApplicationsOf(move).some((a) => ids.includes(a.statusId));
const selfCost = (move: MoveDefinition) => !!move.recoilPercent || !!move.selfHpCost || statusApplicationsOf(move).some((a) => a.statusId === 'Burn' && a.target === 'self');
const foeDrop = (move: MoveDefinition) =>
  (move.statDeltas ?? []).some((d) => d.stages < 0) && (move.statDeltaChance ?? 1) >= 0.5 && move.statDeltaTarget !== 'self' && move.statDeltaTarget !== 'bothAllies' && move.target !== 'self';
const hits = (move: MoveDefinition) => move.kind === 'damage';

/** Whether `move` is the kind of move a Class pays. */
export const CLASS_MOVE_KIND: Record<EvolutionClassId, (move: MoveDefinition) => boolean> = {
  striker: (m) => hits(m) && m.target === 'singleEnemy' && !selfCost(m) && !onFoe(m, AFFLICTIONS),
  blaster: (m) => hits(m) && m.target === 'bothEnemies',
  burner: (m) => onFoe(m, MARKS),
  hexer: (m) => foeDrop(m) || onFoe(m, HEXES),
  bulwark: (m) => lands(m, GUARDS) && !hits(m),
  mender: (m) => m.kind === 'heal' || (lands(m, ['Renew']) && !hits(m)),
  trickster: (m) => hits(m) && (!!m.switchesUserOut || m.priority > 0),
  berserker: (m) => hits(m) && selfCost(m),
};

/** How much a move of its Class does, to pick the strongest: power, heal, or a guard's pool. */
export function classMoveWeight(move: MoveDefinition): number {
  const guard = statusApplicationsOf(move).reduce((sum, a) => sum + (a.magnitude ?? 0), 0);
  return (move.basePower ?? 0) * (move.target === 'bothEnemies' ? 1.3 : 1) + (move.healPower ?? 0) + guard;
}

const TIER_ORDER = ['mid', 'late', 'early'] as const;

/**
 * The move a path pays a hero: its pinned move, or — when ranks already taught that one — the
 * strongest other move of the Class's kind in the path's type the hero does not know.
 */
export function evolutionMoveFor(path: EvolutionPath, hero: HeroDefinition, known: readonly string[]): string | null {
  const pinned = path.unlocksMoveIds[0];
  if (pinned && !known.includes(pinned)) return pinned;
  const kind = CLASS_MOVE_KIND[path.evolutionClass];
  const types = path.typeGraft ? [path.typeGraft] : hero.types;
  const open = types.flatMap((type) => spawnSlate(type)).filter((id) => !known.includes(id) && !moves[id].metamorphic && kind(moves[id]));
  for (const tier of TIER_ORDER) {
    const inTier = open.filter((id) => (moves[id].tier ?? 'early') === tier).sort((a, b) => classMoveWeight(moves[b]) - classMoveWeight(moves[a]));
    if (inTier.length > 0) return inTier[0];
  }
  return null;
}

/** What a Class is called, and what its move does, in the player's words. */
export const EVOLUTION_CLASSES: Record<EvolutionClassId, { name: string; blurb: string }> = {
  striker: { name: 'Striker', blurb: 'One heavy hit' },
  blaster: { name: 'Blaster', blurb: 'Hits both enemies' },
  burner: { name: 'Burner', blurb: 'Damage over time' },
  hexer: { name: 'Hexer', blurb: 'Weakens a foe' },
  bulwark: { name: 'Bulwark', blurb: 'Shields and taunts' },
  mender: { name: 'Mender', blurb: 'Heals' },
  trickster: { name: 'Trickster', blurb: 'Moves first or gets out' },
  berserker: { name: 'Berserker', blurb: 'Pays for power' },
};
