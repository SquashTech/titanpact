import { useLayoutEffect, useRef, type MutableRefObject } from 'react';
import type { Beat } from '../buildBeats';
import { particleCues } from './cues';
import { ParticleField } from './field';
import { FieldFrame } from './figureBox';
import { MOMENTS, statusLand, statusTick } from './recipes';

/**
 * The canvas every loose particle of a fight is drawn on, and what each beat's statuses, heals and
 * knockouts do on it. MoveFxLayer draws the moves on the same field. One canvas for the whole fight.
 */
export function ParticleLayer({ beat, beatSeq, fieldRef }: { beat: Beat | null; beatSeq: number; fieldRef: MutableRefObject<ParticleField | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const arena = canvas?.closest<HTMLElement>('.battlefield');
    if (!canvas || !arena || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const field = new ParticleField(canvas);
    fieldRef.current = field;
    const fit = () => field.resize(arena.offsetWidth, arena.offsetHeight);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(arena);
    return () => {
      watch.disconnect();
      field.dispose();
      fieldRef.current = null;
    };
  }, [fieldRef]);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    const arena = canvasRef.current?.closest<HTMLElement>('.battlefield');
    if (!field || !arena || !beat) return;
    const frame = new FieldFrame(arena);
    for (const cue of particleCues(beat)) {
      const at = frame.figure(cue.combatantId);
      if (!at) continue;
      field.after(cue.delay, () => {
        if (cue.kind === 'tick') statusTick(field, cue.statusId, at);
        else if (cue.kind === 'land') statusLand(field, cue.statusId, at);
        else MOMENTS[cue.moment](field, at, cue.power ?? 1);
      });
    }
    return () => field.cut();
  }, [beat, beatSeq, fieldRef]);

  return <canvas ref={canvasRef} className="particle-field" aria-hidden="true" />;
}
