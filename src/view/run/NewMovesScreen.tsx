import { useEffect, useState } from 'react';
import { heldEntries, type RunState } from '../../run/state';
import { MovesLoadoutOverlay } from './MovesLoadoutOverlay';

interface Props {
  run: RunState;
  onRunChange: (next: RunState) => void;
  onDone: () => void;
}

/**
 * A chapter's close (docs/ranks.md "New moves"): each hero holding a move learned this chapter and
 * not carried picks its four, one panel a hero. Nothing new, nothing shown.
 */
export function NewMovesScreen({ run, onRunChange, onDone }: Props) {
  const [queue] = useState(() => heldEntries(run).filter((entry) => entry.newMoveIds.length > 0).map((entry) => entry.rosterId));
  const [index, setIndex] = useState(0);
  const rosterId = queue[index];

  useEffect(() => {
    if (!rosterId) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rosterId]);

  if (!rosterId) return null;
  return (
    <div className="node-screen new-moves-screen">
      <MovesLoadoutOverlay
        key={rosterId}
        run={run}
        rosterId={rosterId}
        onRunChange={onRunChange}
        onClose={() => setIndex((i) => i + 1)}
        eyebrow="New moves"
        closeLabel={index < queue.length - 1 ? 'Next' : 'Done'}
      />
    </div>
  );
}
