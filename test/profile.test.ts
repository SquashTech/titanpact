import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { progressionTable } from '../src/data/progression';
import { spawnPosition } from '../src/data/titanspawn';
import { ownsHero } from '../src/run/recruitment';
import {
  addPlaytime,
  createProfile,
  curseStarId,
  decodeProfile,
  hasCurseStar,
  formatPlaytime,
  hasEvolutionStar,
  PROFILE_VERSION,
  recordActReached,
  recordRunEnded,
  recordRunStarted,
  recordSpawnFought,
  RUN_HISTORY_CAP,
  starredHeroCount,
  totalStars,
  type RunEnd,
  type RunRecordHero,
} from '../src/run/profile';

const knownHeroIds: ReadonlySet<string> = new Set(Object.keys(heroes));
const knownPathIds: ReadonlySet<string> = new Set(
  Object.values(progressionTable.evolutions).flatMap((nodes) => nodes.flatMap((node) => node.paths.map((path) => path.id)))
);

/** A hero on the finishing roster, evolved down its `${heroId}-${path}` path (the path's name, camel-cased). */
function finished(heroId: string, path: string, level = 30): RunRecordHero {
  return { heroId, level, evolutionPathId: `${heroId}-${path}` };
}

function cleared(roster: RunRecordHero[]): RunEnd {
  return { outcome: 'win', actReached: 6, locationId: null, encountersWon: 16, cycle: 1, roster };
}

function wiped(actReached: number, roster: RunRecordHero[]): RunEnd {
  return { outcome: 'loss', actReached, locationId: 'wildsEdge', encountersWon: 4, cycle: 1, roster };
}

// --- Verbs ---

test('profile: a fresh profile is empty but for act I, which is where every run starts', () => {
  const profile = createProfile();
  assert.strictEqual(profile.playtimeMs, 0);
  assert.strictEqual(profile.runsStarted, 0);
  assert.strictEqual(profile.furthestAct, 1);
  assert.deepStrictEqual(profile.evolutionStars, {});
});

test('profile: playtime accumulates and ignores a clock that went backwards', () => {
  let profile = addPlaytime(createProfile(), 30_000);
  profile = addPlaytime(profile, 30_000);
  assert.strictEqual(profile.playtimeMs, 60_000);
  assert.strictEqual(addPlaytime(profile, -5_000).playtimeMs, 60_000);
  assert.strictEqual(addPlaytime(profile, NaN).playtimeMs, 60_000);
});

test('profile: the first run sealed sets firstPlayedAt, and later ones do not move it', () => {
  let profile = recordRunStarted(createProfile(), 1_000);
  assert.strictEqual(profile.firstPlayedAt, 1_000);
  profile = recordRunStarted(profile, 9_000);
  assert.strictEqual(profile.runsStarted, 2);
  assert.strictEqual(profile.firstPlayedAt, 1_000);
  assert.strictEqual(profile.lastPlayedAt, 9_000);
});

test('profile: a clear stars every EVOLVED hero on the final roster, by the form it finished in', () => {
  const profile = recordRunEnded(
    createProfile(),
    cleared([
      { heroId: 'cinderKnight', level: 30, evolutionPathId: 'cinderKnight-explosive' },
      { heroId: 'rime', level: 30, evolutionPathId: null },
    ]),
    1_000
  );
  assert.strictEqual(profile.runsCompleted, 1);
  assert.deepStrictEqual(profile.evolutionStars, { cinderKnight: ['cinderKnight-explosive'] }, 'an unevolved hero earns nothing');
  assert.ok(hasEvolutionStar(profile, 'cinderKnight', 'cinderKnight-explosive'));
  assert.ok(!hasEvolutionStar(profile, 'cinderKnight', 'cinderKnight-ironclad'));
});

