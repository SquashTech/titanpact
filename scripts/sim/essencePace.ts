// How long a starter takes to earn the essence that buys its way to each form (docs/campaign.md §9, §15): each starter walks the
// dungeon ladder with three hires, pushing the lowest rank not yet cleared once the party is near its
// level and farming the best cleared rank until then. Nothing is spent, so the count is everything of
// the starter's element earned, Quill's gift and every first clear's bounty in it; other visitors' gifts are left out.
//
//   node dist/scripts/sim/essencePace.js --runs 6

import { moves } from '../../src/data/moves';
import { allCombatants, campaignProgression, rosterHeroes } from '../../src/data/content';
import { locations } from '../../src/data/locations';
import { gyms } from '../../src/data/gyms';
import { boutLevel, gymEncounter, nextBout, winBout } from '../../src/run/gyms';
import { isReaderHero } from '../../src/data/readerHeroes';
import { enemies } from '../../src/data/enemies';
import {
  INTERLUDES,
  STARTER_IDS,
  STARTING_LEVEL,
  campaignDungeon,
  createCampaign,
  currentStops,
  floorEncounter,
  joinHero,
  interludeEncounter,
  interludeOpen,
  interludeWon,
  isGuided,
  loseExpedition,
  openBox,
  rankOpen,
  restFloor,
  startExpedition,
  takeBounty,
  takeItem,
  tutorialEncounter,
  winFloor,
  winInterlude,
  winTutorial,
  type CampaignState,
  type FloorEncounter,
} from '../../src/run/campaign';
import { guidedFirstFloor } from '../../src/run/campaignTutorial';
import { knownMoveIds, treeFor } from '../../src/run/moveBoard';
import { GIFT_ESSENCE } from '../../src/run/campaignCamp';
import type { RosterEntry } from '../../src/run/state';
import { levelOf } from '../../src/run/growth';
import { simulateFight } from './fight';
import { makeRng, withRandom } from './rng';
import { cleanAll } from './clean';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const MAX_EXPEDITIONS = 160;
const RECRUITS = Object.values(rosterHeroes).filter((h) => !STARTER_IDS.includes(h.id) && h.types[0] !== 'Ink' && h.types[0] !== 'Basic' && !isReaderHero(h.id)).map((h) => h.id).sort();
/** The essence that walks the hero to its first form (the cheaper road, trunk included) and then its second. */
function formTargets(entry: RosterEntry): number[] {
  const tree = treeFor(entry.heroId);
  const known = new Set(knownMoveIds(entry));
  const bought = new Set(entry.treeSpheres ?? []);
  const price = (zone: string) => tree.nodes.reduce((sum, n) => sum + ((n.kind === 'move' && n.zone === zone && !known.has(n.moveId)) || (n.kind === 'sphere' && n.zone === zone && !bought.has(n.id)) ? n.price : 0), 0);
  const [a, b] = [price('road0'), price('road1')].sort((x, y) => x - y);
  return [a, a + b];
}

function fight(encounter: FloorEncounter, seed: number) {
  const rng = makeRng(seed);
  return withRandom(rng, () =>
    simulateFight({ seed, playerRoster: encounter.player.run.roster, playerSquad: encounter.player.squad, playerRelicIds: [], aiRoster: encounter.ai.run.roster, aiSquad: encounter.ai.squad, rng })
  );
}

interface Crossing {
  expedition: number;
  level: number;
  where: string;
}

interface Run {
  crossings: (Crossing | null)[];
  stuck: string | null;
  finalLevel: number;
  earned: number;
  expeditions: number;
  firstClears: Record<string, number>;
}

const partyLevel = (state: CampaignState) => Math.max(...state.roster.map(levelOf));

/** The next expedition: the lowest uncleared rank once the party is within a level of it, else the best rank it has cleared. */
function pick(state: CampaignState): { dungeonId: string; rank: number } | null {
  const ranks = state.order.flatMap((id) => campaignDungeon(state, id).ranks.map((r) => ({ dungeonId: id, rank: r.rank, level: r.recommendedLevel })));
  const open = ranks.filter((r) => rankOpen(state, campaignDungeon(state, r.dungeonId), r.rank));
  const fresh = open.filter((r) => (state.cleared[r.dungeonId] ?? 0) < r.rank).sort((a, b) => a.level - b.level);
  const level = partyLevel(state);
  if (fresh[0] && fresh[0].level <= level + 1) return fresh[0];
  const farm = open.filter((r) => (state.cleared[r.dungeonId] ?? 0) >= r.rank && r.level <= level + 1).sort((a, b) => b.level - a.level);
  return farm[0] ?? fresh[0] ?? null;
}

