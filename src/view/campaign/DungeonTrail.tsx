import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react';
import { rosterHeroes, allCombatants, campaignProgression } from '../../data/content';
import { moves } from '../../data/moves';
import { enemies } from '../../data/enemies';
import { locations } from '../../data/locations';
import { equipment } from '../../data/equipment';
import { heroRoles } from '../../data/heroRoles';
import type { Dungeon } from '../../data/dungeons';
import { eliteAffix } from '../../run/eliteAffixes';
import { INKED_LOOK } from '../../data/looks';
import { KEEPER } from '../../data/quillLines';
import { levelOf } from '../../run/growth';
import { heldInInk } from '../../run/gyms';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import {
  ELITE_REWARD,
  PAIR_PAINT_REWARD,
  floorEncounter,
  guideEntry,
  essenceFoes,
  foeEssence,
  isGuided,
  partyEntries,
  rankOf,
  type CampaignState,
  type Stop,
} from '../../run/campaign';
import { HeroPortrait } from '../shared/HeroPortrait';
import { BigKey, LaunchKey } from '../shared/BigKey';
import { entryHp } from '../shared/WoundBar';
import { hpTier } from '../shared/StatBars';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { getTypeColorRgb } from '../combat/typeColors';
import { locationBackdrop } from '../shared/locationBackdrops';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { TypeBadge } from '../shared/TypeBadge';
import { campaignIcon, essenceIcon } from './campaignIcons';
import { CampFire } from './CampFire';
import { InkBlot } from './InkBlot';
import { ItemCard } from './ItemSlot';
import { StarterCard } from './StarterCard';
import { playSfx } from '../../audio/sfx';
import { buildScenery, ROAD_PLACES } from '../run/roadScenery';
import { curve, mulberry, shade, useGroundColor } from '../run/MapRoad';
import campArt from '../../../art/map-nodes/landmarks/camp.svg';
import '../run/mapRoad.css';
import '../shared/heroCard.css';
import './trail.css';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const ROMAN = ['', 'I', 'II', 'III', 'IV'];

const STOP_ICON: Partial<Record<Stop['kind'], string>> = {
  fight: campaignIcon('fight'),
  elite: campaignIcon('elite'),
  pair: campaignIcon('pair'),
  box: campaignIcon('essenceBox'),
  rest: campaignIcon('rest'),
};

export function Chip({ icon, n }: { icon: string | undefined; n: number }) {
  return (
    <span className="cmp-loot-chip">
      {icon && <img src={icon} alt="" draggable={false} />}
      {n}
    </span>
  );
}

// The world: a road up through the Location's own places, the camp at its foot and the Guardian on the painting at its top.
const W = 394;
const PAINT_H = 640;
const ROW_GAP = 150;
const TOP_Y = 470;
const CAMP_DROP = 175;
/** Room under the camp so the foot of the road can scroll clear of the docked card. */
const DOCK_ROOM = 420;
/** How far below the Guardian the scenery starts, so its flat props never stand on the painting. */
const PAINT_CLEAR = 150;
/** From a stop's middle down to where a hero's feet stand on its ground. */
const STAND = 34;
const BUBBLE_W = 232;
/** Clear of both edges on a phone narrower than the road. */
const BUBBLE_EDGE = 26;
/** From a stop's middle up to its bubble's foot. */
const bubbleLift = (s: Spot) => (s.kind === 'boss' ? 78 : s.prop ? 60 : !s.foes ? 58 : s.kind === 'elite' ? 84 : 59);
const LANES: Record<number, number[]> = { 1: [0], 2: [-84, 84], 3: [-124, 0, 124] };

type RoadState = 'done' | 'skipped' | 'here' | 'next' | 'ahead';
type SegState = 'walked' | 'skipped' | 'live' | 'ahead';
interface Spot {
  floor: number;
  index: number;
  x: number;
  y: number;
  state: RoadState;
  kind: Stop['kind'];
  /** Its enemies stand on the road in place of its icon. */
  foes: boolean;
  /** A thing rather than a fight, standing on the road itself. */
  prop: boolean;
}

/** The scroll the trail last stood at, so arriving at a new floor walks the view up from the last. */
let lastTrailAt: { key: string; scrollTop: number } | null = null;

