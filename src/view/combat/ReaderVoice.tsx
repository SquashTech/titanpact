// A Reader commanding from outside the board (docs/readers.md §4): they speak as their field first goes up, and cut in at their last hero.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { CombatState, Side } from '../../engine/state';
import type { FieldEffectId, TypeId } from '../../engine/content';
import type { Beat } from './buildBeats';
import { getTypeColorRgb } from './typeColors';
import { playSfx } from '../../audio/sfx';
import './readerVoice.css';

export interface FightReader {
  name: string;
  portrait: string;
  element: TypeId;
  fieldEffectId?: FieldEffectId;
  lines: { field?: string; last: string };
}

type Moment = 'field' | 'last';
const HOLD_MS: Record<Moment, number> = { field: 2800, last: 2600 };

export function ReaderVoice({ reader, beat, beatSeq, combat, side }: { reader: FightReader; beat: Beat | null; beatSeq: number; combat: CombatState; side: Side }) {
  const said = useRef(new Set<Moment>());
  const [moment, setMoment] = useState<Moment | null>(null);
  const standing = Object.values(combat.combatants).filter((c) => c.side === side && !c.fainted).length;

  useEffect(() => {
    if (!beat) return;
    const next: Moment | null =
      standing === 1 && !said.current.has('last') ? 'last' : beat.events.some((e) => e.type === 'FieldEffectSet' && e.fieldEffectId === reader.fieldEffectId) && !said.current.has('field') ? 'field' : null;
    if (!next) {
      // Another field over theirs: the line is no longer true.
      if (beat.events.some((e) => e.type === 'FieldEffectSet' && e.fieldEffectId !== reader.fieldEffectId)) setMoment((m) => (m === 'field' ? null : m));
      return;
    }
    said.current.add(next);
    setMoment(next);
    playSfx(next === 'last' ? 'fight.whoosh' : 'card.flip');
  }, [beatSeq, standing]);

  useEffect(() => {
    if (!moment) return;
    const timer = window.setTimeout(() => setMoment(null), HOLD_MS[moment]);
    return () => window.clearTimeout(timer);
  }, [moment]);

  if (!moment || !reader.lines[moment]) return null;
  return (
    <div key={moment} className={`rvo is-${moment}`} style={{ '--el': getTypeColorRgb(reader.element) } as CSSProperties}>
      <span className="rvo-band">
        <img className="rvo-face" src={reader.portrait} alt={reader.name} draggable={false} />
      </span>
      <span className="rvo-say">{reader.lines[moment]}</span>
    </div>
  );
}
