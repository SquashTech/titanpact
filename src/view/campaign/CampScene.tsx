import { useEffect, useRef, useState } from 'react';
import { QUILL_HERO_ID } from '../../data/apprentice';
import { rosterHeroes } from '../../data/content';
import { campVisitors } from '../../data/campVisitors';
import { partyEntries, type CampaignState, type CampGift } from '../../run/campaign';
import { essenceGiftWaiting, takeGift } from '../../run/campaignCamp';
import { canClean, cleanPrice } from '../../run/campaignCleaning';
import { boxPerFoe } from '../../run/campaignShop';
import { INKED_LOOK } from '../../data/looks';
import { lookFilter } from '../shared/looks';
import { formIdFor } from '../../run/progression';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, flyHome, pointIn, squashPunch } from '../shared/juice';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { walkerArt } from '../shared/walkerArt';
import { campaignIcon, essenceIcon } from './campaignIcons';
import { CampGround } from './CampGround';
import { INKED_SPOTS, PARTY_SPOTS } from './campYard';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import { TinkerStall } from './TinkerStall';
import { ARRIVE_MS, useYard, VISITOR } from './useYard';
import './campGift.css';

function CampSprite({ heroId, pathId, inked = false }: { heroId: string; pathId: string | null; inked?: boolean }) {
  const sheet = (pathId && walkerArt[pathId]) || walkerArt[heroId];
  return sheet ? <span className="road-walker" style={{ backgroundImage: `url(${sheet})`, ...(inked ? { filter: lookFilter(INKED_LOOK.id) } : {}) }} /> : <HeroPortrait heroId={heroId} pathId={pathId} className="road-big" look={inked ? INKED_LOOK.id : undefined} />;
}

function Heart() {
  return (
    <svg className="yard-heart" viewBox="0 0 13 12" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#22303a" d="M1 0h11v1h1v8h-1v1H8v1H7v1H6v-1H5v-1H1V9H0V1h1z" />
      <path fill="#fff8e6" d="M1 1h11v8H7v1H6V9H1z" />
      <path fill="#ff4e58" d="M4 2h2v1h1V2h2v1h1v2H9v1H8v1H7v1H6V7H5V6H4V5H3V3h1z" />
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
/** The visit whose homecoming has been walked, so changing tabs doesn't play it again. */
let walkedVisit = -1;

/** The camp: the party home round the fire and strolling, and a visitor with a gift to tap whenever the player likes. */
export function CampScene({ state, onChange, onClean }: { state: CampaignState; onChange: (next: CampaignState) => void; onClean: (heroId: string) => void }) {
  const camp = state.camp;
  const visitor = camp.visitor ? campVisitors[camp.visitor] : null;
  // Quill never stands at the fire twice.
  const party = partyEntries(state).filter((e) => !(visitor?.id === 'quill' && e.heroId === QUILL_HERO_ID));
  const fresh = camp.homecoming || (!!camp.gift && walkedVisit !== camp.visits);
  const [arrived, setArrived] = useState(!camp.homecoming && !fresh);
  const [said, setSaid] = useState<{ line: string; n: number } | null>(null);
  const [opening, setOpening] = useState(false);
  const view = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fresh || !camp.gift) return;
    setArrived(false);
    const t = window.setTimeout(
      () => {
        walkedVisit = camp.visits;
        playSfx('discovery');
        setArrived(true);
      },
      prefersReducedMotion() ? 0 : ARRIVE_MS,
    );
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
    const giver = root?.querySelector('.cmp-gift-bubble') ?? root?.querySelector('.yard-fig.is-visitor');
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

  const members = party.map((entry, i) => ({ id: entry.rosterId, home: PARTY_SPOTS[i] }));
  const { place, greet, call } = useYard(members, visitor ? `${visitor.id}${camp.visits}` : null, fresh, arrived);

  return (
    <div className="cmp-camp-view" ref={view}>
      <CampGround onClick={call}>
        {party.map((entry) => (
          <button
            key={entry.rosterId}
            ref={place(entry.rosterId)}
            className="yard-fig is-party"
            aria-label={rosterHeroes[entry.heroId].name}
            onClick={(e) => {
              e.stopPropagation();
              playSfx('ui.tap');
              greet(entry.rosterId);
            }}
          >
            <span className="yard-body">
              <CampSprite heroId={entry.heroId} pathId={formIdFor(entry)} />
              <Heart />
            </span>
          </button>
        ))}
        {state.inked.slice(0, INKED_SPOTS.length).map(({ heroId }, i) => (
          <button
            key={`inked${heroId}`}
            className="yard-fig is-inked"
            style={{ left: `${INKED_SPOTS[i].x / 2}%`, top: `${INKED_SPOTS[i].y / 4}%`, zIndex: INKED_SPOTS[i].y + 100 }}
            aria-label={`${rosterHeroes[heroId].name}, still inked`}
            onClick={(e) => {
              e.stopPropagation();
              playSfx('ui.tap');
              onClean(heroId);
            }}
          >
            <span className="yard-body">
              <CampSprite heroId={heroId} pathId={null} inked />
            </span>
            {i === 0 && canClean(state) && (
              <span className="yard-over">
                <span className="yard-price">
                  <img src={campaignIcon('paint')} alt="Paint" draggable={false} />
                  {cleanPrice(state)}
                </span>
              </span>
            )}
          </button>
        ))}
        <TinkerStall state={state} onChange={onChange} />
        {visitor && (
          <button
            key={`visitor${camp.visits}`}
            ref={place(VISITOR)}
            className={`yard-fig is-visitor${visitor.id === 'quill' ? '' : ' is-doodle'}`}
            aria-label={visitor.name}
            onClick={(e) => {
              e.stopPropagation();
              if (camp.gift) return arrived ? tapGift() : undefined;
              playSfx('ui.tap');
              greet(VISITOR);
              say(visitor.idle);
            }}
          >
            <span className="yard-body">
              <CampSprite heroId={visitor.id} pathId={null} />
              <Heart />
            </span>
            <span className="yard-over">
              {said && (
                <span key={said.n} className="cmp-camp-bubble">
                  {said.line}
                </span>
              )}
              {camp.gift && arrived && !opening && (
                <span key={`gift${camp.visits}`} className="cmp-gift-bubble">
                  <img src={campaignIcon(camp.gift.kind === 'box' ? 'essenceBox' : camp.gift.kind)} alt={`${visitor.name}'s gift`} draggable={false} />
                  {camp.gift.kind !== 'box' && <b>{camp.gift.count}</b>}
                </span>
              )}
            </span>
          </button>
        )}
      </CampGround>
      {opening && camp.gift?.kind === 'box' && <EssenceBoxOpen essence={camp.gift.essence} perFoe={boxPerFoe(state)} goLabel="Nice!" onDone={take} />}
    </div>
  );
}
