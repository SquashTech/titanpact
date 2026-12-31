import { useState, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { allCombatants } from '../../data/content';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { fieldEffects } from '../../data/fieldEffects';
import { buildCombatState } from '../../run/buildCombatState';
import { combatantIdFor } from '../../run/combatantIds';
import type { RosterEntry } from '../../run/state';
import { entryHp } from '../shared/WoundBar';
import { playSfx } from '../../audio/sfx';
import { HeroDetailOverlay } from '../combat/HeroDetailOverlay';
import { overlayHost } from '../shared/overlayHost';
import { PartyCard } from './DungeonTrail';

/** The party along the bottom of a map; a tap opens the hero's card. */
export function TrailParty({ party, guide, ref }: { party: readonly RosterEntry[]; guide?: RosterEntry | null; ref?: Ref<HTMLDivElement> }) {
  const [reading, setReading] = useState<RosterEntry | null>(null);
  const open = (entry: RosterEntry) => {
    playSfx('ui.tap');
    setReading(entry);
  };
  return (
    <div className="cmp-trail-party" ref={ref}>
      {party.map((entry) => {
        const { hp, maxHp } = entryHp(allCombatants[entry.heroId], entry, []);
        return <PartyCard key={entry.rosterId} entry={entry} hp={entry.down ? 0 : hp / maxHp} onTap={() => open(entry)} />;
      })}
      {guide && <PartyCard entry={guide} hp={1} onTap={() => open(guide)} />}
      {reading && createPortal(<HeroRead entry={reading} onClose={() => setReading(null)} />, overlayHost())}
    </div>
  );
}

/** The fight's card, off a hero as it stands on the road. */
function HeroRead({ entry, onClose }: { entry: RosterEntry; onClose: () => void }) {
  const squad = { activeIds: [entry.down ? null : entry.rosterId, null] as [string | null, null], benchIds: [], downIds: entry.down ? [entry.rosterId] : [] };
  const state = buildCombatState(0, allCombatants, equipment, [{ side: 'A', squad, roster: [entry] }], passives);
  return (
    <HeroDetailOverlay
      hero={allCombatants[entry.heroId]}
      combatant={state.combatants[combatantIdFor('A', entry.rosterId)]}
      rosterEntry={entry}
      equipmentLookup={equipment}
      statCtx={{ active: null, defs: fieldEffects, board: { state, passives } }}
      onClose={onClose}
    />
  );
}
