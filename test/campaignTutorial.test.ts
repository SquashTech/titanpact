import * as assert from 'assert';
import { test } from './harness';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { typeChart } from '../src/data/typechart';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { APPRENTICE_ROSTER_ID, GUIDE_SPREAD_ID } from '../src/data/apprentice';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { equipment } from '../src/data/equipment';
import { buildCombatState } from '../src/run/buildCombatState';
import { guidedAction, scriptedEnemyActions, withStoryEnds, STORY_ENEMY_SIDE, STORY_PLAYER_SIDE, type StoryScript } from '../src/run/story';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { resolveBattleStartEntries, resolvePassiveReactions } from '../src/engine/combat/passiveEngine';
import { applyForcedReplacement, replacementCandidates } from '../src/engine/combat/switching';
import { fightWinner, type CombatState } from '../src/engine/state';
import type { CombatEvent } from '../src/engine/events';
import { resolveTypeMult } from '../src/engine/damage/typeMult';
import { locations } from '../src/data/locations';
import { enemies } from '../src/data/enemies';
import { STARTER_IDS, STARTING_LEVEL, campaignDungeon, createCampaign, floorEncounter, joinHero, practiceDue, practiceEncounter, startExpedition, tutorialEncounter, winPractice, type FloorEncounter } from '../src/run/campaign';
import { FIRST_RESCUE_ID } from '../src/run/campaignRescue';
import { guidedFirstFloor, leadMoveOf, practiceGuide, switchLesson, tutorialGuide } from '../src/run/campaignTutorial';
import { WHEEL_ELEMENTS } from '../src/data/typechart';

const content = { heroes: rosterHeroes, moves, progression: progressionTable };

test('campaignTutorial: the guide carries nothing elemental, so it never hits its partner\'s weakness', () => {
  for (const starterId of STARTER_IDS) {
    const fight = tutorialEncounter(createCampaign(content, starterId, 7), content);
    const guide = fight.player.run.roster.find((e) => e.rosterId === APPRENTICE_ROSTER_ID)!;
    for (const id of guide.unlockedMoveIds) assert.ok(!(WHEEL_ELEMENTS as readonly string[]).includes(moves[id].type), `${starterId}'s guide holds ${id} (${moves[id].type})`);
  }
});

for (const starterId of STARTER_IDS) {
  test(`campaignTutorial: ${starterId}'s guided round lands a super-effective hit and a guide hit that is not resisted`, () => {
    const state = createCampaign(content, starterId, 7);
    const fight = tutorialEncounter(state, content);
    const { script, cues } = tutorialGuide(fight, allCombatants, moves, 1);
    const round = script.guide[0];
    assert.strictEqual(round.length, 2);
    const typesOf = (rosterId: string) => allCombatants[fight.ai.run.roster.find((e) => e.rosterId === rosterId)!.heroId].types;
    for (const command of round) {
      assert.ok('moveId' in command && command.target, `${command.actor} is guided to an aimed move`);
      if (!('moveId' in command) || !command.target) continue;
      const entry = fight.player.run.roster.find((e) => e.rosterId === command.actor)!;
      assert.ok(entry.unlockedMoveIds.includes(command.moveId), `${command.actor} holds ${command.moveId}`);
      const mult = resolveTypeMult(typeChart, moves[command.moveId].type, typesOf(command.target.rosterId));
      assert.ok(command.actor === APPRENTICE_ROSTER_ID ? mult >= 1 : mult >= 2, `${command.moveId} lands at ${mult}x`);
    }
    assert.ok(cues.find((cue) => cue.round === 1)?.point, 'round 1 points the glove');
    assert.deepStrictEqual(script.enemyScript, []);
  });
}

const config = { heroes: allCombatants, moves, typeChart, statuses, passives, fieldEffects, benchHpRegenFlat: 10 };

