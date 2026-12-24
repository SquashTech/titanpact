import { APPRENTICE_NAME } from '../../data/apprentice';
import { locations } from '../../data/locations';
import { campaignDungeon, chapterWaitsOn, type CampaignState } from '../../run/campaign';

/** How far into the book a page sits, and so how finely it is bound. */
export function pageTier(place: number, finale?: boolean): number {
  return finale || place >= 6 ? 3 : place >= 3 ? 2 : 1;
}

export function chapterName(dungeon: { finale?: boolean }, place: number): string {
  return dungeon.finale ? 'The End of the Book' : `Chapter ${place + 2}`;
}

/** What a shut chapter's clasp says: everyone still to beat, or the chapter before it. A Reader not met yet goes by their chapter. */
export function chapterLock(state: CampaignState, dungeonId: string): string {
  const { clear, reader, quill } = chapterWaitsOn(state, dungeonId);
  const place = (id: string) => locations[campaignDungeon(state, id).locationId].name;
  const who = reader && (clear ? `the ${place(clear)} Reader` : reader.reader);
  if (who) return quill ? `Beat ${who}, then ${APPRENTICE_NAME}, to open` : `Beat ${who} to open`;
  if (quill) return `Beat ${APPRENTICE_NAME} to open`;
  return clear ? `Clear ${place(clear)} Rank I to open` : '';
}

export const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/** A rank's seal: bronze, silver, then gold from Rank III up. */
export const sealClass = (rank: number) => ['xb-r1', 'xb-r2', 'xb-r3'][Math.min(Math.max(rank, 1), 3) - 1];
