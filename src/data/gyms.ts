// The Readers' gyms (docs/readers.md §3): one fixed team a fight, built on one element's field. A gym never cheats:
// every move is in its hero's learnset by that level, every form and item one the player can own. First-pass, flagged.

import type { FieldEffectId, TypeId } from '../engine/content';

export interface GymHero {
  heroId: string;
  moveIds: readonly string[];
  /** Which of its two forms it wears (data/forms.ts), by index. */
  form?: 0 | 1;
  item?: string;
}

export interface GymBout {
  id: string;
  /** Opens on this rank's clear of the gym's chapter. */
  opensOnRank: number;
  /** Portrait at art/readers/<art>.png. */
  art: string;
  /** Leads first. */
  team: readonly GymHero[];
  lines: { intro: string; again: string; won: string; field: string; last: string };
}

export interface Gym {
  id: string;
  reader: string;
  element: TypeId;
  dungeonId: string;
  fieldEffectId: FieldEffectId;
  /** Joins for good when the second bout is won. */
  signatureHeroId: string;
  /** The first fight, then the rematch. */
  bouts: readonly [GymBout, GymBout];
}

export const gyms: readonly Gym[] = [
  {
    id: 'spirit',
    reader: 'Edith',
    element: 'Spirit',
    dungeonId: 'holySanctum',
    fieldEffectId: 'stasisBubble',
    signatureHeroId: 'tarry',
    bouts: [
      {
        id: 'gym:spirit',
        opensOnRank: 1,
        art: 'edith',
        team: [
          { heroId: 'drift', moveIds: ['stasis', 'hindsight', 'cerebralShock', 'psyshock'] },
          { heroId: 'totem', moveIds: ['poltergeist', 'soulOffering', 'mentalFortress', 'ancestorsRise'] },
          { heroId: 'dread', moveIds: ['poltergeist', 'vengeance', 'provoke', 'nevermore'] },
          { heroId: 'trance', moveIds: ['stasis', 'psyshock', 'cerebralShock', 'sandman'] },
          { heroId: 'tarry', moveIds: ['lanternLight', 'lanternHour', 'radiantBeam', 'secondWind'] },
        ],
        lines: {
          intro: 'No rush, dear. The slow ones go first here.',
          again: 'Back so soon? Sit a while. Think about who you hurry.',
          won: 'Oh, well read, dear. I came in for one chapter, you know. That was a while ago.',
          field: 'There. Now we can all take our time.',
          last: "Oh, well done. Let's not rush the ending.",
        },
      },
      {
        id: 'gym:spirit:rematch',
        opensOnRank: 3,
        art: 'edith-rewritten',
        team: [
          { heroId: 'drift', moveIds: ['stasis', 'hindsight', 'mindShatter', 'psionicWave'], form: 0, item: 'crownOfThought' },
          { heroId: 'totem', moveIds: ['seance', 'poltergeist', 'highTide', 'ancestorsRise'], form: 0, item: 'spiritBell' },
          { heroId: 'dread', moveIds: ['banish', 'vengeance', 'provoke', 'nevermore'], form: 0, item: 'graveScythe' },
          { heroId: 'trance', moveIds: ['stasis', 'brainFlay', 'psionicWave', 'sandman'], form: 0, item: 'mesmerPendulum' },
          { heroId: 'coil', moveIds: ['cerebralShock', 'psionicWave', 'breakWill', 'stranglehold'], form: 0, item: 'psiBlade' },
          { heroId: 'tarry', moveIds: ['seance', 'lanternHour', 'dawnsong', 'lanternLight'], form: 1, item: 'wraithVeil' },
        ],
        lines: {
          intro: "Have you been here before? I'm sure I had a front door once. Never mind. Slowly, now.",
          again: "Stay, dear. Everyone does, in the end. It doesn't hurt.",
          won: "Oh. I remember my front door. It was green. Take Tarry with you, would you? Somebody ought to see the ending.",
          field: 'Hush. The clocks have stopped for us.',
          last: "Is it the last page already? I've only just sat down.",
        },
      },
    ],
  },
];