/** The walk as a road up through the Location to its Guardian; a tapped stop shows what it holds, and one on the next floor is taken from there. */
export function DungeonTrail({ state, dungeon, onTake }: { state: CampaignState; dungeon: Dungeon; onTake: (stopIndex: number) => void }) {
  const expedition = state.expedition!;
  const location = locations[dungeon.locationId];
  const rank = rankOf(dungeon, expedition.rank);
  const floors = expedition.stops.length;
  const [picked, setPicked] = useState<{ floor: number; index: number }>({ floor: expedition.floor, index: 0 });
  const current = picked.floor < expedition.floor ? { floor: expedition.floor, index: 0 } : picked;
  const painting = locationBackdrop(location.id, 'map');
  const party = partyEntries(state);
  const lead = party[0];
  const reading = current.floor !== expedition.floor;
  const lostAt = (index: number) => expedition.stops[expedition.floor][index]?.heroId;
  const [viewing, setViewing] = useState<number | null>(null);
  /** Who waits at each stop the party could take now. */
  const waiting = useMemo(() => expedition.stops[expedition.floor].map((_, i) => foesAt(state, dungeon, expedition.floor, i).map((e) => e.heroId)), [state]);

  const H = TOP_Y + (floors - 1) * ROW_GAP + CAMP_DROP + DOCK_ROOM;
  const rowY = (f: number) => TOP_Y + (floors - 1 - f) * ROW_GAP;
  const spineX = (f: number) => (expedition.stops[f].length > 1 || f === floors - 1 ? W / 2 : W / 2 + Math.sin(f * 1.25 + 0.4) * 78);
  const camp = { x: W / 2, y: rowY(0) + CAMP_DROP };

  const rows: Spot[][] = useMemo(
    () =>
      expedition.stops.map((stops, f) =>
        stops.map((_, i) => {
          const taken = expedition.taken[f] === i;
          const state_: RoadState =
            f < expedition.floor ? (taken ? (f === expedition.floor - 1 ? 'here' : 'done') : 'skipped') : f === expedition.floor ? 'next' : 'ahead';
          return { floor: f, index: i, x: spineX(f) + LANES[Math.min(3, stops.length)][i], y: rowY(f), state: state_, kind: stops[i].kind, foes: state_ === 'next' && isFight(stops[i]) && stops[i].kind !== 'boss', prop: isProp(stops[i], state_) };
        })
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expedition.stops, expedition.taken.join(','), expedition.floor]
  );

  const segments = useMemo(() => {
    const out: { d: string; state: SegState }[] = [];
    const lower = (s: RoadState): SegState => (s === 'done' ? 'walked' : s === 'here' ? 'live' : s === 'skipped' ? 'skipped' : 'ahead');
    const upper = (s: RoadState): SegState => (s === 'done' || s === 'here' ? 'walked' : s === 'next' ? 'live' : s === 'skipped' ? 'skipped' : 'ahead');
    const join = (from: { x: number; y: number; state: RoadState }[], to: Spot[]) => {
      if (from.length === 1 && to.length === 1) {
        const u = upper(to[0].state);
        out.push({ d: curve(from[0].x, from[0].y, to[0].x, to[0].y), state: u === 'ahead' && lower(from[0].state) === 'live' ? 'live' : u });
        return;
      }
      const j = { x: from.length === 1 ? from[0].x : to.length === 1 ? to[0].x : W / 2, y: (from[0].y + to[0].y) / 2 };
      for (const s of from) out.push({ d: curve(s.x, s.y, j.x, j.y), state: lower(s.state) });
      for (const s of to) out.push({ d: curve(j.x, j.y, s.x, s.y), state: upper(s.state) });
    };
    join([{ ...camp, state: expedition.floor === 0 ? 'here' : 'done' }], rows[0]);
    for (let f = 0; f < rows.length - 1; f++) join(rows[f], rows[f + 1]);
    const order: SegState[] = ['ahead', 'skipped', 'walked', 'live'];
    return out.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const scenery = useMemo(() => {
    const place = ROAD_PLACES[location.id];
    if (!place) return null;
    const keepOff: { x: number; y: number }[] = [...rows.flat(), camp];
    for (let f = -1; f < floors - 1; f++) {
      const a = f < 0 ? camp.x : spineX(f);
      const b = spineX(f + 1);
      const y0 = f < 0 ? camp.y : rowY(f);
      const y1 = rowY(f + 1);
      for (let t = 0; t <= 1; t += 0.1) keepOff.push({ x: a + (b - a) * (3 * t * t - 2 * t * t * t), y: y0 + (y1 - y0) * t });
    }
    const rnd = mulberry(state.seed * 31 + expedition.rank * 7 + dungeon.id.length);
    return buildScenery(place, { W, H: H - DOCK_ROOM, topY: TOP_Y + PAINT_CLEAR, rowGap: ROW_GAP, rowY, rows, camp, roadPoints: keepOff, rnd });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.id, floors, rows]);

  const ground = useGroundColor(painting);
  const groundStyle = {
    '--tint': location.tintRgb,
    '--road-ground': shade(ground, 0),
    '--road-ground-dark': shade(ground, -0.3),
    '--road-ground-mid': shade(ground, -0.18),
    '--road-ground-light': shade(ground, 0.18),
  } as CSSProperties;

  const here = expedition.floor === 0 ? camp : rows[expedition.floor - 1].find((s) => s.state === 'here') ?? camp;
  const scroller = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const at = rows[current.floor][current.index];

  /** Where the road stands to show the picked stop's bubble whole and, when it is the next one, the party under it. */
  const seat = (el: HTMLDivElement) => {
    const roof = (top.current?.offsetTop ?? 0) + (top.current?.offsetHeight ?? 0) + 10;
    const floorLine = el.clientHeight - (dock.current?.offsetHeight ?? 0) - 18;
    const bubbleTop = at.y - bubbleLift(at) - (bubble.current?.offsetHeight ?? 0);
    const lowest = (reading ? at.y : here.y) + STAND + 6;
    const settled = reading ? Math.max(el.scrollTop, lowest - floorLine) : lowest - floorLine;
    return Math.max(0, Math.min(H - el.clientHeight, settled, bubbleTop - roof));
  };
  const placeKey = `${dungeon.id}:${expedition.rank}:${expedition.floor}`;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const target = seat(el);
    const from = lastTrailAt && lastTrailAt.key !== placeKey && lastTrailAt.key.startsWith(`${dungeon.id}:${expedition.rank}:`) ? lastTrailAt.scrollTop : null;
    lastTrailAt = { key: placeKey, scrollTop: target };
    if (from === null || Math.abs(from - target) < 4 || prefersReducedMotion()) {
      el.scrollTop = target;
      return;
    }
    el.scrollTop = from;
    playSfx('map.path');
    const t = window.setTimeout(() => el.scrollTo({ top: target, behavior: 'smooth' }), 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey]);

  const pick = (floor: number, index: number) => {
    playSfx('ui.tab');
    setPicked({ floor, index });
  };
  const settle = useRef(() => {});
  settle.current = () => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: seat(el), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };
  const arrived = useRef(false);
  useLayoutEffect(() => {
    if (arrived.current) settle.current();
    arrived.current = true;
  }, [current.floor, current.index]);
  // Quill's line sits down in the dock after the screen is drawn, and takes room from the road.
  useLayoutEffect(() => {
    if (!dock.current) return;
    let height = dock.current.offsetHeight;
    const watch = new ResizeObserver(() => {
      const now = dock.current?.offsetHeight ?? height;
      if (now !== height) settle.current();
      height = now;
    });
    watch.observe(dock.current);
    return () => watch.disconnect();
  }, []);

  return (
    <div className="cmp-screen cmp-dungeon cmp-trail-screen" style={groundStyle}>
      <div className="road-scroll cmp-road" ref={scroller}>
        <div className="road-world" style={{ height: H }}>
          {painting && <img className="road-painting" src={painting} alt="" draggable={false} style={{ height: PAINT_H, top: TOP_Y - PAINT_H + 130 }} />}
          <svg className="road-ground" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {scenery && <g dangerouslySetInnerHTML={{ __html: scenery.under }} />}
          </svg>
          <svg className="road-paths" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {(['rim', 'face', 'dash'] as const).map((layer) => segments.map((s, i) => <path key={`${layer}${i}`} d={s.d} className={`road-seg road-seg-${layer} is-${s.state}`} />))}
            {scenery && <g dangerouslySetInnerHTML={{ __html: scenery.props }} />}
          </svg>
          <div className="road-at road-camp" style={{ left: camp.x, top: camp.y }}>
            <img src={campArt} alt="" draggable={false} />
          </div>
          {rows.flat().map((s) => {
            const stop = expedition.stops[s.floor][s.index];
            const on = current.floor === s.floor && current.index === s.index;
            return (
              <div key={`${s.floor}:${s.index}`} className={`road-at cmp-road-at is-${s.state}`} style={{ left: s.x, top: s.y }}>
                <button
                  className={`cmp-stop is-${stop.kind} is-${s.state}${on ? ' is-on' : ''}${s.foes ? ' has-foes' : ''}${s.prop ? ' has-prop' : ''}`}
                  disabled={s.state === 'done' || s.state === 'here' || s.state === 'skipped'}
                  onClick={() => pick(s.floor, s.index)}
                >
                  {stop.kind === 'elite' && s.state !== 'here' && <EliteBanners />}
                  <span className="cmp-stop-mound" aria-hidden="true" />
                  {s.foes ? (
                    <span className="cmp-road-foes">
                      {waiting[s.index].map((id, i) => (
                        <span key={i} className="cmp-road-foe">
                          <HeroPortrait heroId={id} className="cmp-road-foe-art" look={id === stop.heroId ? INKED_LOOK.id : undefined} />
                        </span>
                      ))}
                    </span>
                  ) : s.prop ? (
                    s.state !== 'here' && (s.state !== 'done' || stop.kind === 'rest') && <RoadProp stop={stop} />
                  ) : s.state !== 'here' && (
                    <span className="cmp-stop-face">
                      <StopFace stop={stop} guardianId={location.guardianFinalEnemyId} hidden={s.state === 'ahead'} />
                    </span>
                  )}
                </button>
              </div>
            );
          })}
          {lead && (
            <div className="cmp-trail-lead" style={{ left: here.x, top: here.y + STAND }} aria-hidden="true">
              <span className="cmp-trail-lead-body">
                <HeroPortrait heroId={lead.heroId} pathId={formIdFor(lead)} className="cmp-trail-lead-art" />
              </span>
              {expedition.freed && <HeroPortrait heroId={expedition.freed.heroId} className="cmp-road-freed" />}
            </div>
          )}
          <StopBubble key={`${current.floor}:${current.index}`} bubbleRef={bubble} spot={at} state={state} dungeon={dungeon} onView={() => setViewing(current.index)} />
        </div>
      </div>
      <div className="cmp-trail-top" ref={top}>
        <div className="cmp-trail-name">
          <span className="cmp-pill">
            {location.name} · Rank {ROMAN[rank.rank]}
          </span>
          {expedition.unsecuredPaint > 0 && (
            <span className="cmp-pill">
              <img src={campaignIcon('paint')} alt="" draggable={false} />
              {expedition.unsecuredPaint}
            </span>
          )}
        </div>
        <Route state={state} guardianId={location.guardianFinalEnemyId} />
      </div>
      <div className="cmp-road-dock" ref={dock}>
        <div className="cmp-coach-dock" />
        <div className="cmp-trail-party">
          {party.map((entry) => {
            const { hp, maxHp } = entryHp(rosterHeroes[entry.heroId], entry, []);
            return <PartyCard key={entry.rosterId} entry={entry} hp={entry.down ? 0 : hp / maxHp} />;
          })}
          {isGuided(state) && <PartyCard entry={guideEntry(state, content, 0)} hp={1} />}
        </div>
        {reading ? (
          <span className="big-key-holder cmp-trail-key">
            <BigKey className="cmp-trail-back" onClick={() => pick(expedition.floor, 0)}>
              Back to the party
            </BigKey>
          </span>
        ) : (
          <LaunchKey className="cmp-trail-key cmp-coach-go" root=".cmp-trail-screen" shake=".road-scroll" holdMs={SEND_OFF_MS} onLaunch={hopLead} onClick={() => onTake(current.index)}>
            {goWord(expedition.stops[current.floor][current.index], dungeon)}
          </LaunchKey>
        )}
      </div>
      {viewing !== null && lostAt(viewing) && (
        <StarterCard heroId={lostAt(viewing)!} go={`Rescue ${rosterHeroes[lostAt(viewing)!].name}`} onBack={() => setViewing(null)} onChoose={() => onTake(viewing)} />
      )}
    </div>
  );
}

