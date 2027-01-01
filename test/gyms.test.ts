// The Readers' gyms (docs/readers.md §3): fair teams, when each opens, and the hero a rematch brings home.

import * as assert from 'assert';
import { readdirSync } from 'node:fs';
import { test } from './harness';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { fieldEffects } from '../src/data/fieldEffects';
import { forms } from '../src/data/forms';
import { GYM_LEVELS, REMATCH_LEVELS, gyms } from '../src/data/gyms';
import { heroes } from '../src/data/heroes';
import { ITEM_CATALOG } from '../src/data/itemCatalog';
import { moves } from '../src/data/moves';
import { passives } from '../src/data/passives';
import { MEETINGS } from '../src/data/readerMeetings';
import { progressionTable } from '../src/data/progression';
import { isReaderHero, readerHeroes } from '../src/data/readerHeroes';
import { statuses } from '../src/data/statuses';
import { typeChart } from '../src/data/typechart';
import { pilotActions } from '../src/run/pilot';
import { locations } from '../src/data/locations';
import { chapterLock } from '../src/view/campaign/bookPages';
import { INTERLUDES, counterTeam, createCampaign, dungeonOpen, TRUE_ENDING_RANK, seeded, STARTER_IDS, type CampaignState } from '../src/run/campaign';
import { DUNGEON_SLOTS, dungeons } from '../src/data/dungeons';
import { boutLevel, boutOpen, gymAt, gymEncounter, meetReader, nextBout, READER_LESSON, readerAtFire, winBout } from '../src/run/gyms';
import { mapOf, roadFrom } from '../src/run/campaignMap';
import { learnsetFor } from '../src/run/learnset';
import { movePool } from '../src/run/moveBoard';
import { levelOf } from '../src/run/growth';
import { landsFirst } from '../src/engine/combat/priority';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { applyStatus } from '../src/engine/combat/statusEngine';
import { createFightState } from './fixtures';
import type { CombatState } from '../src/engine/state';
import { createCombatStateFromEncounters } from './campaignFixtures';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const edith = gyms.find((g) => g.id === 'spirit')!;
const at = (starter: string, dungeonId: string, rank: number, interludes: string[] = []): CampaignState => {
  const base = createCampaign(content, starter, 5);
  return { ...base, cleared: { ...Object.fromEntries(base.order.map((id) => [id, 1])), [dungeonId]: rank }, interludes };
};

test('gyms: every hero of a team fights with what a player could have: moves learned by that level, its own form, a real item', () => {
  for (const gym of gyms) {
    if (gym.fieldEffectId) assert.ok(fieldEffects[gym.fieldEffectId], gym.id);
    else assert.strictEqual(gym.element, 'Steel', 'only Steel has no field');
    for (const starter of STARTER_IDS) {
      for (const bout of gym.bouts) {
        const state = at(starter, gym.dungeonId, 1);
        const level = boutLevel(state, gym, bout);
        const team = bout.team;
        assert.ok(team.length >= 2 && team.length <= 6);
        // Brand's Taper leads: at that level nobody else can set the field.
        assert.strictEqual(team[bout.id === 'gym:fire' ? 0 : team.length - 1].heroId, gym.signatureHeroId, `${bout.id}: the Reader's own hero comes last`);
        for (const member of team) {
          const hero = rosterHeroes[member.heroId];
          const pool = new Set(movePool(hero, campaignProgression, moves).map((m) => m.moveId));
          const learned = new Set(learnsetFor(hero, campaignProgression, moves).filter((e) => e.level <= level && pool.has(e.moveId)).map((e) => e.moveId));
          assert.strictEqual(new Set(member.moveIds).size, 4, `${bout.id}: ${hero.name} holds four moves`);
          for (const id of member.moveIds) assert.ok(learned.has(id), `${bout.id}: ${hero.name} cannot know ${id} at ${level}`);
          assert.ok(hero.types.includes(gym.element), `${bout.id}: ${hero.name} is not ${gym.element}`);
          if (member.form !== undefined) assert.ok(forms[hero.id][member.form]);
          if (member.item) assert.ok(ITEM_CATALOG.some((i) => i.id === member.item), member.item);
        }
        if (gym.fieldEffectId) assert.ok(team.some((m) => m.moveIds.some((id) => moves[id].fieldEffectApplication === gym.fieldEffectId)), `${bout.id}: nobody sets the field`);
      }
    }
  }
});

