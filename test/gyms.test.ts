// The Readers' gyms (docs/readers.md §3): fair teams, when each opens, and the hero a rematch brings home.

import * as assert from 'assert';
import { test } from './harness';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { fieldEffects } from '../src/data/fieldEffects';
import { forms } from '../src/data/forms';
import { gyms } from '../src/data/gyms';
import { heroes } from '../src/data/heroes';
import { ITEM_CATALOG } from '../src/data/itemCatalog';
import { moves } from '../src/data/moves';
import { passives } from '../src/data/passives';
import { progressionTable } from '../src/data/progression';
import { isReaderHero, readerHeroes } from '../src/data/readerHeroes';
import { statuses } from '../src/data/statuses';
import { typeChart } from '../src/data/typechart';
import { pickAiAction } from '../src/run/ai';
import { counterTeam, createCampaign, seeded, STARTER_IDS, type CampaignState } from '../src/run/campaign';
import { boutLevel, boutOpen, gymEncounter, nextBout, winBout } from '../src/run/gyms';
import { learnsetFor } from '../src/run/learnset';
import { movePool } from '../src/run/moveBoard';
import { levelOf } from '../src/run/growth';
import { landsFirst } from '../src/engine/combat/priority';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { createFightState } from './fixtures';
import type { CombatState } from '../src/engine/state';
import { createCombatStateFromEncounters } from './campaignFixtures';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const at = (starter: string, dungeonId: string, rank: number, interludes: string[] = []): CampaignState => {
  const base = createCampaign(content, starter, 5);
  return { ...base, cleared: { ...Object.fromEntries(base.order.map((id) => [id, 1])), [dungeonId]: rank }, interludes };
};

test('gyms: every hero of a team fights with what a player could have: moves learned by that level, its own form, a real item', () => {
  for (const gym of gyms) {
    assert.ok(fieldEffects[gym.fieldEffectId], gym.id);
    for (const starter of STARTER_IDS) {
      for (const bout of gym.bouts) {
        const state = at(starter, gym.dungeonId, bout.opensOnRank);
        const level = boutLevel(state, gym, bout);
        assert.ok(bout.team.length <= 6);
        for (const member of bout.team) {
          const hero = rosterHeroes[member.heroId];
          const pool = new Set(movePool(hero, campaignProgression, moves).map((m) => m.moveId));
          const learned = new Set(learnsetFor(hero, campaignProgression, moves).filter((e) => e.level <= level && pool.has(e.moveId)).map((e) => e.moveId));
          assert.strictEqual(new Set(member.moveIds).size, 4, `${bout.id}: ${hero.name} holds four moves`);
          for (const id of member.moveIds) assert.ok(learned.has(id), `${bout.id}: ${hero.name} cannot know ${id} at ${level}`);
          assert.ok(hero.types.includes(gym.element), `${bout.id}: ${hero.name} is not ${gym.element}`);
          if (member.form !== undefined) assert.ok(forms[hero.id][member.form]);
          if (member.item) assert.ok(ITEM_CATALOG.some((i) => i.id === member.item), member.item);
        }
        assert.ok(bout.team.some((m) => m.moveIds.some((id) => moves[id].fieldEffectApplication === gym.fieldEffectId)), `${bout.id}: nobody sets the field`);
      }
    }
  }
});

test('gyms: a bout stands between its ranks, the first on Rank I, the rematch on the last rank and the first bout won', () => {
  for (const gym of gyms) {
    const [first, rematch] = gym.bouts;
    assert.strictEqual(nextBout({ ...at('sprig', gym.dungeonId, 0) }, gym), null);
    const opened = at('sprig', gym.dungeonId, 1);
    assert.strictEqual(nextBout(opened, gym), first);
    assert.strictEqual(nextBout({ ...opened, interludes: [first.id] }, gym), null, 'nothing waits between the two');
    assert.ok(!boutOpen(at('sprig', gym.dungeonId, 3), gym, rematch), 'the rematch waits on the first');
    assert.strictEqual(nextBout(at('sprig', gym.dungeonId, 3, [first.id]), gym), rematch);
    assert.ok(boutLevel(opened, gym, first) < boutLevel(opened, gym, rematch));
    assert.ok(boutLevel(opened, gym, rematch) <= 100);
  }
});

test("gyms: a win pays once, and only the rematch brings the Reader's own hero home", () => {
  const [gym] = gyms;
  const [first, rematch] = gym.bouts;
  const before = at('sprig', gym.dungeonId, 3);
  const fight = gymEncounter(before, content, gym, first);
  assert.ok(fight.ai.run.roster.every((e) => levelOf(e) === boutLevel(before, gym, first)));
  const won = winBout(before, content, gym, first, fight);
  assert.deepStrictEqual(won.joined, []);
  assert.strictEqual(won.state.paint, before.paint + won.paint);
  assert.ok(!won.state.roster.some((e) => e.heroId === gym.signatureHeroId));
  const home = winBout(won.state, content, gym, rematch, gymEncounter(won.state, content, gym, rematch));
  assert.deepStrictEqual(home.joined, [gym.signatureHeroId]);
  assert.strictEqual(home.state.roster.filter((e) => e.heroId === gym.signatureHeroId).length, 1);
  assert.strictEqual(nextBout(home.state, gym), null);
});

