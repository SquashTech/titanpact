import { useRef, useState } from 'react';
import { rosterHeroes as heroes } from '../../data/content';
import { moves } from '../../data/moves';
import { progressionTable } from '../../data/progression';
import type { RunState } from '../../run/state';
import type { LevelUpQuestion } from '../../run/resume';
import { MOVE_CAP, availableEvolution, grantOfferedMove, levelMovePool, pendingScheduleEntry, pendingSignature, swapMove, takeScheduleEntry } from '../../run/progression';
import { curseTurnOwed } from '../../run/curse';
import { playSfx } from '../../audio/sfx';
import { seededRandom } from '../shared/seededRandom';
import { useMasteryFlow, type MasteryFlow } from './masteryFlow';

export type { Evolving, Mastered, Overflow } from './masteryFlow';

/**
 * What a schedule entry has raised. The move is LEARNED either way: below the cap it is carried and
 * the box only says so; at it the move is spare and the box offers to swap it in.
 */
export interface ScheduleOffer {
  rosterId: string;
  moveId: string;
  learned: boolean;
}

/** The signature a level has reached (docs/mastery.md §5): the hero's own move, guaranteed, learned as an offer is. */
export interface SignatureOffer {
  rosterId: string;
  moveId: string;
  learned: boolean;
}

/**
 * What the level-up report is paying out, one hero at a time (docs/xp-overhaul.md §4): a hero
 * whose level has reached a schedule entry takes it here — an offer rolled from the band the
 * level opened, or the hero's signature at its `signatureLevel`. Both are learned on the spot; the
 * report asks nothing but whether to swap a spare in, which costs nothing to skip. What
 * Mastery owes a hero (masteryFlow.ts) is raised on the Scroll node that paid the pip; the
 * report raises it only as the catch-all — a hire that arrived past the pip unevolved.
 */
export interface LevelUpFlow extends MasteryFlow {
  offer: ScheduleOffer | null;
  signature: SignatureOffer | null;
  /** Pay the next owed entry among `rosterIds`, in that order. False when nobody is owed anything. */
  next: (rosterIds: readonly string[]) => boolean;
  resolveOffer: (replaceMoveId: string | null, learn: boolean) => void;
  closeOffer: () => void;
  resolveSignature: (replaceMoveId: string | null, learn: boolean) => void;
  closeSignature: () => void;
}

/** Whether `next` would pay this hero anything — what decides if the post-fight chain stops for the level flow at all. */
export function levelPayoffOwed(run: RunState, rosterId: string): boolean {
  const entry = run.roster.find((r) => r.rosterId === rosterId);
  if (!entry) return false;
  const hero = heroes[entry.heroId];
  if (curseTurnOwed(entry)) return true;
  const node = availableEvolution(progressionTable, entry);
  if (node && node.paths.length > 0) return true;
  return pendingSignature(hero, entry) !== null || pendingScheduleEntry(hero, entry) !== null;
}

/**
 * What the report keeps outside itself so a reload resumes it (docs/save-system.md): the seed its
 * offers roll off, who has already taken an entry this report, and the question still open at the cap.
 */
export interface LevelUpMemory {
  seed: number;
  taken: readonly string[];
  onTaken: (taken: string[]) => void;
  asking: LevelUpQuestion | null;
  onAsking: (asking: LevelUpQuestion | null) => void;
}

/** The swap the box offers — a no-op if a reload already carried the move. */
function swapIfSpare(run: RunState, rosterId: string, carriedId: string, spareId: string): RunState {
  const entry = run.roster.find((r) => r.rosterId === rosterId);
  return entry?.spareMoveIds.includes(spareId) ? swapMove(run, rosterId, carriedId, spareId) : run;
}

/** The kept question, unless its move has landed since. */
function keptQuestion(run: RunState, kind: 'offer' | 'signature', asking: LevelUpQuestion | null) {
  if (asking?.kind !== kind) return null;
  const entry = run.roster.find((r) => r.rosterId === asking.rosterId);
  if (!entry || entry.unlockedMoveIds.includes(asking.moveId)) return null;
  return { rosterId: asking.rosterId, moveId: asking.moveId, learned: false };
}

