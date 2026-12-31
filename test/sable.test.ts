// Sable's first meeting (docs/second-rival.md §4): when they stand in the road, who is there, and what taking one does.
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
import { createCampaign, counterTeam, INTERLUDES, campaignDungeon, interludeEncounter, joinHero, STARTER_IDS, STARTERS_FREED_BY, STARTING_LEVEL, winFloor, winInterlude, type CampaignState } from '../src/run/campaign';
import { mapOf, runawayAt, spotEncounter, startWalk, stopAt } from '../src/run/campaignMap';
import { enemies } from '../src/data/enemies';
import { createCombatStateFromEncounters } from './campaignFixtures';
import { FIRST_RESCUE_ID, lostHeroes } from '../src/run/campaignRescue';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { buildContentIndex } from '../src/run/save';
import { levelOf } from '../src/run/growth';
import { SABLE_LEVEL, sableEncounter, sableLevel, sablesHeroes, sableStep, takeFromSable, winSable } from '../src/run/sable';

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

test('sable: the one taken joins for no Paint, and the two who ran are out of every rescue and off Quill\'s team', () => {
  for (let pick = 0; pick < 3; pick++) {
    const won = win(homeward('sprig'));
    assert.strictEqual(sableStep(won), 'take');
    const id = won.sable[pick];
    const state = takeFromSable(won, content, id);
    assert.deepStrictEqual([state.paint, state.rescued, state.inked], [won.paint, won.rescued, won.inked]);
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
  const state = takeFromSable(won, content, first);
  assert.strictEqual(takeFromSable(state, content, second), state);
});

test("sable: the two who ran outlast Quill's last challenge, still out there to be met", () => {
  const won = win(homeward('sprig'));
  const state = takeFromSable(won, content, won.sable[0]);
  const last = INTERLUDES.find((i) => i.id === STARTERS_FREED_BY)!;
  assert.deepStrictEqual(winInterlude(state, content, last, interludeEncounter(state, content, last)).state.sable, state.sable);
});

test('sable: the two who ran turn up on a few walks, on beaten ground or not, and each is caught once', () => {
  for (const dungeonId of createCampaign(content, 'sprig', 8).order.slice(0, 2)) {
    const map = mapOf(dungeonId)!;
    const won = win(homeward('sprig'));
    assert.strictEqual(runawayAt(startWalk(won, campaignDungeon(won, 'wildsEdge'), mapOf('wildsEdge')!, 1), campaignDungeon(won, 'wildsEdge'), mapOf('wildsEdge')!), null, 'nobody has run yet');
    let state: CampaignState = { ...takeFromSable(won, content, won.sable[0]), interludes: INTERLUDES.map((i) => i.id) };
    const dungeon = campaignDungeon(state, dungeonId);
    let met = 0;
    for (let walk = 0; walk < 400; walk++) {
      state = startWalk({ ...state, expedition: null }, dungeon, map, 1);
      const runaway = runawayAt(state, dungeon, map);
      if (!runaway) continue;
      met++;
      if (met % 3 > 0) continue;
      assert.deepStrictEqual([stopAt(state, rosterHeroes, dungeon, map, runaway.spotId)!.kind, stopAt(state, rosterHeroes, dungeon, map, runaway.spotId)!.heroId], ['rescue', runaway.heroId]);
      const fight = spotEncounter(state, content, dungeon, locations[dungeon.locationId], enemies, map, runaway.spotId)!;
      const spent = state.rescues;
      const { state: after } = winFloor(state, content, dungeon, fight, createCombatStateFromEncounters(fight, {}), allCombatants);
      assert.ok(!after.sable.includes(runaway.heroId) && after.inked.some((h) => h.heroId === runaway.heroId));
      assert.deepStrictEqual(after.rescues, spent, 'no rescue spot is spent');
      assert.strictEqual(runawayAt(after, dungeon, map), null, 'one a walk');
      state = after;
      if (state.sable.length === 0) break;
    }
    assert.deepStrictEqual(state.sable, [], `${dungeonId}: both are caught in the end`);
  }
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
  assert.deepStrictEqual([sableStep(read(won)), read(won).sable], ['take', won.sable]);
  const { sable, ...older } = homeward('sprig');
  assert.strictEqual(sable.length, 0);
  assert.strictEqual(sableStep(read(older)), 'fight');
});
