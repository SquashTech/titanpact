import { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { rosterHeroes, campaignProgression } from '../../../src/data/content';
import { LOOKS } from '../../../src/data/looks';
import { moves } from '../../../src/data/moves';
import { createCampaign, joinHero, restock, type CampaignState } from '../../../src/run/campaign';
import { withPaletteBuffs } from '../../../src/run/campaignShop';
import { HeroPortrait } from '../../../src/view/shared/HeroPortrait';
import { LookFilters, useWearLooks } from '../../../src/view/shared/looks';
import { ShopTab } from '../../../src/view/campaign/ShopTab';
import { CampaignHeroSheet } from '../../../src/view/campaign/CampaignHeroSheet';
import '../../../src/app/styles.css';
import '../../../src/app/storybook.css';
import '../../../src/view/campaign/campaign.css';

// ?v=shop or ?v=sheet stands one screen up; without it, every Palette on a spread of heroes, the four old ramps beneath.
const q = new URLSearchParams(location.search);
const content = { heroes: rosterHeroes, moves, progression: campaignProgression } as never;
const CAST = (q.get('cast') ?? 'cinderKnight,tidecaller,sprig,rime,ursa,zenith,valor,nightshade,pixie,kappa').split(',').filter((id) => rosterHeroes[id]);
const OLD = [
  { name: 'Gilded', stops: ['#1c1105', '#5a3a10', '#b8862b', '#f0cc6a', '#fff7dc'] },
  { name: 'Frostglass', stops: ['#1a2f4a', '#4f7fa8', '#9cc9e6', '#d9f0fb', '#ffffff'] },
  { name: 'Obsidian', stops: ['#060609', '#1a1d24', '#373e4b', '#77828f', '#d8dee6'] },
  { name: 'Verdigris', stops: ['#0e1d19', '#1f4a40', '#3f8a72', '#8fd1b0', '#e6f6ea'] },
];

function start(): CampaignState {
  let s: CampaignState = createCampaign(content, 'cinderKnight', Number(q.get('seed') ?? 5));
  if (!q.get('few')) for (const id of CAST.slice(3)) s = joinHero(s, content, id, 12, 3);
  return withPaletteBuffs(restock({ ...s, tutorial: false, paint: Number(q.get('paint') ?? 640), cleared: { [s.order[0]]: 1 }, looks: q.get('v') === 'sheet' ? { cinderKnight: ['molten', 'gilded'] } : {}, wearing: q.get('v') === 'sheet' ? { cinderKnight: 'molten' } : {} }));
}

function Phone() {
  const [s, set] = useState(start);
  useWearLooks(s.wearing);
  return (
    <div className="app-shell" style={{ width: 394, height: 780, left: 0, transform: 'scale(1)' }}>
      <div className="cmp-screen cmp-home">
        <div className="cmp-page">{q.get('v') === 'shop' ? <ShopTab state={s} onChange={set} /> : <CampaignHeroSheet state={s} rosterId={s.roster[0].rosterId} onChange={set} onClose={() => {}} />}</div>
      </div>
    </div>
  );
}

const cell = { width: 96, height: 96, imageRendering: 'pixelated' as const };
const name = { font: '800 17px Fredoka, system-ui', color: '#233041', width: 110, flex: 'none' };
function Sheet() {
  return (
    <div style={{ padding: 16, background: '#e9f3e4', width: 'max-content' }}>
      <Row label="Own colours">{CAST.map((id) => <HeroPortrait key={id} heroId={id} className="" look={null} />)}</Row>
      {LOOKS.map((l) => <Row key={l.id} label={l.name}>{CAST.map((id) => <HeroPortrait key={id} heroId={id} className="" look={l.id} />)}</Row>)}
      <h2 style={{ font: '800 22px Fredoka, system-ui', color: '#233041' }}>Before</h2>
      {OLD.map((o, n) => (
        <Row key={o.name} label={o.name}>
          <svg width="0" height="0" style={{ position: 'absolute' }}>
            <filter id={`old-${n}`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0" />
              <feComponentTransfer>
                {(['feFuncR', 'feFuncG', 'feFuncB'] as const).map((F, i) => <F key={F} type="table" tableValues={o.stops.map((s) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16) / 255).join(' ')} />)}
              </feComponentTransfer>
            </filter>
          </svg>
          {CAST.map((id) => <span key={id} style={{ filter: `url(#old-${n})` }}><HeroPortrait heroId={id} className="" look={null} /></span>)}
        </Row>
      ))}
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="pal-row" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={name}>{label}</span><style>{`.pal-row img{width:${cell.width}px;height:${cell.height}px;image-rendering:pixelated;display:block}`}</style>{children}</div>;
}
ReactDOM.createRoot(document.getElementById('root')!).render(<><LookFilters />{q.get('v') ? <Phone /> : <Sheet />}</>);
