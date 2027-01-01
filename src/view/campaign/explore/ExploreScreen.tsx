// A chapter walked as a map (docs/exploration.md §5): tap a place to walk there, and whatever stands in
// the way is met by stopping in front of it. The rules are run/campaignMap.ts; the land is lands/.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import campArt from '../../../../art/map-nodes/landmarks/camp.svg';
import { playSfx } from '../../../audio/sfx';
import { allCombatants, campaignProgression, rosterHeroes } from '../../../data/content';
import { QUILL_HERO_ID } from '../../../data/apprentice';
import type { Dungeon } from '../../../data/dungeons';
import { enemies } from '../../../data/enemies';
import { heroRoles } from '../../../data/heroRoles';
import { locations } from '../../../data/locations';
import { INKED_LOOK } from '../../../data/looks';
import type { LocationMap, MapGate } from '../../../data/maps/types';
import { equipment } from '../../../data/equipment';
import { moves } from '../../../data/moves';
import { KEEPER } from '../../../data/quillLines';
import { essenceFoes, foeEssence, guideEntry, isGuided, partyEntries, rankOf, rankOpen, rewardFor, type CampaignState, type FloorEncounter, type Stop } from '../../../run/campaign';
import {
  areaBeaten,
  arrive,
  facing,
  gateLevel,
  gateShut,
  hiddenSpots,
  isClear,
  isFirstFight,
  leaveWalk,
  memoryOf,
  nestAwake,
  newlyOpenable,
  openerFor,
  openGate,
  pathsOf,
  planWalk,
  restAt,
  spotEncounter,
  standing,
  stopAt,
  strongest,
  takeFind,
  type Point,
  type TracedPath,
} from '../../../run/campaignMap';
import { guidedFirstFloor } from '../../../run/campaignTutorial';
import { eliteAffix } from '../../../run/eliteAffixes';
import { levelOf } from '../../../run/growth';
import { heldInInk } from '../../../run/gyms';
import { formIdFor } from '../../../run/progression';
import type { RosterEntry } from '../../../run/state';
import { getTypeColor } from '../../combat/typeColors';
import { shade, useGroundColor } from '../../run/MapRoad';
import { BigKey, LaunchKey } from '../../shared/BigKey';
import { EquipmentIcon } from '../../shared/EquipmentBox';
import { HeroPortrait } from '../../shared/HeroPortrait';
import { burst, squashPunch } from '../../shared/juice';
import { locationBackdrop } from '../../shared/locationBackdrops';
import { lookFilter } from '../../shared/looks';
import { PlateButton } from '../../shared/PlateButton';
import { prefersReducedMotion } from '../../shared/reducedMotion';
import { TypeBadge } from '../../shared/TypeBadge';
import { walkerArt } from '../../shared/walkerArt';
import { CampFire } from '../CampFire';
import { campaignIcon, essenceIcon, treasureIcon } from '../campaignIcons';
import { arrowAt, waysOut } from './arrows';
import { Chip, EliteBanners } from '../DungeonTrail';
import { TrailParty } from '../TrailParty';
import { StarterCard } from '../StarterCard';
import { closeOnTap, TapToClose } from '../TapToClose';
import { MARGIN, holesFor, isBare, visited } from './sight';
import { drawArea } from './land';
import { lands } from './lands';
import { depth, useWalkers } from './useWalkers';
import '../trail.css';
import '../Road.css';
import './explore.css';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const TOAST_MS = 2400;
/** A find is stood over a moment before it is lifted. */
const TAKE_MS = 420;
const OPEN_MS = 640;
const TAP_REACH = 96;
const GATE_REACH = 60;
/** A badge this near an arrow moves below its roadblock, or higher over it. */
const BADGE_ROOM = 58;
const BADGE_MOVES = [0, -102, 44, -130];
const DRAG_FROM = 9;
/** A flick's speed is read off its last moments. */
const FLICK_MS = 90;

interface Props {
  state: CampaignState;
  dungeon: Dungeon;
  map: LocationMap;
  /** Quill's word on the walk; nothing opened over the land wears it. */
  coach: ReactNode;
  onChange: (next: CampaignState) => void;
  onFight: (fight: FloorEncounter) => void;
  onRested: (next: CampaignState, party: readonly RosterEntry[]) => void;
  onItem: (next: CampaignState, itemId: string) => void;
  onBox: (next: CampaignState, essence: Record<string, number>) => void;
  onTreasure: (next: CampaignState, treasureId: string) => void;
  onHome: (next: CampaignState) => void;
}

