// The campaign's opening fight, guided (docs/campaign-tutorial.md): round 1's taps are the game's,
// the rest are the player's.

import type { HeroDefinition, MoveDefinition, TypeId } from '../engine/content';
import { resolveTypeMult } from '../engine/damage/typeMult';
import { APPRENTICE_ROSTER_ID } from '../data/apprentice';
import { typeChart } from '../data/typechart';
import type { FloorEncounter } from './campaign';
import type { RosterEntry } from './state';
import { STORY_ENEMY_SIDE, type StoryCommand, type StoryCue, type StoryScript } from './story';

/** The hero's best single-target hit on a foe of `targetTypes`: power by matchup and STAB. */
export function leadMoveOf(entry: RosterEntry, hero: HeroDefinition, targetTypes: readonly TypeId[], moves: Record<string, MoveDefinition>): MoveDefinition | null {
  const score = (m: MoveDefinition) => (m.basePower ?? 0) * resolveTypeMult(typeChart, m.type, targetTypes) * (hero.types.includes(m.type) ? 1.25 : 1);
  const hits = entry.unlockedMoveIds
    .map((id) => moves[id])
    .filter((m): m is MoveDefinition => !!m && m.kind === 'damage' && m.target === 'singleEnemy');
  return hits.sort((a, b) => score(b) - score(a))[0] ?? null;
}

export interface TutorialGuide {
  script: StoryScript;
  cues: StoryCue[];
}

/** Round 1: the starter's best hit on the first Doodle, the guide's on the second; Quill calls it. Round 2 on: the player's. */
export function tutorialGuide(fight: FloorEncounter, heroes: Record<string, HeroDefinition>, moves: Record<string, MoveDefinition>, seed: number): TutorialGuide {
  const roster = fight.player.run.roster;
  const starter = roster.find((e) => e.rosterId !== APPRENTICE_ROSTER_ID)!;
  const guide = roster.find((e) => e.rosterId === APPRENTICE_ROSTER_ID);
  const [first, second] = fight.ai.squad.activeIds;
  const typesOf = (rosterId: string | null) => {
    const entry = fight.ai.run.roster.find((e) => e.rosterId === rosterId);
    return entry ? heroes[entry.heroId]?.types ?? [] : [];
  };

  const round1: StoryCommand[] = [];
  const starterHero = heroes[starter.heroId];
  const starterMove = first ? leadMoveOf(starter, starterHero, typesOf(first), moves) : null;
  if (first && starterMove) round1.push({ actor: starter.rosterId, moveId: starterMove.id, target: { side: STORY_ENEMY_SIDE, rosterId: first } });
  const guideAim = second ?? first;
  const guideMove = guide && guideAim ? leadMoveOf(guide, heroes[guide.heroId], typesOf(guideAim), moves) : null;
  if (guide && guideAim && guideMove) round1.push({ actor: guide.rosterId, moveId: guideMove.id, target: { side: STORY_ENEMY_SIDE, rosterId: guideAim } });

  const speaker = guide?.rosterId ?? starter.rosterId;
  const cues: StoryCue[] = [
    {
      round: 1,
      point: true,
      lines: [{ by: speaker, text: starterMove ? `${starterMove.type} hits these Doodles hard. ${starterMove.name} on that one, and I'll take the other.` : 'Hit that one, and I will take the other.' }],
    },
    { round: 2, lines: [{ by: speaker, text: 'Your call now. Finish them.' }] },
  ];
  return { script: { seed, enemyScript: [], guide: [round1] }, cues };
}
