// The guided first walk of Wild's Edge (docs/campaign-tutorial.md), up its main road: how often each fight is won, and whether
// the starter is standing at the end of it and at the Guardian's door. Both sides on the plain AI.
//
//   node dist/scripts/sim/firstWalk.js --runs 40

import { moves } from '../../src/data/moves';
import { allCombatants, campaignProgression, rosterHeroes } from '../../src/data/content';
import { enemies } from '../../src/data/enemies';
import { locations } from '../../src/data/locations';
import { campaignDungeon, createCampaign, STARTER_IDS, winFloor, winFang, winTutorial, fangEncounter, tutorialEncounter } from '../../src/run/campaign';
import { arrive, isFirstFight, mapOf, planWalk, restAt, spotEncounter, startWalk } from '../../src/run/campaignMap';
import { guidedFirstFloor } from '../../src/run/campaignTutorial';
import { simulateFight } from './fight';
import { makeRng, withRandom } from './rng';
import { cleanHero } from '../../src/run/campaignCleaning';
import { FIRST_RESCUE_ID } from '../../src/run/campaignRescue';
import { cleanAll } from './clean';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const at = process.argv.indexOf('--runs');
const RUNS = at > 0 ? Number(process.argv[at + 1]) : 40;
const map = mapOf('wildsEdge')!;
const ROAD = ['meadow', 'crossing', 'bridge', 'clearing', 'ridge', 'fire', 'lair'];

for (const starter of STARTER_IDS) {
  const floors: { kind: string; fought: number; won: number; starterDown: number }[] = [];
  let fangWon = 0, fangRounds = 0, walks = 0, atDoor = 0, cleared = 0;
  {
    for (let seed = 1; seed <= RUNS; seed++) {
      walks++;
      let state = createCampaign(content, starter, seed);
      state = winTutorial(state, content, tutorialEncounter(state, content)).state;
      const fang = fangEncounter(state, content);
      const fangRng = makeRng(seed * 17);
      const met = withRandom(fangRng, () =>
        simulateFight({ seed: seed + 900, playerRoster: fang.player.run.roster, playerSquad: fang.player.squad, playerRelicIds: [], aiRoster: fang.ai.run.roster, aiSquad: fang.ai.squad, rng: fangRng })
      );
      fangWon += met.won ? 1 : 0;
      fangRounds += met.final.round;
      state = cleanHero(winFang(state, content, fang).state, content, FIRST_RESCUE_ID);
      const dungeon = campaignDungeon(state, state.order[0]);
      state = startWalk(state, dungeon, map, 1);
      const walkTo = (spot: string) => arrive(state, dungeon, map, planWalk(state, rosterHeroes, dungeon, map, { spot })!);
      const line = ROAD.map((id) => map.spots[id].kind);
      for (let floor = 0; floor < line.length; floor++) {
        if (line[floor] === 'turn') {
          state = walkTo(ROAD[floor]);
          continue;
        }
        const tally = (floors[floor] ??= { kind: line[floor], fought: 0, won: 0, starterDown: 0 });
        if (line[floor] === 'rest') {
          state = restAt(walkTo(ROAD[floor]), ROAD[floor]);
          continue;
        }
        if (line[floor] === 'boss' && !state.roster[0].down) atDoor++;
        const spot = ROAD[floor];
        state = walkTo(spot);
        const plain = spotEncounter(state, content, dungeon, locations[dungeon.locationId], enemies, map, spot)!;
        const fight = isFirstFight(state, map, spot) ? guidedFirstFloor(state, dungeon, plain) : plain;
        const rng = makeRng(seed * 13 + floor);
        const out = withRandom(rng, () =>
          simulateFight({ seed: seed + floor, playerRoster: fight.player.run.roster, playerSquad: fight.player.squad, playerRelicIds: [], aiRoster: fight.ai.run.roster, aiSquad: fight.ai.squad, rng })
        );
        tally.fought++;
        if (!out.won) break;
        tally.won++;
        state = cleanAll(winFloor(state, content, dungeon, fight, out.final, allCombatants).state, content);
        if (fight.boss) cleared++;
        else {
          if (state.roster[0].down) tally.starterDown++;
          state = walkTo(spot);
        }
      }
    }
  }
  const pct = (n: number, d: number) => `${Math.round((100 * n) / Math.max(1, d))}%`;
  console.log(`${starter}: Fang beaten ${pct(fangWon, walks)} in ${(fangRounds / walks).toFixed(1)} rounds, cleared ${pct(cleared, walks)}, starter at the Guardian ${pct(atDoor, walks)}`);
  for (const f of floors) if (f?.fought) console.log(`  ${f.kind.padEnd(7)} won ${pct(f.won, f.fought)}  starter down after ${f.kind === 'boss' ? '-' : pct(f.starterDown, f.won)}`);
}
