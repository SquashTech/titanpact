// The 15-type chart (docs/types-and-heroes.md). Authored content — tune cells here.

import { ONCE_PER_DEFENDER, type TypeChart } from '../engine/damage/typeMult';

export const TYPES = [
  'Fire',
  'Water',
  'Frost',
  'Storm',
  'Stone',
  'Nature',
  'Light',
  'Shadow',
  'Arcane',
  'Mind',
  'Spirit',
  'Iron',
  'Mech',
  'Beast',
  'Ink',
] as const;

export type TitanpactType = (typeof TYPES)[number];

function buildChart(overrides: Partial<Record<TitanpactType, Partial<Record<TitanpactType, number>>>>): TypeChart {
  const chart: TypeChart = {};
  for (const attacker of TYPES) {
    chart[attacker] = {};
    for (const defender of TYPES) {
      chart[attacker][defender] = overrides[attacker]?.[defender] ?? 1;
    }
  }
  return chart;
}

// Ink is the Inkmaster's alone (docs/doodles.md §4, Pokémon XD's Shadow): it strikes every mortal type
// for 2x and itself for 0.5x, and every type strikes it for 1x. Fourteen targets is the point. It
// strikes a dual-typed hero once, for 2x, not 4x (2026-12-08, per user direction).
export const typeChart: TypeChart = buildChart({
  Fire: { Nature: 2, Frost: 2, Water: 0.5, Stone: 0.5, Light: 0.5 },
  Water: { Fire: 2, Stone: 2, Mech: 2, Storm: 0.5, Nature: 0.5 },
  Frost: { Water: 2, Nature: 2, Beast: 2, Fire: 0.5, Iron: 0.5 },
  Storm: { Water: 2, Iron: 2, Beast: 2, Stone: 0.5, Nature: 0.5, Mech: 0.5 },
  Stone: { Fire: 2, Storm: 2, Water: 0.5, Nature: 0.5 },
  Nature: { Water: 2, Stone: 2, Fire: 0.5, Frost: 0.5, Beast: 0.5 },
  Light: { Frost: 2, Shadow: 2, Fire: 0.5, Nature: 0.5, Spirit: 0.5 },
  Shadow: { Nature: 2, Light: 2, Mind: 2, Stone: 0.5, Spirit: 0.5, Beast: 0.5 },
  Arcane: { Storm: 2, Mind: 2, Spirit: 2, Mech: 2, Light: 0.5, Iron: 0.5 },
  Mind: { Light: 2, Spirit: 2, Mech: 2, Shadow: 0.5, Arcane: 0.5, Beast: 0.5 },
  Spirit: { Light: 2, Shadow: 2, Mind: 0.5, Mech: 0.5 },
  Iron: { Frost: 2, Stone: 2, Spirit: 0.5, Mech: 0.5 },
  Mech: { Arcane: 2, Iron: 2, Beast: 2, Water: 0.5, Shadow: 0.5, Mind: 0.5 },
  Beast: { Nature: 2, Arcane: 2, Mind: 2, Frost: 0.5, Storm: 0.5, Iron: 0.5, Mech: 0.5 },
  Ink: { ...Object.fromEntries(TYPES.filter((t) => t !== 'Ink').map((t) => [t, 2])), Ink: 0.5 },
});
typeChart[ONCE_PER_DEFENDER] = ['Ink'];