/** Long enough for the cap to spring back and the lead to leave the ground. */
const SEND_OFF_MS = 320;

function hopLead(screen: HTMLElement) {
  screen.querySelector('.cmp-trail-lead')?.animate([{ translate: '0 0' }, { translate: '0 -24px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 280, easing: 'ease-out' });
}

function goWord(stop: Stop, dungeon: Dungeon): string {
  if (stop.kind === 'rest') return 'Rest';
  if (stop.kind === 'box') return 'Open it!';
  if (stop.kind === 'item') return 'Take it!';
  if (stop.kind === 'boss') return dungeon.finale ? 'Turn the last page' : 'Face the Guardian';
  return 'Fight!';
}

export function PartyCard({ entry, hp }: { entry: RosterEntry; hp: number }) {
  return (
    <span className={`cmp-trail-card${entry.down ? ' is-down' : ''}`} style={{ '--type-rgb': getTypeColorRgb(rosterEntryTypes(allCombatants[entry.heroId], entry)[0]) } as CSSProperties}>
      <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-trail-card-art" />
      <span className={`cmp-trail-card-hp ${hpTier(hp)}`}>
        <span style={{ width: `${hp * 100}%` }} />
      </span>
      {entry.down && <span className="hero-card-downmark" />}
    </span>
  );
}

/** The whole walk on one line: the camp, every stop, the lead's face where the party stands, the Guardian at the end. */
function Route({ state, guardianId }: { state: CampaignState; guardianId: string | null }) {
  const { stops, floor, taken } = state.expedition!;
  const lead = partyEntries(state)[0];
  const face = lead && <HeroPortrait heroId={lead.heroId} pathId={formIdFor(lead)} className="cmp-route-face" />;
  return (
    <div className="cmp-route" aria-hidden="true">
      <span className={`cmp-route-dot ${floor === 0 ? 'is-here' : 'is-done'}`}>{floor === 0 ? face : <img src={campArt} alt="" draggable={false} />}</span>
      {stops.map((row, f) => {
        const where = f === floor - 1 ? 'here' : f < floor ? 'done' : f === floor ? 'next' : 'ahead';
        const shown = f < floor ? [row[taken[f]] ?? row[0]] : row;
        return (
          <Fragment key={f}>
            <i className={f < floor ? 'is-walked' : ''} />
            <span className={`cmp-route-dot is-${where}${shown.length > 1 ? ' is-fork' : ''}${row[0].kind === 'boss' ? ' is-boss' : ''}`}>
              {where === 'here' ? face : shown.map((stop, i) => <StopFace key={i} stop={stop} guardianId={guardianId} hidden={where === 'ahead'} />)}
            </span>
          </Fragment>
        );
      })}
    </div>
  );
}

const isFight = (stop: Stop) => stop.kind === 'fight' || stop.kind === 'elite' || stop.kind === 'rescue' || stop.kind === 'boss' || stop.kind === 'pair';

/** The campfire, a box, an item, and a hero still too deep in the ink to make out. */
const isProp = (stop: Stop, state: RoadState) => stop.kind === 'rest' || stop.kind === 'box' || stop.kind === 'item' || (stop.kind === 'rescue' && state === 'ahead');

function RoadProp({ stop }: { stop: Stop }) {
  if (stop.kind === 'rest')
    return (
      <span className="cmp-road-prop is-fire">
        <CampFire className="cmp-road-fire" viewBox="66 236 36 24" />
      </span>
    );
  const item = stop.itemId ? equipment[stop.itemId] : undefined;
  return (
    <span className="cmp-road-prop">
      {stop.kind === 'rescue' ? <InkBlot className="cmp-road-prop-art" /> : item ? <EquipmentIcon item={item} className="cmp-road-prop-art" /> : <img className="cmp-road-prop-art" src={campaignIcon('essenceBox')} alt="" draggable={false} />}
    </span>
  );
}

/** A rescue further up the road stays unread, and so do paired Guardians not drawn yet. */
function foesAt(state: CampaignState, dungeon: Dungeon, floor: number, index: number): readonly RosterEntry[] {
  const expedition = state.expedition!;
  const stop = expedition.stops[floor][index];
  if (!isFight(stop) || (stop.kind === 'rescue' && floor > expedition.floor) || (stop.kind === 'pair' && !stop.guardianIds)) return [];
  return floorEncounter({ ...state, expedition: { ...expedition, floor } }, content, dungeon, locations[dungeon.locationId], enemies, index).ai.run.roster;
}

/** An Elite's ground is planted with its war banners. */
export function EliteBanners() {
  return (
    <svg className="cmp-elite-banners" width="172" height="78" viewBox="0 0 172 78" aria-hidden="true">
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(172 0) scale(-1 1)' : undefined} stroke="#233041" strokeWidth="3" strokeLinejoin="round">
          <rect x="22" y="8" width="6" height="66" rx="2" fill="#a8743f" />
          <path d="M22 14H3V52l9.500-7L22 52Z" fill="#e8463e" />
          <path d="M12.500 22l5 7-5 7-5-7Z" fill="#ffc23c" strokeWidth="2" />
          <circle cx="25" cy="7" r="5" fill="#ffc23c" />
        </g>
      ))}
    </svg>
  );
}

