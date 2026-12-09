// The six seated and the reserve (docs/seats-and-copies.md §2.4).

import * as assert from 'assert';
import { test } from './harness';
import { CHAMPION_IDS } from '../src/data/enemies';
import { equipment } from '../src/data/equipment';
import { heroes } from '../src/data/heroes';
import { locations } from '../src/data/locations';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { TYPES } from '../src/data/typechart';
import { generateMap } from '../src/run/map';
import { equipItem } from '../src/run/equipment';
import { buildContentIndex, decodeSave, encodeSave } from '../src/run/save';
import { grantEncounterLevels, levelOf } from '../src/run/growth';
import { recruitableOfType } from '../src/run/recruitNode';
import { mendRoster } from '../src/run/wounds';
import { grantMove, swapMove } from '../src/run/progression';
import {
  createRosterEntry,
  createRunState,
  dismissFromReserve,
  heldEntries,
  joinRun,
  MIN_SEATED,
  ROSTER_CAP,
  seatFromReserve,
  moveToOpenSeat,
  sendToReserve,
  swapSeats,
  type RunState,
} from '../src/run/state';

const SIX = ['cinderKnight', 'rime', 'tidecaller', 'valor', 'ursa', 'skyshear'];

function party(extra: string[] = []): RunState {
  let run = createRunState();
  for (const id of [...SIX, ...extra]) run = joinRun(run, createRosterEntry(id, id, heroes[id].moveIds));
  return run;
}

test('reserve: a hero joins an open seat, and past six the reserve — nobody has to leave', () => {
  const run = party(['crimson', 'motley']);
  assert.strictEqual(run.roster.length, ROSTER_CAP);
  assert.deepStrictEqual(run.reserve.map((r) => r.heroId), ['crimson', 'motley']);
  assert.strictEqual(heldEntries(run).length, 8);
  assert.throws(() => joinRun(run, createRosterEntry('crimson', 'crimson', [])));
});

test('reserve: seating a reserve hero swaps it with the seated one, and the seat keeps its gear', () => {
  let run = party(['crimson']);
  const piece = equipment['dagger.common'].id;
  run = { ...run, roster: run.roster.map((r) => (r.rosterId === 'rime' ? { ...r, equipment: equipItem(r.equipment, piece) } : r)) };
  run = seatFromReserve(run, 'crimson', 'rime');
  assert.ok(run.roster.some((r) => r.rosterId === 'crimson'));
  assert.deepStrictEqual(run.reserve.map((r) => r.rosterId), ['rime']);
  assert.ok(run.roster.find((r) => r.rosterId === 'crimson')!.equipment.includes(piece));
  assert.ok(!run.reserve[0].equipment.includes(piece));
  assert.strictEqual(run.roster.findIndex((r) => r.rosterId === 'crimson'), SIX.indexOf('rime'), 'into the same seat');
});

test('reserve: an open seat takes a reserve hero outright; a seat is never left below two', () => {
  let run = party(['crimson']);
  run = sendToReserve(run, 'ursa');
  assert.strictEqual(run.roster.length, ROSTER_CAP - 1);
  run = seatFromReserve(run, 'crimson');
  assert.ok(run.roster.some((r) => r.rosterId === 'crimson'));
  assert.throws(() => seatFromReserve(run, 'ursa'), 'every seat taken');
  let small = createRunState();
  for (const id of SIX.slice(0, MIN_SEATED)) small = joinRun(small, createRosterEntry(id, id, heroes[id].moveIds));
  assert.throws(() => sendToReserve(small, SIX[0]));
});

test('reserve: a seat left open keeps its items, and whoever fills it next takes them; the reserve holds none', () => {
  let run = party(['crimson']);
  const piece = equipment['dagger.common'].id;
  run = { ...run, roster: run.roster.map((r) => (r.rosterId === 'ursa' ? { ...r, equipment: [piece, piece] } : r)) };
  run = sendToReserve(run, 'ursa');
  assert.deepStrictEqual(run.reserve.find((r) => r.rosterId === 'ursa')!.equipment, [], 'the hero leaves bare');
  assert.deepStrictEqual(run.openSeats, [[piece, piece]], 'the seat keeps them');
  run = seatFromReserve(run, 'crimson');
  assert.deepStrictEqual(run.roster.find((r) => r.rosterId === 'crimson')!.equipment, [piece, piece]);
  assert.deepStrictEqual(run.openSeats, []);
  const joined = joinRun({ ...party(), roster: party().roster.slice(0, 5), openSeats: [[piece]] }, createRosterEntry('motley', 'motley', heroes.motley.moveIds));
  assert.deepStrictEqual(joined.roster[5].equipment, [piece], 'a new hero into an open seat takes its items');
  const full = joinRun(party(), { ...createRosterEntry('motley', 'motley', heroes.motley.moveIds), equipment: [piece] });
  assert.deepStrictEqual(full.reserve[0].equipment, [], 'the reserve holds no items');
});