test('gyms: the first three can each stand first, second or third', () => {
  for (const id of ['light', 'steel', 'arcane']) {
    const gym = gyms.find((g) => g.id === id)!;
    const places = STARTER_IDS.map((starter) => at(starter, gym.dungeonId, 1).order.indexOf(gym.dungeonId));
    assert.deepStrictEqual(places.sort(), [1, 2, 3], id);
  }
});

test('gyms: the first fights climb the road between the Guardians and end under Quill, the rematches climb from the ending to the true one', () => {
  const quill = Math.max(...INTERLUDES.map((i) => i.level));
  GYM_LEVELS.forEach((level, place) => {
    assert.ok(level > DUNGEON_SLOTS[place + 1][0].bossLevel && level < DUNGEON_SLOTS[place + 2][0].bossLevel, `place ${place}: ${level}`);
    assert.ok(level < quill);
  });
  const [ending, , truly] = DUNGEON_SLOTS[DUNGEON_SLOTS.length - 1];
  assert.strictEqual(truly.rank, TRUE_ENDING_RANK);
  REMATCH_LEVELS.forEach((level, i) => assert.ok(level > ending.bossLevel && level < truly.bossLevel && (i === 0 || level > REMATCH_LEVELS[i - 1])));
  assert.strictEqual(GYM_LEVELS.length, REMATCH_LEVELS.length);
});

test('gyms: the next chapter waits on the Reader, and one already walked stays open', () => {
  for (const gym of gyms) {
    for (const starter of STARTER_IDS) {
      const walked = at(starter, gym.dungeonId, 1, INTERLUDES.map((i) => i.id));
      const next = walked.order[walked.order.indexOf(gym.dungeonId) + 1];
      const { [next]: _, ...cleared } = walked.cleared;
      const reached = { ...walked, cleared };
      assert.ok(!dungeonOpen(reached, next), `${starter}: ${next} waits on ${gym.reader}`);
      assert.ok(dungeonOpen({ ...reached, interludes: [...reached.interludes, gym.bouts[0].id] }, next));
      assert.ok(dungeonOpen(walked, next), 'an old save keeps what it walked');
    }
  }
});

test('gyms: the first fight opens on Rank I, the rematch on the first won and the book ended', () => {
  for (const gym of gyms) {
    const [first, rematch] = gym.bouts;
    assert.strictEqual(nextBout({ ...at('sprig', gym.dungeonId, 0) }, gym), null);
    const opened = at('sprig', gym.dungeonId, 1);
    assert.strictEqual(nextBout(opened, gym), first);
    assert.strictEqual(nextBout({ ...opened, interludes: [first.id] }, gym), null, 'nothing waits between the two');
    const ended = { ...at('sprig', gym.dungeonId, 1), clears: { 'inkmastersLibrary:1': 1 } };
    assert.ok(!boutOpen(ended, gym, rematch), 'the rematch waits on the first');
    assert.strictEqual(nextBout({ ...at('sprig', gym.dungeonId, 3), interludes: [first.id] }, gym), null, 'and on the ending, whatever the rank');
    assert.strictEqual(nextBout({ ...ended, interludes: [first.id] }, gym), rematch);
    assert.ok(boutLevel(opened, gym, first) < boutLevel(opened, gym, rematch));
    assert.ok(boutLevel(opened, gym, rematch) <= 100);
  }
});

