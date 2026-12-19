import * as assert from 'assert';
import { test } from './harness';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { typeChart } from '../src/data/typechart';
import { allCombatants, rosterHeroes } from '../src/data/content';
import { APPRENTICE_ROSTER_ID } from '../src/data/apprentice';
import { resolveTypeMult } from '../src/engine/damage/typeMult';
import { STARTER_IDS, createCampaign, tutorialEncounter } from '../src/run/campaign';
import { tutorialGuide } from '../src/run/campaignTutorial';

const content = { heroes: rosterHeroes, moves, progression: progressionTable };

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
