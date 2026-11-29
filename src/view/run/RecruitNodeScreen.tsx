import { useEffect, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import type { HeroDefinition, TypeId } from '../../engine/content';
import { joinEventRecruit } from '../../run/events';
import { heldEntries, type RosterEntry, type RunState } from '../../run/state';
import { statScaleFor } from '../../run/statScale';
import { NodeMotes } from '../shared/NodeStage';
import { HeroPreviewOverlay } from './HeroPreviewOverlay';
import { EvolutionScreen } from './EvolutionScreen';
import { useMasteryFlow } from './masteryFlow';
import { MoveOfferOverlay } from './MoveOfferOverlay';
import { RecruitOath } from './RecruitOath';
import { RecruitDeal, RecruitPoster } from './RecruitDeal';
import { RosterPeek } from './RosterPeek';
import './recruitNode.css';

/** A type on offer and the heroes a pick of it could roll. */
export interface RecruitOffer {
  type: TypeId;
  heroIds: readonly string[];
}

interface Props {
  run: RunState;
  offers: readonly RecruitOffer[];
  /** Who answers a pick of `type`. Pure, so a reload meets the same hero. */
  entryFor: (type: TypeId) => RosterEntry | null;
  /** Held on the screen, so a reload cannot pick again. */
  pickedType: TypeId | null;
  onPick: (type: TypeId) => void;
  onRunChange: (next: RunState) => void;
  onContinue: () => void;
  /** A lesson: only this type can be picked, and the node cannot be left unanswered. */
  onlyType?: TypeId;
}

/** The Recruit tile's own colour (mapNodes NODE_COLORS). */
const RECRUIT_RGB = '155, 201, 255';

/**
 * The Recruit node (docs/guild-hall-overhaul.md §2): three types dealt face down, who answers hidden.
 * A tap sends word; one hero of that type joins at the player's par — in an open seat, else the reserve.
 */
export function RecruitNodeScreen({ run, offers, entryFor, pickedType, onPick, onRunChange, onContinue, onlyType }: Props) {
  // Read once: after the join, the roster it was rolled against has changed.
  const [arriving, setArriving] = useState<RosterEntry | null>(() => (pickedType ? entryFor(pickedType) : null));
  const [previewEntry, setPreviewEntry] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);

  useEffect(() => {
    playSfx('discovery', { pitch: 0.9 });
    // Reloaded mid-spin: the pick already stands, so the hero joins.
    if (arriving && !heldEntries(run).some((r) => r.heroId === arriving.heroId)) join(arriving);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const joined = arriving ? heldEntries(run).some((r) => r.rosterId === arriving.rosterId && r.heroId === arriving.heroId) : false;

  // A recruit that arrives with the pips for its Evolution chooses its path here, as it joins.
  const flow = useMasteryFlow(run, onRunChange);

  function join(entry: RosterEntry) {
    onRunChange(joinEventRecruit(run, entry));
  }

  const evolvingEntry = flow.evolving ? (heldEntries(run).find((r) => r.rosterId === flow.evolving!.rosterId) ?? null) : null;
  if (flow.evolving && evolvingEntry) {
    return <EvolutionScreen hero={rosterHeroes[evolvingEntry.heroId]} entry={evolvingEntry} node={flow.evolving.node} run={run} onChoose={flow.chooseEvolution} />;
  }
  const overflowEntry = flow.overflow ? (heldEntries(run).find((r) => r.rosterId === flow.overflow!.rosterId) ?? null) : null;

  // Sworn: the reveal, then whatever its pips owe, then on. The reveal plays again in its new form after an Evolution.
  const sworn = joined && arriving ? heldEntries(run).find((r) => r.rosterId === arriving.rosterId) : undefined;
  if (sworn) {
    return (
      <>
        <RecruitOath
          key={sworn.chosenPathIds.length}
          run={run}
          entry={sworn}
          onContinue={() => {
            if (flow.busy || flow.raise(sworn.rosterId)) return;
            onContinue();
          }}
        />
        {flow.overflow && overflowEntry && (
          <MoveOfferOverlay
            run={run}
            entry={overflowEntry}
            moveId={flow.overflow.queue[0]}
            eyebrow={flow.overflow.eyebrow ?? 'The Evolution grants a move, and the kit is full'}
            onResolve={flow.resolveOverflow}
          />
        )}
      </>
    );
  }

  // The wheel has landed on whoever answers the picked type.
  function land(type: TypeId) {
    const entry = entryFor(type);
    if (!entry) return;
    setArriving(entry);
    join(entry);
  }

  const head = <RecruitPoster text="Heroes Wanted" />;

  return (
    <div className="node-screen rite-screen recruit-node-screen" style={{ '--rite-color': `rgb(${RECRUIT_RGB})` } as CSSProperties}>
      <span className="node-sky" aria-hidden="true" />
      <NodeMotes count={10} />
      <RosterPeek run={run} />
      {head}

      {!arriving && (
        <>
          <RecruitDeal offers={offers} onlyType={onlyType} canAnswer={(type) => entryFor(type) !== null} onPick={onPick} onLanded={land} />
          {!onlyType && (
            <button className="moveoffer-button moveoffer-decline recruit-leave" onClick={onContinue}>
              <span className="moveoffer-label">Leave</span>
            </button>
          )}
        </>
      )}

      {previewEntry && (
        <HeroPreviewOverlay
          hero={previewEntry.hero}
          entry={previewEntry.entry}
          equipmentLookup={equipment}
          relicIds={run.relics}
          scale={statScaleFor(run)}
          onClose={() => setPreviewEntry(null)}
        />
      )}
    </div>
  );
}
