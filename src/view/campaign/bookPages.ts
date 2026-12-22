/** How far into the book a page sits, and so how finely it is bound. */
export function pageTier(place: number, finale?: boolean): number {
  return finale || place >= 6 ? 3 : place >= 3 ? 2 : 1;
}

export function chapterName(dungeon: { finale?: boolean }, place: number): string {
  return dungeon.finale ? 'The End of the Book' : `Chapter ${place + 2}`;
}

export const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/** A rank's seal: bronze, silver, then gold from Rank III up. */
export const sealClass = (rank: number) => ['xb-r1', 'xb-r2', 'xb-r3'][Math.min(Math.max(rank, 1), 3) - 1];
