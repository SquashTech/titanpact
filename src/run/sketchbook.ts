// The Sketchbook (docs/campaign.md §8c): every Doodle and Guardian beaten is sketched on its chapter's page, a full page pays,
// and the notes pay for goals met anywhere in the campaign. Everything is claimed from the Sketchbook, once.

import { doodleEncounters } from '../data/doodleEncounters';
import { dungeons } from '../data/dungeons';
import { locations } from '../data/locations';
import { sketchbookNotes, type NoteGoal, type NoteReward, type SketchbookNote } from '../data/sketchbookNotes';
import { rollBox, type CampaignState } from './campaign';
import { boxPerFoe } from './campaignShop';
import { levelOf } from './growth';
import { sketchId } from './sketches';

export { addSketches, sketchId } from './sketches';

/** Paint Drops a full page pays: first-pass, the first clear's figure. */
export const PAGE_PAINT = 15;

export interface SketchPage {
  id: string;
  dungeonId: string;
  locationId: string;
  /** The chapter's number in the book: the camp is Chapter 1. */
  chapter: number;
  /** Its Doodles in order of meeting, the Guardian last. */
  sketches: readonly string[];
  guardianId: string | null;
}

/** A page a chapter with Doodles, in the campaign's order; a Doodle met in more than one place sits on the first page to hold it. */
export function sketchPages(state: CampaignState): SketchPage[] {
  const placed = new Set<string>();
  return state.order.flatMap((dungeonId, place) => {
    const locationId = dungeons[dungeonId].locationId;
    const doodleIds = Object.values(doodleEncounters)
      .filter((e) => e.locationId === locationId)
      .flatMap((e) => e.doodleIds)
      .map(sketchId)
      .filter((id) => !placed.has(id) && (placed.add(id), true));
    if (doodleIds.length === 0) return [];
    const guardianId = locations[locationId]?.guardianFinalEnemyId ?? null;
    return [{ id: `page:${dungeonId}`, dungeonId, locationId, chapter: place + 2, sketches: guardianId ? [...doodleIds, guardianId] : doodleIds, guardianId }];
  });
}

export function pageDone(state: CampaignState, page: SketchPage): boolean {
  return page.sketches.every((id) => state.sketched.includes(id));
}

/** How far a note's goal has come: `have` of `need`. */
export function noteProgress(state: CampaignState, goal: NoteGoal): { have: number; need: number } {
  switch (goal.kind) {
    case 'sketches':
      return { have: state.sketched.length, need: goal.at };
    case 'hires':
      return { have: state.hires, need: goal.at };
    case 'party':
      return { have: state.party.length, need: goal.at };
    case 'level':
      return { have: Math.max(...state.roster.map(levelOf)), need: goal.at };
    case 'forms':
      return { have: Math.max(0, ...Object.values(state.forms).map((f) => f.length)), need: goal.at };
    case 'rank':
      return { have: Math.max(0, ...Object.values(state.cleared)), need: goal.at };
    case 'interlude':
      return { have: state.interludes.includes(goal.id) ? 1 : 0, need: 1 };
    case 'palette':
      return { have: Object.keys(state.wearing).length > 0 ? 1 : 0, need: 1 };
    case 'armed': {
      const party = state.party.map((id) => state.roster.find((e) => e.rosterId === id)!);
      return { have: party.filter((e) => e.equipment.length > 0).length, need: party.length };
    }
  }
}

export function noteDone(state: CampaignState, note: SketchbookNote): boolean {
  const { have, need } = noteProgress(state, note.when);
  return have >= need;
}

/** Everything met and not yet paid: what lights the Sketchbook's tab. */
export function claimable(state: CampaignState): string[] {
  const pages = sketchPages(state).filter((p) => pageDone(state, p)).map((p) => p.id);
  const notes = sketchbookNotes.filter((n) => noteDone(state, n)).map((n) => n.id);
  return [...pages, ...notes].filter((id) => !state.claimed.includes(id));
}

export function rewardOf(id: string): NoteReward | null {
  if (id.startsWith('page:')) return { kind: 'paint', count: PAGE_PAINT };
  return sketchbookNotes.find((n) => n.id === id)?.reward ?? null;
}

/** Pays a met page or note once; a box opens on the spot and its draw is returned to be shown. */
export function claim(state: CampaignState, id: string): { state: CampaignState; essence: Record<string, number> | null } {
  const reward = rewardOf(id);
  if (!reward || !claimable(state).includes(id)) return { state, essence: null };
  const paid = { ...state, claimed: [...state.claimed, id] };
  switch (reward.kind) {
    case 'paint':
      return { state: { ...paid, paint: paid.paint + reward.count }, essence: null };
    case 'candy':
      return { state: { ...paid, candy: paid.candy + reward.count }, essence: null };
    case 'eraser':
      return { state: { ...paid, erasers: paid.erasers + reward.count }, essence: null };
    case 'bookmark':
      return { state: { ...paid, bookmarks: paid.bookmarks + reward.count }, essence: null };
    case 'box': {
      const essence: Record<string, number> = {};
      for (let i = 0; i < reward.count; i++) {
        for (const [type, n] of Object.entries(rollBox(state.seed * 17 + paid.claimed.length * 4099 + i, boxPerFoe(state)))) essence[type] = (essence[type] ?? 0) + n;
      }
      const banked = { ...paid.essence };
      for (const [type, n] of Object.entries(essence)) banked[type] = (banked[type] ?? 0) + n;
      return { state: { ...paid, essence: banked }, essence };
    }
  }
}
