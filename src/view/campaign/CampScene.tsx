import { useEffect, useState, type CSSProperties } from 'react';
import { campVisitors } from '../../data/campVisitors';
import { boxJackpotAt, type CampaignState, type CampGift } from '../../run/campaign';
import { rosterHeroes } from '../../data/content';
import { quillEssence } from '../../data/quillLines';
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

/** Quill's own sprite; a resident is drawn as its Doodle. */
function VisitorArt({ id, className }: { id: string; className: string }) {
  return id === 'quill' ? <img className={className} src={quill} alt="" draggable={false} /> : <HeroPortrait heroId={id} className={className} />;
}

// The fire, in camp.png's own pixels: logs and stones on the path below the tent, flames over them in four frames.
const FIRE_X = 84;
const FIRE_BASE = 256;
const FLAME_FRAMES = [
  ['......r.....', '.....ro.....', '.....ro..r..', '....roor.r..', '....royor...', '...royyor...', '..rroyyoor..', '..royywyor..', '.royywwyor..', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
  ['.....r......', '....or......', '..r.oor.....', '..r.ryo.....', '...royor..r.', '...royyor.r.', '..rooyyorr..', '..roywyyor..', '.royywwyor..', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
  ['.......r....', '......or....', '..r...ro....', '..r..royr...', '...rroyor...', '...royyor...', '..royyyoor..', '..royywyor..', '.rooywwyyor.', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
  ['............', '......r.....', '.....ror....', '.r...ror....', '.r..royor...', '..rroyyor...', '..royyyyor..', '..royywyor..', '.royywwyor..', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
];
const LOGS = ['.s..LL..LL..s.', 'ssLLLLLLLLLLss', 'sdLLLLLLLLLLds', '.sdddLLLLddds.'];
const FIRE_COLOURS: Record<string, string> = { r: '#ff4e58', o: '#ff9a2e', y: '#fbf936', w: '#fffbe0', L: '#9a6a3c', d: '#5e3a22', s: '#8f88a0' };

function pixels(rows: readonly string[], x0: number, y0: number) {
  return rows.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={`${x}:${y}`} x={x0 + x} y={y0 + y} width="1" height="1" fill={FIRE_COLOURS[c]} />)));
}

export function CampFire() {
  return (
    <svg className="cmp-fire" viewBox="0 0 200 400" aria-hidden="true">
      <defs>
        <radialGradient id="cmp-fire-glow">
          <stop offset="0" stopColor="#ffd36b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff9a2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="cmp-fire-glow" cx={FIRE_X} cy={FIRE_BASE - 3} rx="26" ry="13" fill="url(#cmp-fire-glow)" />
      <g shapeRendering="crispEdges">{pixels(LOGS, FIRE_X - 7, FIRE_BASE - 3)}</g>
      {FLAME_FRAMES.map((rows, f) => (
        <g key={f} className="cmp-fire-frame" style={{ animationDelay: `${-f * 0.15}s` }} shapeRendering="crispEdges">
          {pixels(rows, FIRE_X - 6, FIRE_BASE - 13)}
        </g>
      ))}
      {[-2, 2, -1, 1].map((dx, i) => (
        <rect key={`s${i}`} className="cmp-fire-spark" x={FIRE_X + dx} y={FIRE_BASE - 13} width="1" height="1" fill="#ffd36b" style={{ animationDelay: `${i * 0.45}s` }} shapeRendering="crispEdges" />
      ))}
      {[0, 1, 2].map((i) => (
        <rect key={`k${i}`} className="cmp-fire-smoke" x={FIRE_X - 1} y={FIRE_BASE - 16} width="3" height="3" fill="#d8d4cc" style={{ animationDelay: `${i * 1.1}s` }} shapeRendering="crispEdges" />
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

const GIFT_NAMES: Record<CampGift['kind'], string> = { box: 'An Essence Box', candy: 'Exp. Candy', paint: 'Paint Drops' };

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

  // Quill's only box is the starter's own essence.
  const starterEssence = visitor?.id === 'quill' && camp.gift?.kind === 'box' ? Object.keys(camp.gift.essence)[0] : null;
  const line = starterEssence ? quillEssence(rosterHeroes[starter.heroId].name, starterEssence) : visitor ? (camp.hello && visitor.hello ? visitor.hello : visitor.lines[camp.visits % visitor.lines.length]) : '';

  return (
    <div className="cmp-camp-view">
      <div className="cmp-camp-stage">
        <img className="cmp-camp-scene" src={campArt} alt="The camp: a tent on a hilltop and a campfire on the path below it" draggable={false} />
        <CampFire />
        {starter && (
          <button
            className="cmp-camp-figure is-starter"
            style={{ '--at-x': 52, '--at-y': 262 } as CSSProperties}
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
            style={{ '--at-x': 120, '--at-y': 262 } as CSSProperties}
            aria-label={visitor.name}
            onClick={() => {
              if (camp.gift) return setArrived(true);
              playSfx('ui.tap');
              setSaid({ who: 'visitor', n: (said?.n ?? 0) + 1 });
            }}
          >
            <span className="cmp-camp-body">
              <VisitorArt id={visitor.id} className="cmp-camp-sprite" />
            </span>
            {said?.who === 'visitor' && (
              <span key={said.n} className="cmp-camp-bubble">
                {visitor.idle}
              </span>
            )}
          </button>
        )}
      </div>

      {visitor && camp.gift && arrived && !opened && (
        <div className="cmp-gift-overlay">
          <div className="cmp-gift-card">
            <VisitorArt id={visitor.id} className="cmp-gift-visitor" />
            <span className="cmp-gift-name">{visitor.name}</span>
            <p className="cmp-gift-line">{line}</p>
            <GiftFace gift={camp.gift} />
            <span className="cmp-gift-what">{GIFT_NAMES[camp.gift.kind]}</span>
            <PlateButton
              className="cmp-gift-take"
              onClick={() => {
                const gift = camp.gift!;
                playSfx(gift.kind === 'box' ? 'card.flip' : 'loot.twinkle');
                // A box is taken on its Thanks: the visit lasts until then, so no lesson starts over it.
                if (gift.kind === 'box') setOpened(gift.essence);
                else onChange(takeGift(state));
              }}
            >
              {camp.gift.kind === 'box' ? 'Open it!' : 'Thanks!'}
            </PlateButton>
          </div>
        </div>
      )}
      {opened && <EssenceBoxOpen essence={opened} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Thanks!" onDone={() => {
            setOpened(null);
            if (camp.gift) onChange(takeGift(state));
          }} />}
    </div>
  );
}
