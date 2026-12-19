// The campaign's opening fight, guided (docs/campaign-tutorial.md): round 1's taps are the game's,
// the rest are the player's.

import type { HeroDefinition, MoveDefinition, TypeId } from '../engine/content';
import { resolveTypeMult } from '../engine/damage/typeMult';
import { APPRENTICE_ROSTER_ID } from '../data/apprentice';
import { typeChart } from '../data/typechart';
import { dungeons, type Dungeon } from '../data/dungeons';
import { doodleAtTier, doodles } from '../data/doodles';
import { titanspawn } from '../data/titanspawn';
import { floorLevel, rankOf, type CampaignState, type FloorEncounter } from './campaign';
import { spawnTierFor } from './difficulty';
import { generateFixedEncounter } from './enemyGen';
import { withSpawnBodies } from './spawn';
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

/** The worst a foe's element does to a hero of `types`, and that element. */
function threatTo(types: readonly TypeId[], foes: readonly HeroDefinition[]): { mult: number; type: TypeId | null } {
  let worst = { mult: 0, type: null as TypeId | null };
  for (const foe of foes) {
    const mult = resolveTypeMult(typeChart, foe.types[0], types);
    if (mult > worst.mult) worst = { mult, type: foe.types[0] };
  }
  return worst;
}

/**
 * The first dungeon's first fight: the lead hero and the one these Doodles hit hardest go in, then
 * that one swaps for the bench hero who takes them best. Null when no swap would help.
 */
export function switchLesson(fight: FloorEncounter, leadId: string, heroes: Record<string, HeroDefinition>, moves: Record<string, MoveDefinition>, seed: number): TutorialGuide | null {
  const roster = fight.player.run.roster.filter((e) => !e.down);
  const lead = roster.find((e) => e.rosterId === leadId);
  if (!lead || roster.length < 3) return null;
  const foes = fight.ai.run.roster.map((e) => heroes[e.heroId]).filter((h): h is HeroDefinition => !!h);
  const threat = (e: RosterEntry) => threatTo(heroes[e.heroId].types, foes);
  const others = roster.filter((e) => e !== lead).sort((a, b) => threat(b).mult - threat(a).mult || (b.rosterId === APPRENTICE_ROSTER_ID ? 1 : 0) - (a.rosterId === APPRENTICE_ROSTER_ID ? 1 : 0));
  const out = others[0];
  const into = others[others.length - 1];
  const hit = threat(out);
  if (!hit.type || threat(into).mult >= hit.mult) return null;

  const target = fight.ai.squad.activeIds[0];
  const targetTypes = target ? heroes[fight.ai.run.roster.find((e) => e.rosterId === target)!.heroId]?.types ?? [] : [];
  const leadMove = target ? leadMoveOf(lead, heroes[lead.heroId], targetTypes, moves) : null;
  const round1: StoryCommand[] = [{ actor: out.rosterId, switchTo: into.rosterId }];
  if (target && leadMove) round1.unshift({ actor: lead.rosterId, moveId: leadMove.id, target: { side: STORY_ENEMY_SIDE, rosterId: target } });

  const speaker = out.rosterId === APPRENTICE_ROSTER_ID ? out.rosterId : lead.rosterId;
  const intoName = heroes[into.heroId].name;
  const text =
    out.rosterId === speaker
      ? `${hit.type} hits me hard. Swap me out for ${intoName}, who takes it better.`
      : `${hit.type} hits ${heroes[out.heroId].name} hard. Swap in ${intoName}, who takes it better.`;
  return {
    script: { seed, enemyScript: [], guide: [round1], guidedLeads: [lead.rosterId, out.rosterId] },
    cues: [
      { round: 0, at: 'leads', point: true },
      { round: 1, point: true, lines: [{ by: speaker, text }] },
    ],
  };
}

/** The guided first floor fields the dungeon's own Doodles, so the matchup the lesson names is the one on the field. */
export function guidedFirstFloor(state: CampaignState, dungeon: Dungeon, fight: FloorEncounter): FloorEncounter {
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const ids = dungeons[dungeon.id].tutorialDoodles.map((id) => doodleAtTier(id, spawnTierFor(rank.act)));
  const level = floorLevel(dungeon, rank, expedition.floor);
  const ai = withSpawnBodies(generateFixedEncounter(expedition.seed * 31 + 7, ids, { ...titanspawn, ...doodles }, { level, mastery: 0 }), rank.act);
  return { ...fight, ai };
}
