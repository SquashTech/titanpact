// A rank's first clear pays essence the player aims (docs/campaign.md §15): a card an element the party holds.
import { useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { bountyChoices, type CampaignState } from '../../run/campaign';
import { getTypeColor } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { squashPunch } from '../shared/juice';
import { formIdFor } from '../../run/progression';
import { essenceIcon } from './campaignIcons';

export function BountyPick({ state, onTake }: { state: CampaignState; onTake: (type: string) => void }) {
  const choices = bountyChoices(state, rosterHeroes);
  const [picked, setPicked] = useState<string | null>(choices.length === 1 ? choices[0].type : null);
  return (
    <div className="cmp-screen cmp-result">
      <h2 className="cmp-title">First clear!</h2>
      <div className="cmp-bounty">
        {choices.map(({ type, rosterIds }) => (
          <button
            key={type}
            className={`cmp-bounty-card${picked === type ? ' is-picked' : ''}`}
            style={{ '--card-el': getTypeColor(type) } as CSSProperties}
            aria-pressed={picked === type}
            onClick={(e) => {
              playSfx('ui.select');
              squashPunch(e.currentTarget, 0.4);
              setPicked(type);
            }}
          >
            <span className="cmp-bounty-heroes">
              {rosterIds.map((id) => {
                const entry = state.roster.find((e) => e.rosterId === id)!;
                return <HeroPortrait key={id} heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-bounty-hero" />;
              })}
            </span>
            <span className="cmp-bounty-pay">
              <img src={essenceIcon(type)} alt="" draggable={false} />+{state.bounty} {type}
            </span>
          </button>
        ))}
      </div>
      <div className="cmp-actions">
        <PlateButton
          className="cmp-coach-go"
          disabled={!picked}
          onClick={() => {
            if (!picked) return;
            playSfx('loot.twinkle');
            onTake(picked);
          }}
        >
          {picked ? `Take ${picked}` : 'Take it'}
        </PlateButton>
      </div>
    </div>
  );
}
