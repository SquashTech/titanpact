import { useState, type CSSProperties } from 'react';
import { moves } from '../../data/moves';
import { passives } from '../../data/passives';
import { equipment } from '../../data/equipment';
import { rosterHeroes, campaignProgression } from '../../data/content';
import { forms } from '../../data/forms';
import { STAT_ORDER, type StatKey } from '../../engine/content';
import { entryGradesFor, levelOf, xpProgress } from '../../run/growth';
import { entryPassiveCounts, entryStatModifiers } from '../../run/entryStats';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import { innatePassiveIdsFor } from '../../run/innate';
import { candyCap, feedCandy, type CampaignState } from '../../run/campaign';
import { playSfx } from '../../audio/sfx';
import { campaignIcon } from './campaignIcons';
import { HeroSheetBanner } from '../shared/HeroSheetBanner';
import { StatColumns } from '../shared/StatColumns';
import { STAT_COLORS, StatGlyph } from '../shared/StatBars';
import { TypeMatchups } from '../shared/TypeMatchups';
import { PassiveReadout } from '../shared/passiveIcons';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { getTypeColor } from '../combat/typeColors';
import { ItemSlot } from './ItemSlot';
import { HeroLooks } from './HeroLooks';
import { FormsPanel } from './Forms';
import { MoveCard } from './EssenceTab';
import { TabStrip, type TabSpec } from '../shared/TabStrip';
import { useTabSwipe } from '../shared/useTabSwipe';

type SheetTab = 'hero' | 'forms' | 'matchups' | 'looks';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };

/** Exp. Candy beside the XP bar while any is held: a tap is a level, up to the highest hero's. */
function CandyButton({ state, rosterId, level, onChange }: { state: CampaignState; rosterId: string; level: number; onChange: (next: CampaignState) => void }) {
  const [fed, setFed] = useState<{ n: number; gained: Partial<Record<StatKey, number>> } | null>(null);
  const [refused, setRefused] = useState(0);
  if (state.candy <= 0 && !fed) return null;
  const caught = level >= candyCap(state);
  return (
    <span className="cmp-candy">
      <button
        className={`cmp-candy-button${caught ? ' is-caught' : ''}`}
        aria-label={caught ? 'Already as high as your highest hero' : 'Feed an Exp. Candy'}
        disabled={state.candy <= 0}
        onClick={() => {
          if (caught) {
            playSfx('ui.denied');
            return setRefused(refused + 1);
          }
          const out = feedCandy(state, content, rosterId);
          if (!out.growth) return;
          playSfx('levelUp');
          setFed({ n: (fed?.n ?? 0) + 1, gained: out.growth.gained });
          onChange(out.state);
        }}
      >
        <img src={campaignIcon('candy')} alt="" draggable={false} />
        <b>{state.candy}</b>
      </button>
      {caught && refused > 0 && (
        <span key={refused} className="cmp-candy-note">
          Can't go higher than your highest hero
        </span>
      )}
      {fed && (
        <span key={fed.n} className="cmp-candy-pop">
          Lv {level}!
          {STAT_ORDER.filter((stat) => fed.gained[stat]).map((stat) => (
            <span key={stat} className="cmp-candy-gain">
              <span style={{ color: STAT_COLORS[stat] }}>
                <StatGlyph stat={stat} tone="inherit" />
              </span>
              +{fed.gained[stat]}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/** A hero's sheet at camp: who it is, its innate first, how it grows; its moves are changed on the board. */
export function CampaignHeroSheet({ state, rosterId, onChange, onClose, onEditMoves }: { state: CampaignState; rosterId: string; onChange: (next: CampaignState) => void; onClose: () => void; onEditMoves?: () => void }) {
  const entry = state.roster.find((e) => e.rosterId === rosterId)!;
  const hero = rosterHeroes[entry.heroId];
  const types = rosterEntryTypes(hero, entry);
  const counts = entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(hero, entry));
  const grants = entryStatModifiers(entry, equipment, passives, counts);
  const stats = Object.fromEntries(STAT_ORDER.map((stat) => [stat, hero.baseStats[stat] + (grants[stat] ?? 0)])) as Record<StatKey, number>;
  const caster = { wisdom: stats.wisdom, types, stats };
  const form = forms[hero.id]?.find((f) => f.id === entry.formId);
  const innate = innatePassiveIdsFor(hero, entry) ?? [];

  const [detail, setDetail] = useState<string | null>(null);
  const [tab, setTab] = useState<SheetTab>('hero');
  const tabs: TabSpec<SheetTab>[] = [
    { id: 'hero', label: 'Hero', glyph: 'heroes' },
    ...(forms[hero.id] ? [{ id: 'forms', label: 'Forms', glyph: 'mastery' } as const] : []),
    { id: 'matchups', label: 'Matchups', glyph: 'matchups' },
    { id: 'looks', label: 'Palettes', glyph: 'looks' },
  ];
  const { pageRef, select, pageClass, swipeHandlers } = useTabSwipe(
    tabs.map((t) => t.id),
    tab,
    setTab
  );

  return (
    <div className="detail-overlay is-sheet" onClick={onClose}>
      <div
        className="detail-panel is-hero-sheet is-gilt-sheet is-banner-sheet cmp-sheet"
        style={{ '--hero-color': getTypeColor(hero.types[0]) } as CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <HeroSheetBanner
          heroId={hero.id}
          pathId={formIdFor(entry)}
          name={hero.name}
          level={levelOf(entry)}
          types={types}
          badges={form && <span className="evolution-badge">{form.name}</span>}
          stats={<StatColumns baseStats={hero.baseStats} totals={stats} grades={entryGradesFor(hero, entry)} withRegen compact />}
          aside={
            <>
              <CandyButton state={state} rosterId={rosterId} level={levelOf(entry)} onChange={onChange} />
              <ItemSlot state={state} rosterId={rosterId} onChange={onChange} />
            </>
          }
        />
        <span className="cmp-sheet-xp" style={{ '--xp': xpProgress(entry.xp) } as CSSProperties} />
        <div className="cmp-coach-dock" />

        <div key={tab} ref={pageRef} className={`cmp-sheet-body detail-tab-body${pageClass}`} role="tabpanel" {...swipeHandlers}>
          {tab === 'hero' && (
            <>
              {innate.map((id) => (
                <div key={id} className="cmp-sheet-innate">
                  <PassiveReadout passive={passives[id]} />
                </div>
              ))}
              <div className="tab-subhead">Battle moves</div>
              <div className="cmp-board-moves cmp-sheet-kit">
                {entry.unlockedMoveIds.map((id) => (
                  <MoveCard key={id} move={{ moveId: id, tier: 'early', signature: id === hero.signatureMoveId }} owned open short={false} landed={false} essenceType="" onTap={() => setDetail(id)} />
                ))}
              </div>
              {onEditMoves && (
                <button className="cmp-sheet-edit-moves" onClick={onEditMoves}>
                  Change moves
                </button>
              )}
            </>
          )}

          {tab === 'looks' && <HeroLooks state={state} entry={entry} onChange={onChange} />}

          {tab === 'forms' && <div className="cmp-sheet-forms"><FormsPanel state={state} entry={entry} onChange={onChange} /></div>}

          {tab === 'matchups' && (
            <div className="cmp-sheet-matchups">
              <TypeMatchups types={types} />
            </div>
          )}
        </div>

        <TabStrip tabs={tabs} active={tab} onSelect={select} />
      </div>

      <div className="sheet-footer" onClick={(e) => e.stopPropagation()}>
        <button className="resolve-button sheet-close-button" onClick={onClose}>
          Close
        </button>
      </div>

      {detail && moves[detail] && (
        <div
          className="log-overlay"
          onClick={(e) => {
            e.stopPropagation();
            setDetail(null);
          }}
        >
          <div className="log-panel move-popup-panel">
            <MoveDetailCard move={moves[detail]} caster={caster} />
          </div>
        </div>
      )}
    </div>
  );
}
