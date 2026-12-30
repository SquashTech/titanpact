import type { CombatState } from '../src/engine/state';
import { allCombatants } from '../src/data/content';
import { equipment } from '../src/data/equipment';
import { buildCombatState } from '../src/run/buildCombatState';
import { combatantIdFor } from '../src/run/combatantIds';
import type { FloorEncounter } from '../src/run/campaign';

/** Both sides placed as a real fight would place them, with `damage` HP taken off named player heroes. */
export function createCombatStateFromEncounters(fight: FloorEncounter, damage: Record<string, number>): CombatState {
  const player = fight.player.run.roster.map((e) => e.rosterId);
  const state = buildCombatState(1, allCombatants, equipment, [
    { side: 'A', squad: fight.goal?.kind === 'keep' ? fight.player.squad : { activeIds: [player[0] ?? null, player[1] ?? null], benchIds: player.slice(2) }, roster: fight.player.run.roster },
    { side: 'B', squad: fight.ai.squad, roster: fight.ai.run.roster },
  ]);
  const combatants = { ...state.combatants };
  for (const [rosterId, amount] of Object.entries(damage)) {
    const id = combatantIdFor('A', rosterId);
    combatants[id] = { ...combatants[id], currentHp: combatants[id].currentHp - amount };
  }
  return { ...state, combatants };
}