/** A guided fight played through its script: the board after each round, the enemy's knockouts replaced in bench order. */
function playGuided(fight: FloorEncounter, script: StoryScript) {
  const leads = script.guidedLeads;
  const squad = leads
    ? { activeIds: [leads[0], leads[1]] as [string, string], benchIds: fight.player.run.roster.map((e) => e.rosterId).filter((id) => !leads.includes(id)) }
    : fight.player.squad;
  let state: CombatState = resolveBattleStartEntries(
    withStoryEnds(buildCombatState(script.seed, allCombatants, equipment, [
      { side: STORY_PLAYER_SIDE, squad, roster: fight.player.run.roster },
      { side: STORY_ENEMY_SIDE, squad: fight.ai.squad, roster: fight.ai.run.roster },
    ], passives), script),
    1, allCombatants, statuses, passives, fieldEffects
  ).state;
  const rounds: CombatEvent[][] = [];
  while (state.round <= script.guide.length && fightWinner(state) === null) {
    const player = state.active.A.filter((c): c is string => !!c && !state.combatants[c].fainted).flatMap((c) => guidedAction(script, state, c) ?? []);
    const result = resolveRound(state, [...player, ...(scriptedEnemyActions(script, state) ?? [])], config);
    state = result.state;
    for (const slot of [0, 1] as const) {
      const bench = replacementCandidates(state, 'B');
      if (state.active.B[slot] !== null || bench.length === 0) continue;
      const r = applyForcedReplacement(state, state.round, 'B', slot, bench[0], statuses);
      state = resolvePassiveReactions(r.state, r.state.round, r.events, allCombatants, statuses, passives, fieldEffects).state;
    }
    rounds.push(result.events);
  }
  return { rounds, state };
}

const maxHpOf = (fight: FloorEncounter, rosterId: string) => {
  const entry = fight.ai.run.roster.find((e) => e.rosterId === rosterId)!;
  return allCombatants[entry.heroId].baseStats.hp + (entry.growthStatGrants.hp ?? 0) + (entry.bonusStatGrants?.hp ?? 0);
};
const damageTo = (events: CombatEvent[], targetId: string) => events.reduce((sum, e) => sum + (e.type === 'DamageDealt' && e.targetCombatantId === targetId ? e.amount : 0), 0);

const knockedOut = (events: CombatEvent[]) => events.filter((e) => e.type === 'Fainted').map((e) => (e as { combatantId: string }).combatantId);

test('campaignTutorial: the first floor drops a Doodle, and the one that walks in is swapped away from', () => {
  const skipped: string[] = [];
  for (const starterId of STARTER_IDS) {
    for (const recruitId of [FIRST_RESCUE_ID]) {
      for (const seed of [3, 11, 29]) {
        let state = createCampaign(content, starterId, seed);
        state = joinHero(state, content, recruitId, STARTING_LEVEL, seed);
        const dungeon = campaignDungeon(state, state.order[0]);
        state = startExpedition(state, content, dungeon, 1);
        const fight = guidedFirstFloor(state, dungeon, floorEncounter(state, content, dungeon, locations[dungeon.locationId], enemies));
        const lesson = switchLesson(fight, state.party[0], allCombatants, moves, 1);
        const at = `${starterId}+${recruitId}@${seed}`;
        if (!lesson) {
          skipped.push(at);
          continue;
        }
        assert.deepStrictEqual(lesson.script.guidedLeads, [state.party[0], state.party[1]], `${at}: the starter and the hire lead`);
        const { rounds, state: board } = playGuided(fight, lesson.script);
        assert.ok(knockedOut(rounds[0]).includes(`B:${fight.ai.squad.activeIds[0]}`), `${at}: round 1 drops the first Doodle`);
        assert.ok(board.active.B.includes(`B:${fight.ai.squad.benchIds[0]}`), `${at}: the arrival walks in`);
        assert.ok(rounds[1]?.some((e) => e.type === 'SwitchedIn' && e.inCombatantId === `A:${APPRENTICE_ROSTER_ID}`), `${at}: round 2 swaps the guide in`);
        const arrival = fight.ai.squad.benchIds[0]!;
        assert.ok(rounds[1].some((e) => e.type === 'DamageDealt' && e.sourceCombatantId === `B:${arrival}` && e.targetCombatantId === `A:${APPRENTICE_ROSTER_ID}`), `${at}: the guide takes the hit meant for the starter`);
        const best = (rosterId: string) => leadMoveOf(fight.player.run.roster.find((e) => e.rosterId === rosterId)!, rosterHeroes[rosterId], allCombatants[fight.ai.run.roster.find((e) => e.rosterId === arrival)!.heroId].types, moves)!;
        const stay: StoryScript = { ...lesson.script, guide: [lesson.script.guide[0], [state.party[0], state.party[1]].map((id) => ({ actor: id, moveId: best(id).id, target: { side: STORY_ENEMY_SIDE, rosterId: arrival } }))] };
        const stayed = playGuided(fight, stay).rounds[1];
        assert.ok(damageTo(stayed, `B:${arrival}`) < maxHpOf(fight, arrival), `${at}: staying in does not knock it out`);
      }
    }
  }
  assert.ok(skipped.length === 0, `no lesson for ${skipped.join(', ')}`);
});

