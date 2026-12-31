// The campaign's opening as a fault check (docs/element-verbs.md §7, phase 4): for every starter,
// the tutorial fight, Fang and one more hero, then Wild's Edge and the two chapters after it, Rank I, each walked until it falls. Both sides
// fly run/ai.ts, so a win rate here is directional only; what it looks for is a crash, a fight
// that never ends, a NaN, and a mark or field that never shows up.
//
//   node dist/scripts/sim/campaign.js --runs 100 [--other] [--bare] [--save 0|1|2|none] [--starter id]
// --save picks which of Sable's three is saved after the opening: Steel, Arcane or Spirit. none walks past Sable.
// --bare leaves the third hero out, as a real campaign has it.
// --other picks the second of the two chapters past the opening.

import { moves } from '../../src/data/moves';
import { progressionTable } from '../../src/data/progression';
import { allCombatants, rosterHeroes } from '../../src/data/content';
import { locations } from '../../src/data/locations';
import { isReaderHero } from '../../src/data/readerHeroes';
import { enemies } from '../../src/data/enemies';
import { gyms } from '../../src/data/gyms';
import { WHEEL_ELEMENTS } from '../../src/data/typechart';
import { ELEMENT_LINES } from '../../src/data/elementLines';
import type { CombatEvent } from '../../src/engine/events';
import {
  STARTER_IDS,
  STARTING_LEVEL,
  campaignDungeon,
  chapterChoice,
  pickChapter,
  createCampaign,
  floorEncounter,
  joinHero,
  isGuided,
  loseExpedition,
  restFloor,
  startExpedition,
  tutorialEncounter,
  winFloor,
  winTutorial,
  type CampaignState,
  type FloorEncounter,
  currentStops,
  openBox,
  takeItem,
} from '../../src/run/campaign';
import { FIRST_RESCUE_ID } from '../../src/run/campaignRescue';
import { guidedFirstFloor } from '../../src/run/campaignTutorial';
import { levelOf } from '../../src/run/growth';
import { PLAYER_SIDE, simulateFight, type FightOutcome } from './fight';
import { makeRng, withRandom } from './rng';
import { cleanAll } from './clean';
import { sableEncounter, sableStep, saveFromSable, winSable } from '../../src/run/sable';

const content = { heroes: rosterHeroes, moves, progression: progressionTable };
const MAX_TUTORIAL_TRIES = 5;
const RECRUITS = Object.values(rosterHeroes).filter((h) => !STARTER_IDS.includes(h.id) && h.types[0] !== 'Ink' && !isReaderHero(h.id)).map((h) => h.id).sort();
const MAX_EXPEDITIONS = 12;
const OTHER = process.argv.includes('--other');
const BARE = process.argv.includes('--bare');
const SAVE = process.argv.includes('--save') ? process.argv[process.argv.indexOf('--save') + 1] : '0';
const ONLY = process.argv.includes('--starter') ? process.argv[process.argv.indexOf('--starter') + 1] : null;

interface Tally {
  runs: number;
  crashes: string[];
  stalemates: string[];
  nans: string[];
  tutorialTries: number[];
  tutorialFailed: number;
  /** By place in the order. */
  expeditions: number[][];
  neverCleared: number[];
  floorFights: Record<string, { fought: number; won: number; rounds: number }>;
  stops: Record<string, number>;
  levelAtClear: number[][];
  marks: Record<string, number>;
  enemyMarks: Record<string, number>;
  detonations: Record<string, number>;
  fields: Record<string, number>;
  refusals: Record<string, number>;
}

function emptyTally(): Tally {
  return { runs: 0, crashes: [], stalemates: [], nans: [], tutorialTries: [], tutorialFailed: 0, expeditions: [[], [], []], neverCleared: [0, 0, 0], floorFights: {}, stops: {}, levelAtClear: [[], [], []], marks: {}, enemyMarks: {}, detonations: {}, fields: {}, refusals: {} };
}

const bump = (rec: Record<string, number>, key: string) => (rec[key] = (rec[key] ?? 0) + 1);

function fight(encounter: FloorEncounter, seed: number): FightOutcome {
  const rng = makeRng(seed);
  return withRandom(rng, () =>
    simulateFight({
      seed,
      playerRoster: encounter.player.run.roster,
      playerSquad: encounter.player.squad,
      playerRelicIds: [],
      aiRoster: encounter.ai.run.roster,
      aiSquad: encounter.ai.squad,
      rng,
    })
  );
}