test("gyms: a win pays once, and only the rematch brings the Reader's own hero home", () => {
  const gym = edith;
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

/** Tarry against Valor alone, Valor Haunted or not. */
function duel(haunted: boolean): CombatState {
  const seat = (heroId: string, side: 'A' | 'B') => ({ combatantId: `${side}:${heroId}`, heroId, side });
  const state = createFightState(77, [seat('tarry', 'A')], [seat('valor', 'B')]);
  const tarry = state.combatants['A:tarry'];
  const armed: CombatState = {
    ...state,
    combatants: { ...state.combatants, 'A:tarry': { ...tarry, currentMana: 200, passives: { noHurry: { passiveId: 'noHurry', stacks: 1 } } } },
  };
  return haunted ? applyStatus(armed, 1, 'B:valor', statuses.Haunt, {}).state : armed;
}

test('No Hurry: 30% more on a foe yet to move, nothing on one that has, and a Haunt that sends the foe last turns it on', () => {
  const config = { heroes: allCombatants, moves, typeChart, statuses, passives, fieldEffects, benchHpRegenFlat: 0 };
  const hit = (haunted: boolean) => {
    const state = duel(haunted);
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
  const late = hit(false);
  const early = hit(true);
  assert.strictEqual(late.first, false);
  assert.strictEqual(early.first, true);
  assert.ok(Math.abs(early.amount / late.amount - 1.3) < 0.04, `${early.amount} against ${late.amount}`);
});

const ROUND = { heroes: allCombatants, moves, typeChart, statuses, passives, fieldEffects, benchHpRegenFlat: 0 };
const cast = (combatantId: string, moveId: string, declaredTarget: string | null) => ({ kind: 'move' as const, combatantId, moveId, declaredTarget });

/** One hero with its own innate beside Valor, against Ursa. */
function pair(heroId: string, passiveId: string): CombatState {
  const seat = (id: string, side: 'A' | 'B') => ({ combatantId: `${side}:${id}`, heroId: id, side });
  const state = createFightState(77, [seat(heroId, 'A'), seat('valor', 'A')], [seat('ursa', 'B')]);
  const own = state.combatants[`A:${heroId}`];
  return { ...state, combatants: { ...state.combatants, [own.combatantId]: { ...own, passives: { [passiveId]: { passiveId, stacks: 1 } } } } };
}

test('Rise and Shine: the hero Sunup heals gains Ambush 20, and nobody else', () => {
  const { state } = resolveRound(pair('sunup', 'riseAndShine'), [cast('A:sunup', 'mend', 'A:valor')], ROUND);
  assert.strictEqual(state.combatants['A:valor'].statuses.Ambush?.magnitude, 20);
  assert.ok(!state.combatants['A:sunup'].statuses.Ambush);
});

test('True Weight: 25% more on a foe with no stage, nothing on one raised or lowered, and Sunder keeps a raise from switching it off', () => {
  const hit = (stages: Record<string, number>, first: string | null = null, sundered = false) => {
    const board = pair('dozer', 'trueWeight');
    const plainBoard: CombatState = {
      ...board,
      combatants: { ...board.combatants, 'B:ursa': { ...board.combatants['B:ursa'], statStages: stages }, 'A:dozer': { ...board.combatants['A:dozer'], statStages: { speed: -2 } } },
    };
    const state = sundered ? applyStatus(plainBoard, 1, 'B:ursa', statuses.Sunder, {}).state : plainBoard;
    // Dozer is slowed, so a raise of Ursa's own lands first.
    const actions = [...(first ? [cast('B:ursa', first, null)] : []), cast('A:dozer', 'heavyBlow', 'B:ursa')];
    const dealt = resolveRound(state, actions, ROUND).events.find((e) => e.type === 'DamageDealt' && e.targetCombatantId === 'B:ursa');
    assert.ok(dealt && dealt.type === 'DamageDealt');
    return dealt.amount;
  };
  const plain = hit({});
  // Speed and Attack move nothing in the hit itself, so the ratio is the passive alone.
  assert.ok(Math.abs(plain / hit({ attack: 1 }) - 1.25) < 0.04);
  assert.ok(Math.abs(plain / hit({ speed: -1 }) - 1.25) < 0.04);
  assert.strictEqual(hit({ attack: 0 }), plain, 'a stage back at 0 is no stage');
  assert.ok(hit({}, 'sharpen') < plain * 0.9, 'a raise first switches it off');
  assert.ok(Math.abs(hit({}, 'sharpen', true) / plain - 1) < 0.04, 'refused while Sundered');
});

test('Seconds: the partner gains half of a grant, a Rest and the regen of the round, and a field that doubles regen doubles its share', () => {
  const after = (field: string | null) => {
    const board = pair('potluck', 'seconds');
    const spent = Object.fromEntries(Object.entries(board.combatants).map(([id, c]) => [id, { ...c, currentMana: 20 }]));
    const state = { ...board, combatants: spent, activeFieldEffect: field ? { fieldEffectId: field, roundsRemaining: 5, rules: fieldEffects[field] } : null } as CombatState;
    const { events } = resolveRound(state, [], ROUND);
    return events.flatMap((e) => (e.type === 'ManaGranted' && e.targetCombatantId === 'A:valor' ? [e.amount] : []));
  };
  assert.deepStrictEqual(after(null), [5]);
  assert.deepStrictEqual(after('surgingMagic'), [10]);
  const fed = resolveRound(pair('potluck', 'seconds'), [cast('A:potluck', 'infuse', 'A:potluck')], ROUND).events;
  assert.ok(fed.some((e) => e.type === 'ManaGranted' && e.targetCombatantId === 'A:valor' && e.amount === 20));
});

const kits = (from: CombatState, lists: Record<string, readonly string[]> = {}) => ({ heroes: allCombatants, moves, statuses, typeChart, passives, moveIdsFor: (id: string) => lists[id] ?? allCombatants[from.combatants[id].heroId].moveIds });

test("gyms: a Reader sets its field with one hero while it is down, and leaves it be once it is up", () => {
  const gym = edith;
  const state = at('sprig', gym.dungeonId, 1);
  const fight = gymEncounter(state, content, gym, gym.bouts[0]);
  const board = createCombatStateFromEncounters(fight, {});
  const lists = Object.fromEntries(Object.values(board.combatants).filter((c) => c.side === 'B').map((c) => [c.combatantId, gym.bouts[0].team.find((h) => h.heroId === c.heroId)!.moveIds]));
  const sets = (from: CombatState) =>
    pilotActions(from, 'B', { ...kits(from, lists), keepsField: gym.fieldEffectId }, { switching: true, together: true }).filter((a) => a.kind === 'move' && moves[a.moveId].fieldEffectApplication === gym.fieldEffectId).length;
  assert.strictEqual(sets(board), 1);
  assert.strictEqual(sets({ ...board, activeFieldEffect: { fieldEffectId: gym.fieldEffectId!, roundsRemaining: 5 } }), 0);
});

test("gyms: a Reader's two heroes bring down together a foe neither can alone, and split when one is enough", () => {
  const seat = (id: string, side: 'A' | 'B') => ({ combatantId: `${side}:${id}`, heroId: id, side });
  const lists = { 'B:ursa': ['heavyBlow'], 'B:crag': ['heavyBlow'] };
  const targetsAt = (hp: number, together: boolean) => {
    const from = createFightState(77, [seat('valor', 'A'), seat('sprig', 'A')], [seat('ursa', 'B'), seat('crag', 'B')]);
    from.combatants['A:valor'].currentHp = hp;
    return pilotActions(from, 'B', kits(from, lists), { switching: false, together }).map((a) => (a.kind === 'move' ? a.declaredTarget : null));
  };
  const hps = Array.from({ length: 60 }, (_, i) => 4 * (i + 1));
  for (const hp of hps) assert.ok(!targetsAt(hp, true).includes(null), `nobody Rests with a hit to land, at ${hp}`);
  assert.ok(hps.some((hp) => new Set(targetsAt(hp, false)).size === 1 && new Set(targetsAt(hp, true)).size === 2), 'never both into a foe one of them finishes');
  assert.ok(hps.some((hp) => !targetsAt(hp, false).every((t) => t === 'A:valor') && targetsAt(hp, true).every((t) => t === 'A:valor')), 'both into a foe it takes two to finish');
});

test('gyms: a Reader pulls a hero out before a Rest can set its Runes off for the knockout', () => {
  const seat = (id: string, side: 'A' | 'B') => ({ combatantId: `${side}:${id}`, heroId: id, side });
  const from = createFightState(77, [seat('zenith', 'A'), seat('valor', 'A')], [seat('ursa', 'B'), seat('crag', 'B'), seat('hart', 'B')]);
  const leaves = (state: CombatState) => pilotActions(state, 'B', kits(state), { switching: true, together: true }).some((a) => a.kind === 'switch' && a.combatantId === 'B:ursa');
  from.combatants['B:ursa'].currentHp = 20;
  assert.ok(!leaves(from));
  assert.ok(leaves(applyStatus(from, 1, 'B:ursa', statuses.Rune, { magnitude: 3 }).state));
});

test('gyms: a shut chapter names everyone still to beat', () => {
  const fresh = createCampaign(content, 'sprig', 5);
  const [opening, first, second, , fourth] = fresh.order;
  assert.strictEqual(chapterLock(fresh, first), "Clear Wild's Edge Rank I to open");
  assert.strictEqual(chapterLock({ ...fresh, cleared: { [opening]: 1 } }, first), '');
  const gym = gymAt(first)!;
  const name = locations[dungeons[first].locationId].name;
  assert.strictEqual(chapterLock(fresh, second), `Beat the ${name} Reader to open`);
  assert.strictEqual(chapterLock({ ...fresh, cleared: { [first]: 1 } }, second), `Beat ${gym.reader} to open`);
  assert.match(chapterLock(fresh, fourth), /^Beat the .+ Reader, then Quill, to open$/);
  const beaten = { ...fresh, cleared: Object.fromEntries(fresh.order.slice(0, 4).map((id) => [id, 1])), interludes: gyms.map((g) => g.bouts[0].id) };
  assert.strictEqual(chapterLock(beaten, fourth), 'Beat Quill to open');
});

/** Two a side, the first of A holding its innate; `edit` changes any of them. */
function board(heroId: string, passiveId: string, edit: (id: string) => object = () => ({}), field: string | null = null): CombatState {
  const seat = (id: string, side: 'A' | 'B') => ({ combatantId: `${side}:${id}`, heroId: id, side });
  const state = createFightState(77, [seat(heroId, 'A'), seat('valor', 'A')], [seat('ursa', 'B'), seat('crag', 'B')]);
  const combatants = Object.fromEntries(
    Object.entries(state.combatants).map(([id, c]) => [id, { ...c, currentMana: 90, ...(id === `A:${heroId}` ? { passives: { [passiveId]: { passiveId, stacks: 1 } } } : {}), ...edit(id) }])
  );
  return { ...state, combatants, activeFieldEffect: field ? { fieldEffectId: field, roundsRemaining: 5, rules: fieldEffects[field] } : null } as CombatState;
}

test('Catching Fire: a Burn that ticks lights the foe beside it, once', () => {
  const lit = resolveRound(board('taper', 'catchingFire'), [cast('A:taper', 'longBurn', 'B:ursa')], ROUND);
  assert.ok(lit.state.combatants['B:ursa'].statuses.Burn && lit.state.combatants['B:crag'].statuses.Burn);
  assert.ok(!lit.state.combatants['A:valor'].statuses.Burn && !lit.state.combatants['A:taper'].statuses.Burn);
  const again = resolveRound(lit.state, [], ROUND);
  assert.ok(!again.events.some((e) => e.type === 'StatusApplied' && e.statusId === 'Burn'), 'a Burn already lit is left to burn down');
});

test('Cold Welcome: whoever comes in against Mizzle is Frozen, and only them', () => {
  const seat = (id: string, side: 'A' | 'B') => ({ combatantId: `${side}:${id}`, heroId: id, side });
  const base = createFightState(77, [seat('mizzle', 'A'), seat('valor', 'A'), seat('zenith', 'A')], [seat('ursa', 'B'), seat('crag', 'B'), seat('drift', 'B')]);
  const mizzle = base.combatants['A:mizzle'];
  const state = { ...base, combatants: { ...base.combatants, 'A:mizzle': { ...mizzle, passives: { coldWelcome: { passiveId: 'coldWelcome', stacks: 1 } } } } };
  const swap = (side: 'A' | 'B', out: string, id: string) => ({ kind: 'switch' as const, combatantId: `${side}:${out}`, benchedCombatantId: `${side}:${id}` });
  const after = resolveRound(state, [swap('A', 'valor', 'zenith'), swap('B', 'crag', 'drift')] as never, ROUND).state;
  assert.ok(after.combatants['B:drift'].statuses.Freeze);
  for (const id of ['B:ursa', 'A:zenith', 'A:mizzle']) assert.ok(!after.combatants[id].statuses.Freeze, id);
});

test('Light Fingers: a hit on a Bleeding foe takes 15 of its Mana, and a clean one keeps its own', () => {
  const taken = (bleeding: boolean) => {
    const state = board('pilfer', 'lightFingers', (id) => (id === 'B:ursa' && bleeding ? { statuses: { Bleed: { statusId: 'Bleed', magnitude: 0 } } } : {}));
    const { events } = resolveRound(state, [cast('A:pilfer', 'fadeStrike', 'B:ursa')], ROUND);
    return { lost: events.flatMap((e) => (e.type === 'ManaChanged' && e.combatantId === 'B:ursa' && e.newMana < e.previousMana ? [e.previousMana - e.newMana] : [])), won: events.some((e) => e.type === 'ManaGranted' && e.targetCombatantId === 'A:pilfer' && e.amount === 15) };
  };
  assert.deepStrictEqual(taken(true), { lost: [15], won: true });
  assert.deepStrictEqual(taken(false), { lost: [], won: false });
});

test("Pollinate: a hit gives the partner Renew, Honeyflow heals Bumble, and Verdant Earth grows whoever holds the Renew", () => {
  const { state, events } = resolveRound(board('bumble', 'pollinate'), [cast('A:bumble', 'honeyflow', 'B:ursa')], ROUND);
  assert.ok(events.some((e) => e.type === 'StatusApplied' && e.statusId === 'Renew' && e.combatantId === 'A:valor'));
  assert.ok(!state.combatants['A:bumble'].statuses.Renew);
  assert.strictEqual(state.activeFieldEffect?.fieldEffectId, 'verdantEarth');
  assert.strictEqual(state.combatants['A:valor'].statStages?.attack, 1);
});

test("gyms: a Reader sits at their own chapter's Rest on the first walk, once", () => {
  for (const gym of gyms) {
    const base = createCampaign(content, 'sprig', 5);
    const map = mapOf(gym.dungeonId)!;
    const walk = (at: string, cleared = {}) => ({ ...base, cleared, expedition: { dungeonId: gym.dungeonId, rank: 1, floor: 0, unsecuredPaint: 0, seed: 1, stops: [], taken: [], walk: { at, toward: null, beaten: [], rested: [] } } }) as CampaignState;
    assert.strictEqual(readerAtFire(walk('fire')), gym);
    assert.strictEqual(readerAtFire(walk('camp')), null);
    assert.strictEqual(readerAtFire(walk('fire', { [gym.dungeonId]: 1 })), null);
    const met = meetReader(walk('fire'), gym);
    assert.strictEqual(readerAtFire(met), null);
    assert.ok(met.lessons.includes(READER_LESSON));
    for (const kind of ['boss', 'camp'] as const) assert.ok(roadFrom(map, 'fire', kind).length > 20, `${gym.dungeonId}: no way from the fire to the ${kind}`);
  }
});

test('gyms: every meeting ends with the hero taken or gone, is short, and puts nobody to work before they are there', () => {
  const walkers = readdirSync('art/walkers');
  for (const gym of gyms) {
    const { reader, hero, beats } = MEETINGS[gym.id];
    const lines = beats.filter((b) => 'say' in b);
    assert.ok(lines.length <= 6, gym.id);
    assert.ok(walkers.includes(`${gym.bouts[0].art}.png`) && walkers.includes(`${gym.signatureHeroId}.png`), gym.id);
    const here = new Set(['lead', ...(reader ? ['reader'] : []), ...(hero ? ['hero'] : [])]);
    for (const b of beats) {
      if ('appear' in b) here.add(b.appear);
      const who = 'walk' in b ? b.walk : 'hop' in b ? b.hop : 'emote' in b ? b.who : 'ink' in b ? 'hero' : null;
      assert.ok(!who || here.has(who), `${gym.id}: ${who} is not there yet`);
    }
    assert.ok(beats.some((b) => 'walk' in b && b.walk === 'hero' && 'up' in b.to && b.to.up > 500), gym.id);
  }
  for (const starter of STARTER_IDS) {
    const [, one, other] = createCampaign(content, starter, 5).order;
    for (const id of [one, other]) assert.ok(!gymAt(id) || MEETINGS[gymAt(id)!.id].first, `${id} can be the first Reader met`);
  }
});
