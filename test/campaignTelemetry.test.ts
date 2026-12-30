import * as assert from 'assert';
import { test } from './harness';
import { createOutbox, type Row, type Store } from '../src/app/outbox';
import { addTime, changesBetween, fightEvent, leaveEvent, newLog, placeNow, rowFor, startEvent, type CampaignEvent, type CampaignLog, type CampaignRow } from '../src/app/campaignRecords';
import { campaignReport } from '../scripts/telemetry/campaignReport';
import { allCombatants, campaignProgression, rosterHeroes } from '../src/data/content';
import { enemies } from '../src/data/enemies';
import { gyms } from '../src/data/gyms';
import { locations } from '../src/data/locations';
import { moves } from '../src/data/moves';
import { campaignDungeon, createCampaign, INTERLUDES, interludeEncounter, joinHero, tutorialEncounter, winFloor, type CampaignState } from '../src/run/campaign';
import { arrive, gateLevel, mapOf, nestAwake, openGate, pathsOf, spotEncounter, startWalk } from '../src/run/campaignMap';
import { boutLevel, gymEncounter } from '../src/run/gyms';
import { combatantIdFor } from '../src/run/combatantIds';
import { xpForLevel } from '../src/run/growth';
import { createCombatStateFromEncounters } from './campaignFixtures';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const who = { playerId: 'p', build: 'abc', now: Date.UTC(2027, 0, 2) };
const forest = mapOf('forbiddenForest')!;

const leveled = (state: CampaignState, level: number): CampaignState => ({ ...state, roster: state.roster.map((e) => ({ ...e, xp: xpForLevel(level) })) });

/** On the Forest's map in area 1, with a Fire and a Water hero and nobody of Nature. */
function inForest(level: number, cleared: Record<string, number> = {}): CampaignState {
  let state = joinHero(createCampaign(content, 'cinderKnight', 5), content, 'tidecaller', level, 3);
  state = { ...leveled(state, level), tutorial: false, order: ['wildsEdge', 'forbiddenForest', ...state.order.filter((id) => id !== 'wildsEdge' && id !== 'forbiddenForest')], cleared: { wildsEdge: 1, ...cleared }, interludes: [...gyms.map((g) => g.bouts[0].id), 'quillsRematch'] };
  return startWalk(state, campaignDungeon(state, 'forbiddenForest'), forest, 1);
}

const fightAt = (state: CampaignState, kind: string) => {
  const spotId = Object.keys(forest.spots).find((id) => forest.spots[id].kind === kind && forest.spots[id].area === 1)!;
  return spotEncounter(state, content, campaignDungeon(state, 'forbiddenForest'), locations.forbiddenForest, enemies, forest, spotId)!;
};

function memoryStore(): Store & { held: Map<string, string> } {
  const held = new Map<string, string>();
  return { held, read: (key) => (held.has(key) ? JSON.parse(held.get(key)!) : null), write: (key, value) => void held.set(key, JSON.stringify(value)) };
}

test('campaign telemetry: a row holds these columns and nothing else', () => {
  const state = createCampaign(content, 'cinderKnight', 5);
  const { log, row } = rowFor(newLog(state, 'c'), state, startEvent(state), who);
  assert.deepStrictEqual(Object.keys(row).sort(), ['area', 'area_ms', 'at', 'build', 'campaign_id', 'chapter', 'chapter_no', 'chapters_cleared', 'data', 'kind', 'party', 'play_ms', 'player_id', 'seq']);
  assert.deepStrictEqual([row.seq, log.seq, row.chapter, row.data], [1, 1, null, { fresh: true, starter: 'cinderKnight' }]);
  assert.strictEqual(row.party[0].heroId, 'cinderKnight');
});

test('campaign telemetry: play time is kept whole and by place', () => {
  const state = inForest(12);
  let log = addTime(newLog(state, 'c'), null, 1000);
  log = addTime(log, placeNow(state), 500);
  log = addTime(log, placeNow(state), -90);
  const { row } = rowFor(log, state, { kind: 'leave', place: placeNow(state), data: {} }, who);
  assert.deepStrictEqual([row.play_ms, row.area_ms, row.chapter, row.chapter_no, row.area], [1500, 500, 'forbiddenForest', 2, 1]);
});

