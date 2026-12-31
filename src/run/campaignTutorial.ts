// The campaign's opening fight, guided (docs/campaign-tutorial.md): round 1's taps are the game's,
// the rest are the player's.

import type { HeroDefinition, MoveDefinition, TypeId } from '../engine/content';
import { resolveTypeMult } from '../engine/damage/typeMult';
import { APPRENTICE_ROSTER_ID, GUIDE_SPREAD_ID } from '../data/apprentice';
import { typeChart } from '../data/typechart';
import type { Dungeon } from '../data/dungeons';
import { doodleAtTier, doodles } from '../data/doodles';
import { titanspawn } from '../data/titanspawn';
import { floorLevel, rankOf, type CampaignState, type FloorEncounter } from './campaign';
import { spawnTierFor } from './difficulty';
import { generateFixedEncounter } from './enemyGen';
import { withSpawnBodies, withSpawnHp } from './spawn';
import type { RosterEntry } from './state';
import { STORY_ENEMY_SIDE, STORY_PLAYER_SIDE, type StoryCommand, type StoryCue, type StoryScript } from './story';

/** The hero's best single-target hit on a foe of `targetTypes`: power by matchup and STAB. */
export function leadMoveOf(entry: RosterEntry, hero: HeroDefinition, targetTypes: readonly TypeId[], moves: Record<string, MoveDefinition>): MoveDefinition | null {
  const score = (m: MoveDefinition) => (m.basePower ?? 0) * resolveTypeMult(typeChart, m.type, targetTypes) * (hero.types.includes(m.type) ? 1.25 : 1);
  const hits = entry.unlockedMoveIds
    .map((id) => moves[id])
    .filter((m): m is MoveDefinition => !!m && m.kind === 'damage' && m.target === 'singleEnemy');
  return hits.sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Past what the two on the field can do to it in a round, Fang's Pack Hunter counted, so the switch is the answer and not a knockout. */
export const ARRIVAL_HP = 240;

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
      talk: [
        { text: "This is the Inkmaster's book, so we battle the way he wrote it: in turns. Everyone picks a move, then everyone acts." },
        { text: "And it's fastest first! This is the order we'll all go in. The more Speed you have, the sooner you act.", show: 'order' },
      ],
      lines: [{ by: speaker, text: starterMove ? `${starterMove.type} hits these Doodles hard. ${starterMove.name} on that one, and I'll take the other.` : 'Hit that one, and I will take the other.' }],
    },
    { round: 2, lines: [{ by: speaker, text: 'Your call now. Finish them.' }] },
  ];
  return { script: { seed, enemyScript: [], guide: [round1] }, cues };
}

/** Fang's fight: Quill on Basic, then round 1 drops the Doodle beside him with the starter's best hit and the guide's spread, held first to show how a move reads. */
export function fangGuide(fight: FloorEncounter, heroes: Record<string, HeroDefinition>, moves: Record<string, MoveDefinition>, seed: number): TutorialGuide {
  const [starterId, guideId] = fight.player.squad.activeIds;
  const starter = fight.player.run.roster.find((e) => e.rosterId === starterId)!;
  const doodle = fight.ai.run.roster[0];
  const hit = leadMoveOf(starter, heroes[starter.heroId], heroes[doodle.heroId].types, moves)!;
  const by = guideId ?? starter.rosterId;
  const spread = moves[GUIDE_SPREAD_ID].name;
  const name = heroes[starter.heroId].name;
  return {
    // No crit or high roll: the starter's hit has to fall short of the knockout without the spread.
    script: {
      seed,
      enemyScript: [],
      fixedRolls: true,
      guide: [[{ actor: starter.rosterId, moveId: hit.id, target: { side: STORY_ENEMY_SIDE, rosterId: doodle.rosterId } }, ...(guideId ? [{ actor: guideId, moveId: GUIDE_SPREAD_ID }] : [])]],
    },
    cues: [
      {
        round: 1,
        point: true,
        anatomy: GUIDE_SPREAD_ID,
        actor: guideId ?? undefined,
        talk: [{ text: "Fang's Basic, and Basic stands apart from the other elements. Nothing is strong or weak against it, so we'll just have to wear Fang down.", show: 'basic' }],
        lines: [{ by, text: `The Doodle first. ${hit.name} won't be enough alone, ${name}, but I've got an idea.` }],
        holdLine: { by, text: `My turn. Press and hold ${spread} to see what it does.` },
        heldLine: { by, text: `It's quick, so it lands first and hurts them both. Then ${hit.name} can finish the Doodle. Tap ${spread}!` },
      },
      { round: 2, lines: [{ by, text: "Now it's only Fang. Knock the ink's hold loose!" }] },
    ],
  };
}