/** `hidden`: still up the road, so the hero in the ink can't be made out. */
function StopFace({ stop, guardianId, hidden }: { stop: Stop; guardianId: string | null; hidden: boolean }) {
  if (stop.kind === 'boss' && guardianId) return <HeroPortrait heroId={guardianId} className="cmp-stop-guardian" />;
  if (stop.kind === 'pair' && stop.guardianIds)
    return (
      <span className="cmp-stop-pair">
        {stop.guardianIds.map((id) => (
          <HeroPortrait key={id} heroId={id} className="cmp-stop-art" />
        ))}
      </span>
    );
  if (stop.kind === 'rescue' && stop.heroId) return hidden ? <InkBlot className="cmp-stop-art" /> : <HeroPortrait heroId={stop.heroId} className="cmp-stop-art" look={INKED_LOOK.id} />;
  if (stop.keeper) return <HeroPortrait heroId={KEEPER.id} className="cmp-stop-art" />;
  const item = stop.itemId ? equipment[stop.itemId] : undefined;
  if (item) return <EquipmentIcon item={item} />;
  return <img className="cmp-stop-art" src={STOP_ICON[stop.kind] ?? campaignIcon('fight')} alt="" draggable={false} />;
}

/** What a stop holds, read before it is taken: the foes and their pay, the box's piles, the item, the Rest. */
function StopBubble({ state, dungeon, spot, bubbleRef, onView }: { state: CampaignState; dungeon: Dungeon; spot: Spot; bubbleRef: Ref<HTMLDivElement>; onView: () => void }) {
  const { floor, index } = spot;
  const expedition = state.expedition!;
  const stop = expedition.stops[floor][index];
  const location = locations[dungeon.locationId];
  const rank = rankOf(dungeon, expedition.rank);
  const fights = isFight(stop);
  const unseen = stop.kind === 'rescue' && floor > expedition.floor;
  const lost = stop.kind === 'rescue' && stop.heroId && !unseen ? rosterHeroes[stop.heroId] : undefined;
  const side = useMemo(() => foesAt(state, dungeon, floor, index), [state, floor, index]);
  const foes = side.map((e) => e.heroId);
  const inked = stop.kind === 'boss' ? heldInInk(state, dungeon.id) : stop.heroId;
  const reward = stop.kind === 'elite' ? ELITE_REWARD : 1;
  const perFoe = stop.kind === 'boss' || stop.kind === 'pair' ? rank.bossEssencePerFoe : rank.essencePerFoe * reward;
  const essence = foeEssence(dungeon, essenceFoes(side), allCombatants, perFoe);
  const paint = stop.kind === 'boss' ? rank.bossPaint : fights ? rank.paintPerFight * (stop.kind === 'pair' ? PAIR_PAINT_REWARD : reward) : 0;
  const item = stop.itemId ? equipment[stop.itemId] : undefined;
  const affix = stop.affixId ? eliteAffix(stop.affixId) : undefined;
  const guardian = location.guardianFinalEnemyId ? allCombatants[location.guardianFinalEnemyId]?.name : undefined;

  const title =
    stop.kind === 'pair'
      ? stop.guardianIds ? stop.guardianIds.map((id) => allCombatants[id]?.name).join(' and ') : 'Two Guardians'
      : stop.kind === 'boss' && dungeon.finale
        ? 'The Inkmaster'
        : stop.kind === 'rescue' && stop.heroId
      ? unseen ? 'A hero lost in the ink' : `Inked ${rosterHeroes[stop.heroId].name} · Lv ${side[0] ? levelOf(side[0]) : ''}`
      : stop.kind === 'elite'
        ? `Elite · ${affix?.name ?? ''}`
        : stop.kind === 'box'
          ? 'Essence Box'
          : stop.kind === 'item'
            ? 'Something on the path'
            : stop.kind === 'rest'
              ? 'Rest'
              : stop.kind === 'boss'
                ? guardian ?? 'The Guardian'
                : stop.keeper
                  ? `${KEEPER.name}, cornered`
                  : 'Fight';
  const line =
    stop.kind === 'pair'
      ? stop.guardianIds ? 'Inked back onto the page, together.' : 'Which two depends on who you face before.'
      : stop.kind === 'rescue' && stop.heroId
      ? unseen ? 'You will see who once you have rested.' : `${affix ? `${affix.words}. ` : ''}Win here, then beat the Guardian, and ${rosterHeroes[stop.heroId].name} is yours.`
      : stop.kind === 'elite'
        ? affix?.words
        : stop.kind === 'rest'
          ? 'Everyone heals, and anyone knocked out gets back up.'
          : stop.kind === 'box'
            ? 'No fight. Anything could be inside.'
            : stop.keeper
              ? `Win, and ${KEEPER.name} opens a Shop at your camp.`
              : undefined;
  const left = Math.max(BUBBLE_EDGE, Math.min(W - BUBBLE_W - BUBBLE_EDGE, spot.x - BUBBLE_W / 2));

  return (
    <div ref={bubbleRef} className={`cmp-stop-card is-${stop.kind}`} style={{ left, bottom: `calc(100% - ${spot.y - bubbleLift(spot)}px)`, width: BUBBLE_W, '--tip': `${spot.x - left}px` } as CSSProperties}>
      <b className="cmp-stop-card-title">
        {stop.kind === 'elite' && <img src={campaignIcon('elite')} alt="" draggable={false} />}
        {title}
      </b>
      {lost && (
        <button className="cmp-stop-lost" onClick={onView}>
          <TypeBadge type={lost.types[0]} />
          {heroRoles[lost.id]}
          <span className="cmp-stop-lost-see">See card</span>
        </button>
      )}
      {line && <span className="cmp-stop-card-line">{line}</span>}
      {item && <ItemCard item={item} />}
      {unseen && <InkBlot className="cmp-stop-foe" />}
      {/* Whoever already stands at the stop is not drawn twice. */}
      {!spot.foes && (stop.kind !== 'boss' || foes.length > 1) && foes.length > 0 && (
        <div className="cmp-stop-foes">
          {foes.map((id, i) => (
            <HeroPortrait key={`${id}:${i}`} heroId={id} className="cmp-stop-foe" look={id === inked ? INKED_LOOK.id : undefined} />
          ))}
        </div>
      )}
      {(paint > 0 || Object.keys(essence).length > 0) && (
        <div className="cmp-stop-loot">
          {paint > 0 && <Chip icon={campaignIcon('paint')} n={paint} />}
          {Object.entries(essence).map(([type, n]) => (
            <Chip key={type} icon={essenceIcon(type)} n={n} />
          ))}
        </div>
      )}
    </div>
  );
}