test('campaign telemetry: a Guardian fight carries the level it recommends, its rounds and its clear', () => {
  const state = inForest(12);
  const dungeon = campaignDungeon(state, 'forbiddenForest');
  const fight = fightAt(state, 'boss');
  const board = createCombatStateFromEncounters(fight, {});
  const fallen = combatantIdFor('A', 'tidecaller');
  const combat = { ...board, round: 8, combatants: { ...board.combatants, [fallen]: { ...board.combatants[fallen], currentHp: 0, fainted: true } } };
  const { place, data } = fightEvent(state, { of: 'walk', fight }, 'win', { combat });
  assert.deepStrictEqual(place, { chapter: 'forbiddenForest', area: 1 });
  assert.deepStrictEqual([data.fight, data.outcome, data.rounds, data.kos, data.recommendedLevel, data.repeat], ['guardian', 'win', 7, 1, dungeon.ranks[0].recommendedLevel, false]);

  const won = winFloor(state, content, dungeon, fight, combat, allCombatants).state;
  const [clear] = changesBetween(state, won, rosterHeroes);
  assert.deepStrictEqual([clear.kind, clear.place, clear.data.count], ['clear', { chapter: 'forbiddenForest', area: 1 }, 1]);
});

test('campaign telemetry: a nest is told from the Doodles on the path, and a fight given up keeps its round', () => {
  const state = inForest(12, { forbiddenForest: 1 });
  const nest = Object.keys(forest.spots).find((id) => nestAwake(state, forest, id))!;
  const fight = spotEncounter(state, content, campaignDungeon(state, 'forbiddenForest'), locations.forbiddenForest, enemies, forest, nest)!;
  const { data } = fightEvent(state, { of: 'walk', fight }, 'giveUp', { round: 4 });
  assert.deepStrictEqual([data.fight, data.outcome, data.rounds, data.kos, data.repeat], ['nest', 'giveUp', 3, null, true]);
  assert.strictEqual(fightEvent(inForest(12), { of: 'walk', fight: fightAt(inForest(12), 'fight') }, 'loss', { round: null }).data.fight === 'nest', false);
});

test('campaign telemetry: Readers and Quill are recorded against the level they stand at', () => {
  const state = { ...inForest(12), expedition: null };
  const gym = gyms.find((g) => g.dungeonId === 'forbiddenForest')!;
  const reader = fightEvent(state, { of: 'reader', gym, bout: gym.bouts[0], fight: gymEncounter(state, content, gym, gym.bouts[0]) }, 'loss', { round: 3 });
  assert.deepStrictEqual([reader.place, reader.data.fight, reader.data.recommendedLevel], [{ chapter: 'forbiddenForest', area: null }, 'reader', boutLevel(state, gym, gym.bouts[0])]);
  const quill = fightEvent(state, { of: 'quill', interlude: INTERLUDES[0], fight: interludeEncounter(state, content, INTERLUDES[0]) }, 'win', { round: 3 });
  assert.deepStrictEqual([quill.place, quill.data.fight, quill.data.id, quill.data.recommendedLevel], [null, 'quill', INTERLUDES[0].id, INTERLUDES[0].level]);
});

test('campaign telemetry: a roadblock met too weak, one met without its element, and one opened', () => {
  const before = inForest(1);
  const dungeon = campaignDungeon(before, 'forbiddenForest');
  const paths = pathsOf(forest).filter((p) => p.gate?.needs);
  const water = paths.find((p) => p.gate!.needs === 'Water' && (gateLevel(dungeon, forest, p) ?? 0) > 1)!;
  const nature = paths.find((p) => p.gate!.needs === 'Nature')!;
  const stand = (state: CampaignState, path: typeof water) => arrive(state, dungeon, forest, { at: path.from, toward: { path: path.key, step: 1 }, walked: [] });

  const met = stand(before, water);
  const [weak, ...more] = changesBetween(before, met, rosterHeroes);
  assert.deepStrictEqual([weak.kind, weak.data.id, weak.data.verdict, weak.data.has, more.length], ['gate', water.gate!.id, 'weak', 1, 0]);
  assert.deepStrictEqual(changesBetween(met, { ...met, maps: { ...met.maps } }, rosterHeroes), [], 'standing there still is not meeting it again');
  assert.strictEqual(changesBetween(met, stand(met, nature), rosterHeroes)[0].data.verdict, 'missing');

  const grown = leveled(met, 40);
  const [opened] = changesBetween(grown, openGate(grown, forest, water.gate!.id), rosterHeroes);
  assert.deepStrictEqual([opened.kind, opened.data.id, opened.data.has], ['gateOpened', water.gate!.id, 40]);
});

test('campaign telemetry: leaving mid-fight says which fight', () => {
  const state = createCampaign(content, 'cinderKnight', 5);
  assert.deepStrictEqual(leaveEvent(state, 'tutorialFight', { of: 'tutorial', fight: tutorialEncounter(state, content) }, 2).data, { screen: 'tutorialFight', fight: 'tutorial', id: null, round: 2 });
  assert.deepStrictEqual(leaveEvent(state, 'party', null, null), { kind: 'leave', place: null, data: { screen: 'party' } });
});

