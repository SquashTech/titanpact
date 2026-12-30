import * as assert from 'assert';
import { test } from './harness';
import { CHAMPION_IDS } from '../src/data/enemies';
import { equipment } from '../src/data/equipment';
import { allCombatants, rosterHeroes, campaignProgression } from '../src/data/content';
import { locations } from '../src/data/locations';
import { moves } from '../src/data/moves';
import { relics } from '../src/data/relics';
import { passives } from '../src/data/passives';
import { TYPES } from '../src/data/typechart';
import { dungeons } from '../src/data/dungeons';
import { buildContentIndex } from '../src/run/save';
import { createCampaign, type CampaignState } from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { BACKUP_EVERY_MS, createCampaignStore, type SaveBackend } from '../src/run/campaignStore';
import { wrapEnvelope } from '../src/run/saveEnvelope';

const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
const dungeonIds = new Set(Object.keys(dungeons));
const decode = (payload: string) => decodeCampaign(payload, index, dungeonIds);

const KEY = 'save';
const fresh = createCampaign({ heroes: rosterHeroes, moves, progression: campaignProgression }, 'cinderKnight', 5);
/** A campaign told apart by its Paint. */
const at = (paint: number): CampaignState => ({ ...fresh, paint });

/** localStorage in memory: a quota in characters, and a crash after so many writes. */
function memory(held: Record<string, string> = {}) {
  const box: { held: Record<string, string>; quota: number; writesLeft: number } = { held, quota: Infinity, writesLeft: Infinity };
  const backend: SaveBackend = {
    get: (k) => box.held[k] ?? null,
    set: (k, v) => {
      if (box.writesLeft-- <= 0) throw new Error('the app closed');
      const others = Object.entries(box.held).reduce((n, [key, value]) => (key === k ? n : n + value.length), 0);
      if (others + v.length > box.quota) throw new Error('QuotaExceededError');
      box.held[k] = v;
    },
    remove: (k) => {
      if (box.writesLeft <= 0) throw new Error('the app closed');
      delete box.held[k];
    },
  };
  return { box, backend };
}

function boot(backend: SaveBackend, clock = { now: 1_000_000 }) {
  return createCampaignStore(backend, KEY, decode, () => clock.now);
}

function paintIn(store: ReturnType<typeof boot>): number | string {
  const read = store.load();
  return read.kind === 'loaded' ? read.state.paint : read.kind;
}

const aside = (held: Record<string, string>) => Object.keys(held).filter((k) => k.includes('.unreadable.')).map((k) => held[k]);

test('campaignStore: a save from before the envelope loads unchanged, and is the backup once replaced', () => {
  const old = encodeCampaign(at(40));
  const { box, backend } = memory({ [KEY]: old });
  const store = boot(backend);
  const read = store.load();
  assert.ok(read.kind === 'loaded' && read.source === 'main');
  assert.deepStrictEqual(read.state, at(40));
  assert.deepStrictEqual(Object.entries(box.held), [[KEY, old]], 'a read writes nothing');
  store.write(at(41));
  assert.strictEqual(box.held[`${KEY}.bak`], old);
  assert.deepStrictEqual(Object.keys(box.held).sort(), [KEY, `${KEY}.bak`]);
  assert.strictEqual(paintIn(boot(backend)), 41);
});

test('campaignStore: nothing stored is a new player', () => {
  assert.strictEqual(paintIn(boot(memory().backend)), 'none');
});

test('campaignStore: a corrupt main save falls back to the backup, and is kept when play goes on', () => {
  const { box, backend } = memory();
  const store = boot(backend);
  store.write(at(1));
  store.write(at(2));
  const torn = box.held[KEY].slice(0, -20);
  box.held[KEY] = torn;
  box.held[`${KEY}.bak`] = wrapEnvelope(encodeCampaign(at(1), 1));

  const next = boot(backend);
  assert.strictEqual(paintIn(next), 1);
  next.write(at(3));
  assert.deepStrictEqual(aside(box.held), [torn]);
  assert.strictEqual(paintIn(boot(backend)), 3);
});

test('campaignStore: a save nothing can read is reported, and starting over keeps every copy', () => {
  const refused = JSON.stringify({ ...at(500), version: 99 });
  const { box, backend } = memory({ [KEY]: '{"torn', [`${KEY}.bak`]: refused });
  const store = boot(backend);
  assert.strictEqual(paintIn(store), 'unreadable');
  assert.deepStrictEqual(Object.keys(box.held), [KEY, `${KEY}.bak`], 'untouched until something is written');
  store.write(at(0));
  store.write(at(1));
  assert.deepStrictEqual(aside(box.held), ['{"torn', refused]);
  assert.strictEqual(paintIn(boot(backend)), 1);

  box.held[KEY] = '{"again';
  delete box.held[`${KEY}.bak`];
  boot(backend).write(at(2));
  assert.deepStrictEqual(aside(box.held), ['{"torn', refused, '{"again'], 'a second one never replaces the first');
});

