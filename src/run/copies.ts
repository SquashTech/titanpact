// Copies (docs/seats-and-copies.md §2.3, docs/ranks.md): a hero is got in copies, and copies fill its
// rank bar. A rank crossed pays on arrival: a move rank teaches the move the card showed.

import { moves } from '../data/moves';
import { progressionTable } from '../data/progression';
import type { HeroDefinition } from '../engine/content';
import { grantXp, levelAfterEncounters, levelUpEntry, xpForLevel } from './growth';
import { MAX_COPIES } from './mastery';
import { MOVE_CAP, fullMovepool, grantMove, knownMoveIds, levelMovePool, pendingScheduleEntry, scheduleEntriesBelow, signatureIdFor } from './progression';
import { rankPay, ranksCrossed } from './ranks';
import { castableWith, entryMaxMana } from './castable';
import { createRosterEntry, heldEntries, joinRun, rosterFull, type RosterEntry, type RunState } from './state';
import { grantPages } from './pages';

export { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY, MAX_COPIES, copiesForMastery } from './mastery';

export function heldCopyOf(run: RunState, heroId: string): RosterEntry | undefined {
  return heldEntries(run).find((r) => r.heroId === heroId);
}

/** A kit for a hero joining at `entry`'s level: its starting moves, then one off each schedule entry its level passed, to the loadout. */
function arrivalKit(hero: HeroDefinition, entry: RosterEntry, random: () => number): string[] {
  let next = { ...entry, scheduleTaken: 0 };
  while (next.unlockedMoveIds.length < MOVE_CAP && pendingScheduleEntry(hero, next)) {
    const pool = levelMovePool(progressionTable, moves, hero, next);
    const moveId = pool.length > 0 ? pool[Math.floor(random() * pool.length)] : null;
    next = {
      ...next,
      scheduleTaken: next.scheduleTaken + 1,
      unlockedMoveIds: moveId ? [...next.unlockedMoveIds, moveId] : next.unlockedMoveIds,
      offeredMoveIds: moveId ? [...next.offeredMoveIds, moveId] : next.offeredMoveIds,
    };
  }
  return next.unlockedMoveIds;
}

/** A copy of a hero not yet held: it arrives at par, with the moves it fought with, else a kit for its level. */
export function newCopyEntry(run: RunState, hero: HeroDefinition, rosterId: string, moveIds: readonly string[], copies: number, random: () => number): RosterEntry {
  const base = { ...createRosterEntry(rosterId, hero.id, hero.moveIds), copies };
  const level = levelAfterEncounters(run.encountersWon);
  const grown = level <= 1 ? base : levelUpEntry(base, hero, level - 1, random).entry;
  const kit = moveIds.length > 0 ? [...new Set(moveIds)] : arrivalKit(hero, grown, random);
  return {
    ...grown,
    unlockedMoveIds: kit.slice(0, 4),
    spareMoveIds: kit.slice(4),
    offeredMoveIds: kit,
    scheduleTaken: scheduleEntriesBelow(hero, level),
  };
}

/** Copies with nowhere to go — a new hero with the roster full, or past rank 10 — are Pages, one a three (docs/ranks.md §2b). */
export const COPIES_PER_PAGE = 3;

export function pagesForCopies(count: number): number {
  return count > 0 ? Math.ceil(count / COPIES_PER_PAGE) : 0;
}

/** What `count` copies of `heroId` would pay as Pages: all of them for a hero with no room to join, the overflow past rank 10 for one held. */
export function copiesAsPages(run: RunState, heroId: string, count: number): number {
  const held = heldCopyOf(run, heroId);
  if (!held) return rosterFull(run) ? pagesForCopies(count) : 0;
  return pagesForCopies(held.copies + count - MAX_COPIES);
}

/**
 * `count` copies of `hero` land: merged into the held one — its copies counted, the copy's moves
 * learned, the higher XP kept, any past rank 10 paid as Pages — or, for a hero not held, joining as
 * a new one (a seat, else the reserve), or with the roster full paid as Pages. Returns the run, the
 * roster id the copies landed on (null when they became Pages) and the Pages paid.
 */
