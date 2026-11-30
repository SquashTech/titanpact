import type { ReactNode } from 'react';
import { rosterHeroes } from '../../data/content';
import { moves } from '../../data/moves';
import { progressionTable } from '../../data/progression';
import type { MapNodeType } from '../../run/map';
import { seatCapForAct } from '../../run/equipment';
import { levelOf } from '../../run/growth';
import { MOVE_CAP, rosterEntryTypes } from '../../run/progression';
import { tutorMovePool } from '../../run/tutor';
import type { RosterEntry, RunState } from '../../run/state';
import { TypeBadge } from '../shared/TypeBadge';
import { SeatPips } from '../shared/SeatPips';

/** What of the roster a node's decision turns on. Null: nothing on the roster changes the answer. */
type Lens = 'gear' | 'hp' | 'moves' | 'types' | 'level' | null;

const LENS: Record<MapNodeType, Lens> = {
  fight: 'level',
  battle: 'level',
  skirmish: 'level',
  elite: 'level',
  boss: 'level',
  finale: 'level',
  camp: 'hp',
  restReward: 'hp',
  equipmentReward: 'gear',
  forgeReward: 'gear',
  scrollReward: 'gear',
  scribeReward: 'gear',
  manaWellReward: 'gear',
  leyLineReward: 'gear',
  passiveReward: 'gear',
  blessingReward: 'hp',
  mentorReward: 'level',
  tutorReward: 'moves',
  academyReward: 'moves',
  patronSeat: null,
  recruitReward: null,
  copyReward: null,
  event: null,
};

export interface NodeLensMark {
  /** Drawn in place of the chip's HP bar; null keeps the bar. */
  bar: ReactNode;
  /** Set on the portrait's corner. */
  badge: ReactNode;
  /** The node does nothing for this hero. */
  dim: boolean;
}

/**
 * What a map node's decision turns on, for one hero — the seat a chest fills, the moves a Tutor
 * adds to — worn by the footer's party chip while the node is read, so
 * the choice is made with the facts in view. Null: the chip stays as it is (HP is the lens).
 */
export function nodeLensMark(type: MapNodeType, entry: RosterEntry, run: RunState): NodeLensMark | null {
  const hero = rosterHeroes[entry.heroId];
  if (!hero) return null;
  const mark = (bar: ReactNode, dim = false, badge: ReactNode = null): NodeLensMark => ({ bar, badge, dim });
  switch (LENS[type]) {
    case 'level':
      return mark(null, false, <span className="node-lens-level">Lv {levelOf(entry)}</span>);
    case 'types':
      return mark(
        null,
        false,
        <span className="node-lens-types">
          {rosterEntryTypes(hero, entry).map((t) => (
            <TypeBadge key={t} type={t} iconOnly />
          ))}
        </span>
      );
    case 'gear': {
      const cap = seatCapForAct(run.actNumber);
      return mark(<SeatPips items={entry.equipment} cap={cap} examinable={false} className="node-lens-gear" />, entry.equipment.length >= cap);
    }
    case 'moves':
      return mark(
        <span className="node-lens-lift">
          <strong>{entry.unlockedMoveIds.length}</strong>/{MOVE_CAP}
        </span>,
        tutorMovePool(progressionTable, moves, entry).length === 0
      );
    default:
      return null;
  }
}