test('campaignStore: a write cut off at any step leaves a readable save', () => {
  const landedOn: (number | string)[] = [];
  for (let steps = 0; steps <= 3; steps++) {
    const { box, backend } = memory();
    boot(backend).write(at(1));
    box.writesLeft = steps;
    const store = boot(backend);
    store.load();
    store.write(at(2));
    box.writesLeft = Infinity;
    landedOn.push(paintIn(boot(backend)));
  }
  assert.deepStrictEqual(landedOn, [1, 2, 2, 2]);
});

test('campaignStore: the backup holds still between refreshes, and never takes a save that does not read', () => {
  const clock = { now: 1_000_000 };
  const { box, backend } = memory();
  const store = boot(backend, clock);
  const backup = () => decode(box.held[`${KEY}.bak`].slice('tp1:00000000:'.length));
  const backupPaint = () => { const r = backup(); return r.ok ? r.state.paint : r.reason; };
  store.write(at(1));
  clock.now += BACKUP_EVERY_MS;
  store.write(at(2));
  assert.strictEqual(backupPaint(), 1);
  clock.now += 10;
  store.write(at(3));
  assert.strictEqual(backupPaint(), 1);
  // A state this build writes and cannot read back.
  store.write({ ...at(4), expeditions: -1 });
  clock.now += BACKUP_EVERY_MS;
  store.write({ ...at(5), expeditions: -1 });
  assert.strictEqual(backupPaint(), 1);
  assert.strictEqual(paintIn(boot(backend)), 1);
});

test('campaignStore: a full quota gives up the second copy, then the backup, and never the save', () => {
  const { box, backend } = memory({ [KEY]: encodeCampaign(at(1)) });
  const size = wrapEnvelope(encodeCampaign(at(1), 1_000_000)).length;

  box.quota = size + 50;
  assert.ok(boot(backend).write(at(2)).landed, 'room for one');
  assert.strictEqual(paintIn(boot(backend)), 2);

  box.held = { [KEY]: encodeCampaign(at(3)), [`${KEY}.bak`]: encodeCampaign(at(2)) };
  box.quota = size + 50;
  assert.ok(boot(backend).write(at(4)).landed, 'the backup makes room');
  assert.strictEqual(paintIn(boot(backend)), 4);

  box.held = { [KEY]: encodeCampaign(at(5)), [`${KEY}.bak`]: encodeCampaign(at(4)) };
  const before = { ...box.held };
  box.quota = 10;
  // Putting the backup back must fit, as it did before.
  const real = backend.set;
  backend.set = (k, v) => (v === before[k] ? void (box.held[k] = v) : real(k, v));
  const store = boot(backend);
  const refused = store.write(at(6));
  assert.ok(!refused.landed && refused.mirrorFree);
  assert.deepStrictEqual(box.held, before, 'the save and its backup stand');
  store.setMirror(refused.envelope);
  assert.strictEqual(paintIn(store), 6, 'the mirror carries what localStorage refused');
});

test('campaignStore: with no room to keep an unreadable save, it is not overwritten', () => {
  const unreadable = '{"torn'.padEnd(400, 'x');
  const { box, backend } = memory({ [KEY]: unreadable });
  box.quota = 500;
  const store = boot(backend);
  assert.ok(!store.write(at(1)).landed);
  assert.deepStrictEqual(box.held, { [KEY]: unreadable });
  box.quota = Infinity;
  assert.ok(store.write(at(2)).landed, 'room again');
  assert.deepStrictEqual(aside(box.held), [unreadable]);
});

test('campaignStore: unavailable storage never throws, and the mirror alone brings the campaign back', () => {
  const dead = () => { throw new Error('SecurityError'); };
  const store = boot({ get: dead, set: dead, remove: dead });
  assert.strictEqual(paintIn(store), 'none');
  const { envelope, landed } = store.write(at(7));
  assert.ok(!landed);
  const later = boot({ get: dead, set: dead, remove: dead });
  later.setMirror(envelope);
  assert.strictEqual(paintIn(later), 7);
  store.clear();
  assert.strictEqual(paintIn(store), 'none');

  const only = boot({ get: dead, set: dead, remove: dead });
  only.setMirror('{"torn');
  assert.strictEqual(paintIn(only), 'unreadable');
  assert.ok(!only.write(at(8)).mirrorFree, 'the only copy of an unreadable save is left alone');
});

test('campaignStore: the newest copy wins, even when the clock has gone back', () => {
  const clock = { now: 2_000_000 };
  const { backend } = memory();
  const first = boot(backend, clock);
  const { envelope } = first.write(at(1));
  clock.now = 5;
  const second = boot(backend, clock);
  second.setMirror(envelope);
  second.load();
  second.write(at(2));
  const third = boot(backend, clock);
  third.setMirror(envelope);
  assert.strictEqual(paintIn(third), 2);
});

test('campaignStore: erasing takes every copy', () => {
  const { box, backend } = memory({ [KEY]: '{"torn' });
  const store = boot(backend);
  store.write(at(1));
  store.write(at(2));
  store.clear();
  assert.deepStrictEqual(box.held, {});
  assert.strictEqual(paintIn(store), 'none');
});