function audit(outcome: FightOutcome, label: string, tally: Tally): void {
  if (outcome.stalemate) tally.stalemates.push(`${label} (${outcome.rounds} rounds)`);
  for (const c of Object.values(outcome.final.combatants)) {
    if (!Number.isFinite(c.currentHp) || !Number.isFinite(c.currentMana)) tally.nans.push(`${label}: ${c.heroId} hp ${c.currentHp} mana ${c.currentMana}`);
  }
  const sideOf = (id: string) => outcome.final.combatants[id]?.side;
  const playerSide = PLAYER_SIDE;
  for (const e of outcome.events as CombatEvent[]) {
    if (e.type === 'StatusApplied') {
      const target = sideOf(e.combatantId);
      const source = e.sourceCombatantId ? sideOf(e.sourceCombatantId) : undefined;
      if (source && target && source !== target) bump(source === playerSide ? tally.marks : tally.enemyMarks, e.statusId);
    } else if (e.type === 'StatusDetonated') bump(tally.detonations, e.statusId);
    else if (e.type === 'FieldEffectSet') bump(tally.fields, e.fieldEffectId);
    else if (e.type === 'StatusRefused' && e.byStatusId) bump(tally.refusals, `${e.statusId} by ${e.byStatusId}`);
    else if (e.type === 'FieldEffectStruck') bump(tally.fields, `midnight on ${e.combatantIds.length}`);
    else if (e.type === 'StatRefused') bump(tally.refusals, `stat by ${e.statusId ?? e.passiveId}`);
  }
}

function runOne(starterId: string, seed: number, tally: Tally): void {
  tally.runs += 1;
  let state: CampaignState = createCampaign(content, starterId, seed);

  let tries = 0;
  while (state.tutorial && tries < MAX_TUTORIAL_TRIES) {
    tries += 1;
    const encounter = tutorialEncounter(state, content);
    const outcome = fight(encounter, seed * 13 + tries);
    audit(outcome, `${starterId}@${seed} tutorial`, tally);
    if (outcome.won) state = winTutorial(state, content, encounter).state;
  }
  tally.tutorialTries.push(tries);
  if (state.tutorial) {
    tally.tutorialFailed += 1;
    return;
  }

  state = joinHero(state, content, FIRST_RESCUE_ID, STARTING_LEVEL, seed);
  // The third cycles through every hero, so each element's mark and field meets a fight.
  if (!BARE) state = joinHero(state, content, RECRUITS[seed % RECRUITS.length], STARTING_LEVEL, seed);
  state = walkUntilClear(state, starterId, seed, 0, tally);
  if (SAVE !== 'none' && sableStep(state) === 'fight') {
    const f = (tally.floorFights["Sable's road"] ??= { fought: 0, won: 0, rounds: 0 });
    for (let i = 0; i < MAX_TUTORIAL_TRIES && sableStep(state) === 'fight'; i++) {
      const encounter = sableEncounter(state, content);
      const outcome = fight(encounter, seed * 17 + i);
      audit(outcome, `${starterId}@${seed} Sable`, tally);
      f.fought += 1;
      f.rounds += outcome.rounds;
      if (!outcome.won) continue;
      f.won += 1;
      state = winSable(state, content, encounter).state;
      state = cleanAll(saveFromSable(state, state.sable[Number(SAVE)]), content);
    }
  }
  const pair = chapterChoice(state);
  if (pair) state = pickChapter(state, pair[OTHER ? 1 : 0]);
  state = walkUntilClear(state, starterId, seed, 1, tally);
  if (!state.cleared[state.order[1]]) return;
  // The Reader between them counts as beaten: gyms.ts measures those.
  walkUntilClear({ ...state, interludes: gyms.map((g) => g.bouts[0].id) }, starterId, seed, 2, tally);
}

/** Rank I at one place in the order, walked until it falls or the tries run out. */
function walkUntilClear(from: CampaignState, starterId: string, seed: number, place: number, tally: Tally): CampaignState {
  let state = from;
  const dungeon = campaignDungeon(state, state.order[place]);
  const location = locations[dungeon.locationId];

  let expeditions = 0;
  while ((state.cleared[dungeon.id] ?? 0) < 1 && expeditions < MAX_EXPEDITIONS) {
    expeditions += 1;
    state = startExpedition(state, content, dungeon, 1);
    if (!state.expedition) throw new Error(`${starterId}@${seed}: expedition refused`);
    while (state.expedition) {
      const floor = state.expedition.floor;
      // A fork is taken at random, so every kind of stop meets the engine.
      const stops = currentStops(state);
      const stopIndex = (seed * 31 + expeditions * 7 + floor) % stops.length;
      const kind = stops[stopIndex].kind;
      tally.stops[kind] = (tally.stops[kind] ?? 0) + 1;
      if (kind === 'rest') {
        state = restFloor(state);
        continue;
      }
      if (kind === 'box') {
        state = openBox(state, dungeon, stopIndex).state;
        continue;
      }
      if (kind === 'item') {
        state = takeItem(state, stopIndex).state;
        continue;
      }
      let encounter = floorEncounter(state, content, dungeon, location, enemies, stopIndex);
      if (isGuided(state) && floor === 0 && !encounter.boss) encounter = guidedFirstFloor(state, dungeon, encounter);
      const outcome = fight(encounter, seed * 7919 + expeditions * 97 + floor);
      const label = `${starterId}@${seed} ${dungeon.id} exp${expeditions} floor${floor} ${kind}`;
      audit(outcome, label, tally);
      const key = `${dungeon.id} ${floor} ${kind}`;
      const f = (tally.floorFights[key] ??= { fought: 0, won: 0, rounds: 0 });
      f.fought += 1;
      f.rounds += outcome.rounds;
      if (!outcome.won) {
        state = loseExpedition(state, dungeon).state;
        break;
      }
      f.won += 1;
      state = cleanAll(winFloor(state, content, dungeon, encounter, outcome.final, allCombatants).state, content);
    }
  }
  tally.expeditions[place].push(expeditions);
  if ((state.cleared[dungeon.id] ?? 0) < 1) tally.neverCleared[place] += 1;
  else tally.levelAtClear[place].push(levelOf(state.roster[0]));
  return state;
}

