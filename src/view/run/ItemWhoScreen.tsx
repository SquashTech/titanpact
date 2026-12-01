import { useEffect, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import { leaveItem, seatItem } from '../../run/runProgress';
import type { RosterEntry, RunState } from '../../run/state';
import { ItemBox, RARITY_RGB_VARS } from '../shared/EquipmentBox';
import { NodeHeader, NodeSky } from '../shared/NodeStage';
import { LeavePress } from '../shared/LeavePress';
import { useArmedTap } from '../shared/useArmedTap';
import { EquipChoiceCard, EquipInspectOverlay } from './EquipChoiceCard';
import { Preview, useItemReceipts, type PreviewState } from './gearShared';
import { ItemLedger } from './ItemLedger';
import { RosterPeek } from './RosterPeek';

interface Props {
  run: RunState;
  itemId: string;
  /** The pieces queued behind this one (a Loot Pile hands over several), shown dim in the row. */
  upcoming?: readonly string[];
  onRunChange: (next: RunState) => void;
  onDone: () => void;
  /** Only these heroes' seats may take it — a patron's student (PatronNodeScreen). */
  onlyRosterIds?: readonly string[];
  /** Applied to the run as the piece is seated, before it is handed back: a patron records its student. */
  afterTake?: (run: RunState, rosterId: string) => RunState;
  /** A patron's piece, or a gift: the title before anything is chosen. */
  title?: string;
  /** A lesson's piece is given, never left. */
  noLeave?: boolean;
}

/**
 * A single item arriving (docs/seats-and-copies.md §3): the piece on top, the six seats below as a
 * ledger of what each hero holds in the stats it grants. A tap seats it; on a full seat a second tap
 * replaces what it held, lost for nothing. Leave it is the one decline.
 */
export function ItemWhoScreen({ run, itemId, upcoming = [], onRunChange, onDone, onlyRosterIds, afterTake, title: arrivalTitle, noLeave = false }: Props) {
  const item = equipment[itemId];
  const [outcome, setOutcome] = useState<{ rosterId: string } | { left: string } | null>(null);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [armed, setArmed] = useState<string | null>(null);

  useEffect(() => {
    playSfx('discovery');
  }, []);

  const done = outcome !== null;
  const receipts = useItemReceipts(run, !done && !!item);
  const leave = useArmedTap(() => {
    if (!item || done) return;
    playSfx('ui.confirm');
    onRunChange(leaveItem(run, itemId, equipment));
    setOutcome({ left: 'Left behind' });
  }, true);

  if (!item) return null;

  const takenBy = outcome && 'rosterId' in outcome ? outcome.rosterId : null;

  function handleSeat(entry: RosterEntry) {
    const receipt = receipts.get(entry.rosterId);
    if (done || !receipt) return;
    if (receipt.kind === 'replace' && armed !== entry.rosterId) {
      playSfx('ui.select');
      setArmed(entry.rosterId);
      return;
    }
    setArmed(null);
    const taken = seatItem(run, entry.rosterId, itemId, equipment);
    onRunChange(afterTake ? afterTake(taken, entry.rosterId) : taken);
    playSfx('equip');
    setOutcome({ rosterId: entry.rosterId });
  }

  function labelFor(entry: RosterEntry): string {
    if (takenBy === entry.rosterId) return 'Seated';
    if (done) return '';
    return receipts.get(entry.rosterId)?.kind === 'replace' ? 'Replace' : 'Seat';
  }

  // The title is the whole header: no readout, so its height never changes under the roster.
  const title = !outcome ? (arrivalTitle ?? 'New Gear') : 'left' in outcome ? outcome.left : 'Seated';

  return (
    <div className="node-screen item-who-screen" style={{ '--node-rgb': RARITY_RGB_VARS[item.rarity] } as CSSProperties}>
      <NodeSky />
      <RosterPeek run={run} />

      <NodeHeader compact title={title} />

      <div className="hall-counter-room is-who">
        <div className="counter-focus item-ledger-piece">
          <EquipChoiceCard key={item.id} item={item} revealDelayMs={0} labelled showcase onInspect={() => setInspecting(item.id)} />
          {/* A Loot Pile's haul: the pieces still to come, dim beside this one. */}
          {upcoming.length > 0 && (
            <span className="item-ledger-next">
              {upcoming.map((id, i) => (
                <ItemBox key={`${id}:${i}`} item={equipment[id] ?? null} onTap={() => setInspecting(id)} onLongPress={() => setInspecting(id)} />
              ))}
            </span>
          )}
        </div>

        <ItemLedger
          run={run}
          item={item}
          rows={run.roster.map((entry) => {
            const hero = rosterHeroes[entry.heroId];
            const receipt = receipts.get(entry.rosterId);
            const open = !done && !!receipt && (!onlyRosterIds || onlyRosterIds.includes(entry.rosterId));
            const lost = armed === entry.rosterId && receipt?.kind === 'replace' ? equipment[receipt.replacedId] : undefined;
            return { hero, entry, receipt, open, isTaker: takenBy === entry.rosterId, label: labelFor(entry), armed: lost ? `Lose ${lost.name}?` : undefined };
          })}
          onGive={(entry) => handleSeat(entry)}
          onPreview={(row) => setPreview({ hero: row.hero, entry: row.entry })}
        />
      </div>

      {done ? (
        <button className="resolve-button" onClick={onDone}>
          Continue
        </button>
      ) : noLeave ? null : (
        <LeavePress armed={leave.armed} buttonRef={leave.ref} onClick={leave.onClick} className="item-who-sell" />
      )}

      {inspecting && equipment[inspecting] && <EquipInspectOverlay item={equipment[inspecting]} onClose={() => setInspecting(null)} />}
      {preview && <Preview run={run} preview={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
