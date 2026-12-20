import { useState } from 'react';
import { LOOKS, looks } from '../../data/looks';
import type { CampaignState } from '../../run/campaign';
import type { RosterEntry } from '../../run/state';
import { formIdFor } from '../../run/progression';
import { buyPalette, PALETTE_PRICE, wearLook } from '../../run/campaignShop';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { campaignIcon } from './campaignIcons';

/** The hero sheet's Palettes: the hero on a stage in the one shown, and every Palette beneath; an owned one is worn on a tap, another previewed and bought with Paint Drops. */
export function HeroLooks({ state, entry, onChange }: { state: CampaignState; entry: RosterEntry; onChange: (next: CampaignState) => void }) {
  const owned = state.looks[entry.heroId] ?? [];
  const worn = state.wearing[entry.heroId] ?? null;
  const [preview, setPreview] = useState<string | null>(null);
  const shown = preview ?? worn;
  const afford = state.paint >= PALETTE_PRICE;
  const pick = (id: string | null) => {
    if (id === null || owned.includes(id)) {
      playSfx('equip');
      setPreview(null);
      onChange(wearLook(state, entry.heroId, id));
    } else setPreview(id === preview ? null : id);
  };

  return (
    <div className="cmp-looks">
      <div className="cmp-coins cmp-paint-held">
        <img src={campaignIcon('paint')} alt="Paint Drops" draggable={false} />
        {state.paint}
      </div>
      <div className="cmp-looks-stage">
        <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-looks-hero" look={shown} />
      </div>
      <span className="cmp-looks-name">{shown ? looks[shown].name : 'Own colours'}</span>
      <div className="cmp-looks-row">
        {[null, ...LOOKS.map((l) => l.id)].map((id) => {
          const mine = id === null || owned.includes(id);
          return (
            <button key={id ?? 'own'} className={`cmp-look${id === shown ? ' is-on' : ''}${mine ? '' : ' is-locked'}`} data-look={id ?? 'own'} aria-label={id ? looks[id].name : 'Own colours'} onClick={() => pick(id)}>
              <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-look-face" look={id} />
            </button>
          );
        })}
      </div>
      {preview && (
        <PlateButton
          className="cmp-looks-buy"
          compact
          disabled={!afford}
          onClick={() => {
            playSfx('equip');
            onChange(buyPalette(state, entry.heroId, preview));
            setPreview(null);
          }}
        >
          {afford ? (
            <>
              <img src={campaignIcon('paint')} alt="" draggable={false} /> Buy · {PALETTE_PRICE}
            </>
          ) : (
            'Not enough Paint Drops'
          )}
        </PlateButton>
      )}
    </div>
  );
}