test('profile: stars collect across runs, one a path, and a repeat of the same form is the same star', () => {
  let profile = recordRunEnded(createProfile(), cleared([finished('cinderKnight', 'explosive'), finished('rime', 'hoarsteel')]), 1_000);
  profile = recordRunEnded(profile, cleared([finished('cinderKnight', 'ironclad'), finished('valor', 'paladin')]), 2_000);
  profile = recordRunEnded(profile, cleared([finished('cinderKnight', 'ironclad')]), 3_000);
  assert.deepStrictEqual(profile.evolutionStars, {
    cinderKnight: ['cinderKnight-explosive', 'cinderKnight-ironclad'],
    rime: ['rime-hoarsteel'],
    valor: ['valor-paladin'],
  });
  assert.strictEqual(totalStars(profile), 4);
  assert.strictEqual(starredHeroCount(profile), 3);
});

test('profile: a loss counts as a loss and stars nobody', () => {
  const profile = recordRunEnded(createProfile(), wiped(3, [finished('rime', 'snowbound')]), 1_000);
  assert.strictEqual(profile.runsFailed, 1);
  assert.strictEqual(profile.runsCompleted, 0);
  assert.deepStrictEqual(profile.evolutionStars, {});
});

// --- Run history ---

test('profile: every run that ends goes into the history, newest first, win or loss', () => {
  let profile = recordRunEnded(createProfile(), wiped(2, [finished('rime', 'snowbound', 9)]), 1_000);
  profile = recordRunEnded(profile, cleared([finished('cinderKnight', 'explosive')]), 2_000);
  assert.strictEqual(profile.runHistory.length, 2);
  assert.strictEqual(profile.runHistory[0].outcome, 'win');
  assert.strictEqual(profile.runHistory[0].endedAt, 2_000);
  assert.strictEqual(profile.runHistory[1].outcome, 'loss');
  assert.strictEqual(profile.runHistory[1].actReached, 2);
  assert.strictEqual(profile.runHistory[1].locationId, 'wildsEdge');
  assert.deepStrictEqual(profile.runHistory[1].roster, [{ heroId: 'rime', level: 9, evolutionPathId: 'rime-snowbound' }]);
});

test('profile: a record remembers only the stars that were NEW that run', () => {
  let profile = recordRunEnded(createProfile(), cleared([finished('cinderKnight', 'explosive'), finished('rime', 'hoarsteel')]), 1_000);
  assert.deepStrictEqual(profile.runHistory[0].starsEarned, ['cinderKnight-explosive', 'rime-hoarsteel']);
  profile = recordRunEnded(profile, cleared([finished('cinderKnight', 'explosive'), finished('rime', 'hydrofreeze')]), 2_000);
  assert.deepStrictEqual(profile.runHistory[0].starsEarned, ['rime-hydrofreeze'], 'a form already starred adds nothing');
  profile = recordRunEnded(profile, wiped(5, [finished('valor', 'galvanize')]), 3_000);
  assert.deepStrictEqual(profile.runHistory[0].starsEarned, [], 'a loss stars nothing');
});

test('profile: a run length is read off the playtime clock between the pact and the end', () => {
  let profile = addPlaytime(createProfile(), 10 * 60_000);
  profile = recordRunStarted(profile, 1_000);
  assert.strictEqual(profile.runStartedAtPlaytimeMs, 10 * 60_000);
  profile = addPlaytime(profile, 42 * 60_000);
  profile = recordRunEnded(profile, wiped(3, []), 2_000);
  assert.strictEqual(profile.runHistory[0].durationMs, 42 * 60_000);
  assert.strictEqual(profile.runStartedAtPlaytimeMs, null, 'the clock is cleared for the next run');
  // A run whose pact was never sealed (a dev test run) carries no length rather than a wrong one.
  profile = recordRunEnded(profile, wiped(1, []), 3_000);
  assert.strictEqual(profile.runHistory[0].durationMs, null);
});