test('campaign telemetry: another save, or the same state, is no change', () => {
  const state = inForest(12);
  assert.deepStrictEqual(changesBetween(state, state, rosterHeroes), []);
  assert.deepStrictEqual(changesBetween(state, { ...state, seed: 6, clears: { 'forbiddenForest:1': 1 } }, rosterHeroes), []);
});

const outboxOf = (send: (rows: Row[]) => Promise<number | null>, cap = 10) => {
  const store = memoryStore();
  return { store, box: createOutbox(store, { key: 'k', cap, batch: 3, send }), held: () => (store.read<Row[]>('k') ?? []).map((r) => r.n) };
};

test('outbox: rows wait offline or on a missing table, then go in batches, oldest first', async () => {
  let status: number | null = null;
  const sent: unknown[][] = [];
  const { box, held } = outboxOf(async (rows) => (sent.push(rows.map((r) => r.n)), status));
  for (const n of [1, 2, 3, 4]) box.add({ n });
  await box.flush();
  status = 404;
  await box.flush();
  assert.deepStrictEqual(held(), [1, 2, 3, 4]);
  sent.length = 0;
  status = 201;
  await box.flush();
  assert.deepStrictEqual([sent, held()], [[[1, 2, 3], [4]], []]);
});

test('outbox: a batch with a row already in goes again one at a time, losing nothing', async () => {
  const table = new Set<unknown>([2]);
  const { box, held } = outboxOf(async (rows) => {
    if (rows.some((r) => table.has(r.n))) return 409;
    rows.forEach((r) => table.add(r.n));
    return 201;
  });
  for (const n of [1, 2, 3, 4, 5]) box.add({ n });
  await box.flush();
  assert.deepStrictEqual([[...table].sort(), held()], [[1, 2, 3, 4, 5], []]);
});

test('outbox: past its cap the oldest go, and a row added during a send is kept', async () => {
  let added = false;
  const got: unknown[] = [];
  const { box, held } = outboxOf(async (rows) => {
    if (!added) box.add({ n: 5 });
    added = true;
    got.push(...rows.map((r) => r.n));
    return 201;
  }, 3);
  for (const n of [1, 2, 3, 4]) box.add({ n });
  assert.deepStrictEqual(held(), [2, 3, 4]);
  await box.flush();
  assert.deepStrictEqual([got, held()], [[2, 3, 4, 5], []]);
});

test('campaign report: chapter time, a retried Guardian, a repeat clear and a roadblock come out of the rows', () => {
  const state = inForest(12);
  let log: CampaignLog = newLog(state, 'c');
  const rows: CampaignRow[] = [];
  const add = (minutes: number, event: CampaignEvent) => {
    const next = rowFor(addTime(log, event.place, minutes * 60_000), state, event, who);
    log = next.log;
    rows.push(next.row);
  };
  const place = placeNow(state);
  const boss = fightAt(state, 'boss');
  const gate = { id: 'log', element: 'Water', needs: 14, has: 12 };
  add(0, { kind: 'start', place: null, data: { fresh: true, starter: 'cinderKnight' } });
  add(10, { kind: 'gate', place, data: { ...gate, verdict: 'weak' } });
  add(5, fightEvent(state, { of: 'walk', fight: boss }, 'giveUp', { round: 4 }));
  add(5, fightEvent(state, { of: 'walk', fight: boss }, 'win', { round: 6 }));
  add(0, { kind: 'clear', place, data: { count: 1, recommendedLevel: 10 } });
  add(10, { kind: 'gateOpened', place, data: gate });
  add(5, { kind: 'clear', place, data: { count: 2, recommendedLevel: 10 } });
  add(1, leaveEvent(state, 'shop', null, null));
  const text = campaignReport([...rows].reverse()).map((line) => line.replace(/ {2,}/g, '|'));
  const has = (line: string) => assert.ok(text.includes(line), `${line}\n--\n${text.join('\n')}`);
  has('|p|36 min|1|Lv 12|2027-01-02|ch 2 area 1|shop');
  has('|ch 2 area 1|1|20 min|20 min|20 min|12.0|10');
  has('|guardian ch 2 area 1|2|1|0|1|4.0|1|0%|12.0|8|4.0|4.0');
  has('|p|1|0|0.0');
  has('|forbiddenForest log|1|1|1|1|2.0|100%|20 min|0');
  assert.deepStrictEqual(campaignReport([]), ['0 campaigns from 0 players']);
});
