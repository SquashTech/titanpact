// Every Guardian fight as a danger check (docs/guardian-pairs.md): random parties at the rank's recommended
// level, how often they win, how many heroes they lose, and what share of the Guardian's own turns hit nobody.
//
//   node dist/scripts/sim/guardians.js --runs 30 [--rank 1] [--only emberSavanna]

import { moves } from '../../src/data/moves';
import { campaignProgression, rosterHeroes } from '../../src/data/content';
import { enemies } from '../../src/data/enemies';
import { locations } from '../../src/data/locations';
import { isReaderHero } from '../../src/data/readerHeroes';
import { campaignDungeon, campaignHero, createCampaign, floorEncounter, seeded, startExpedition, STARTER_IDS, type CampaignState } from '../../src/run/campaign';
import { formsFor, wearForm } from '../../src/run/campaignForms';
import { knownMoveIds } from '../../src/run/moveBoard';
import type { RosterEntry } from '../../src/run/state';
import { simulateFight } from './fight';
import { makeRng, withRandom } from './rng';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const RUNS = Number(arg('--runs')) || 30;
const RANK = Number(arg('--rank')) || null;
const ONLY = arg('--only');
/** Heroes a player has by each place on the road, a guess. */
const PARTY_BY_PLACE = [2, 3, 5, 6];
const POOL = Object.values(rosterHeroes).filter((h) => h.types[0] !== 'Ink' && !isReaderHero(h.id)).map((h) => h.id).sort();

function kitted(entry: RosterEntry): RosterEntry {
  const known = knownMoveIds(entry).map((id) => moves[id]);
  const hits = known.filter((m) => m.kind === 'damage').sort((a, b) => (b.basePower ?? 0) - (a.basePower ?? 0));
  const other = known.filter((m) => m.kind !== 'damage').slice(-1);
  return { ...entry, unlockedMoveIds: [...hits.slice(0, 4 - other.length), ...other].map((m) => m.id), spareMoveIds: [] };
}

function party(state: CampaignState, level: number, seed: number, size: number): CampaignState {
  const random = seeded(seed);
  const pool = [...POOL];
  const ids = Array.from({ length: size }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
  const roster = ids.map((id, i) => {
    const entry = kitted(campaignHero(content, id, id, level, random));
    const forms = level < 20 ? [] : formsFor(id);
    return forms.length > 0 ? wearForm(entry, forms[i % 2]) : entry;
  });
  return { ...state, roster, party: ids };
}

const base = { ...createCampaign(content, STARTER_IDS[0], 5), tutorial: false };
for (const id of base.order) {
  const dungeon = campaignDungeon(base, id);
  if (dungeon.finale || (ONLY && ONLY !== id)) continue;
  const place = base.order.indexOf(id);
  for (const rank of dungeon.ranks) {
    if (RANK && rank.rank !== RANK) continue;
    let won = 0, lost = 0, rounds = 0, turns = 0, idle = 0;
    for (let seed = 1; seed <= RUNS; seed++) {
      const cleared = Object.fromEntries(base.order.map((d) => [d, 3]));
      const size = rank.rank > 1 ? 6 : PARTY_BY_PLACE[place] ?? 6;
      const ready = { ...party({ ...base, cleared, clears: { 'inkmastersLibrary:1': 1 }, interludes: ['quillsChallenge', 'quillsRematch', 'quillsLastChallenge'] }, rank.recommendedLevel, seed, size), seed };
      const out = startExpedition(ready, content, dungeon, rank.rank);
      const at = { ...out, expedition: { ...out.expedition!, floor: dungeon.floors.indexOf('boss') } };
      const fight = floorEncounter(at, content, dungeon, locations[dungeon.locationId], enemies);
      const rng = makeRng(seed);
      const outcome = withRandom(rng, () =>
        simulateFight({ seed, playerRoster: fight.player.run.roster, playerSquad: fight.player.squad, playerRelicIds: [], aiRoster: fight.ai.run.roster, aiSquad: fight.ai.squad, rng, pilot: 'greedy', aiPilot: fight.plans ? 'greedy' : undefined })
      );
      const guardian = locations[dungeon.locationId].guardianFinalEnemyId;
      const isGuardian = (c: string) => outcome.final.combatants[c]?.heroId === guardian;
      won += outcome.won ? 1 : 0;
      rounds += outcome.rounds;
      for (const e of outcome.events) {
        if (e.type === 'Fainted' && e.combatantId.startsWith('A:')) lost++;
        if (e.type === 'MoveUsed' && isGuardian(e.combatantId)) {
          turns++;
          if (moves[e.moveId]?.kind !== 'damage') idle++;
        }
        if (e.type === 'Rested' && isGuardian(e.combatantId)) {
          turns++;
          idle++;
        }
      }
    }
    console.log(`${id.padEnd(17)} R${rank.rank} Lv ${String(rank.bossLevel).padStart(2)}  won ${String(Math.round((100 * won) / RUNS)).padStart(3)}%  heroes lost ${(lost / RUNS).toFixed(1)}  rounds ${(rounds / RUNS).toFixed(1)}  turns hitting nobody ${Math.round((100 * idle) / Math.max(1, turns))}%`);
  }
}
