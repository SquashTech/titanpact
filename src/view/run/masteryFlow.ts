import { useState } from 'react';
import { rosterHeroes as heroes } from '../../data/content';
import { progressionTable } from '../../data/progression';
import { COPIES_FOR_MASTERY } from '../../run/mastery';
import { masteredInnateFor } from '../../run/innate';
import { heldEntries, type RunState } from '../../run/state';
import { MOVE_CAP, applyEvolutionMoves, availableEvolution, chooseEvolutionPath, grantOfferedMove, type EvolutionNode } from '../../run/progression';
import { curseOf, curseTurnOwed } from '../../run/curse';
import { turnCurse } from '../../run/events';

/** The Evolution, waiting on the player. */
export interface Evolving {
  rosterId: string;
  node: EvolutionNode;
}

/** A path's granted move the four-move cap refused, offered as a replace-or-decline. */
export interface Overflow {
  rosterId: string;
  queue: string[];
  /** What granted it, for the offer's eyebrow; omitted reads as the Evolution. */
  eyebrow?: string;
}

/**
 * The innate the tenth pip has mastered (docs/mastery.md §5b). Nothing to decide — the upgrade
 * is the hero's the moment the pip lands — so this is a reveal, raised once, on the node that
 * paid the pip.
 */
export interface Mastered {
  rosterId: string;
  /** A curse's Turn (run/curse.ts) rather than the tenth pip — the same reveal, louder. */
  turn?: boolean;
  /** The Turn's move, when the kit was full: offered as a replace-or-decline once the reveal closes. */
  pendingMoveId?: string;
}


/**
 * What a hero's Mastery pips owe it, paid one screen at a time (docs/mastery.md §2): the
 * Evolution as a screen of its own, the granted move's
 * overflow as the replace-or-decline a level makes, and the mastered innate at ten as a reveal.
 * Raised on the node that landed the pip, and — for a hire that arrived past a pip unpaid — on
 * its next level-up report (the Evolution only: the innate needs no beat to be held).
 */
export interface MasteryFlow {
  evolving: Evolving | null;
  overflow: Overflow | null;
  mastered: Mastered | null;
  /** Something is on screen waiting on the player. */
  busy: boolean;
  /**
   * Raise whatever this hero's pips now owe. False when nothing is. `on` is the run to read —
   * the caller that has just landed a pip and not yet re-rendered passes the landed state — and
   * `fromMastery` the pips it held before, which is how the tenth pip's reveal is raised once.
   */
  raise: (rosterId: string, on?: RunState, fromMastery?: number) => boolean;
  chooseEvolution: (pathId: string) => void;
  resolveOverflow: (replaceMoveId: string | null, learn: boolean) => void;
  closeMastered: () => void;
}

/** An open overflow kept outside the flow, so a reload asks it again rather than dropping it. */
export interface OverflowMemory {
  overflow: Overflow | null;
  onOverflow: (overflow: Overflow | null) => void;
}

export function useMasteryFlow(run: RunState, onRunChange: (next: RunState) => void, memory?: OverflowMemory): MasteryFlow {
  const [evolving, setEvolving] = useState<Evolving | null>(null);
  const [overflow, setOverflowState] = useState<Overflow | null>(() => {
    const kept = memory?.overflow;
    const entry = kept && heldEntries(run).find((r) => r.rosterId === kept.rosterId);
    if (!kept || !entry) return null;
    const queue = kept.queue.filter((id) => !entry.unlockedMoveIds.includes(id));
    return queue.length > 0 ? { ...kept, queue } : null;
  });
  function setOverflow(next: Overflow | null) {
    setOverflowState(next);
    memory?.onOverflow(next);
  }
  const [mastered, setMastered] = useState<Mastered | null>(null);

  /** `fromCopies`: the count before copies landed, so the sixth is told once. */
  function raise(rosterId: string, on: RunState = run, fromCopies?: number): boolean {
    const entry = heldEntries(on).find((r) => r.rosterId === rosterId);
    if (!entry) return false;
    // A curse's Turn lands ahead of the Evolution its pip also opens: the body first, then the path.
    if (curseTurnOwed(entry)) {
      const curse = curseOf(entry)!;
      const needsRoom = !entry.unlockedMoveIds.includes(curse.moveId) && entry.unlockedMoveIds.length >= MOVE_CAP;
      onRunChange(turnCurse(on, rosterId));
      setMastered({ rosterId, turn: true, ...(needsRoom ? { pendingMoveId: curse.moveId } : {}) });
      return true;
    }
    const node = availableEvolution(progressionTable, entry);
    if (node && node.paths.length > 0) {
      setEvolving({ rosterId, node });
      return true;
    }
    // The sixth copy: the innate, mastered. Held from the moment the copy landed; this only says so.
    if (fromCopies !== undefined && fromCopies < COPIES_FOR_MASTERY && entry.copies >= COPIES_FOR_MASTERY && masteredInnateFor(heroes[entry.heroId], entry)) {
      setMastered({ rosterId });
      return true;
    }
    return false;
  }

  function chooseEvolution(pathId: string) {
    if (!evolving) return;
    const entry = heldEntries(run).find((r) => r.rosterId === evolving.rosterId);
    const path = evolving.node.paths.find((p) => p.id === pathId);
    if (!entry || !path) return;
    // Read BEFORE the choice lands: the path's moves the loadout had no room for go to the spares, chosen at the chapter's end.
    const refused = applyEvolutionMoves(entry.unlockedMoveIds, path.unlocksMoveIds).overflow;
    let next = chooseEvolutionPath(run, progressionTable, heroes, entry.rosterId, pathId);
    for (const moveId of refused) next = grantOfferedMove(next, entry.rosterId, moveId);
    setEvolving(null);
    onRunChange(next);
  }

  function resolveOverflow(replaceMoveId: string | null, learn: boolean) {
    if (!overflow) return;
    const [moveId, ...rest] = overflow.queue;
    // Learned either way; a pick swaps it in.
    const next = grantOfferedMove(run, overflow.rosterId, moveId, learn ? (replaceMoveId ?? undefined) : undefined);
    onRunChange(next);
    setOverflow(rest.length > 0 ? { ...overflow, queue: rest } : null);
    // A Turn's move was the first thing its pip owed; the Evolution the same pip opened comes next.
    if (rest.length === 0 && overflow.eyebrow) raise(overflow.rosterId, next);
  }

  function closeMastered() {
    if (!mastered) return;
    setMastered(null);
    const next = mastered.pendingMoveId ? grantOfferedMove(run, mastered.rosterId, mastered.pendingMoveId) : run;
    if (next !== run) onRunChange(next);
    if (mastered.turn) raise(mastered.rosterId, next);
  }

  return {
    evolving,
    overflow,
    mastered,
    busy: !!evolving || !!overflow || !!mastered,
    raise,
    chooseEvolution,
    resolveOverflow,
    closeMastered,
  };
}
