import { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { rosterHeroes, campaignProgression } from '../../../src/data/content';
import { moves } from '../../../src/data/moves';
import { createCampaign, restock, type CampaignState } from '../../../src/run/campaign';
import { ShopTab } from '../../../src/view/campaign/ShopTab';
import { SketchbookTab } from '../../../src/view/campaign/SketchbookTab';
import { EssenceTab } from '../../../src/view/campaign/EssenceTab';
import { ShopLook } from './ShopLooks';
import { campaignIcon } from '../../../src/view/campaign/campaignIcons';
import '../../../src/app/styles.css';
import '../../../src/app/storybook.css';
import '../../../src/view/campaign/campaign.css';

const q = new URLSearchParams(location.search);
const base = createCampaign({ heroes: rosterHeroes, moves, progression: campaignProgression } as never, 'cinderKnight', 5);
const start: CampaignState = restock({ ...base, tutorial: false, coins: Number(q.get('coins') ?? 340), bookmarks: 1, candy: 2, essence: { Fire: 40, Nature: 12 }, sketched: ['burrfox', 'lampkin'],
  cleared: q.get('first') ? {} : { [base.order[0]]: 1, [base.order[1]]: 1 }, met: q.get('few') ? { zenith: 6 } : { zenith: 9, ursa: 7, ...base.met } });
function H({ look }: { look: string }) {
  const [s, set] = useState(start);
  const tab = q.get('t') ?? 'shop';
  return (
    <div className="app-shell" style={{ width: 394, height: 780, left: 0, transform: 'scale(1)' }}>
      <div className={`cmp-screen cmp-home`}>
        <div className="cmp-page">
          {tab === 'shop' && look && <ShopLook look={look as 'a'} state={s} />}
          {tab === 'shop' && !look && <ShopTab state={s} onChange={set} onHire={() => {}} closedTo={q.get('first') ? 'Fire' : undefined} />}
          {tab === 'sketchbook' && <SketchbookTab state={s} onChange={set} />}
          {tab === 'essence' && <EssenceTab state={s} onChange={set} />}
        </div>
        <nav className="cmp-tabs">
          {(['tabParty', 'tabEssence', 'tabCamp', 'tabShop', 'tabSketchbook'] as const).map((t) => (
            <button key={t} className={`cmp-tab${t === 'tabShop' ? ' is-on' : ''}`}><img src={campaignIcon(t)} alt="" />{t === 'tabShop' && <span className="cmp-tab-label">Shop</span>}</button>
          ))}
        </nav>
      </div>
    </div>
  );
}
const LOOKS: [string, string][] = [['', 'In the game'], ['a', 'A · Market stall'], ['b', 'B · Night market'], ['c', 'C · Bright cards']];
const one = q.get('v');
ReactDOM.createRoot(document.getElementById('root')!).render(
  one !== null ? <H look={one} /> : (
    <div style={{ display: 'flex', gap: 22, padding: 20 }}>
      {LOOKS.map(([id, name]) => (
        <figure key={id} style={{ margin: 0 }}>
          <figcaption style={{ font: '800 18px system-ui', color: '#233041', marginBottom: 8 }}>{name}</figcaption>
          <div style={{ position: 'relative', width: 394, height: 780, transform: 'translateZ(0)', overflow: 'hidden', borderRadius: 14, outline: '3px solid #233041' }}><H look={id} /></div>
        </figure>
      ))}
    </div>
  )
);
