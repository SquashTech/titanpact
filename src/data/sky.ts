// The sky (docs/the-sky.md §2–§4): five constellations, one a way to play. How to Play holds the
// tutorial (docs/the-tutorial.md), the Infinite its five Cycles, the Trials one star a Trial, the Gauntlet its clears, and
// Strange Worlds the twisted runs to come. Each is drawn in a band of its own; shapes are first pass.
// Strange Worlds is named seats, uncharted until its scenarios are authored (§10).

import type { ConstellationDefinition, ScenarioDefinition, SkyContent, SkyStar } from '../run/sky';
import { TRIAL_LIST } from './trials';
import { GAUNTLET_MIN_OWNED } from '../run/gauntlet';

const WIN = { kind: 'win' } as const;

const scenario = (id: string, name: string): ScenarioDefinition => ({ id, name, goal: WIN, modifiers: {} });
/** The tutorial's one star: playing it plays the tutorial again. */
export const TUTORIAL_STAR = 'tutorial';

const SCENARIOS: readonly ScenarioDefinition[] = [
  { ...scenario(TUTORIAL_STAR, 'How to Play'), lesson: TUTORIAL_STAR },
  scenario('strange.monotype', 'One Type'),
  scenario('strange.newPlace', 'A New Place'),
  scenario('strange.strangers', 'Strangers'),
  scenario('strange.oneGuardian', 'One Guardian'),
  scenario('strange.fixedBand', 'A Fixed Band'),
  scenario('strange.puzzles', 'Puzzles'),
];

const scenarioStar = (scenarioId: string, x: number, y: number): SkyStar => ({ id: scenarioId, x, y, light: { kind: 'scenario', scenarioId } });
const chain = (n: number) => Array.from({ length: n - 1 }, (_, i) => [i, i + 1] as const);

/** A ring of `count` points, for a constellation with one star per Trial. */
function ring(count: number, i: number): { x: number; y: number } {
  const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
  return { x: 0.5 + 0.46 * Math.cos(angle), y: 0.5 + 0.46 * Math.sin(angle) };
}

const CONSTELLATIONS: readonly ConstellationDefinition[] = [
  {
    id: 'firstLight',
    name: 'How to Play',
    stars: [scenarioStar(TUTORIAL_STAR, 0.5, 0.5)],
    lines: [],
    after: [],
    rail: true,
    rewards: [{ kind: 'stardust', amount: 100 }],
  },
  {
    id: 'infinite',
    name: 'The Infinite',
    // Five nested rings, a star on each: Cycle I the outermost, Cycle V the innermost, each a step
    // round and a ring closer to the heart (2026-10-26, per user direction, replacing the pentagram).
    stars: [
      [0.46, -90],
      [0.37, -18],
      [0.28, 54],
      [0.19, 126],
      [0.1, 198],
    ].map(([r, deg], i) => ({
      id: `cycles.${i + 1}`,
      x: 0.5 + r * Math.cos((deg * Math.PI) / 180),
      y: 0.5 + r * Math.sin((deg * Math.PI) / 180),
      light: { kind: 'cycleCleared', cycle: i + 1 },
    })),
    lines: [],
    rings: true,
    after: [TUTORIAL_STAR],
    rewards: [],
  },
  {
    id: 'trials',
    name: 'The Trials',
    stars: TRIAL_LIST.map((trial, i) => ({ id: `trials.${trial.id}`, ...ring(TRIAL_LIST.length, i), light: { kind: 'trialBeaten', trialId: trial.id } })),
    lines: TRIAL_LIST.map((_, i) => [i, (i + 1) % TRIAL_LIST.length] as const),
    after: ['cycles.1'],
    shelved: true,
    rewards: [],
  },
  {
    id: 'gauntlet',
    name: 'The Gauntlet',
    // Crossed blades, the centre the first clear.
    stars: [
      [0.5, 0.5],
      [0.1, 0.1],
      [0.9, 0.9],
      [0.9, 0.1],
      [0.1, 0.9],
    ].map(([x, y], i) => ({ id: `gauntlet.${i + 1}`, x, y, light: { kind: 'gauntletCleared', count: i + 1 } })),
    lines: [
      [1, 0],
      [0, 2],
      [3, 0],
      [0, 4],
    ],
    after: ['cycles.1'],
    minOwned: GAUNTLET_MIN_OWNED,
    shelved: true,
    rewards: [],
  },
  {
    id: 'strange',
    name: 'Strange Worlds',
    stars: [
      scenarioStar('strange.monotype', 0.5, 0.5),
      scenarioStar('strange.newPlace', 0.64, 0.4),
      scenarioStar('strange.strangers', 0.62, 0.66),
      scenarioStar('strange.oneGuardian', 0.34, 0.62),
      scenarioStar('strange.fixedBand', 0.36, 0.26),
      scenarioStar('strange.puzzles', 0.78, 0.2),
    ],
    lines: chain(6),
    after: ['cycles.1'],
    uncharted: true,
    rewards: [],
  },
];

export const sky: SkyContent = {
  constellations: Object.fromEntries(CONSTELLATIONS.map((c) => [c.id, c])),
  scenarios: Object.fromEntries(SCENARIOS.map((s) => [s.id, s])),
};