export function useLevelUpFlow(run: RunState, onRunChange: (next: RunState) => void, memory: LevelUpMemory): LevelUpFlow {
  const [offer, setOfferState] = useState<ScheduleOffer | null>(() => keptQuestion(run, 'offer', memory.asking));
  const [signature, setSignatureState] = useState<SignatureOffer | null>(() => keptQuestion(run, 'signature', memory.asking));
  const mastery = useMasteryFlow(run, onRunChange, {
    overflow: memory.asking?.kind === 'overflow' ? memory.asking : null,
    onOverflow: (overflow) => memory.onAsking(overflow ? { kind: 'overflow', ...overflow } : null),
  });
  // Only the cap's question is kept: below it the move has landed and the box is a receipt.
  function setOffer(next: ScheduleOffer | null) {
    setOfferState(next);
    memory.onAsking(next && !next.learned ? { kind: 'offer', rosterId: next.rosterId, moveId: next.moveId } : null);
  }
  function setSignature(next: SignatureOffer | null) {
    setSignatureState(next);
    memory.onAsking(next && !next.learned ? { kind: 'signature', rosterId: next.rosterId, moveId: next.moveId } : null);
  }
  // One schedule entry a hero a report: a backlog (a raw hire's) is worked off a fight at a time.
  const tookEntry = useRef(new Set<string>(memory.taken));

  /**
   * The entry's offer, rolled off the post-level entry. A dry band takes the entry and puts
   * nothing in front of anyone — the level's growth was the whole of what changed.
   */
  function rollOffer(rosterId: string): boolean {
    const current = run.roster.find((r) => r.rosterId === rosterId)!;
    const pool = levelMovePool(progressionTable, moves, heroes[current.heroId], current);
    let next = takeScheduleEntry(run, rosterId);
    if (pool.length === 0) {
      onRunChange(next);
      return false;
    }
    // Seeded per entry, so a reload offers the move this entry rolled.
    const moveId = pool[Math.floor(seededRandom(memory.seed, `${rosterId}:${current.scheduleTaken}`)() * pool.length)];
    // Learned on the spot (docs/seats-and-copies.md §2.5): carried while there is room, else spare.
    next = grantOfferedMove(next, rosterId, moveId);
    const learned = current.unlockedMoveIds.length < MOVE_CAP;
    onRunChange(next);
    playSfx('scroll.spend');
    setOffer({ rosterId, moveId, learned });
    return true;
  }

  /** The signature, learned as an offer is. */
  function raiseSignature(rosterId: string, moveId: string) {
    const current = run.roster.find((r) => r.rosterId === rosterId)!;
    const learned = current.unlockedMoveIds.length < MOVE_CAP;
    onRunChange(grantOfferedMove(run, rosterId, moveId));
    // No sound here: SignatureBox plays its own fanfare as it mounts.
    setSignature({ rosterId, moveId, learned });
  }

  function next(rosterIds: readonly string[]): boolean {
    for (const rosterId of rosterIds) {
      const entry = run.roster.find((r) => r.rosterId === rosterId);
      if (!entry) continue;
      if (mastery.raise(rosterId)) return true;
      // The signature before the schedule's roll: it is the level's headline when both land.
      const signatureId = pendingSignature(heroes[entry.heroId], entry);
      if (signatureId) {
        raiseSignature(rosterId, signatureId);
        return true;
      }
      const owed = pendingScheduleEntry(heroes[entry.heroId], entry);
      if (!owed || tookEntry.current.has(rosterId)) continue;
      tookEntry.current.add(rosterId);
      memory.onTaken([...tookEntry.current]);
      // A dry band took the entry; the run has changed under us either way, so let the caller re-enter.
      rollOffer(rosterId);
      return true;
    }
    return false;
  }

  function resolveOffer(replaceMoveId: string | null, learn: boolean) {
    if (!offer) return;
    if (learn && replaceMoveId) onRunChange(swapIfSpare(run, offer.rosterId, replaceMoveId, offer.moveId));
    setOffer(null);
  }

  function resolveSignature(replaceMoveId: string | null, learn: boolean) {
    if (!signature) return;
    if (learn && replaceMoveId) onRunChange(swapIfSpare(run, signature.rosterId, replaceMoveId, signature.moveId));
    setSignature(null);
  }

  return {
    ...mastery,
    offer,
    signature,
    busy: !!offer || !!signature || mastery.busy,
    next,
    resolveOffer,
    closeOffer: () => setOffer(null),
    resolveSignature,
    closeSignature: () => setSignature(null),
  };
}
