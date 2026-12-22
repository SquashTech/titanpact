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
import { createCampaign } from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { levelOf, xpForLevel } from '../src/run/growth';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
const dungeonIds = new Set(Object.keys(dungeons));

test('campaignSave: a save grown under the old level roll reads, every hero re-rolled at its level', () => {
  const state = createCampaign(content, 'cinderKnight', 5);
  const old = JSON.parse(encodeCampaign({ ...state, roster: state.roster.map((e) => ({ ...e, xp: xpForLevel(20), growthStatGrants: { attack: 2 } })) }));
  delete old.growthRule;
  const read = decodeCampaign(JSON.stringify(old), index, dungeonIds);
  assert.ok(read.ok, read.ok ? '' : read.reason);
  const hero = read.state.roster[0];
  assert.strictEqual(levelOf(hero), 20);
  assert.ok((hero.growthStatGrants.attack ?? 0) > 20, 'nineteen levels of the new roll');
  const again = decodeCampaign(encodeCampaign(read.state), index, dungeonIds);
  assert.ok(again.ok);
  assert.deepStrictEqual(again.ok && again.state.roster[0].growthStatGrants, hero.growthStatGrants, 'a save on the current roll is never re-rolled');
});
