// The element wheel (docs/campaign.md §4). Authored content — tune cells here.

import { ONCE_PER_DEFENDER, type TypeChart } from '../engine/damage/typeMult';

export const TYPES = ['Fire', 'Nature', 'Water', 'Arcane', 'Spirit', 'Steel', 'Light', 'Shadow', 'Basic', 'Ink'] as const;

export type TitanpactType = (typeof TYPES)[number];

/** The eight on the wheel; Basic and Ink sit outside it. */
export const WHEEL_ELEMENTS: readonly TitanpactType[] = TYPES.filter((type) => type !== 'Basic' && type !== 'Ink');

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

// Along an arrow 2x forward and 0.5x back; Light and Shadow 2x each other; Basic 1x both ways; nothing resists itself.
// Ink is the Inkmaster's alone (docs/doodles.md §4): 2x into every element, 0.5x into Ink, read once
// per defender so a dual-typed hero takes 2x, not 4x.
export const typeChart: TypeChart = buildChart({
  Fire: { Nature: 2, Water: 0.5 },
  Nature: { Water: 2, Fire: 0.5 },
  Water: { Fire: 2, Nature: 0.5 },
  Arcane: { Spirit: 2, Steel: 0.5 },
  Spirit: { Steel: 2, Arcane: 0.5 },
  Steel: { Arcane: 2, Spirit: 0.5 },
  Light: { Shadow: 2 },
  Shadow: { Light: 2 },
  Ink: { ...Object.fromEntries(TYPES.filter((t) => t !== 'Ink').map((t) => [t, 2])), Ink: 0.5 },
});
typeChart[ONCE_PER_DEFENDER] = ['Ink'];

// How the fourteen old types fold into the wheel; save migration reads it.
export const LEGACY_TYPE_FOLD: Record<string, TitanpactType> = {
  Frost: 'Water',
  Storm: 'Arcane',
  Stone: 'Nature',
  Beast: 'Nature',
  Mind: 'Spirit',
  Iron: 'Steel',
  Mech: 'Steel',
};
