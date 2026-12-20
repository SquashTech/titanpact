import * as assert from 'assert';
import { test } from './harness';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { typeChart } from '../src/data/typechart';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { APPRENTICE_ROSTER_ID } from '../src/data/apprentice';
import { resolveTypeMult } from '../src/engine/damage/typeMult';
import { locations } from '../src/data/locations';
import { enemies } from '../src/data/enemies';
import { BOARD_REGULARS, STARTER_IDS, campaignDungeon, createCampaign, floorEncounter, hire, hirePrice, startExpedition, tutorialEncounter } from '../src/run/campaign';
import { guidedFirstFloor, switchLesson, tutorialGuide } from '../src/run/campaignTutorial';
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

test('campaignTutorial: the first floor swaps the hero the Doodles hit hardest for one who takes them better, or teaches nothing', () => {
  const skipped: string[] = [];
  for (const starterId of STARTER_IDS) {
    for (const recruitId of BOARD_REGULARS) {
      for (const seed of [3, 11, 29]) {
        let state = createCampaign(content, starterId, seed);
        state = hire({ ...state, coins: hirePrice(state) }, content, recruitId, seed);
        const dungeon = campaignDungeon(state, state.order[0]);
        state = startExpedition(state, content, dungeon, 1);
        const fight = guidedFirstFloor(state, dungeon, floorEncounter(state, content, dungeon, locations[dungeon.locationId], enemies));
        const lesson = switchLesson(fight, state.party[0], allCombatants, moves, 1);
        if (!lesson) {
          skipped.push(`${starterId}+${recruitId}@${seed}`);
          continue;
        }
        const [first, out] = lesson.script.guidedLeads!;
        assert.strictEqual(first, state.party[0]);
        const swap = lesson.script.guide[0].find((c) => 'switchTo' in c);
        assert.ok(swap && 'switchTo' in swap && swap.actor === out, 'the second lead swaps out');
        if (!swap || !('switchTo' in swap)) continue;
        assert.ok(![first, out].includes(swap.switchTo), 'it swaps for the bench');
        assert.ok(lesson.cues.some((c) => c.at === 'leads' && c.point));
      }
    }
  }
  console.log(`    (no swap helps, so no lesson: ${skipped.join(', ') || 'none'})`);
});