export function takeCopies(
  run: RunState,
  hero: HeroDefinition,
  moveIds: readonly string[],
  count: number,
  newRosterId: string,
  random: () => number
): { run: RunState; rosterId: string | null; pages: number } {
  const held = heldCopyOf(run, hero.id);
  const pages = copiesAsPages(run, hero.id, count);
  if (!held && pages > 0) return { run: grantPages(run, pages), rosterId: null, pages };
  if (!held) {
    const entry = newCopyEntry(run, hero, newRosterId, moveIds, Math.min(MAX_COPIES, count), random);
    return { run: joinRun(run, entry), rosterId: entry.rosterId, pages: 0 };
  }
  let next = run;
  for (const id of moveIds) next = grantMove(next, held.rosterId, id);
  const parXp = xpForLevel(levelAfterEncounters(run.encountersWon));
  const merge = (r: RosterEntry) => {
    if (r.rosterId !== held.rosterId) return r;
    const caught = r.xp < parXp ? grantXp(r, hero, parXp - r.xp, random).entry : r;
    return { ...caught, copies: Math.min(MAX_COPIES, r.copies + count) };
  };
  return { run: grantPages({ ...next, roster: next.roster.map(merge), reserve: next.reserve.map(merge) }, pages), rosterId: held.rosterId, pages };
}

/** What candidate copies carry: for a held hero the moves its ranks crossed teach; for a new one the kit it joins with. */
export interface CopyOffer {
  heroId: string;
  moveIds: string[];
  count: number;
}

/**
 * The moves `count` more copies teach a hero at `entry`: one for each move rank they cross — the
 * signature at its own rank, else a move the hero it was taken from knew (`fought`), else one off
 * its pool in the band its level has opened — never one it knows, nor one its pool after these copies can't pay for.
 */
export function copyTeaches(entry: RosterEntry, hero: HeroDefinition, count: number, random: () => number, fought: readonly string[] = []): string[] {
  const known = new Set(knownMoveIds(entry));
  const learnable = new Set(fullMovepool(progressionTable, hero));
  const castable = castableWith(entryMaxMana(hero, { ...entry, copies: entry.copies + count }));
  const out: string[] = [];
  const draw = (pool: readonly string[]) => {
    const open = pool.filter((id) => !known.has(id) && !out.includes(id) && castable(id));
    return open.length > 0 ? open[Math.floor(random() * open.length)] : null;
  };
  for (const rank of ranksCrossed(entry.copies, entry.copies + count)) {
    const pay = rankPay(hero, rank);
    if (pay === 'signature') {
      const signature = signatureIdFor(hero, entry);
      if (signature && !known.has(signature)) out.push(signature);
      continue;
    }
    if (pay !== 'move') continue;
    const moveId = draw(fought.filter((id) => learnable.has(id))) ?? draw(levelMovePool(progressionTable, moves, hero, entry));
    if (moveId) out.push(moveId);
  }
  return out;
}

/** The offer `count` copies of `hero` make: what a held one would learn, or the kit a new one joins with and what its first ranks teach. */
export function copyOffer(run: RunState, hero: HeroDefinition, count: number, random: () => number, fought: readonly string[] = []): CopyOffer {
  const held = heldCopyOf(run, hero.id);
  if (held) return { heroId: hero.id, moveIds: copyTeaches(held, hero, count, random, fought), count };
  const joined = newCopyEntry(run, hero, hero.id, fought, 1, random);
  const kit = knownMoveIds(joined);
  return { heroId: hero.id, moveIds: [...kit, ...copyTeaches(joined, hero, count - 1, random)], count };
}

/** Copies each source pays (docs/ranks.md): a hero fight its pick's, the copy node one hero's, a Shop single. */
export const FIGHT_COPIES = 3;
export const COPY_NODE_COPIES = 8;
export const SHOP_COPIES = 4;

/** The hero a copy node holds: one already held below the cap, so the pair concentrates; else any of a type the player fields. */
export function copyNodeHeroId(run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): string | null {
  const held = heldEntries(run).filter((r) => catalog[r.heroId] && r.copies < MAX_COPIES);
  if (held.length > 0) return held[Math.floor(random() * held.length)].heroId;
  const fielded = new Set(run.roster.flatMap((r) => catalog[r.heroId]?.types ?? []));
  const barred = new Set(run.departedHeroIds ?? []);
  const pool = Object.values(catalog).filter((h) => h.types.some((t) => fielded.has(t)) && !barred.has(h.id));
  return pool.length > 0 ? pool[Math.floor(random() * pool.length)].id : null;
}