test('campaignTutorial: the practice fight leads the hire and the guide, holds the spread, and it hits both', () => {
  for (const starterId of STARTER_IDS) {
    for (const recruitId of [FIRST_RESCUE_ID]) {
      let state = createCampaign(content, starterId, 5);
      state = { ...state, tutorial: false };
      state = joinHero(state, content, recruitId, STARTING_LEVEL, 5);
      assert.ok(practiceDue(state), `${starterId}+${recruitId}: the practice is owed after the hire`);
      const fight = practiceEncounter(state, content);
      assert.deepStrictEqual(fight.player.squad.activeIds, [state.party[1], APPRENTICE_ROSTER_ID]);
      const { script, cues } = practiceGuide(fight, allCombatants, moves, 1);
      const cue = cues.find((c) => c.round === 1)!;
      assert.strictEqual(cue.anatomy, GUIDE_SPREAD_ID);
      assert.ok(/hold/i.test(cue.holdLine!.text), 'the hold is asked for in words');
      const { rounds } = playGuided(fight, script);
      const splashed = rounds[0].filter((e) => e.type === 'DamageDealt' && e.moveId === GUIDE_SPREAD_ID).map((e) => (e as { targetCombatantId: string }).targetCombatantId);
      assert.strictEqual(new Set(splashed).size, 2, `${starterId}+${recruitId}: Ink Splash reaches both`);
      const first = `B:${fight.ai.squad.activeIds[0]}`;
      assert.deepStrictEqual(knockedOut(rounds[0]), [first], `${starterId}: the two together drop the first Doodle`);
      const alone = playGuided(fight, { ...script, guide: [script.guide[0].slice(0, 1)] }).rounds[0];
      assert.ok(damageTo(alone, first) > 0 && knockedOut(alone).length === 0, `${starterId}: the hit alone falls short`);
      const won = winPractice(state, content, fight).state;
      assert.ok(!practiceDue(won), 'won once, it is not owed again');
      assert.strictEqual(won.paint, state.paint, 'it pays no Paint');
    }
  }
});

test('the tutorial walk has no forks, and a walk after it does', () => {
  for (const starterId of STARTER_IDS) {
    for (const seed of [3, 11, 29, 41]) {
      const state = createCampaign(content, starterId, seed);
      const first = startExpedition(state, content, campaignDungeon(state, state.order[0]), 1);
      assert.ok(first.expedition!.stops.every((stops) => stops.length === 1), `${starterId} seed ${seed} walks a fork in the tutorial`);
      const cleared = { ...state, cleared: { [state.order[0]]: 1 } };
      const later = startExpedition(cleared, content, campaignDungeon(cleared, cleared.order[0]), 1);
      assert.ok(later.expedition!.stops.some((stops) => stops.length > 1), `${starterId} seed ${seed} has no fork after the tutorial`);
    }
  }
});
