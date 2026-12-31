import type { Beat } from '../buildBeats';
import { KO_HOLD_MS, tickTurns } from '../buildBeats';
import type { MomentId } from './recipes';

/** A status a blow leaves behind shows once the blow has been seen. */
const RIDER_MS = 160;

export type ParticleCue = { combatantId: string; delay: number } & ({ kind: 'tick'; statusId: string } | { kind: 'land'; statusId: string } | { kind: 'moment'; moment: MomentId; power?: number });

/** What a beat does to the figures beyond the element of the move itself. */
export function particleCues(beat: Beat): ParticleCue[] {
  const cues: ParticleCue[] = [];
  const turns = tickTurns(beat);
  const struck = beat.events.some((e) => e.type === 'DamageDealt');
  const stirred = new Set<string>();
  const moment = (combatantId: string, m: MomentId, delay = 0, power?: number) => {
    const key = `${combatantId}:${m}`;
    if (stirred.has(key)) return;
    stirred.add(key);
    cues.push({ kind: 'moment', moment: m, combatantId, delay, power });
  };
  for (const e of beat.events) {
    switch (e.type) {
      case 'StatusTicked': {
        const delay = turns.get(e.statusId);
        if (delay !== undefined && e.kind !== 'duration' && !e.blocked) cues.push({ kind: 'tick', statusId: e.statusId, combatantId: e.combatantId, delay });
        break;
      }
      case 'StatusApplied':
        cues.push({ kind: 'land', statusId: e.statusId, combatantId: e.combatantId, delay: struck ? RIDER_MS : 0 });
        break;
      case 'StatusRemoved':
        if (e.reason === 'broken') moment(e.combatantId, 'shatter');
        else if (e.reason === 'rest' && e.statusId === 'Burn') moment(e.combatantId, 'douse');
        else if (e.reason === 'cleanse') moment(e.combatantId, 'cleanse');
        break;
      case 'StatusDetonated':
        moment(e.combatantId, 'detonate');
        break;
      case 'DamageDealt':
        if (e.isCrit) moment(e.targetCombatantId, 'crit', 0, 1);
        if (e.absorbed) moment(e.targetCombatantId, 'soak');
        break;
      case 'Healed':
        if (e.amount > 0) moment(e.targetCombatantId, 'heal', struck ? RIDER_MS : 0);
        break;
      case 'StatChanged':
        if (e.delta !== 0) moment(e.combatantId, e.delta > 0 ? 'raise' : 'lower', struck ? RIDER_MS : 0);
        break;
      case 'Rested':
        moment(e.combatantId, 'rest');
        break;
      case 'Fainted':
        moment(e.combatantId, 'faint', beat.holdsKo ? KO_HOLD_MS : 0);
        break;
      default:
        break;
    }
  }
  return cues;
}
