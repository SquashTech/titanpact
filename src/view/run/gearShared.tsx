import { useMemo } from 'react';
import { equipment } from '../../data/equipment';
import type { HeroDefinition } from '../../engine/content';
import { MAX_SEAT_ITEMS } from '../../run/equipment';
import { itemReceiptFor, type ItemReceipt } from '../../run/runProgress';
import type { RosterEntry, RunState } from '../../run/state';
import { statScaleFor } from '../../run/statScale';
import { SeatPips } from '../shared/SeatPips';
import { HeroPreviewOverlay } from './HeroPreviewOverlay';

// What every screen that places an item in a seat shares: the seat's pips, what each seat would do
// with it, and a hero's sheet read in place.

export interface PreviewState {
  hero: HeroDefinition;
  entry: RosterEntry;
}

export function Preview({ run, preview, onClose }: { run: RunState; preview: PreviewState; onClose: () => void }) {
  return (
    <HeroPreviewOverlay
      hero={preview.hero}
      entry={preview.entry}
      equipmentLookup={equipment}
      relicIds={run.relics}
      scale={statScaleFor(run)}
      onClose={onClose}
    />
  );
}

/** A seat's item as a pip, lit when the piece in hand would land there. */
export function SeatGauge({ entry, open }: { run: RunState; entry: RosterEntry; open: boolean }) {
  return <SeatPips items={entry.equipment} cap={MAX_SEAT_ITEMS} lit={open} className="item-who-sockets" />;
}

/** What every seat would do with a piece: take it, or replace what it holds. */
export function useItemReceipts(run: RunState, active: boolean) {
  return useMemo(() => {
    const out = new Map<string, ItemReceipt>();
    if (!active) return out;
    for (const entry of run.roster) out.set(entry.rosterId, itemReceiptFor(run, entry));
    return out;
  }, [run, active]);
}
