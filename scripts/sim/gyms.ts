// A gym as a fault check (docs/readers.md §3): random parties at the bout's level against each Reader's team,
// with Quill's fights and the chapter's own Guardians beside it as a yardstick. Win rates are directional only.
//
//   node dist/scripts/sim/gyms.js --runs 60 [--gym light] [--yardstick]

import { moves } from '../../src/data/moves';
import { campaignProgression, rosterHeroes } from '../../src/data/content';
import { enemies } from '../../src/data/enemies';
import { gyms } from '../../src/data/gyms';
import { locations } from '../../src/data/locations';
import { isReaderHero } from '../../src/data/readerHeroes';
import { INTERLUDES, interludeEncounter, campaignDungeon, campaignHero, createCampaign, floorEncounter, STARTER_IDS, seeded, startExpedition, type CampaignState, type FloorEncounter } from '../../src/run/campaign';
import { formsFor, wearForm } from '../../src/run/campaignForms';
import { boutLevel, gymEncounter } from '../../src/run/gyms';
import { knownMoveIds } from '../../src/run/moveBoard';
import type { RosterEntry } from '../../src/run/state';
import { simulateFight } from './fight';
import { makeRng, withRandom } from './rng';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const RUNS = Number(process.argv[process.argv.indexOf('--runs') + 1]) || 60;
const ONLY = process.argv.includes('--gym') ? process.argv[process.argv.indexOf('--gym') + 1] : null;
const YARDSTICK = process.argv.includes('--yardstick');
/** How many heroes a player has by each of the road's first places, a guess: rescues fill the rest. */
const PARTY_BY_PLACE = [3, 4, 5];
const POOL = Object.values(rosterHeroes).filter((h) => h.types[0] !== 'Ink' && !isReaderHero(h.id)).map((h) => h.id).sort();

/** The four hardest hits it knows for its Mana, one other move kept if it knows any. */
function kitted(entry: RosterEntry): RosterEntry {
  const known = knownMoveIds(entry).map((id) => moves[id]);
  const hits = known.filter((m) => m.kind === 'damage').sort((a, b) => (b.basePower ?? 0) - (a.basePower ?? 0));
  const other = known.filter((m) => m.kind !== 'damage').slice(-1);
  const kit = [...hits.slice(0, 4 - other.length), ...other].map((m) => m.id);
  return { ...entry, unlockedMoveIds: kit, spareMoveIds: [] };
}

function party(state: CampaignState, level: number, seed: number, size = 6): CampaignState {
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

function batch(label: string, make: (seed: number) => FloorEncounter, field?: string, isGym = false): void {
  let won = 0;
  let rounds = 0;
  let stuck = 0;
  let up = 0;
  const lastStand: Record<string, number> = {};
  for (let seed = 1; seed <= RUNS; seed++) {
    const fight = make(seed);
    const rng = makeRng(seed);
    const outcome = withRandom(rng, () =>
      simulateFight({ seed, playerRoster: fight.player.run.roster, playerSquad: fight.player.squad, playerRelicIds: [], aiRoster: fight.ai.run.roster, aiSquad: fight.ai.squad, rng, pilot: 'greedy', aiPlaysEngines: isGym, aiKeepsField: field })
    );
    won += outcome.won ? 1 : 0;
    rounds += outcome.rounds;
    stuck += outcome.stalemate ? 1 : 0;
    if (field && outcome.events.some((e) => e.type === 'FieldEffectSet' && e.fieldEffectId === field)) up++;
    const falls = outcome.events.flatMap((e) => (e.type === 'Fainted' && e.combatantId.startsWith('B:') ? [e.combatantId] : []));
    if (outcome.won && falls.length) lastStand[falls[falls.length - 1]] = (lastStand[falls[falls.length - 1]] ?? 0) + 1;
  }
  console.log(`${label.padEnd(34)} won ${String(Math.round((100 * won) / RUNS)).padStart(3)}%  rounds ${(rounds / RUNS).toFixed(1)}  stuck ${stuck}${field ? `  field up ${Math.round((100 * up) / RUNS)}%  last to fall ${JSON.stringify(lastStand)}` : ''}`);
}

for (const gym of gyms.filter((g) => !ONLY || g.id === ONLY)) {
  const base = { ...createCampaign(content, 'sprig', 5), tutorial: false };
  const dungeon = campaignDungeon(base, gym.dungeonId);
  const roads = STARTER_IDS.map((starter) => ({ ...createCampaign(content, starter, 5), tutorial: false }));
  const place = (state: CampaignState) => state.order.indexOf(gym.dungeonId);
  const stands = roads.filter((r, i) => roads.findIndex((other) => place(other) === place(r)) === i).sort((a, b) => place(a) - place(b));
  for (const bout of gym.bouts) {
    for (const road of stands) {
      const level = boutLevel(road, gym, bout);
      const size = bout === gym.bouts[0] ? PARTY_BY_PLACE[place(road)] ?? 6 : 6;
      for (const under of [0, 2]) batch(`${gym.reader} at ${place(road) + 1}, Lv ${level}, ${size} at ${level - under}`, (seed) => gymEncounter({ ...party(road, level - under, seed, size), seed }, content, gym, bout), gym.fieldEffectId, true);
    }
  }
  if (!YARDSTICK) continue;
  for (const quill of INTERLUDES) batch(`${quill.id} Lv ${quill.level}`, (seed) => {
    const ready = party(base, quill.level, seed);
    return interludeEncounter({ ...ready, roster: [base.roster[0], ...ready.roster], seed }, content, quill);
  });
  for (const rank of dungeon.ranks) {
    batch(`Guardian Rank ${rank.rank} Lv ${rank.bossLevel}, party level`, (seed) => {
      const cleared = Object.fromEntries(base.order.map((id) => [id, 3]));
      const ready = { ...party({ ...base, cleared, clears: { 'inkmastersLibrary:1': 1 }, interludes: ['quillsChallenge', 'quillsRematch', 'quillsLastChallenge'] }, rank.bossLevel, seed), seed };
      const out = startExpedition(ready, content, dungeon, rank.rank);
      const at = { ...out, expedition: { ...out.expedition!, floor: dungeon.floors.indexOf('boss') } };
      return floorEncounter(at, content, dungeon, locations[dungeon.locationId], enemies);
    });
  }
}