/**
 * The first dungeon's first fight: the starter and the new hero lead and the starter knocks out the
 * first Doodle; the one that walks in is the guide's element, which hits the starter hard, so round 2
 * swaps the starter for the guide. Null when the floor holds no arrival or it would not threaten.
 */
export function switchLesson(fight: FloorEncounter, leadId: string, heroes: Record<string, HeroDefinition>, moves: Record<string, MoveDefinition>, seed: number): TutorialGuide | null {
  const roster = fight.player.run.roster.filter((e) => !e.down);
  const lead = roster.find((e) => e.rosterId === leadId);
  const guide = roster.find((e) => e.rosterId === APPRENTICE_ROSTER_ID);
  const partner = roster.find((e) => e !== lead && e !== guide);
  const [first] = fight.ai.squad.activeIds;
  const arrival = fight.ai.squad.benchIds[0];
  if (!lead || !guide || !partner || !first || !arrival) return null;

  const typesOf = (rosterId: string) => heroes[fight.ai.run.roster.find((e) => e.rosterId === rosterId)!.heroId]?.types ?? [];
  const threat = typesOf(arrival)[0];
  const toLead = resolveTypeMult(typeChart, threat, heroes[lead.heroId].types);
  if (toLead < 2 || resolveTypeMult(typeChart, threat, heroes[guide.heroId].types) >= toLead) return null;
  const hit = leadMoveOf(lead, heroes[lead.heroId], typesOf(first), moves);
  if (!hit) return null;

  const leadName = heroes[lead.heroId].name;
  const second = fight.ai.squad.activeIds[1];
  const swing = (rosterId: string, target: RosterEntry): StoryCommand[] => {
    const entry = fight.ai.run.roster.find((e) => e.rosterId === rosterId)!;
    const move = leadMoveOf(entry, heroes[entry.heroId], heroes[target.heroId].types, moves);
    return move ? [{ actor: rosterId, moveId: move.id, target: { side: STORY_PLAYER_SIDE, rosterId: target.rosterId } }] : [];
  };
  const secondSwings = second ? swing(second, partner) : [];
  return {
    script: {
      seed,
      // The arrival goes for the starter, so the guide is there to take it.
      enemyScript: [[...swing(first, partner), ...secondSwings], [...swing(arrival, lead), ...secondSwings]],
      fixedRolls: true,
      guide: [[{ actor: lead.rosterId, moveId: hit.id, target: { side: STORY_ENEMY_SIDE, rosterId: first } }], [{ actor: lead.rosterId, switchTo: guide.rosterId }]],
      guidedLeads: [lead.rosterId, partner.rosterId],
    },
    cues: [
      { round: 0, at: 'leads', point: true },
      { round: 1, point: true },
      {
        round: 2,
        point: true,
        danger: lead.rosterId,
        talk: [
          { text: `Careful! That one's ${threat}, and ${threat} beats ${heroes[lead.heroId].types[0]}. A hit with what you're weak to hurts twice as much.`, show: { beats: [threat, heroes[lead.heroId].types[0]] } },
          { text: `It's too sturdy to knock out before it hits ${leadName}. Send me in instead. I can take it!` },
        ],
        lines: [{ by: partner.rosterId, text: `Swap ${leadName} for ${heroes[guide.heroId].name}.` }],
      },
    ],
  };
}

/** The guided first floor fields the opening fight's Doodles, and the one that walks in after the first falls. */
export function guidedFirstFloor(state: CampaignState, dungeon: Dungeon, fight: FloorEncounter): FloorEncounter {
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const lines = dungeon.tutorialArrival ? [...dungeon.tutorialDoodles, dungeon.tutorialArrival] : dungeon.tutorialDoodles;
  const ids = lines.map((id) => doodleAtTier(id, spawnTierFor(rank.act)));
  const level = fight.spot?.level ?? floorLevel(dungeon, rank, expedition.floor);
  const ai = withSpawnBodies(generateFixedEncounter(expedition.seed * 31 + 7, ids, { ...titanspawn, ...doodles }, { level, mastery: 0 }), rank.act);
  const arrival = dungeon.tutorialArrival ? ai.squad.benchIds.slice(0, 1) : [];
  return { ...fight, ai: withSpawnHp(ai, arrival, ARRIVAL_HP) };
}