test("reserve: two seated heroes trade seats, and with them the seats' items", () => {
  const piece = equipment['dagger.common'].id;
  let run = party();
  run = { ...run, roster: run.roster.map((r) => (r.rosterId === 'rime' ? { ...r, equipment: [piece] } : r)) };
  run = swapSeats(run, 'rime', 'skyshear');
  assert.deepStrictEqual(run.roster.map((r) => r.rosterId), ['cinderKnight', 'skyshear', 'tidecaller', 'valor', 'ursa', 'rime']);
  assert.deepStrictEqual(run.roster[1].equipment, [piece], 'the item stayed in its seat');
  assert.deepStrictEqual(run.roster[5].equipment, []);
});

test('reserve: a seated hero moves into an open seat, trading items with it', () => {
  const piece = equipment['dagger.common'].id;
  let run = party();
  run = { ...run, roster: run.roster.map((r) => (r.rosterId === 'ursa' ? { ...r, equipment: [piece] } : r)) };
  run = sendToReserve(run, 'ursa');
  run = moveToOpenSeat(run, 'rime', 0);
  assert.strictEqual(run.roster.length, ROSTER_CAP - 1);
  assert.deepStrictEqual(run.roster.find((r) => r.rosterId === 'rime')!.equipment, [piece]);
  assert.deepStrictEqual(run.openSeats, [[]]);
  assert.throws(() => moveToOpenSeat(run, 'rime', 1));
});

test('reserve: dismissed is gone for good, and the Recruit node never rolls that hero again', () => {
  const run = dismissFromReserve(party(['crimson']), 'crimson');
  assert.strictEqual(run.reserve.length, 0);
  assert.ok(run.departedHeroIds?.includes('crimson'));
  assert.ok(!recruitableOfType(run, heroes, heroes.crimson.types[0]).includes('crimson'));
  assert.ok(!recruitableOfType(party(['crimson']), heroes, heroes.crimson.types[0]).includes('crimson'), 'a reserve hero is held');
  assert.throws(() => dismissFromReserve(party(), 'rime'), 'only from the reserve');
});

test('reserve: it levels with every won fight, and its levels teach it no moves', () => {
  let run = party(['crimson']);
  for (let i = 0; i < 12; i++) {
    run = grantEncounterLevels(run, heroes, () => 0.5);
    run = { ...run, encountersWon: run.encountersWon + 1 };
  }
  const seated = run.roster.find((r) => r.rosterId === 'rime')!;
  const reserve = run.reserve[0];
  assert.strictEqual(levelOf(reserve), levelOf(seated), 'the reserve does not rot');
  assert.strictEqual(reserve.unlockedMoveIds.length + reserve.spareMoveIds.length, heroes.crimson.moveIds.length, 'moves come on copies (docs/packs.md §3)');
});

test('reserve: moves are edited wherever a hero sits, and a mend reaches the reserve', () => {
  let run = party(['crimson']);
  for (const m of ['heavyBlow', 'moltenLash', 'firebrand']) run = grantMove(run, 'crimson', m);
  run = swapMove(run, 'crimson', 'ember', 'firebrand');
  assert.ok(run.reserve[0].unlockedMoveIds.includes('firebrand'));
  run = { ...run, reserve: [{ ...run.reserve[0], wounds: 40, down: true }] };
  run = mendRoster(run);
  assert.strictEqual(run.reserve[0].wounds, 0);
  assert.strictEqual(run.reserve[0].down, false);
});

test('reserve: it survives a save, and a file written before it reads an empty one', () => {
  const index = buildContentIndex({ heroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable });
  const run = { ...party(['crimson']), map: generateMap(9, 1), locationIds: Object.keys(locations).slice(0, 5) };
  const raw = JSON.parse(JSON.stringify(encodeSave(run, 'map')));
  const result = decodeSave(raw, index);
  assert.ok(result.ok, result.ok ? '' : result.reason);
  assert.deepStrictEqual(result.save.run.reserve, run.reserve);
  delete raw.run.reserve;
  const old = decodeSave(raw, index);
  assert.ok(old.ok);
  assert.deepStrictEqual(old.save.run.reserve, []);
});
