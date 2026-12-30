// The campaign's save slot: localStorage and the IndexedDB mirror, checked against the shipping
// catalogs on read. The rules are in src/run/campaignStore.ts (docs/save-system.md §9).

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
import { decodeCampaign } from '../run/campaignSave';
import { createCampaignStore, type CampaignLoad } from '../run/campaignStore';
import { readMirror, removeMirror, writeMirror } from './saveMirror';
import { persistStorage } from './saveStorage';

const KEY = 'twofold.campaign';

const index = buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: campaignProgression, combatants: allCombatants });
const dungeonIds = new Set(Object.keys(dungeons));

const store = createCampaignStore(
  {
    get: (key) => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
    remove: (key) => localStorage.removeItem(key),
  },
  KEY,
  (payload) => decodeCampaign(payload, index, dungeonIds)
);

/** The longest a stalled IndexedDB may hold the launch (ms). */
const MIRROR_WAIT_MS = 1000;

/** Reads the mirror ahead of the first load. Resolves either way. */
export async function openCampaignMirror(): Promise<void> {
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), MIRROR_WAIT_MS));
  store.setMirror(await Promise.race([readMirror(KEY), late]));
}

export function loadCampaign(): CampaignLoad {
  const read = store.load();
  if (read.kind === 'unreadable') console.warn(`The campaign save could not be read: ${read.reason}`);
  if (read.kind === 'loaded' && read.source !== 'main') console.warn(`The campaign was read from its ${read.source} copy.`);
  return read;
}

/** Whether the last write reached neither store. */
let failing = false;
const listeners = new Set<() => void>();
let latest: CampaignState | null = null;
let writes = 0;

function setFailing(next: boolean): void {
  if (next === failing) return;
  failing = next;
  listeners.forEach((listener) => listener());
}

export const campaignSaveFailing = (): boolean => failing;

export function onCampaignSaveHealth(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function storeCampaign(state: CampaignState): void {
  if (writes === 0) persistStorage();
  const turn = ++writes;
  latest = state;
  const { envelope, landed, mirrorFree } = store.write(state);
  const mirrored = mirrorFree ? writeMirror(KEY, envelope) : Promise.resolve(false);
  if (landed) return setFailing(false);
  void mirrored.then((kept) => {
    if (turn === writes) setFailing(!kept);
  });
}

/** Tries a refused write again, as the page is hidden or closed. */
export function flushCampaign(): void {
  if (failing && latest) storeCampaign(latest);
}

/** Resolves once the mirror is empty too: a reload before then would bring the save back. */
export async function clearCampaign(): Promise<void> {
  writes++;
  latest = null;
  store.clear();
  setFailing(false);
  await Promise.race([removeMirror(KEY), new Promise<void>((resolve) => setTimeout(resolve, MIRROR_WAIT_MS))]);
}