function mean(xs: readonly number[]): string {
  return xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : '-';
}

function report(starterId: string, tally: Tally): string {
  const { order: road } = createCampaign(content, starterId, 1);
  const order = [road[0], road[OTHER ? 2 : 1], road[OTHER ? 1 : 2]];
  const lines = [`== ${starterId} (${tally.runs} runs)`];
  lines.push(`crashes ${tally.crashes.length}, stalemates ${tally.stalemates.length}, NaNs ${tally.nans.length}`);
  for (const c of tally.crashes.slice(0, 5)) lines.push(`  crash: ${c}`);
  for (const s of tally.stalemates.slice(0, 5)) lines.push(`  stalemate: ${s}`);
  for (const n of tally.nans.slice(0, 5)) lines.push(`  nan: ${n}`);
  lines.push(`tutorial tries mean ${mean(tally.tutorialTries)}, never won in ${MAX_TUTORIAL_TRIES}: ${tally.tutorialFailed}`);
  tally.expeditions.forEach((tries, place) => lines.push(`${order[place]} Rank I expeditions to clear mean ${mean(tries)}, never cleared in ${MAX_EXPEDITIONS}: ${tally.neverCleared[place]}, starter level at clear mean ${mean(tally.levelAtClear[place])}`));
  for (const [key, f] of Object.entries(tally.floorFights).sort()) lines.push(`  floor ${key}: won ${f.won}/${f.fought} (${((100 * f.won) / f.fought).toFixed(0)}%), rounds mean ${(f.rounds / f.fought).toFixed(1)}`);
  const fmt = (rec: Record<string, number>) => Object.entries(rec).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';
  lines.push(`stops taken: ${fmt(tally.stops)}`);
  lines.push(`player marks on foes: ${fmt(tally.marks)}`);
  lines.push(`enemy marks on the party: ${fmt(tally.enemyMarks)}`);
  lines.push(`detonations: ${fmt(tally.detonations)}`);
  lines.push(`fields set: ${fmt(tally.fields)}`);
  lines.push(`field/mark refusals: ${fmt(tally.refusals)}`);
  return lines.join('\n');
}

function main(): void {
  const argv = process.argv.slice(2);
  const runs = Number(argv[argv.indexOf('--runs') + 1] ?? 50) || 50;
  const out: string[] = [];
  const all = emptyTally();
  for (const starterId of STARTER_IDS.filter((id) => !ONLY || id === ONLY)) {
    const tally = emptyTally();
    for (let seed = 1; seed <= runs; seed += 1) {
      try {
        runOne(starterId, seed, tally);
      } catch (err) {
        const e = err as Error;
        tally.crashes.push(`${starterId}@${seed}: ${e.message} ${(e.stack ?? '').split('\n')[1]?.trim() ?? ''}`);
      }
    }
    out.push(report(starterId, tally));
    for (const k of ['marks', 'enemyMarks', 'fields'] as const) for (const [id, n] of Object.entries(tally[k])) all[k][id] = (all[k][id] ?? 0) + n;
  }
  const seen = new Set([...Object.keys(all.marks), ...Object.keys(all.enemyMarks)]);
  const unseenMarks = WHEEL_ELEMENTS.map((t) => ELEMENT_LINES[t]?.mark).filter((m): m is string => !!m && !seen.has(m));
  const unseenFields = WHEEL_ELEMENTS.map((t) => ELEMENT_LINES[t]?.field).filter((f): f is string => !!f && !all.fields[f]);
  out.push(`== across starters\nmarks never landed: ${unseenMarks.join(', ') || 'none'}\nfields never set: ${unseenFields.join(', ') || 'none'}`);
  console.log(out.join('\n\n'));
}

main();