/** The campaign as this screen last saw it: a level gained since may open a way the party has stood at. */
let lastSeen: CampaignState | null = null;

export function ExploreScreen({ state, dungeon, map, coach, onChange, onFight, onRested, onItem, onBox, onTreasure, onHome }: Props) {
  const location = locations[dungeon.locationId];
  const land = lands[dungeon.id]!;
  const walk = state.expedition!.walk!;
  const memory = memoryOf(state, map);
  const party = partyEntries(state);
  const quill = isGuided(state) ? guideEntry(state, content, 0) : null;
  const order = [...[...party].sort((a, b) => Number(!!a.down) - Number(!!b.down)), ...(quill ? [quill] : [])];
  const openArea = map.areas.reduce((far, _, i) => (rankOpen(state, dungeon, i + 1) && far === i ? i + 1 : far), 0);
  const area = map.spots[walk.at].area;
  const been = visited(state, map);
  const ahead = facing(state, dungeon, map);
  const opener = ahead?.gate ? openerFor(state, rosterHeroes, dungeon, map, ahead.path) : null;

  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLCanvasElement>(null);
  const [walking, setWalking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [ring, setRing] = useState<{ id: string; n: number } | null>(null);
  const [notes, setNotes] = useState<{ key: number; body: ReactNode }[]>([]);
  const noteKey = useRef(0);
  const timers = useRef<number[]>([]);
  const later = (then: () => void, ms: number) => timers.current.push(window.setTimeout(then, prefersReducedMotion() ? 0 : ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const note = (body: ReactNode) => {
    const key = ++noteKey.current;
    setNotes((n) => [...n, { key, body }].slice(-3));
    timers.current.push(window.setTimeout(() => setNotes((n) => n.filter((x) => x.key !== key)), TOAST_MS));
  };

  /** Shown the first time an area is walked: the Guardian at its far end. */
  const glimpse = useRef(pathsOf(map).some((p) => map.spots[p.from].area === area && map.spots[p.to].area === area && memory.walked.includes(p.key)) || walk.toward ? null : Object.values(map.spots).find((s) => s.kind === 'boss' && s.area === area)!).current;
  const roof = map.areas[openArea - 1].top - (openArea < map.areas.length ? 90 : 0);
  const holes = useMemo(() => holesFor(state, map), [state.maps, state.expedition?.walk, map]);
  const walkers = useWalkers({
    state,
    holes,
    map,
    order: order.map((e) => e.rosterId),
    front: opener && party.includes(opener) ? opener.rosterId : undefined,
    roof,
    view,
    world,
    paper,
    ahead: ahead ? (ahead.gate ? ahead.path.barAt! : map.spots[ahead.spotId]) : null,
    glimpse,
  });
  const { mapped } = walkers;
  const still = !walking && !busy && !walkers.glimpsing;

  const here = Object.keys(map.spots).filter((id) => map.spots[id].area <= openArea);
  const near = walkers.near.split(',').map(Number);
  /** Seen, or on ground already clear, where an empty spot would fill in later. */
  const plain = useMemo(() => {
    const hidden = hiddenSpots(state, dungeon, map);
    return new Set(Object.keys(map.spots).filter((id) => memory.seen.includes(id) || (!hidden.has(id) && isBare(holes, map.spots[id]))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holes]);
  const drawn = useMemo(() => map.areas.map((_, i) => drawArea(map, land, i + 1)), [map, land]);

  /** Who stands at each spot still held, as their fight will be. */
  const fights = useMemo(() => {
    const out: Record<string, FloorEncounter> = {};
    for (const id of here) {
      if (isClear(state, rosterHeroes, map, id) && !nestAwake(state, map, id)) continue;
      const fight = spotEncounter(state, content, dungeon, location, enemies, map, id);
      if (fight) out[id] = isFirstFight(state, map, id) ? { ...guidedFirstFloor(state, dungeon, fight), spot: fight.spot } : fight;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.expedition?.seed, walk.beaten, state.maps, state.cleared, state.roster.length]);

  const go = (target: { spot: string } | { gate: string }) => {
    const plan = planWalk(state, rosterHeroes, dungeon, map, target);
    // Already in front of it: a map being read closes on the party.
    if (!plan) return walkers.follow();
    setWalking(true);
    walkers.go(plan, () => {
      setWalking(false);
      onChange(arrive(state, dungeon, map, plan));
    });
  };

  // Whatever gave way is walked on past; whatever lies on the ground is picked up.
  useEffect(() => {
    if (!still || !ahead || ahead.gate) return;
    const spot = map.spots[ahead.spotId];
    if (isClear(state, rosterHeroes, map, ahead.spotId)) {
      if (!nestAwake(state, map, ahead.spotId)) go({ spot: ahead.spotId });
      return;
    }
    if (spot.kind !== 'find') return;
    const id = ahead.spotId;
    const timer = setTimeout(() => {
      const got = takeFind(state, rosterHeroes, dungeon, map, id);
      playSfx('discovery');
      pop(id, '#ffd84a');
      if (spot.lookout) note('You can see the whole place from here');
      if (got.treasureId) return onTreasure(got.state, got.treasureId);
      if (got.itemId) return onItem(got.state, got.itemId);
      if (got.essence) return onBox(got.state, got.essence);
      note(
        <>
          <img src={campaignIcon('paint')} alt="" draggable={false} />
          {got.paint} Paint
        </>
      );
      onChange(got.state);
    }, prefersReducedMotion() ? 0 : TAKE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still, state]);

  useEffect(() => {
    const before = lastSeen;
    if (before && before !== state && before.seed === state.seed)
      for (const { path, hero } of newlyOpenable(before, state, rosterHeroes, dungeon, map))
        note(
          <>
            <img src={essenceIcon(path.gate!.needs!)} alt="" draggable={false} />
            {rosterHeroes[hero.heroId].name} can open the way at {path.gate!.name.replace(/^(The|A) /, (w) => w.toLowerCase())}
          </>
        );
    lastSeen = state;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.roster]);

  /** Dots thrown up off the land at a spot or gate. */
  const pop = (id: string, colour: string) => {
    const at = root.current?.querySelector(`[data-at="${id}"]`);
    if (!at || !root.current || prefersReducedMotion()) return;
    const a = at.getBoundingClientRect();
    const b = root.current.getBoundingClientRect();
    const scale = b.width / root.current.offsetWidth || 1;
    burst(root.current, { x: (a.left - b.left) / scale, y: (a.top - b.top) / scale - 28 }, colour, 16);
  };

  const open = (path: TracedPath, hero: RosterEntry) => {
    const gate = path.gate!;
    setBusy(true);
    playSfx('ui.confirm');
    const figure = root.current?.querySelector(`[data-hero="${hero.rosterId}"] .xp-body`) ?? root.current?.querySelector('.xp-body');
    figure?.animate([{ translate: '0 0' }, { translate: '0 -26px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 360, easing: 'ease-out' });
    later(() => {
      playSfx(gate.id === land.trunk ? 'hit.physical' : 'forge.roar');
      pop(gate.id, gate.needs ? getTypeColor(gate.needs) : '#c98a4a');
      setOpening(gate.id);
    }, 260);
    later(() => {
      setOpening(null);
      setBusy(false);
      onChange(openGate(state, map, gate.id));
    }, 260 + OPEN_MS);
  };

  // --- Taps and drags.
  const fingers = useRef(new Map<number, Point>());
  /** What the fingers have hold of: the land under them, and for two, how far apart they began. */
  const grip = useRef<{ land: Point; from: Point; apart: number; zoom: number } | null>(null);
  const moved = useRef(false);
  const flick = useRef<{ x: number; y: number; t: number }[]>([]);
  const local = (e: { clientX: number; clientY: number }) => {
    const r = view.current!.getBoundingClientRect();
    const scale = r.width / view.current!.offsetWidth || 1;
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  const spread = () => {
    const [a, second] = [...fingers.current.values()];
    const b = second ?? a;
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, apart: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  const take = () => {
    const { mid, apart } = spread();
    grip.current = { land: walkers.toLand(mid.x, mid.y), from: mid, apart, zoom: walkers.camera.current.z };
    flick.current = [];
  };
  const down = (e: React.PointerEvent) => {
    if (walkers.glimpsing) return walkers.skipGlimpse();
    if (fingers.current.size === 0) moved.current = false;
    else if (fingers.current.size > 1) return;
    fingers.current.set(e.pointerId, local(e));
    view.current!.setPointerCapture(e.pointerId);
    // Land still sliding is caught, not tapped.
    const { vx, vy, mode } = walkers.camera.current;
    if (mode === 'free' && Math.hypot(vx, vy) > 60) moved.current = true;
    take();
    if (moved.current) walkers.hold(grip.current!.land, grip.current!.from);
  };
  const move = (e: React.PointerEvent) => {
    if (!fingers.current.has(e.pointerId) || !grip.current) return;
    fingers.current.set(e.pointerId, local(e));
    const { mid, apart } = spread();
    const { land, from, apart: began, zoom } = grip.current;
    const two = fingers.current.size > 1;
    if (!moved.current && !two && Math.hypot(mid.x - from.x, mid.y - from.y) < DRAG_FROM) return;
    moved.current = true;
    walkers.hold(land, mid, two && began > 0 ? (zoom * apart) / began : undefined);
    flick.current = [...flick.current, { ...mid, t: e.timeStamp }].filter((f) => e.timeStamp - f.t < FLICK_MS);
  };
  const up = (e: React.PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return;
    if (fingers.current.size > 0) return take();
    grip.current = null;
    if (moved.current) {
      const run = flick.current.filter((f) => e.timeStamp - f.t < FLICK_MS);
      const [a, b] = [run[0], run[run.length - 1]];
      const took = a && b ? (b.t - a.t) / 1000 : 0;
      return walkers.release(took > 0.01 ? { x: (b.x - a.x) / took, y: (b.y - a.y) / took } : { x: 0, y: 0 });
    }
    if (e.type === 'pointercancel') return;
    if (walking) return walkers.hurry();
    if (!still) return;
    const p = local(e);
    tap(walkers.toLand(p.x, p.y));
  };
  // Not React's own: that one can't stop a trackpad's pinch from zooming the page.
  useEffect(() => {
    const el = view.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      walkers.hold(walkers.toLand(p.x, p.y), p, walkers.camera.current.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0014)));
      walkers.release({ x: 0, y: 0 });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tap = (at: { x: number; y: number }) => {
    let best: { spot: string } | { gate: string } | null = null;
    // As wide for a finger however far out the view is.
    const zoom = Math.min(1, walkers.camera.current.z);
    let reach = Math.min(130, (TAP_REACH * 0.8) / zoom);
    for (const id of here) {
      const s = map.spots[id];
      const away = Math.hypot(s.x - at.x, (s.kind === 'turn' ? s.y : s.y - 24) - at.y);
      if (away < reach && (plain.has(id) || s.landmark)) {
        best = { spot: id };
        reach = away;
      }
    }
    for (const p of pathsOf(map)) {
      if (!p.gate || !gateShut(state, dungeon, map, p.gate) || !(been.has(p.from) || been.has(p.to))) continue;
      const away = Math.hypot(p.barAt!.x - at.x, p.barAt!.y - 30 - at.y);
      if (away < Math.min(reach, Math.min(80, (GATE_REACH * 0.8) / zoom))) {
        best = { gate: p.gate.id };
        reach = away;
      }
    }
    if (!best) return;
    playSfx('ui.tap');
    if ('spot' in best) {
      if (!memory.seen.includes(best.spot)) return note('No path there yet');
      const id = best.spot;
      setRing((r) => ({ id, n: (r?.n ?? 0) + 1 }));
    }
    go(best);
  };

  // --- What the party has stopped at, and the one press it asks for.
  const spotId = ahead ? (ahead.gate ? null : ahead.spotId) : walk.at;
  const stop = spotId ? stopAt(state, rosterHeroes, dungeon, map, spotId) : null;
  const fight = ahead && spotId ? fights[spotId] : undefined;
  let bubble: ReactNode = null;
  let key: ReactNode = null;
  if (ahead?.gate) {
    bubble = <GateBubble state={state} dungeon={dungeon} map={map} path={ahead.path} gate={ahead.gate} able={!!opener} />;
    if (opener) key = <BigKey className="cmp-trail-key xp-key" onClick={() => open(ahead.path, opener)}>{ahead.gate.go ?? 'Go on'}</BigKey>;
  } else if (fight && stop && spotId) {
    bubble = <FightBubble state={state} dungeon={dungeon} area={map.spots[spotId].area} stop={stop} fight={fight} nest={map.spots[spotId].kind === 'nest'} onView={() => setViewing(stop.heroId ?? null)} />;
    key = (
      <LaunchKey className="cmp-trail-key" root=".xp-screen" shake=".xp-view" holdMs={320} onLaunch={(el) => el.querySelectorAll('.xp-body').forEach((b) => b.animate([{ translate: '0 0' }, { translate: '0 -22px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 280, easing: 'ease-out' }))} onClick={() => onFight(fight)}>
        {stop.kind === 'boss' ? 'Face the Guardian' : 'Fight!'}
      </LaunchKey>
    );
  } else if (!ahead && spotId && map.spots[spotId].kind === 'rest') {
    const used = walk.rested.includes(spotId);
    bubble = <Bubble title={used ? 'Embers' : 'A campfire'} line={used ? "It won't catch again until you come back from camp." : 'Everyone heals, and anyone knocked out gets back up.'} />;
    if (!used) key = <BigKey className="cmp-trail-key xp-key is-warm" onClick={() => onRested(restAt(state, spotId), quill ? [...party, quill] : party)}>Rest</BigKey>;
  } else if (!ahead && spotId && map.spots[spotId].kind === 'nest') bubble = <Bubble title="A Doodle nest" line="Nobody home. They're all out on the paths." />;

  const ways = still && !mapped ? waysOut(state, dungeon, map, openArea) : [];
  const stands = standing(state, map);
  const arrows = ways.map((way) => ({ ...way, ...arrowAt(stands, way) }));
  const badgeTop = (at: Point, over: number) => {
    const tops = BADGE_MOVES.map((up) => at.y - over - up);
    return tops.find((top) => arrows.every((a) => Math.hypot(a.x - at.x, a.y - top) >= BADGE_ROOM)) ?? tops[0];
  };
  const ground = useGroundColor(locationBackdrop(location.id, 'map'));
  const vars = {
    '--tint': location.tintRgb,
    '--road-ground': shade(ground, 0),
    '--road-ground-dark': shade(ground, -0.3),
    '--road-ground-mid': shade(ground, -0.18),
    '--road-ground-light': shade(ground, 0.18),
  } as CSSProperties;
  const skyTop = map.areas[map.areas.length - 1].top;
  const edges = { left: -MARGIN, top: skyTop - MARGIN, width: map.width + MARGIN * 2, height: map.bottom - skyTop + MARGIN * 2 };
  const cards = useRef<HTMLDivElement>(null);
  const downs = party.filter((e) => e.down).length;
  useLayoutEffect(() => {
    if (cards.current && downs === 0) squashPunch(cards.current, 0.25);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walk.rested.length]);

  return (
    <div ref={root} className={`cmp-screen xp-screen${mapped ? ' is-map' : ''}`} style={vars}>
      <div ref={view} className="xp-view" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div ref={world} className="xp-world">
          <div className="xp-ground" style={edges} />
          {drawn.map((a, i) => near.includes(i + 1) && <Ground key={i} svg={a.svg} top={a.top} layer={i + 1} />)}
          <div className="xp-gates">
            {pathsOf(map).map((p) => p.gate && near.includes(map.spots[p.from].area) && <Gate key={p.gate.id} path={p} gate={p.gate} shut={gateShut(state, dungeon, map, p.gate)} opening={opening === p.gate.id} trunk={p.gate.id === land.trunk} art={land.gates[p.gate.id]} />)}
          </div>
          <canvas ref={paper} className="xp-paper" style={edges} />
          <div className="xp-over">
            {pathsOf(map).map((p) => {
              if (!p.gate?.needs || !gateShut(state, dungeon, map, p.gate) || !(been.has(p.from) || been.has(p.to)) || opening === p.gate.id || p.gate.id === ahead?.gate?.id) return null;
              const level = gateLevel(dungeon, map, p);
              return (
                <span key={p.gate.id} data-gate={p.gate.id} className={`xp-badge${openerFor(state, rosterHeroes, dungeon, map, p) ? ' is-ready' : ''}`} style={{ left: p.barAt!.x, top: badgeTop(p.barAt!, land.gates[p.gate.id].badge ?? 66) }}>
                  <img src={essenceIcon(p.gate.needs)} alt={p.gate.needs} draggable={false} />
                  {level !== null && <b>Lv {level}</b>}
                </span>
              );
            })}
            {ring && <i key={ring.n} className="xp-ring" style={{ left: map.spots[ring.id].x, top: map.spots[ring.id].y }} />}
          </div>
          <div className="xp-things">
            {here.map((id) => {
              const s = map.spots[id];
              const known = plain.has(id);
              if ((!known && !s.landmark) || !near.includes(s.area)) return <span key={id} data-at={id} className="xp-spot" style={{ left: s.x, top: s.y }} />;
              const held = stopAt(state, rosterHeroes, dungeon, map, id);
              const gone = isClear(state, rosterHeroes, map, id);
              return (
                <div key={id} data-at={id} className={`xp-spot is-${s.kind}${known ? '' : ' is-far'}`} style={{ left: s.x, top: s.y, zIndex: depth(s.y) }}>
                  {s.kind === 'camp' && <img className="xp-tent" src={campArt} alt="" draggable={false} />}
                  {s.kind === 'rest' && <span className={`xp-fire${walk.rested.includes(id) ? ' is-out' : ''}`}><CampFire viewBox="66 236 36 24" /></span>}
                  {s.kind === 'nest' && <Nest />}
                  {s.kind === 'find' && !gone && (
                    <span className="xp-treat">{s.treasure ? <img className="is-treasure" src={treasureIcon(s.treasure)} alt="" draggable={false} /> : s.find === 'paint' ? <img src={campaignIcon('paint')} alt="" draggable={false} /> : held?.itemId ? <EquipmentIcon item={equipment[held.itemId]} /> : <img src={campaignIcon('essenceBox')} alt="" draggable={false} />}</span>
                  )}
                  {fights[id] && <Foes fight={fights[id]} stop={held} inked={s.kind === 'boss' ? heldInInk(state, dungeon.id) : held?.heroId} />}
                </div>
              );
            })}
            {order.map((e) => (
              <Figure key={e.rosterId} entry={e} sheet={e === quill ? walkerArt[QUILL_HERO_ID] : undefined} place={walkers.figure(e.rosterId)} />
            ))}
          </div>
          <div className="xp-ways">
            {arrows.map((way) => (
              <button
                key={way.key}
                className="xp-way"
                aria-label={'gate' in way.target ? `To ${pathsOf(map).find((p) => p.gate?.id === (way.target as { gate: string }).gate)!.gate!.name}` : 'Walk this way'}
                style={{ left: way.x, top: way.y, rotate: `${way.angle}rad` }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  playSfx('ui.tap');
                  go(way.target);
                }}
              >
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <path d="M8 18 H22 V8 L42 24 L22 40 V30 H8 Z" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="xp-top">
        <span className="cmp-pill xp-name">{map.areas[walkers.camera.current.mode === 'free' ? Math.min(walkers.over, openArea) - 1 : area - 1].name}</span>
        {state.expedition!.unsecuredPaint > 0 && (
          <span className="cmp-pill xp-paint">
            <img src={campaignIcon('paint')} alt="Paint carried" draggable={false} />
            {state.expedition!.unsecuredPaint}
          </span>
        )}
        <button className="xp-tool xp-home" aria-label="Go home" disabled={!still} onClick={() => { playSfx('ui.tap'); setLeaving(true); }}>
          <img src={campArt} alt="" draggable={false} />
        </button>
        <button className={`xp-tool xp-map${mapped ? ' is-on' : ''}`} aria-label="Map" disabled={!still} onClick={() => { playSfx('ui.page'); if (mapped) walkers.follow(); else walkers.frame(area); }}>
          <MapGlyph />
        </button>
        {walkers.away && !walking && (
          <button className="xp-tool xp-back" aria-label="Back to the party" onClick={() => { playSfx('ui.tap'); walkers.follow(); }}>
            <HeroPortrait heroId={order[0].heroId} pathId={formIdFor(order[0])} className="xp-back-art" />
          </button>
        )}
      </div>
      <div className="xp-notes" aria-live="polite">
        {notes.map((n) => (
          <span key={n.key} className="xp-note">
            {n.body}
          </span>
        ))}
      </div>
      <div className="cmp-road-dock xp-dock">
        <div className="cmp-coach-dock" />
        {still && !mapped && bubble}
        <TrailParty party={party} guide={quill} ref={cards} />
        {still && !mapped && key}
      </div>

      {!leaving && !viewing && coach}
      {leaving && (
        <div className="log-overlay" onClick={closeOnTap(() => setLeaving(false))}>
          <div className="xp-sheet">
            <h3>Back to camp?</h3>
            <p>{areaBeaten(state, map, area) ? 'Everyone heals. Every path you opened stays open.' : 'Everyone heals, and the Doodles wander back. Every path you opened stays open.'}</p>
            <PlateButton onClick={() => onHome(leaveWalk(state))}>Go home</PlateButton>
            <TapToClose />
          </div>
        </div>
      )}
      {viewing && fight && <StarterCard heroId={viewing} go={`Rescue ${rosterHeroes[viewing].name}`} onBack={() => setViewing(null)} onChoose={() => onFight(fight)} />}
    </div>
  );
}

const Ground = memo(({ svg, top, layer }: { svg: string; top: number; layer: number }) => <div className="xp-land" style={{ top, zIndex: layer }} dangerouslySetInnerHTML={{ __html: svg }} />);

function Bubble({ title, line, className = '', children }: { title: ReactNode; line?: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`xp-bubble ${className}`}>
      <b className="xp-bubble-title">{title}</b>
      {line && <p>{line}</p>}
      {children}
    </div>
  );
}

function GateBubble({ state, dungeon, map, path, gate, able }: { state: CampaignState; dungeon: Dungeon; map: LocationMap; path: TracedPath; gate: MapGate; able: boolean }) {
  const near = gate.needs && gate.weak ? strongest(state, rosterHeroes, gate.needs) : null;
  const line = able ? undefined : near ? `${gate.weak!.replace('NAME', rosterHeroes[near.heroId].name)} It would take level ${gateLevel(dungeon, map, path)}.` : gate.shut;
  return <Bubble title={gate.name} line={line} />;
}

/** Who waits, and what beating them pays. */
function FightBubble({ state, dungeon, area, stop, fight, nest, onView }: { state: CampaignState; dungeon: Dungeon; area: number; stop: Stop; fight: FloorEncounter; nest: boolean; onView: () => void }) {
  const side = fight.ai.run.roster;
  const ids = side.map((e) => e.heroId);
  const rank = rankOf(dungeon, area);
  const reward = rewardFor(stop);
  const essence = foeEssence(dungeon, essenceFoes(side), allCombatants, stop.kind === 'boss' ? rank.bossEssencePerFoe : rank.essencePerFoe * reward);
  const paint = stop.kind === 'boss' ? rank.bossPaint : rank.paintPerFight * reward;
  const affix = stop.affixId ? eliteAffix(stop.affixId) : undefined;
  const lost = stop.kind === 'rescue' && stop.heroId ? rosterHeroes[stop.heroId] : undefined;
  const names = [...new Set(ids)].map((id) => allCombatants[id]?.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const about = fight.goal?.rosterId ? allCombatants[(fight.goal.kind === 'keep' ? fight.player : fight.ai).run.roster.find((e) => e.rosterId === fight.goal!.rosterId)!.heroId].name : '';
  const goalLine = fight.goal && { keep: `${about} is cornered. Win with it still standing.`, catch: `${about} is about to run. Knock it out within ${fight.goal.rounds} rounds.`, hold: `Too strong to beat quickly. Last ${fight.goal.rounds} rounds and they give up.` }[fight.goal.kind];
  const who = lost ? `Inked ${lost.name}` : nest ? 'A Doodle nest' : stop.kind === 'elite' ? `Elite · ${affix?.name ?? ''}` : stop.kind === 'boss' ? allCombatants[ids[0]]?.name : stop.keeper ? `${KEEPER.name}, cornered` : names;
  const line = goalLine ? goalLine : stop.runaway ? `Ran from Sable, and straight into the ink. Win, and ${lost!.name} is free.` : lost ? `Win, and the ink lets go of ${lost.name}.` : nest ? 'There are always more of them.' : stop.kind === 'elite' ? affix?.words : stop.keeper ? `Win, and ${KEEPER.name} opens a Shop at your camp.` : undefined;
  return (
    <Bubble title={<>{who} <small>Lv {levelOf(side[0])}</small></>} line={line} className={`is-${stop.kind}`}>
      {lost && (
        <button className="cmp-stop-lost" onClick={onView}>
          <TypeBadge type={lost.types[0]} />
          {heroRoles[lost.id]}
          <span className="cmp-stop-lost-see">See card</span>
        </button>
      )}
      <span className="xp-pay">
        <Chip icon={campaignIcon('paint')} n={paint} />
        {Object.entries(essence).map(([type, n]) => (
          <Chip key={type} icon={essenceIcon(type)} n={n} />
        ))}
      </span>
    </Bubble>
  );
}

function Foes({ fight, stop, inked }: { fight: FloorEncounter; stop: Stop | null; inked?: string | null }) {
  const boss = stop?.kind === 'boss';
  return (
    <>
      {stop?.kind === 'elite' && <EliteBanners />}
      <span className={`xp-foes is-${stop?.kind ?? 'fight'}`}>
        {fight.ai.run.roster.map(({ heroId }, i) => {
          const sheet = !boss && heroId === inked ? walkerArt[heroId] : undefined;
          return (
            <span key={i} className={`xp-foe${boss && i === 0 ? ' is-guardian' : ''}${sheet ? ' is-walker' : ''}`}>
              {sheet ? <span className="road-walker is-south" style={{ backgroundImage: `url(${sheet})`, filter: lookFilter(INKED_LOOK.id) }} /> : <HeroPortrait heroId={heroId} className="xp-foe-art" look={heroId === inked ? INKED_LOOK.id : undefined} />}
            </span>
          );
        })}
      </span>
    </>
  );
}

function Figure({ entry, sheet: own, place }: { entry: RosterEntry; sheet?: string; place: (el: HTMLElement | null) => void }) {
  const form = formIdFor(entry);
  const sheet = own ?? ((form && walkerArt[form]) || walkerArt[entry.heroId]);
  return (
    <span ref={place} data-hero={entry.rosterId} className={`xp-fig${entry.down ? ' is-down' : ''}`}>
      <span className="xp-body">{sheet ? <span className="road-walker is-north" style={{ backgroundImage: `url(${sheet})` }} /> : <HeroPortrait heroId={entry.heroId} pathId={form} className="xp-big" />}</span>
    </span>
  );
}

function Gate({ path, gate, shut, opening, trunk, art }: { path: TracedPath; gate: MapGate; shut: boolean; opening: boolean; trunk: boolean; art: { shut: string; open: string } }) {
  const { x, y } = path.barAt!;
  if (trunk)
    return (
      <span data-at={gate.id} className="xp-gate" style={{ left: x, top: y - 36 }}>
        <svg className={`xp-trunk${!shut || opening ? ' is-down' : ''}${opening ? ' is-falling' : ''}`} viewBox="0 0 30 86" aria-hidden="true">
          <rect x="3" y="3" width="24" height="80" rx="9" fill="#a0603a" stroke="#2b2340" strokeWidth="4" />
          <path d="M11 14 V70 M19 20 V60" stroke="#6e3f26" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="15" cy="10" rx="10" ry="5" fill="#e2b26a" stroke="#2b2340" strokeWidth="3" />
        </svg>
      </span>
    );
  return (
    <span data-at={gate.id} className={`xp-gate${opening ? ' is-opening' : ''}`} style={{ left: x, top: y }}>
      <svg key={String(shut)} viewBox="0 0 120 100" width="120" height="100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: shut ? art.shut : art.open }} />
    </span>
  );
}

const NEST = 'M14 46 C40 78 150 78 176 46 M8 38 C44 66 146 66 182 38 M20 56 L6 30 M170 56 L186 28 M60 66 L44 48 M128 66 L146 48';
const Nest = () => (
  <svg className="xp-nest" viewBox="0 0 190 74" fill="none" strokeLinecap="round" aria-hidden="true">
    <path d={NEST} stroke="#2b2340" strokeWidth="15" />
    <path d={NEST} stroke="#9a6a3c" strokeWidth="8" />
  </svg>
);

const MapGlyph = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M3 7 L12 3 L20 7 L29 3 V25 L20 29 L12 25 L3 29 Z" fill="#ffe9a6" stroke="#233041" strokeWidth="3" strokeLinejoin="round" />
    <path d="M12 3 V25 M20 7 V29" stroke="#233041" strokeWidth="2.4" />
    <path d="M6 20 q5 -6 10 -2 t9 -6" stroke="#ff5d5d" strokeWidth="3" fill="none" strokeDasharray="3 4" strokeLinecap="round" />
  </svg>
);
