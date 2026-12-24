import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { QUILL_HERO_ID } from '../../data/apprentice';
import { rosterHeroes } from '../../data/content';
import { campVisitors } from '../../data/campVisitors';
import { boxJackpotAt, partyEntries, type CampaignState, type CampGift } from '../../run/campaign';
import { essenceGiftWaiting, takeGift } from '../../run/campaignCamp';
import { boxPerFoe } from '../../run/campaignShop';
import { formIdFor } from '../../run/progression';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, flyHome, pointIn, squashPunch } from '../shared/juice';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { campaignIcon, essenceIcon } from './campaignIcons';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import campArt from '../../../art/campaign/camp.png';
import quill from '../../../art/heroes/apprentice/quill.png';
import './campGift.css';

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

export function CampFire({ className = '', viewBox = '0 0 200 400' }: { className?: string; viewBox?: string }) {
  return (
    <svg className={`cmp-fire ${className}`} viewBox={viewBox} aria-hidden="true">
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

/** What a gift puts in the air: a few tokens for each thing it holds, and where each lands. */
function tokens(gift: CampGift): { src: string; to: string }[] {
  if (gift.kind !== 'box') return Array.from({ length: gift.kind === 'candy' ? gift.count : 5 }, () => ({ src: campaignIcon(gift.kind) ?? '', to: `[data-purse="${gift.kind}"]` }));
  return Object.keys(gift.essence).flatMap((type) => Array.from({ length: 4 }, () => ({ src: essenceIcon(type) ?? '', to: `[data-essence="${type}"]` })));
}

const TOKEN_GAP_MS = 60;
const SPOKEN_MS = 4200;
const at = (x: number, y: number) => ({ '--at-x': x, '--at-y': y }) as CSSProperties;
const VISITOR_Y = 266;
const VISITOR_AT = at(118, VISITOR_Y);
/** Where the party stands, in seat order: around the fire, the back pair first so the front row draws over it. */
const PARTY_AT = [
  { x: 50, y: 262 },
  { x: 164, y: 266 },
  { x: 70, y: 314 },
  { x: 118, y: 314 },
  { x: 24, y: 306 },
  { x: 166, y: 308 },
];

/** The camp painting brought to life: the fire burning, the party around it, and a visitor with a gift to tap whenever the player likes. */
export function CampScene({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const camp = state.camp;
  const visitor = camp.visitor ? campVisitors[camp.visitor] : null;
  // Quill never stands at the fire twice.
  const party = partyEntries(state).filter((e) => !(visitor?.id === 'quill' && e.heroId === QUILL_HERO_ID));
  const [arrived, setArrived] = useState(!camp.gift);
  const [said, setSaid] = useState<{ line: string; n: number } | null>(null);
  const [opening, setOpening] = useState(false);
  const [hops, setHops] = useState<Record<string, number>>({});
  const view = useRef<HTMLDivElement>(null);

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
    const t = window.setTimeout(() => setSaid(null), SPOKEN_MS);
    return () => clearTimeout(t);
  }, [said]);

  const say = (line: string) => setSaid((s) => ({ line, n: (s?.n ?? 0) + 1 }));

  const take = () => {
    if (!visitor || !camp.gift) return;
    const root = view.current?.closest<HTMLElement>('.cmp-camp');
    const giver = root?.querySelector('.cmp-gift-bubble') ?? root?.querySelector('.cmp-camp-figure.is-visitor');
    const flying = tokens(camp.gift);
    setOpening(false);
    playSfx('loot.twinkle');
    // On the gift that opens the tree, Quill's lesson does the talking.
    if (!essenceGiftWaiting(state)) say(camp.hello && visitor.hello ? visitor.hello : visitor.lines[camp.visits % visitor.lines.length]);
    onChange(takeGift(state));
    if (!root || !giver || prefersReducedMotion()) return;
    const from = pointIn(giver, root);
    burst(root, from, '#fffdf6', 10);
    flying.forEach(({ src, to }, i) =>
      window.setTimeout(() => {
        // Looked up as it leaves: the first candy's counter only stands once it is banked.
        const counter = root.isConnected ? root.querySelector(to) : null;
        if (counter) void flyHome(root, src, from, pointIn(counter, root)).then(() => counter.isConnected && squashPunch(counter, 0.6));
      }, i * TOKEN_GAP_MS)
    );
  };

  // A box is banked only once its opening has been seen.
  const tapGift = () => (camp.gift?.kind === 'box' ? setOpening(true) : take());

  return (
    <div className="cmp-camp-view" ref={view}>
      <div className="cmp-camp-stage">
        <img className="cmp-camp-scene" src={campArt} alt="The camp: a tent on a hilltop and a campfire on the path below it" draggable={false} />
        <CampFire />
        {party.map((entry, i) => {
          const spot = PARTY_AT[i];
          const hop = hops[entry.rosterId] ?? 0;
          return (
            <button
              key={entry.rosterId}
              className={`cmp-camp-figure is-party${spot.x > 84 ? ' is-turned' : ''}`}
              style={{ ...at(spot.x, spot.y), zIndex: spot.y > VISITOR_Y ? 1 : 0 }}
              aria-label={rosterHeroes[entry.heroId].name}
              onClick={() => {
                playSfx('ui.tap');
                setHops({ ...hops, [entry.rosterId]: hop + 1 });
              }}
            >
              <span key={hop} className={`cmp-camp-body${hop ? ' is-hopping' : ''}`} style={hop ? undefined : { animationDelay: `${-i * 0.43}s` }}>
                <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-camp-sprite" />
              </span>
            </button>
          );
        })}
        {visitor && (
          <button
            key={camp.visits}
            className={`cmp-camp-figure is-visitor${arrived ? '' : ' is-arriving'}`}
            style={VISITOR_AT}
            aria-label={visitor.name}
            onClick={() => {
              if (camp.gift) return arrived ? tapGift() : undefined;
              playSfx('ui.tap');
              say(visitor.idle);
            }}
          >
            <span className="cmp-camp-body">
              <VisitorArt id={visitor.id} className="cmp-camp-sprite" />
            </span>
            {said && (
              <span key={said.n} className="cmp-camp-bubble">
                {said.line}
              </span>
            )}
          </button>
        )}
        {visitor && camp.gift && arrived && !opening && (
          <button key={`gift${camp.visits}`} className="cmp-gift-bubble" style={VISITOR_AT} aria-label={`Take ${visitor.name}'s gift`} onClick={tapGift}>
            <img src={campaignIcon(camp.gift.kind === 'box' ? 'essenceBox' : camp.gift.kind)} alt="" draggable={false} />
            {camp.gift.kind !== 'box' && <b>{camp.gift.count}</b>}
          </button>
        )}
      </div>
      {opening && camp.gift?.kind === 'box' && <EssenceBoxOpen essence={camp.gift.essence} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Nice!" onDone={take} />}
    </div>
  );
}
