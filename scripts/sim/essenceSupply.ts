// What a full file pays each element, against what its trees cost (docs/campaign.md §15): every rank walked once for each
// hero it frees, the rescue always taken, half the Elites. Left out: the Library, first-clear bounties, gifts and Shop boxes.
//
//   node dist/scripts/sim/essenceSupply.js

import { allCombatants, campaignProgression, rosterHeroes } from '../../src/data/content';
import { enemies } from '../../src/data/enemies';
import { locations } from '../../src/data/locations';
import { moves } from '../../src/data/moves';
import { WHEEL_ELEMENTS } from '../../src/data/typechart';
import { ELITE_REWARD, FINALE_DUNGEON_ID, FIRST_CLEAR_ESSENCE, INTERLUDES, STARTER_IDS, campaignDungeon, createCampaign, essenceFoes, floorEncounter, foeEssence, startExpedition } from '../../src/run/campaign';
import { rescueTally } from '../../src/run/campaignRescue';
import { treeFor } from '../../src/run/moveBoard';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const SAMPLES = 40;
const tally = (id: string, rank: number) => { const t = rescueTally(open, rosterHeroes, id, rank); return t.freed + t.lost; };

const byRank: Record<number, Record<string, number>> = { 1: {}, 2: {}, 3: {} };
const base = createCampaign(content, STARTER_IDS[0], 1);
const open = { ...base, tutorial: false, shopkeeper: true, cleared: Object.fromEntries(base.order.map((id) => [id, 3])), interludes: INTERLUDES.map((i) => i.id), clears: { [`${FINALE_DUNGEON_ID}:1`]: 1 } };
for (const id of base.order.filter((d) => d !== FINALE_DUNGEON_ID)) {
  const dungeon = campaignDungeon(open, id);
  for (const rank of dungeon.ranks) {
    const walks = Math.max(1, tally(id, rank.rank));
    for (let i = 0; i < SAMPLES; i++) {
      let state = startExpedition({ ...open, seed: i * 101, expeditions: i }, content, dungeon, rank.rank);
      if (!state.expedition) throw new Error(`${id} ${rank.rank} is shut`);
      for (let floor = 0; floor < dungeon.floors.length; floor++) {
        const stops = state.expedition!.stops[floor];
        const at = Math.max(0, stops.findIndex((s) => s.kind === 'rescue' || (s.kind === 'elite' && i % 2 === 0)));
        const kind = stops[at].kind;
        if (kind !== 'rest') {
          const fight = floorEncounter(state, content, dungeon, locations[dungeon.locationId], enemies, at);
          const perFoe = fight.boss ? rank.bossEssencePerFoe : rank.essencePerFoe * (kind === 'elite' ? ELITE_REWARD : 1);
          for (const [type, n] of Object.entries(foeEssence(dungeon, essenceFoes(fight.ai.run.roster), allCombatants, perFoe)))
            byRank[rank.rank][type] = (byRank[rank.rank][type] ?? 0) + (n * walks) / SAMPLES;
        }
        state = { ...state, expedition: { ...state.expedition!, floor: floor + 1, taken: [...state.expedition!.taken, at] } };
      }
    }
  }
}

const total = (type: string) => [1, 2, 3].map((r) => Math.round(byRank[r][type] ?? 0));
for (const type of [...WHEEL_ELEMENTS, 'Basic'] as string[]) {
  const [a, b, c] = total(type);
  const trees = Object.values(rosterHeroes).filter((h) => h.types[0] === type).map((h) => treeFor(h.id).nodes.reduce((sum, n) => sum + ('price' in n ? n.price : 0), 0)).sort((x, y) => x - y);
  console.log(`${type.padEnd(7)} rank I ${a}, II ${b}, III ${c}: ${a + b + c} in all, against a tree of ${trees[0]} to ${trees[trees.length - 1]}`);
}
console.log(`and ${FIRST_CLEAR_ESSENCE} a first clear, in an element the player picks`);
