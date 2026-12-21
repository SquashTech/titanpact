import { useState, type CSSProperties } from 'react';
import { moves } from '../../data/moves';
import { passives } from '../../data/passives';
import { equipment } from '../../data/equipment';
import { rosterHeroes, campaignProgression } from '../../data/content';
import { forms } from '../../data/forms';
import { STAT_ORDER, type StatKey } from '../../engine/content';
import { entryGradesFor, levelOf, xpProgress } from '../../run/growth';
import { entryPassiveCounts, entryStatModifiers } from '../../run/entryStats';
import { formIdFor, rosterEntryTypes, MOVE_CAP } from '../../run/progression';
import { innatePassiveIdsFor } from '../../run/innate';
import { candyCap, feedCandy, swapMove, type CampaignState } from '../../run/campaign';
import { playSfx } from '../../audio/sfx';
import { campaignIcon } from './campaignIcons';
import { HeroSheetBanner } from '../shared/HeroSheetBanner';
import { StatColumns } from '../shared/StatColumns';
import { TypeMatchups } from '../shared/TypeMatchups';
import { PassiveReadout } from '../shared/passiveIcons';
import { MoveButtonReplica } from '../shared/MoveTile';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { getTypeColor } from '../combat/typeColors';
import { EssencePour } from './EssencePour';
import { ItemSlot } from './ItemSlot';
import { HeroLooks } from './HeroLooks';
import { FormsPanel } from './Forms';
import { TabStrip, type TabSpec } from '../shared/TabStrip';
import { useTabSwipe } from '../shared/useTabSwipe';

type SheetTab = 'moves' | 'essence' | 'forms' | 'traits' | 'looks';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };

/** Exp. Candy beside the XP bar while any is held: a tap is a level, up to the highest hero's. */
function CandyButton({ state, rosterId, level, onChange }: { state: CampaignState; rosterId: string; level: number; onChange: (next: CampaignState) => void }) {
  const [fed, setFed] = useState<{ n: number; learned: string[] } | null>(null);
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
          setFed({ n: (fed?.n ?? 0) + 1, learned: out.growth.learned });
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
          Lv {level}!{fed.learned.length > 0 && ` Learned ${fed.learned.map((id) => moves[id].name).join(', ')}`}
        </span>
      )}
    </span>
  );
}

/** A hero's sheet at camp: who it is, how it grows, and its moves, a known one swapped in the deck's way. */
export function CampaignHeroSheet({ state, rosterId, onChange, onClose }: { state: CampaignState; rosterId: string; onChange: (next: CampaignState) => void; onClose: () => void }) {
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
  const [using, setUsing] = useState<string | null>(null);
  const roomy = entry.unlockedMoveIds.length < MOVE_CAP;
  const [tab, setTab] = useState<SheetTab>('moves');
  const tabs: TabSpec<SheetTab>[] = [
    { id: 'moves', label: 'Moves', glyph: 'moves' },
    { id: 'essence', label: 'Essence', glyph: 'essence' },
    ...(forms[hero.id] ? [{ id: 'forms', label: 'Forms', glyph: 'mastery' } as const] : []),
    { id: 'traits', label: 'Traits', glyph: 'passives' },
    { id: 'looks', label: 'Palettes', glyph: 'looks' },
  ];
  const { pageRef, select, pageClass, swipeHandlers } = useTabSwipe(
    tabs.map((t) => t.id),
    tab,
    (next) => {
      setUsing(null);
      setTab(next);
    }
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
          {tab === 'moves' && (
            <>
              <div className={`cmp-sheet-kit${using ? ' is-choosing' : ''}`}>
                {entry.unlockedMoveIds.map((id) => (
                  <MoveButtonReplica
                    key={id}
                    move={moves[id]}
                    caster={caster}
                    onClick={() => {
                      if (!using) return setDetail(id);
                      onChange(swapMove(state, rosterId, id, using));
                      setUsing(null);
                    }}
                  />
                ))}
              </div>

              {using ? (
                <div className="cmp-sheet-using">
                  <MoveButtonReplica move={moves[using]} caster={caster} selected onClick={() => setDetail(using)} />
                  <span className="cmp-sheet-using-actions">
                    {roomy && (
                      <button
                        className="cmp-sheet-add"
                        onClick={() => {
                          onChange(swapMove(state, rosterId, null, using));
                          setUsing(null);
                        }}
                      >
                        Add
                      </button>
                    )}
                    <button className="cmp-quiet-button" onClick={() => setDetail(using)}>
                      Info
                    </button>
                    <button className="cmp-quiet-button" onClick={() => setUsing(null)}>
                      Cancel
                    </button>
                  </span>
                </div>
              ) : (
                entry.spareMoveIds.length > 0 && (
                  <>
                    <div className="tab-subhead">Known</div>
                    <div className="cmp-sheet-known">
                      {entry.spareMoveIds.map((id) => (
                        <MoveButtonReplica key={id} move={moves[id]} caster={caster} onClick={() => setUsing(id)} />
                      ))}
                    </div>
                  </>
                )
              )}
            </>
          )}

          {tab === 'looks' && <HeroLooks state={state} entry={entry} onChange={onChange} />}

          {tab === 'forms' && <div className="cmp-sheet-forms"><FormsPanel state={state} entry={entry} onChange={onChange} /></div>}

          {tab === 'essence' && <EssencePour state={state} entry={entry} hero={hero} stats={stats} onChange={onChange} />}

          {tab === 'traits' && (
            <>
              {innate.length > 0 && (
                <>
                  <div className="tab-subhead">Passive</div>
                  <div className="tab-readout-list">
                    {innate.map((id) => (
                      <PassiveReadout key={id} passive={passives[id]} />
                    ))}
                  </div>
                </>
              )}
              <div className="tab-subhead">Matchups</div>
              <div className="cmp-sheet-matchups">
                <TypeMatchups types={types} />
              </div>
            </>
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
