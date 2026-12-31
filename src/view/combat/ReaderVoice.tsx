// A Reader commanding from outside the board (docs/readers.md §4): they strike their pose as their field first goes up, and again as their last hero comes out.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { CombatState, Side } from '../../engine/state';
import type { FieldEffectId, TypeId } from '../../engine/content';
import type { Beat } from './buildBeats';
import { getTypeColorRgb } from './typeColors';
import { playSfx } from '../../audio/sfx';
import { ReaderPose } from '../shared/ReaderPose';
import './readerVoice.css';

export interface FightReader {
  name: string;
  /** art/readers/<art>. */
  art: string;
  element: TypeId;
  fieldEffectId?: FieldEffectId;
  /** Speaks, but leaves the team to the plain AI. */
  easy?: boolean;
  lines: { field?: string; last: string };
}

type Moment = 'field' | 'last';
const HOLD_MS: Record<Moment, number> = { field: 3000, last: 3000 };
/** When the pose lands (readerPose.css). */
const LAND_MS = 720;

export function ReaderVoice({ reader, beat, beatSeq, combat, side }: { reader: FightReader; beat: Beat | null; beatSeq: number; combat: CombatState; side: Side }) {
  const said = useRef(new Set<Moment>());
  const [moment, setMoment] = useState<Moment | null>(null);
  const waiting = combat.bench[side].filter((id) => !combat.combatants[id].fainted).length;

  useEffect(() => {
    if (!beat) return;
    const next: Moment | null =
      waiting === 0 && !said.current.has('last') && beat.events.some((e) => e.type === 'SwitchedIn' && e.side === side) ? 'last' : beat.events.some((e) => e.type === 'FieldEffectSet' && e.fieldEffectId === reader.fieldEffectId) && !said.current.has('field') ? 'field' : null;
    if (!next) {
      // Another field over theirs: the line is no longer true.
      if (beat.events.some((e) => e.type === 'FieldEffectSet' && e.fieldEffectId !== reader.fieldEffectId)) setMoment((m) => (m === 'field' ? null : m));
      return;
    }
    said.current.add(next);
    setMoment(next);
    playSfx(next === 'last' ? 'fight.whoosh' : 'card.flip');
  }, [beatSeq, waiting]);

  useEffect(() => {
    if (!moment) return;
    const land = window.setTimeout(() => playSfx('card.slam'), LAND_MS);
    const timer = window.setTimeout(() => setMoment(null), HOLD_MS[moment]);
    return () => {
      window.clearTimeout(land);
      window.clearTimeout(timer);
    };
  }, [moment]);

  if (!moment || !reader.lines[moment]) return null;
  return (
    <div key={moment} className={`rvo is-${moment}`} style={{ '--el': getTypeColorRgb(reader.element) } as CSSProperties}>
      <span className="rvo-band">
        <span className="reader-rays" />
      </span>
      <ReaderPose art={reader.art} name={reader.name} className="rvo-figure" />
      <span className="rvo-say">{reader.lines[moment]}</span>
    </div>
  );
}
