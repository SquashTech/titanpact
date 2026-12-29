// The lock-in as the chapter's own page (docs/campaign.md §8): its painting, what it pays, and the party going in.
import { useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { APPRENTICE_NAME, apprentices } from '../../data/apprentice';
import { campaignProgression, rosterHeroes } from '../../data/content';
import type { Dungeon } from '../../data/dungeons';
import { equipment } from '../../data/equipment';
import { locations } from '../../data/locations';
import { moves } from '../../data/moves';
import { guideEntry, isGuided, partyEntries, prizeFor, type CampaignState } from '../../run/campaign';
import { mapOf } from '../../run/campaignMap';
import { rescueTally } from '../../run/campaignRescue';
import { levelOf } from '../../run/growth';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import { getTypeColor } from '../combat/typeColors';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { HeroPortrait } from '../shared/HeroPortrait';
import { locationBackdrop } from '../shared/locationBackdrops';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { ROMAN, chapterName, pageTier, sealClass } from './bookPages';
import { essenceIcon } from './campaignIcons';
import { FindsLeft } from './explore/FindsLeft';
import { RescuePips } from './InkBlot';
import { HeldMark, ItemCard } from './ItemSlot';
import { closeOnTap, TapToClose } from './TapToClose';
import './SetOutPage.css';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const TURN_MS = 620;

interface Props {
  state: CampaignState;
  dungeon: Dungeon;
  rank: number;
  onChange: (next: CampaignState) => void;
  onBack: () => void;
  onSetOut: () => void;
}

export function SetOutPage({ state, dungeon, rank, onChange, onBack, onSetOut }: Props) {
  const [turning, setTurning] = useState(false);
  const [showPrize, setShowPrize] = useState(false);
  const location = locations[dungeon.locationId];
  const place = state.order.indexOf(dungeon.id);
  const prizeId = prizeFor(state, dungeon, rank, rosterHeroes);
  const prize = prizeId ? equipment[prizeId] : undefined;
  const guide = isGuided(state) ? guideEntry(state, content, 0) : null;

  const setOut = () => {
    if (turning) return;
    playSfx('ui.page');
    setTurning(true);
    setTimeout(onSetOut, prefersReducedMotion() ? 0 : TURN_MS);
  };

  return (
    <div className={`cmp-screen sop${turning ? ' is-turning' : ''}`}>
      <div className="sop-book">
        <div className={`xb-page sop-page xb-tier-${pageTier(place, dungeon.finale)}`} style={{ '--tint': location.tintRgb } as CSSProperties}>
          <button className="sop-back" aria-label="Back" onClick={onBack}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M13 3 6 10l7 7" />
            </svg>
          </button>
          <span className="xb-chapter">{chapterName(dungeon, place)}</span>
          <h2 className="xb-name">{mapOf(dungeon.id)?.areas[rank - 1].name ?? location.name}</h2>
          <span className={`xb-seal ${sealClass(rank)} sop-seal`} aria-label={`Rank ${ROMAN[rank]}`}>
            <span className="xb-disc">{ROMAN[rank]}</span>
          </span>
          <div className="xb-plate" style={{ backgroundImage: `url(${locationBackdrop(location.id, 'map') ?? ''})` }}>
            {location.guardianFinalEnemyId && <HeroPortrait heroId={location.guardianFinalEnemyId} className="xb-guardian" />}
            <div className="sop-counts">
              <FindsLeft state={state} dungeonId={dungeon.id} area={rank} />
              <RescuePips {...rescueTally(state, rosterHeroes, dungeon.id, rank)} className="sop-rescues" />
            </div>
            <div className="sop-loot">
              {prize && (
                <button className="sop-find is-prize" aria-label={prize.name} onClick={() => setShowPrize(true)}>
                  <EquipmentIcon item={prize} />
                </button>
              )}
              {dungeon.drops.map((type) => {
                const icon = essenceIcon(type);
                return icon ? (
                  <span key={type} className="sop-find">
                    <img src={icon} alt={`${type} essence`} draggable={false} />
                  </span>
                ) : null;
              })}
            </div>
          </div>
          <div className="sop-party">
            {partyEntries(state).map((entry, i) => {
              const hero = rosterHeroes[entry.heroId];
              return (
                <div key={entry.rosterId} className="sop-hero" style={{ '--card-el': getTypeColor(rosterEntryTypes(hero, entry)[0]), '--i': i } as CSSProperties}>
                  <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="sop-face" />
                  <span className="sop-name">{hero.name}</span>
                  <span className="sop-level">Lv {levelOf(entry)}</span>
                  <HeldMark state={state} entry={entry} onChange={onChange} />
                </div>
              );
            })}
            {guide && (
              <div className="sop-hero" style={{ '--card-el': getTypeColor(apprentices[guide.heroId].types[0]), '--i': state.party.length } as CSSProperties}>
                <HeroPortrait heroId={guide.heroId} className="sop-face" />
                <span className="sop-name">{APPRENTICE_NAME}</span>
                <span className="sop-level">Lv {levelOf(guide)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="cmp-actions">
        <PlateButton className="cmp-coach-go" onClick={setOut}>
          Set out
        </PlateButton>
      </div>
      {showPrize && prize && (
        <div className="log-overlay" onClick={closeOnTap(() => setShowPrize(false))}>
          <div className="sop-prize">
            <ItemCard item={prize} />
            <TapToClose />
          </div>
        </div>
      )}
    </div>
  );
}