test('profile: the history is capped, and it is the oldest that falls off', () => {
  let profile = createProfile();
  for (let i = 1; i <= RUN_HISTORY_CAP + 5; i++) profile = recordRunEnded(profile, wiped(1, []), i);
  assert.strictEqual(profile.runHistory.length, RUN_HISTORY_CAP);
  assert.strictEqual(profile.runHistory[0].endedAt, RUN_HISTORY_CAP + 5);
  assert.strictEqual(profile.runHistory[RUN_HISTORY_CAP - 1].endedAt, 6);
});

test('profile: a record is written from a copy, so the run state it came from cannot change it', () => {
  const roster = [finished('rime', 'snowbound')];
  const profile = recordRunEnded(createProfile(), cleared(roster), 1_000);
  roster[0].level = 1;
  assert.strictEqual(profile.runHistory[0].roster[0].level, 30);
});

test('profile: furthest act only ever climbs', () => {
  let profile = recordActReached(createProfile(), 4);
  assert.strictEqual(profile.furthestAct, 4);
  profile = recordActReached(profile, 2);
  assert.strictEqual(profile.furthestAct, 4, 'a later shorter run must not walk the record back');
  profile = recordActReached(profile, 5);
  assert.strictEqual(profile.furthestAct, 5);
});

test('profile: every verb returns a new profile and leaves the old one alone', () => {
  const before = createProfile();
  recordRunStarted(before, 1);
  recordRunEnded(before, cleared([finished('rime', 'snowbound')]), 1);
  addPlaytime(before, 1_000);
  assert.deepStrictEqual(before, createProfile());
});

// --- Formatting ---

test('profile: playtime reads coarsely, and a first session is not "0m"', () => {
  assert.strictEqual(formatPlaytime(0), 'under a minute');
  assert.strictEqual(formatPlaytime(45_000), 'under a minute');
  assert.strictEqual(formatPlaytime(12 * 60_000), '12m');
  assert.strictEqual(formatPlaytime(60 * 60_000), '1h 0m');
  assert.strictEqual(formatPlaytime(4 * 60 * 60_000 + 12 * 60_000), '4h 12m');
});

// --- Decoding. The opposite policy to save.ts: keep whatever is readable. ---

test('profile: a full round trip is lossless', () => {
  let profile = recordRunStarted(createProfile(), 1_000);
  profile = recordRunEnded(profile, cleared([finished('cinderKnight', 'explosive'), finished('rime', 'hydrofreeze')]), 2_000);
  profile = addPlaytime(profile, 90_000);
  profile = recordActReached(profile, 5);
  assert.deepStrictEqual(decodeProfile(JSON.parse(JSON.stringify(profile)), knownHeroIds, knownPathIds), profile);
});

test('profile: junk decodes to a fresh profile instead of throwing', () => {
  for (const junk of [null, undefined, 42, 'nope', []]) {
    assert.deepStrictEqual(decodeProfile(junk, knownHeroIds), createProfile());
  }
});

test('profile: a partly broken file keeps every field that survived', () => {
  const decoded = decodeProfile(
    { playtimeMs: 60_000, runsStarted: 'lots', runsCompleted: 3, furthestAct: -4, evolutionStars: 'gone' },
    knownHeroIds
  );
  assert.strictEqual(decoded.playtimeMs, 60_000, 'a readable field beside a broken one is kept');
  assert.strictEqual(decoded.runsCompleted, 3);
  assert.strictEqual(decoded.runsStarted, 0, 'the unreadable field falls back, alone');
  assert.strictEqual(decoded.furthestAct, 1, 'an impossible act clamps to the floor');
  assert.deepStrictEqual(decoded.evolutionStars, {});
  assert.strictEqual(decoded.version, PROFILE_VERSION);
});

