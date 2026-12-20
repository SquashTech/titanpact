import { useEffect, useState, type CSSProperties } from 'react';
import { campVisitors } from '../../data/campVisitors';
import { boxJackpotAt, type CampaignState, type CampGift } from '../../run/campaign';
import { takeGift } from '../../run/campaignCamp';
import { boxPerFoe } from '../../run/campaignShop';
import { formIdFor } from '../../run/progression';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import { campaignIcon } from './campaignIcons';
import campArt from '../../../art/campaign/camp.png';
import quill from '../../../art/heroes/apprentice/quill.png';
import huntress from '../../../art/npc/patron-huntress.png';
import forgemistress from '../../../art/npc/patron-forgemistress.png';
import archmage from '../../../art/npc/patron-archmage.png';
import hexwright from '../../../art/npc/patron-hexwright.png';

const VISITOR_ART: Record<string, string> = { quill, huntress, forgemistress, archmage, hexwright };

// The fire's flames, in camp.png's own pixels: a column x 57–62, rows y 83–90, four frames.
const FLAME_X = 57;
const FLAME_Y = 83;
const FLAME_FRAMES = [
  ['..r...', '..ro..', '.roor.', '.royr.', 'royyor', 'roywyr', 'rywwyr', 'ryyyyr'],
  ['...r..', '.ro...', '.ror..', 'roror.', 'royyr.', 'roywor', 'rywwyr', 'ryyyyr'],
  ['...r..', '..ror.', '..ror.', '.royr.', '.royor', 'roywyr', 'rywwyr', 'ryyyyr'],
  ['......', '......', '..r...', '.ror.r', 'roryor', 'royyyr', 'rywwyr', 'ryyyyr'],
];
const FLAME_COLOURS: Record<string, string> = { r: '#ff4e58', o: '#ff9a2e', y: '#fbf936', w: '#fffbe0' };

function CampFire() {
  return (
    <svg className="cmp-fire" viewBox="0 0 120 124" aria-hidden="true">
      <defs>
        <radialGradient id="cmp-fire-glow">
          <stop offset="0" stopColor="#ffd36b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff9a2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="cmp-fire-glow" cx="60" cy="89" rx="16" ry="9" fill="url(#cmp-fire-glow)" />
      <rect x="57" y="85" width="6" height="6" fill="#93c04c" shapeRendering="crispEdges" />
      {FLAME_FRAMES.map((rows, f) => (
        <g key={f} className="cmp-fire-frame" style={{ animationDelay: `${-f * 0.15}s` }} shapeRendering="crispEdges">
          {rows.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={`${x}:${y}`} x={FLAME_X + x} y={FLAME_Y + y} width="1" height="1" fill={FLAME_COLOURS[c]} />)))}
        </g>
      ))}
      {[58, 61, 59, 60].map((x, i) => (
        <rect key={`s${i}`} className="cmp-fire-spark" x={x} y="84" width="1" height="1" fill="#ffd36b" style={{ animationDelay: `${i * 0.45}s` }} shapeRendering="crispEdges" />
      ))}
      {[0, 1, 2].map((i) => (
        <rect key={`k${i}`} className="cmp-fire-smoke" x="59" y="81" width="2" height="2" fill="#d8d4cc" style={{ animationDelay: `${i * 1.1}s` }} shapeRendering="crispEdges" />
      ))}
    </svg>
  );
}

function GiftFace({ gift }: { gift: CampGift }) {
  const icon = gift.kind === 'box' ? 'essenceBox' : gift.kind;
  return (
    <span className={`cmp-gift-face is-${gift.kind}`}>
      <img src={campaignIcon(icon)} alt="" draggable={false} />
      {gift.kind !== 'box' && <b>×{gift.count}</b>}
    </span>
  );
}

const GIFT_NAMES: Record<CampGift['kind'], string> = { box: 'An Essence Box', candy: 'Exp. Candy', paint: 'Paint Drops', eraser: 'An eraser' };

/** The camp painting brought to life: the fire burning, the starter beside it, and whoever came to meet the party, gift in hand. */
export function CampScene({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const camp = state.camp;
  const visitor = camp.visitor ? campVisitors[camp.visitor] : null;
  const starter = state.roster[0];
  const [arrived, setArrived] = useState(!camp.gift);
  const [opened, setOpened] = useState<Record<string, number> | null>(null);
  const [said, setSaid] = useState<{ who: 'visitor' | 'starter'; n: number } | null>(null);
  const [hop, setHop] = useState(0);

  useEffect(() => {
    if (!camp.gift) return;
    setArrived(false);
    const t = window.setTimeout(() => {
      playSfx('discovery');
      setArrived(true);
    }, 1100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camp.visits]);

  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(null), 2600);
    return () => clearTimeout(t);
  }, [said]);

  const line = visitor ? (camp.hello && visitor.hello ? visitor.hello : visitor.lines[camp.visits % visitor.lines.length]) : '';

  return (
    <div className="cmp-camp-view">
      <div className="cmp-camp-stage">
        <img className="cmp-camp-scene" src={campArt} alt="The camp: a tent and a campfire in a meadow" draggable={false} />
        <CampFire />
        {starter && (
          <button
            className="cmp-camp-figure is-starter"
            style={{ '--at-x': 47, '--at-y': 94 } as CSSProperties}
            aria-label={starter.heroId}
            onClick={() => {
              playSfx('ui.tap');
              setHop(hop + 1);
            }}
          >
            <span key={hop} className={`cmp-camp-body${hop ? ' is-hopping' : ''}`}>
              <HeroPortrait heroId={starter.heroId} pathId={formIdFor(starter)} className="cmp-camp-sprite" />
            </span>
          </button>
        )}
        {visitor && (
          <button
            key={camp.visits}
            className={`cmp-camp-figure is-visitor${camp.gift ? ' is-arriving' : ''}`}
            style={{ '--at-x': 73, '--at-y': 94 } as CSSProperties}
            aria-label={visitor.name}
            onClick={() => {
              if (camp.gift) return setArrived(true);
              playSfx('ui.tap');
              setSaid({ who: 'visitor', n: (said?.n ?? 0) + 1 });
            }}
          >
            <span className="cmp-camp-body">
              <img className="cmp-camp-sprite" src={VISITOR_ART[visitor.id]} alt="" draggable={false} />
            </span>
            {said?.who === 'visitor' && (
              <span key={said.n} className="cmp-camp-bubble">
                {visitor.idle}
              </span>
            )}
          </button>
        )}
      </div>

      {visitor && camp.gift && arrived && (
        <div className="cmp-gift-overlay">
          <div className="cmp-gift-card">
            <img className="cmp-gift-visitor" src={VISITOR_ART[visitor.id]} alt="" draggable={false} />
            <span className="cmp-gift-name">{visitor.name}</span>
            <p className="cmp-gift-line">{line}</p>
            <GiftFace gift={camp.gift} />
            <span className="cmp-gift-what">{GIFT_NAMES[camp.gift.kind]}</span>
            <PlateButton
              className="cmp-gift-take"
              onClick={() => {
                const gift = camp.gift!;
                playSfx(gift.kind === 'box' ? 'card.flip' : 'loot.twinkle');
                if (gift.kind === 'box') setOpened(gift.essence);
                onChange(takeGift(state));
              }}
            >
              {camp.gift.kind === 'box' ? 'Open it!' : 'Thanks!'}
            </PlateButton>
          </div>
        </div>
      )}
      {opened && <EssenceBoxOpen essence={opened} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Thanks!" onDone={() => setOpened(null)} />}
    </div>
  );
}