test("gyms: a Reader's own hero is on budget, in no roguelike pool, and never on Quill's team", () => {
  for (const hero of Object.values(readerHeroes)) {
    const { mpRegen: _, ...line } = hero.baseStats;
    assert.strictEqual(Object.values(line).reduce((a, b) => a + b, 0), 550, hero.id);
    const cost: Record<string, number> = { S: 6, A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };
    assert.strictEqual(Object.values(hero.growthGrades!).reduce((sum, g) => sum + cost[g], 0), 28, `${hero.id} grades`);
    assert.ok(!(hero.id in heroes) && !(hero.id in progressionTable.moveTiers));
    assert.strictEqual(movePool(hero, campaignProgression, moves).length, 20, `${hero.id} fills its tree`);
    assert.ok(gyms.some((g) => g.signatureHeroId === hero.id));
  }
  for (let seed = 0; seed < 40; seed++) {
    const state = { ...createCampaign(content, 'tidecaller', seed) };
    assert.ok(!counterTeam({ ...state, roster: [...state.roster], party: state.party }, content, 80).some(isReaderHero));
  }
});

/** Tarry against Valor alone, on a board with or without a field. */
function duel(field: string | null): CombatState {
  const seat = (heroId: string, side: 'A' | 'B') => ({ combatantId: `${side}:${heroId}`, heroId, side });
  const state = createFightState(77, [seat('tarry', 'A')], [seat('valor', 'B')]);
  const tarry = state.combatants['A:tarry'];
  return {
    ...state,
    combatants: { ...state.combatants, 'A:tarry': { ...tarry, currentMana: 200, passives: { noHurry: { passiveId: 'noHurry', stacks: 1 } } } },
    activeFieldEffect: field ? { fieldEffectId: field, roundsRemaining: 5 } : null,
  };
}

test('No Hurry: 30% more on a foe yet to move, nothing on one that has, and a field that sends the slow first turns it on', () => {
  const config = { heroes: allCombatants, moves, typeChart, statuses, passives, fieldEffects, benchHpRegenFlat: 0 };
  const hit = (field: string | null) => {
    const state = duel(field);
    const { events } = resolveRound(
      state,
      [
        { kind: 'move', combatantId: 'A:tarry', moveId: 'soulRend', declaredTarget: 'B:valor' },
        { kind: 'move', combatantId: 'B:valor', moveId: 'sharpen', declaredTarget: null },
      ],
      config
    );
    const dealt = events.find((e) => e.type === 'DamageDealt' && e.targetCombatantId === 'B:valor');
    assert.ok(dealt && dealt.type === 'DamageDealt');
    return { amount: dealt.amount, first: landsFirst(state, allCombatants, 'A:tarry', 'soulRend', 'B:valor', moves, fieldEffects, passives, statuses) };
  };
  const late = hit(null);
  const early = hit('stasisBubble');
  assert.strictEqual(late.first, false);
  assert.strictEqual(early.first, true);
  assert.ok(Math.abs(early.amount / late.amount - 1.3) < 0.04, `${early.amount} against ${late.amount}`);
});

test("gyms: the AI sets its Reader's field while it is down, most of the time, and leaves it be once it is up", () => {
  const [gym] = gyms;
  const state = at('sprig', gym.dungeonId, 1);
  const fight = gymEncounter(state, content, gym, gym.bouts[0]);
  const board = createCombatStateFromEncounters(fight, {});
  const setter = Object.values(board.combatants).find((c) => c.side === 'B' && c.heroId === gym.bouts[0].team[0].heroId)!;
  const kit = gym.bouts[0].team[0].moveIds;
  const sets = (from: CombatState) => {
    const random = seeded(3);
    let n = 0;
    for (let i = 0; i < 200; i++) {
      const action = pickAiAction(from, setter.combatantId, { heroes: allCombatants, moves, statuses, typeChart, passives, moveIdsFor: () => kit, random, playsEngines: true, keepsField: gym.fieldEffectId });
      if (action.kind === 'move' && moves[action.moveId].fieldEffectApplication === gym.fieldEffectId) n++;
    }
    return n / 200;
  };
  const down = sets(board);
  const up = sets({ ...board, activeFieldEffect: { fieldEffectId: gym.fieldEffectId, roundsRemaining: 5 } });
  assert.ok(down > 0.4, `set ${down} of the time while down`);
  assert.ok(up < 0.3, `set ${up} of the time while up`);
});