test('profile: stars for a hero or a path this build no longer ships are dropped, not taken as corruption', () => {
  const decoded = decodeProfile(
    {
      runsCompleted: 2,
      evolutionStars: { rime: ['rime-hoarsteel', 'rime-aPathThatWasCut'], aHeroThatWasCut: ['aHeroThatWasCut-somePath'] },
    },
    knownHeroIds,
    knownPathIds
  );
  assert.deepStrictEqual(decoded.evolutionStars, { rime: ['rime-hoarsteel'] });
  assert.strictEqual(decoded.runsCompleted, 2, 'the rest of the profile survives the dropped entry');
});

test('profile: a junk or repeated path is not stored, and a hero left with nothing has no entry', () => {
  const decoded = decodeProfile(
    { evolutionStars: { rime: [0, '', null], valor: 'valor-paladin', cinderKnight: ['cinderKnight-explosive', 'cinderKnight-explosive'] } },
    knownHeroIds
  );
  assert.deepStrictEqual(decoded.evolutionStars, { cinderKnight: ['cinderKnight-explosive'] });
});

test('profile: the pre-2026-09-16 run-count stars are not carried over — a count names no path', () => {
  const decoded = decodeProfile({ runsCompleted: 3, heroStars: { rime: 2, cinderKnight: 1 } }, knownHeroIds);
  assert.deepStrictEqual(decoded.evolutionStars, {});
  assert.strictEqual(decoded.runsCompleted, 3);
});

test('profile: a history line with no outcome is dropped; a readable one keeps what it can', () => {
  const decoded = decodeProfile(
    {
      runHistory: [
        { outcome: 'draw', actReached: 2 },
        'nope',
        {
          outcome: 'loss',
          actReached: 3,
          endedAt: 'yesterday',
          durationMs: -4,
          roster: [{ heroId: 'rime', level: 'high', evolutionPathId: 'rime-aPathThatWasCut' }, { level: 4 }, { heroId: 'goblin', level: 2 }],
          starsEarned: ['rime-snowbound', 'rime-aPathThatWasCut'],
        },
      ],
    },
    knownHeroIds,
    knownPathIds
  );
  assert.strictEqual(decoded.runHistory.length, 1);
  const [record] = decoded.runHistory;
  assert.strictEqual(record.endedAt, 0);
  assert.strictEqual(record.durationMs, null);
  assert.deepStrictEqual(record.roster, [
    { heroId: 'rime', level: 1, evolutionPathId: null },
    // A body this build does not recruit still finished the run.
    { heroId: 'goblin', level: 2, evolutionPathId: null },
  ]);
  assert.deepStrictEqual(record.starsEarned, ['rime-snowbound']);
});

test('profile: a history longer than the cap is cut on read, newest kept', () => {
  const runHistory = Array.from({ length: RUN_HISTORY_CAP + 3 }, (_, i) => ({ outcome: 'loss', actReached: 1, endedAt: 1000 - i }));
  const decoded = decodeProfile({ runHistory }, knownHeroIds);
  assert.strictEqual(decoded.runHistory.length, RUN_HISTORY_CAP);
  assert.strictEqual(decoded.runHistory[0].endedAt, 1000);
});

test('profile: every path in the game is a star, and every hero has exactly three', () => {
  for (const heroId of Object.keys(heroes)) {
    const paths = (progressionTable.evolutions[heroId] ?? []).flatMap((node) => node.paths);
    assert.strictEqual(paths.length, 3, `${heroId} should have three Evolution paths — three stars`);
    for (const path of paths) assert.strictEqual(path.heroId, heroId, `${path.id} is filed under the wrong hero`);
  }
});

test('profile: a companion star lit before the companion was deleted is kept for its Stardust, never shown as a star', () => {
  const decoded = decodeProfile(
    { runsStarted: 3, companionStars: ['Nature'], ascendedSpawnTypes: ['Fire'], runHistory: [{ outcome: 'win', actReached: 5, roster: [], companionType: 'Nature', starsEarned: ['companion:Beast'] }] },
    knownHeroIds,
    knownPathIds
  );
  assert.deepStrictEqual(decoded.companionStars, ['Nature']);
  assert.strictEqual(totalStars(decoded), 0);
  assert.deepStrictEqual(decoded.runHistory[0].starsEarned, [], 'a companion star leaves the history');
  assert.ok(!('companionType' in decoded.runHistory[0]) && !('ascendedSpawnTypes' in decoded));
  assert.deepStrictEqual(decoded.spawnFought, ['Nature'], "a companion's line was fought");
});

