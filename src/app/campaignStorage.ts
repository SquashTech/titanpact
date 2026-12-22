// The campaign's save slot: one localStorage key, checked against the shipping catalogs on read.

import { CHAMPION_IDS } from '../data/enemies';
import { equipment } from '../data/equipment';
import { allCombatants, rosterHeroes, campaignProgression } from '../data/content';
import { locations } from '../data/locations';
import { moves } from '../data/moves';
import { relics } from '../data/relics';
import { passives } from '../data/passives';
import { TYPES } from '../data/typechart';
import { dungeons } from '../data/dungeons';
import { buildContentIndex } from '../run/save';
import type { CampaignState } from '../run/campaign';
import { decodeCampaign, encodeCampaign } from '../run/campaignSave';

const KEY = 'twofold.campaign';

const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
const dungeonIds = new Set(Object.keys(dungeons));

export function loadCampaign(): CampaignState | null {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  const read = decodeCampaign(raw, index, dungeonIds);
  if (read.ok) return read.state;
  console.warn(`The campaign save could not be read: ${read.reason}`);
  return null;
}

export function storeCampaign(state: CampaignState): void {
  localStorage.setItem(KEY, encodeCampaign(state));
}

export function clearCampaign(): void {
  localStorage.removeItem(KEY);
}
