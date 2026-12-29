// Which chapter comes next (docs/campaign.md §16c): the two past the opening on one page, until one is picked.
import { useState, type CSSProperties } from 'react';
import { campaignDungeon, partyEntries, type CampaignState } from '../../run/campaign';
import { rosterEntryTypes } from '../../run/progression';
import { allCombatants, rosterHeroes } from '../../data/content';
import { MatchupArrow } from '../shared/MatchupArrows';
import { matchupVerdict } from '../shared/matchupVerdict';
import { formIdFor } from '../../run/progression';
import { gymAt } from '../../run/gyms';
import { dungeons } from '../../data/dungeons';
import { locations } from '../../data/locations';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { BigKey } from '../shared/BigKey';
import { getTypeColorRgb } from '../combat/typeColors';
import { locationBackdrop } from '../shared/locationBackdrops';
import { readerPortrait } from '../shared/readerArt';
import { essenceIcon } from './campaignIcons';
import { chapterName } from './bookPages';
import './ChapterChoice.css';

export function ChapterChoice({ state, pair, place, onPick }: { state: CampaignState; pair: [string, string]; place: number; onPick: (dungeonId: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="xb-page xb-tier-1 chc-page">
      <h3 className="xb-name">Where to next?</h3>
      {pair.map((id) => {
        const location = locations[dungeons[id].locationId];
        const gym = gymAt(id);
        const elements = location.spawnTypes ?? dungeons[id].drops;
        const guardian = location.guardianFinalEnemyId;
        const at = id === picked ? place : place + 1;
        return (
          <button
            key={id}
            className={`chc-road${picked ? (id === picked ? ' is-picked' : ' is-later') : ''}`}
            aria-pressed={id === picked}
            style={{ '--tint': location.tintRgb, backgroundImage: `url(${locationBackdrop(location.id, 'map') ?? ''})` } as CSSProperties}
            onClick={() => {
              playSfx('ui.tab');
              setPicked(id);
            }}
          >
            {guardian && <HeroPortrait heroId={guardian} className="chc-guardian" />}
            {gym && (
              <span className="chc-reader" style={{ '--el': getTypeColorRgb(gym.element) } as CSSProperties}>
                <img src={readerPortrait(gym.bouts[0].art)} alt="" draggable={false} />
                <span className="chc-reader-name">{gym.reader}</span>
              </span>
            )}
            <span className="chc-name">{location.name}</span>
            <span className="xb-types">
              {elements.map((t) => {
                const icon = essenceIcon(t);
                return icon ? <img key={t} src={icon} alt={t} draggable={false} /> : null;
              })}
            </span>
            {guardian && (
              <span className="chc-party">
                {partyEntries(state).map((entry) => (
                  <span key={entry.rosterId} className="chc-hero">
                    <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="chc-face" />
                    <MatchupArrow verdict={matchupVerdict(rosterEntryTypes(rosterHeroes[entry.heroId], entry), allCombatants[guardian].types)} />
                  </span>
                ))}
              </span>
            )}
            {picked && (
              <span key={at} className="chc-place">
                {chapterName(dungeons[id], at)} · Lv {campaignDungeon(state, state.order[at]).ranks[0].recommendedLevel}
              </span>
            )}
          </button>
        );
      })}
      <BigKey className="chc-go" disabled={!picked} onClick={() => picked && onPick(picked)}>
        {picked ? `To ${locations[dungeons[picked].locationId].name}!` : 'Go!'}
      </BigKey>
    </div>
  );
}