test('profile: a won fight reveals the Titanspawn lines it beat, idempotently, and survives a round trip', () => {
  let profile = recordSpawnFought(createProfile(), ['cubling', 'valor']);
  profile = recordSpawnFought(profile, ['cubling']);
  const line = spawnPosition('cubling')!.line.type;
  assert.deepStrictEqual(profile.spawnFought, [line]);
  assert.deepStrictEqual(decodeProfile(JSON.parse(JSON.stringify(profile))).spawnFought, [line]);
  assert.deepStrictEqual(decodeProfile({ runsStarted: 3 }).spawnFought, [], 'absent on an older file');
});

test('profile: a clear with a Turned werewolf on the final roster stars the curse, once — a loss, or a hero only bitten, stars nothing', () => {
  const wolf = (heroId: string): RunRecordHero => ({ heroId, level: 30, evolutionPathId: null, curseId: 'werewolf' });
  let profile = recordRunEnded(createProfile(), wiped(4, [wolf('cinderKnight')]), 1_000);
  assert.deepStrictEqual(profile.curseStars, [], 'a loss');
  profile = recordRunEnded(profile, cleared([{ heroId: 'cinderKnight', level: 30, evolutionPathId: null, curseId: null }]), 2_000);
  assert.deepStrictEqual(profile.curseStars, [], 'bitten but never Turned is recorded as no curse');
  profile = recordRunEnded(profile, cleared([wolf('cinderKnight')]), 3_000);
  assert.ok(hasCurseStar(profile, 'werewolf'));
  assert.deepStrictEqual(profile.runHistory[0].starsEarned, [curseStarId('werewolf')]);
  assert.strictEqual(totalStars(profile), 1);
  profile = recordRunEnded(profile, cleared([wolf('rime')]), 4_000);
  assert.deepStrictEqual(profile.curseStars, ['werewolf'], 'the same curse twice is the same star');
  const decoded = decodeProfile(JSON.parse(JSON.stringify(profile)), knownHeroIds, knownPathIds);
  assert.deepStrictEqual(decoded.curseStars, ['werewolf']);
  assert.deepStrictEqual(decoded.runHistory[1].starsEarned, [curseStarId('werewolf')], 'a curse star survives the path filter');
  assert.strictEqual(decoded.runHistory[1].roster[0].curseId, 'werewolf');
  assert.deepStrictEqual(decodeProfile({ ...JSON.parse(JSON.stringify(profile)), curseStars: undefined }, knownHeroIds, knownPathIds).curseStars, [], 'a profile from before curses');
});

test('profile: a won run adds its six to the Collection, once, and a lost run adds nobody (2026-12-08)', () => {
  const won = recordRunEnded(createProfile(), cleared([finished('cinderKnight', 'explosive'), { heroId: 'rime', level: 12, evolutionPathId: null }]), 1_000);
  assert.ok(ownsHero('cinderKnight', heroes.cinderKnight, won.purchases));
  assert.ok(ownsHero('rime', heroes.rime, won.purchases), 'an unevolved hero is freed too');
  const again = recordRunEnded(won, cleared([finished('cinderKnight', 'ironclad')]), 2_000);
  assert.strictEqual(again.purchases.length, won.purchases.length, 'an owned hero is not granted twice');
  const lost = recordRunEnded(createProfile(), { ...cleared([finished('valor', 'paladin')]), outcome: 'loss' }, 1_000);
  assert.ok(!ownsHero('valor', heroes.valor, lost.purchases));
});
