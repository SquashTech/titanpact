// Copies (docs/seats-and-copies.md §2.3): a hero is got in copies, and copies are what evolve it.
// Three copies are the Evolution, six — the second triple — master the innate (per user direction,
// 2026-11-29). A copy pays on arrival: its moves join the hero's known list.

import type { HeroDefinition } from '../engine/content';
import { grantXp, levelAfterEncounters, levelUpEntry, xpForLevel } from './growth';
import { MAX_COPIES } from './mastery';
import { grantMove, scheduleEntriesBelow } from './progression';
import { createRosterEntry, heldEntries, joinRun, type RosterEntry, type RunState } from './state';

export { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY, MAX_COPIES, copiesForMastery } from './mastery';

export function heldCopyOf(run: RunState, heroId: string): RosterEntry | undefined {
  return heldEntries(run).find((r) => r.heroId === heroId);
}

/** A copy of a hero not yet held: it arrives at par, carrying the moves the hero it was taken from knew. */
export function newCopyEntry(run: RunState, hero: HeroDefinition, rosterId: string, moveIds: readonly string[], copies: number, random: () => number): RosterEntry {
  const base = { ...createRosterEntry(rosterId, hero.id, hero.moveIds), copies };
  const level = levelAfterEncounters(run.encountersWon);
  const grown = level <= 1 ? base : levelUpEntry(base, hero, level - 1, random).entry;
  const kit = moveIds.length > 0 ? [...new Set(moveIds)] : [...hero.moveIds];
  return {
    ...grown,
    unlockedMoveIds: kit.slice(0, 4),
    spareMoveIds: kit.slice(4),
    offeredMoveIds: kit,
    scheduleTaken: scheduleEntriesBelow(hero, level),
  };
}

/**
 * `count` copies of `hero` land: merged into the held one — its copies counted, the copy's moves
 * learned, the higher XP kept — or, for a hero not held, joining as a new one (a seat, else the
 * reserve). Returns the run and the roster id the copies landed on.
 */
export function takeCopies(
  run: RunState,
  hero: HeroDefinition,
  moveIds: readonly string[],
  count: number,
  newRosterId: string,
  random: () => number
): { run: RunState; rosterId: string } {
  const held = heldCopyOf(run, hero.id);
  if (!held) {
    const entry = newCopyEntry(run, hero, newRosterId, moveIds, Math.min(MAX_COPIES, count), random);
    return { run: joinRun(run, entry), rosterId: entry.rosterId };
  }
  let next = run;
  for (const id of moveIds) next = grantMove(next, held.rosterId, id);
  const parXp = xpForLevel(levelAfterEncounters(run.encountersWon));
  const merge = (r: RosterEntry) => {
    if (r.rosterId !== held.rosterId) return r;
    const caught = r.xp < parXp ? grantXp(r, hero, parXp - r.xp, random).entry : r;
    return { ...caught, copies: Math.min(MAX_COPIES, r.copies + count) };
  };
  return { run: { ...next, roster: next.roster.map(merge), reserve: next.reserve.map(merge) }, rosterId: held.rosterId };
}

/** How many copies the copy node pays. */
export const COPY_NODE_COPIES = 2;

/** The hero a copy node holds: one already held below the cap, so the pair concentrates; else any of a type the player fields. */
export function copyNodeHeroId(run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): string | null {
  const held = heldEntries(run).filter((r) => catalog[r.heroId] && r.copies < MAX_COPIES);
  if (held.length > 0) return held[Math.floor(random() * held.length)].heroId;
  const fielded = new Set(run.roster.flatMap((r) => catalog[r.heroId]?.types ?? []));
  const barred = new Set(run.departedHeroIds ?? []);
  const pool = Object.values(catalog).filter((h) => h.types.some((t) => fielded.has(t)) && !barred.has(h.id));
  return pool.length > 0 ? pool[Math.floor(random() * pool.length)].id : null;
}
