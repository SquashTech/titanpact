import { useState } from 'react';
import { LOOKS, looks, PALETTE_BUFFS } from '../../data/looks';
import type { CampaignState } from '../../run/campaign';
import type { RosterEntry } from '../../run/state';
import { formIdFor } from '../../run/progression';
import { wearLook } from '../../run/campaignShop';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PaletteBuff } from './PaletteBuff';
import './palettes.css';

/** The hero sheet's Palettes: the hero in the one shown, the buffs its collection has brought, and every Palette beneath. One owned is worn on a tap; another is only tried on, since the Shop is where they are bought. */
export function HeroLooks({ state, entry, onChange }: { state: CampaignState; entry: RosterEntry; onChange: (next: CampaignState) => void }) {
  const owned = state.looks[entry.heroId] ?? [];
  const worn = state.wearing[entry.heroId] ?? null;
  const [preview, setPreview] = useState<string | null>(null);
  const shown = preview ?? worn;
  const pick = (id: string | null) => {
    if (id !== null && !owned.includes(id)) return setPreview(id === preview ? null : id);
    playSfx('equip');
    setPreview(null);
    onChange(wearLook(state, entry.heroId, id));
  };

  return (
    <div className="cmp-looks">
      <div className="cmp-looks-stage">
        <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-looks-hero" look={shown} />
      </div>
      <span className="cmp-looks-name">{shown ? looks[shown].name : 'Own colours'}</span>
      {preview && <span className="cmp-looks-where">Look for it at the Shop</span>}
      <div className="cmp-looks-buffs">
        {PALETTE_BUFFS.map((buff, i) => (
          <PaletteBuff key={buff.stat} buff={buff} off={i >= owned.length} />
        ))}
      </div>
      <div className="cmp-looks-row">
        {[null, ...LOOKS.map((l) => l.id)].map((id) => (
          <button key={id ?? 'own'} className={`cmp-look${id === shown ? ' is-on' : ''}${id === null || owned.includes(id) ? '' : ' is-locked'}`} data-look={id ?? 'own'} aria-label={id ? looks[id].name : 'Own colours'} onClick={() => pick(id)}>
            <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-look-face" look={id} />
          </button>
        ))}
      </div>
    </div>
  );
}
