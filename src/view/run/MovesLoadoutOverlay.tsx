import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { rosterHeroes } from '../../data/content';
import { moves } from '../../data/moves';
import { MOVE_CAP, carryMove, formIdFor, isLockedMove, markMovesSeen, swapMove } from '../../run/progression';
import { heldEntries, type RunState } from '../../run/state';
import { playSfx } from '../../audio/sfx';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveButtonReplica } from '../shared/MoveTile';
import { healCasterForEntry } from '../shared/healCaster';
import { overlayHost } from '../shared/overlayHost';
import './movesLoadout.css';

interface Props {
  run: RunState;
  rosterId: string;
  onRunChange: (next: RunState) => void;
  onClose: () => void;
  /** Over the hero's name, when the game raised the panel rather than the player. */
  eyebrow?: string;
  closeLabel?: string;
}

type Pick = { side: 'carried' | 'spare'; id: string };

/**
 * One hero's moves (docs/seats-and-copies.md §2.5): the four it carries over everything else it
 * knows. Tap one of each side to swap them; tap a spare while a slot is open to carry it. Free.
 */
export function MovesLoadoutOverlay({ run, rosterId, onRunChange, onClose, eyebrow, closeLabel = 'Close' }: Props) {
  const entry = heldEntries(run).find((r) => r.rosterId === rosterId)!;
  const hero = rosterHeroes[entry.heroId];
  const caster = healCasterForEntry(hero, entry, run.relics);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  // What was new when the panel opened keeps its mark until it closes.
  const [fresh] = useState(() => new Set(entry.newMoveIds));

  useEffect(() => {
    if (entry.newMoveIds.length > 0) onRunChange(markMovesSeen(run, rosterId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openSlots = Math.max(0, MOVE_CAP - entry.unlockedMoveIds.length);

  function tap(side: Pick['side'], id: string) {
    if (side === 'carried' && isLockedMove(id)) return;
    if (side === 'spare' && openSlots > 0) {
      onRunChange(carryMove(run, rosterId, id));
      setPicked(null);
      playSfx('equip');
      return;
    }
    if (!picked || picked.side === side) {
      setPicked(picked?.id === id ? null : { side, id });
      return;
    }
    const carried = side === 'carried' ? id : picked.id;
    const spare = side === 'spare' ? id : picked.id;
    onRunChange(swapMove(run, rosterId, carried, spare));
    setPicked(null);
    playSfx('equip');
  }

  return createPortal(
    <div className="log-overlay moves-loadout-overlay" onClick={eyebrow ? undefined : onClose}>
      <div className="log-panel moves-loadout" onClick={(e) => { e.stopPropagation(); setPicked(null); }}>
        <div className="moves-loadout-head">
          <HeroPortrait heroId={hero.id} pathId={formIdFor(entry)} className="moves-loadout-portrait" />
          <span className="moves-loadout-name">
            {eyebrow && <span className="moves-loadout-eyebrow">{eyebrow}</span>}
            <h3>{hero.name}</h3>
          </span>
        </div>

        <h4 className="moves-loadout-title">Carried</h4>
        <div className="move-list moves-loadout-list" onClick={(e) => e.stopPropagation()}>
          {entry.unlockedMoveIds.map((id) => (
            <MoveButtonReplica
              key={id}
              move={moves[id]}
              caster={caster}
              selected={picked?.side === 'carried' && picked.id === id}
              unusable={isLockedMove(id)}
              onClick={() => tap('carried', id)}
              onLongPress={() => setReading(id)}
            />
          ))}
          {Array.from({ length: openSlots }, (_, i) => (
            <span key={`open-${i}`} className="moves-loadout-open" aria-hidden="true" />
          ))}
        </div>

        {entry.spareMoveIds.length > 0 && <h4 className="moves-loadout-title">Spare</h4>}
        <div className="move-list moves-loadout-list" onClick={(e) => e.stopPropagation()}>
          {entry.spareMoveIds.map((id) => (
            <MoveButtonReplica
              key={id}
              move={moves[id]}
              caster={caster}
              selected={picked?.side === 'spare' && picked.id === id}
              tag={fresh.has(id) ? <span className="moves-loadout-new" aria-label="New" /> : undefined}
              onClick={() => tap('spare', id)}
              onLongPress={() => setReading(id)}
            />
          ))}
        </div>

        <button className="resolve-button moves-loadout-close" onClick={onClose}>
          {closeLabel}
        </button>
      </div>

      {reading && (
        <div className="log-overlay" onClick={(e) => { e.stopPropagation(); setReading(null); }}>
          <div className="log-panel move-popup-panel" onClick={(e) => e.stopPropagation()}>
            <MoveDetailCard move={moves[reading]} caster={caster} />
            <div className="move-popup-hint">Tap anywhere to close</div>
          </div>
        </div>
      )}
    </div>,
    overlayHost()
  );
}