function runOne(starterId: string, seed: number): Run {
  let state: CampaignState = createCampaign(content, starterId, seed);
  const element = rosterHeroes[starterId].types[0];
  for (let tries = 0; state.tutorial && tries < 5; tries++) {
    const encounter = tutorialEncounter(state, content);
    const outcome = fight(encounter, seed * 13 + tries);
    if (outcome.won) state = winTutorial(state, content, encounter).state;
  }
  for (let i = 0; i < 3; i++) {
    const id = RECRUITS[(seed * 7 + i * 11) % RECRUITS.length];
    state = joinHero(state, content, id, STARTING_LEVEL, seed + i);
  }
  const targets = formTargets(state.roster[0]);
  const crossings: (Crossing | null)[] = targets.map(() => null);
  const firstClears: Record<string, number> = {};
  let stuck: string | null = null;
  let exp = 0;
  let losses = 0;
  let gifted = false;
  while (exp < MAX_EXPEDITIONS && crossings.some((c) => c === null)) {
    const interlude = INTERLUDES.find((i) => interludeOpen(state, i) && !interludeWon(state, i));
    const target = pick(state);
    exp++;
    const gym = gyms.find((g) => nextBout(state, g));
    const bout = gym && nextBout(state, gym);
    if (gym && bout && (!target || partyLevel(state) >= boutLevel(state, gym, bout) - 1)) {
      const encounter = gymEncounter(state, content, gym, bout);
      if (fight(encounter, seed * 401 + exp).won) state = winBout(state, content, gym, bout, encounter).state;
      continue;
    }
    if (interlude && (!target || (state.cleared[state.order[interlude.place - 1]] ?? 0) >= 2 || partyLevel(state) >= interlude.level - 1)) {
      const encounter = interludeEncounter(state, content, interlude);
      const outcome = fight(encounter, seed * 389 + exp);
      if (outcome.won) state = winInterlude(state, content, interlude, encounter).state;
      continue;
    }
    if (!target) {
      stuck = 'nothing open';
      break;
    }
    const dungeon = campaignDungeon(state, target.dungeonId);
    const location = locations[dungeon.locationId];
    state = startExpedition(state, content, dungeon, target.rank);
    if (!state.expedition) {
      stuck = `refused ${target.dungeonId} ${target.rank}`;
      break;
    }
    while (state.expedition) {
      const floor = state.expedition.floor;
      const stops = currentStops(state);
      const stopIndex = (seed * 31 + exp * 7 + floor) % stops.length;
      const kind = stops[stopIndex].kind;
      if (kind === 'rest') state = restFloor(state);
      else if (kind === 'box') state = openBox(state, dungeon, stopIndex).state;
      else if (kind === 'item') state = takeItem(state, stopIndex).state;
      else {
        let encounter = floorEncounter(state, content, dungeon, location, enemies, stopIndex);
        if (isGuided(state) && floor === 0 && !encounter.boss) encounter = guidedFirstFloor(state, dungeon, encounter);
        const outcome = fight(encounter, seed * 7919 + exp * 97 + floor);
        if (!outcome.won) {
          state = loseExpedition(state, dungeon).state;
          losses++;
          break;
        }
        state = cleanAll(winFloor(state, content, dungeon, encounter, outcome.final, allCombatants).state, content);
      }
    }
    state = takeBounty(state, element);
    if (Object.keys(state.cleared).length > 0 && !gifted) {
      gifted = true;
      state = { ...state, essence: { ...state.essence, [element]: (state.essence[element] ?? 0) + GIFT_ESSENCE } };
    }
    if ((state.cleared[target.dungeonId] ?? 0) >= target.rank) firstClears[`${target.dungeonId} ${target.rank}`] ??= exp;
    const earned = state.essence[element] ?? 0;
    targets.forEach((need, i) => {
      if (!crossings[i] && earned >= need) crossings[i] = { expedition: exp, level: levelOf(state.roster[0]), where: `${target.dungeonId} ${target.rank}` };
    });
  }
  return { crossings, stuck, finalLevel: levelOf(state.roster[0]), earned: state.essence[element] ?? 0, expeditions: exp, firstClears };
}

const mean = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '-');

function main(): void {
  const argv = process.argv.slice(2);
  const runs = Number(argv[argv.indexOf('--runs') + 1] ?? 6) || 6;
  for (const starterId of STARTER_IDS) {
    const results: Run[] = [];
    for (let seed = 1; seed <= runs; seed++) results.push(runOne(starterId, seed));
    const element = rosterHeroes[starterId].types[0];
    console.log(`== ${starterId} (${element}), ${runs} runs`);
    formTargets(createCampaign(content, starterId, 1).roster[0]).forEach((need, i) => {
      const hit = results.map((r) => r.crossings[i]).filter((c): c is Crossing => !!c);
      const where: Record<string, number> = {};
      for (const c of hit) where[c.where] = (where[c.where] ?? 0) + 1;
      console.log(`  form ${i + 1} (${i === 0 ? 'one road' : 'both roads'}, ${need} ${element}): reached ${hit.length}/${runs}, expedition ${mean(hit.map((c) => c.expedition))}, starter level ${mean(hit.map((c) => c.level))}, at ${Object.entries(where).map(([k, n]) => `${k} ×${n}`).join(', ')}`);
    });
    const order = createCampaign(content, starterId, 1).order;
    const marks = order.flatMap((id) => [1, 2].map((rank) => `${id} ${rank}`)).map((key) => {
      const at = results.map((r) => r.firstClears[key]).filter((n): n is number => n !== undefined);
      return at.length ? `${key} @${mean(at)} (${at.length})` : null;
    }).filter(Boolean);
    console.log(`  first clears (mean expedition): ${marks.join(' · ')}`);
    for (const r of results) if (r.stuck || r.crossings.some((c) => !c)) console.log(`  unfinished: ${r.expeditions} expeditions, level ${r.finalLevel}, ${r.earned} ${element}${r.stuck ? `, ${r.stuck}` : ''}`);
  }
}

main();
