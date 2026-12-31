// Sable's first meeting (docs/second-rival.md §4): when they stand in the road, who is there, and what saving one does.
import * as assert from 'assert';
import { test } from './harness';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { CHAMPION_IDS } from '../src/data/enemies';
import { moves } from '../src/data/moves';
import { equipment } from '../src/data/equipment';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { locations } from '../src/data/locations';
import { dungeons } from '../src/data/dungeons';
import { TYPES } from '../src/data/typechart';
import { createCampaign, counterTeam, INTERLUDES, interludeEncounter, joinHero, STARTER_IDS, STARTERS_FREED_BY, STARTING_LEVEL, winInterlude, type CampaignState } from '../src/run/campaign';
import { cleanHero } from '../src/run/campaignCleaning';
import { FIRST_RESCUE_ID, lostHeroes } from '../src/run/campaignRescue';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { buildContentIndex } from '../src/run/save';
import { levelOf } from '../src/run/growth';
import { SABLE_LEVEL, sableEncounter, sableLevel, sablesHeroes, sableStep, saveFromSable, winSable } from '../src/run/sable';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };

function homeward(starter: string, extra: Partial<CampaignState> = {}): CampaignState {
  const base = createCampaign(content, starter, 8);
  return { ...joinHero({ ...base, tutorial: false }, content, FIRST_RESCUE_ID, STARTING_LEVEL, 1), cleared: { [base.order[0]]: 1 }, paint: 500, ...extra };
}
const win = (state: CampaignState) => winSable(state, content, sableEncounter(state, content)).state;
const elements = (ids: readonly string[]) => ids.map((id) => rosterHeroes[id].types[0]);

test('sable: they stand in the road once the opening is cleared, with one Steel, one Arcane and one Spirit hero against the party and Quill', () => {
  for (const starter of STARTER_IDS) {
    assert.strictEqual(sableStep(createCampaign(content, starter, 8)), null);
    const state = homeward(starter);
    assert.strictEqual(sableStep(state), 'fight');
    const fight = sableEncounter(state, content);
    assert.strictEqual(fight.player.run.roster.length, 3);
    assert.deepStrictEqual(elements(fight.ai.run.roster.map((e) => e.heroId)), ['Steel', 'Arcane', 'Spirit']);
    assert.ok(fight.ai.run.roster.every((e) => levelOf(e) === SABLE_LEVEL));
  }
});

test('sable: the one saved is washed and joins, and the two left are out of every rescue and off Quill\'s team', () => {
  for (let pick = 0; pick < 3; pick++) {
    const won = win(homeward('sprig'));
    assert.strictEqual(sableStep(won), 'save');
    const id = won.sable[pick];
    const state = cleanHero(saveFromSable(won, id), content, id);
    assert.strictEqual(sableStep(state), null);
    assert.ok(state.party.includes(id) && !state.sable.includes(id) && state.sable.length === 2);
    for (const other of state.sable) {
      assert.ok(!lostHeroes(state, rosterHeroes, rosterHeroes[other].types[0]).includes(other));
      assert.ok(!counterTeam(state, content, 40).includes(other));
    }
  }
});

test('sable: a second pick is refused', () => {
  const won = win(homeward('sprig'));
  const [first, second] = won.sable;
  const state = saveFromSable(won, first);
  assert.strictEqual(saveFromSable(state, second), state);
});

test("sable: winning Quill's last challenge brings the two home, so nobody is lost for good", () => {
  const won = win(homeward('sprig'));
  const state = saveFromSable(won, won.sable[0]);
  const last = INTERLUDES.find((i) => i.id === STARTERS_FREED_BY)!;
  const after = winInterlude(state, content, last, interludeEncounter(state, content, last)).state;
  assert.deepStrictEqual(after.sable, []);
  for (const id of state.sable) assert.ok(after.roster.some((e) => e.heroId === id));
});

test('sable: past that challenge they never come, and nobody is held back from rescue', () => {
  const state = homeward('sprig', { interludes: [STARTERS_FREED_BY] });
  assert.strictEqual(sableStep(state), null);
  assert.deepStrictEqual(sablesHeroes(state), []);
});

test('sable: an older file meets heroes it does not hold, at its own level', () => {
  const base = homeward('sprig');
  const held = joinHero(base, content, sablesHeroes(base)[0], 30, 2);
  const state = { ...held, cleared: { ...held.cleared, [held.order[1]]: 1 } };
  const team = sableEncounter(state, content).ai.run.roster;
  assert.deepStrictEqual(elements(team.map((e) => e.heroId)), ['Steel', 'Arcane', 'Spirit']);
  assert.ok(team.every((e) => !state.roster.some((r) => r.heroId === e.heroId) && levelOf(e) === sableLevel(state)));
});

test('sable: a save closed between the win and the choice opens on the choice, and one from before Sable reads as not met', () => {
  const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
  const read = (state: unknown) => {
    const out = decodeCampaign(encodeCampaign(state as CampaignState), index, new Set(Object.keys(dungeons)));
    assert.ok(out.ok, out.ok ? '' : out.reason);
    return (out as { state: CampaignState }).state;
  };
  const won = win(homeward('sprig'));
  assert.deepStrictEqual([sableStep(read(won)), read(won).sable], ['save', won.sable]);
  const { sable, ...older } = homeward('sprig');
  assert.strictEqual(sable.length, 0);
  assert.strictEqual(sableStep(read(older)), 'fight');
});
