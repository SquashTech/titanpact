import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { rosterHeroes, allCombatants, campaignProgression } from '../../data/content';
import { moves } from '../../data/moves';
import { enemies } from '../../data/enemies';
import { locations } from '../../data/locations';
import { equipment } from '../../data/equipment';
import type { Dungeon } from '../../data/dungeons';
import { eliteAffix } from '../../run/eliteAffixes';
import { INKED_LOOK } from '../../data/looks';
import { KEEPER } from '../../data/quillLines';
import { levelOf } from '../../run/growth';
import { formIdFor } from '../../run/progression';
import {
  ELITE_REWARD,
  PAIR_PAINT_REWARD,
  floorEncounter,
  guideEntry,
  foeEssence,
  isGuided,
  partyEntries,
  rankOf,
  type CampaignState,
  type Stop,
} from '../../run/campaign';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { WoundBar, entryHp } from '../shared/WoundBar';
import { locationBackdrop } from '../shared/locationBackdrops';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { campaignIcon, essenceIcon } from './campaignIcons';
import { InkBlot } from './InkBlot';
import { ItemCard } from './ItemSlot';
import { playSfx } from '../../audio/sfx';
import { buildScenery, ROAD_PLACES } from '../run/roadScenery';
import { curve, mulberry, shade, useGroundColor } from '../run/MapRoad';
import campArt from '../../../art/map-nodes/landmarks/camp.svg';
import '../run/mapRoad.css';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
const ROMAN = ['', 'I', 'II', 'III', 'IV'];

const STOP_ICON: Partial<Record<Stop['kind'], string>> = {
  fight: campaignIcon('fight'),
  elite: campaignIcon('elite'),
  pair: campaignIcon('elite'),
  box: campaignIcon('essenceBox'),
  rest: campaignIcon('rest'),
};

function Chip({ icon, n }: { icon: string | undefined; n: number }) {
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
const LANES: Record<number, number[]> = { 1: [0], 2: [-84, 84], 3: [-124, 0, 124] };

type RoadState = 'done' | 'skipped' | 'here' | 'next' | 'ahead';
type SegState = 'walked' | 'skipped' | 'live' | 'ahead';
interface Spot {
  floor: number;
  index: number;
  x: number;
  y: number;
  state: RoadState;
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
  const lead = partyEntries(state)[0];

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
          return { floor: f, index: i, x: spineX(f) + LANES[Math.min(3, stops.length)][i], y: rowY(f), state: state_ };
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
  const placeKey = `${dungeon.id}:${expedition.rank}:${expedition.floor}`;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const target = Math.max(0, Math.min(H - el.clientHeight, here.y - el.clientHeight * 0.42));
    const from = lastTrailAt && lastTrailAt.key !== placeKey && lastTrailAt.key.startsWith(`${dungeon.id}:${expedition.rank}:`) ? lastTrailAt.scrollTop : null;
    lastTrailAt = { key: placeKey, scrollTop: target };
    if (from === null || Math.abs(from - target) < 4 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      el.scrollTop = target;
      return;
    }
    el.scrollTop = from;
    playSfx('map.path');
    const t = window.setTimeout(() => el.scrollTo({ top: target, behavior: 'smooth' }), 120);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey]);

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
                  className={`cmp-stop is-${stop.kind} is-${s.state}${on ? ' is-on' : ''}`}
                  disabled={s.state === 'done' || s.state === 'here' || s.state === 'skipped'}
                  onClick={() => {
                    playSfx('ui.tab');
                    setPicked({ floor: s.floor, index: s.index });
                  }}
                >
                  <span className="cmp-stop-mound" aria-hidden="true" />
                  <span className="cmp-stop-face">
                    <StopFace stop={stop} guardianId={location.guardianFinalEnemyId} hidden={s.state === 'ahead'} />
                  </span>
                </button>
              </div>
            );
          })}
          {lead && (
            <div className="road-at road-token-at" style={{ left: here.x, top: here.y }} aria-hidden="true">
              <span className="road-token">
                <span className="road-token-face">
                  <HeroPortrait heroId={lead.heroId} pathId={formIdFor(lead)} className="road-token-portrait" />
                </span>
                <span className="road-token-tail" />
              </span>
              {expedition.freed && <HeroPortrait heroId={expedition.freed.heroId} className="cmp-road-freed" />}
            </div>
          )}
        </div>
      </div>
      <h2 className="cmp-title cmp-road-title">
        {location.name} · Rank {ROMAN[rank.rank]}
      </h2>
      <div className="cmp-road-dock">
        <div className="cmp-coach-dock" />
        <StopCard state={state} dungeon={dungeon} floor={current.floor} index={current.index} onTake={onTake} />
        <div className="cmp-trail-foot">
          <div className="cmp-party-strip">
            {partyEntries(state).map((entry) => {
              const hero = rosterHeroes[entry.heroId];
              const { hp, maxHp } = entryHp(hero, entry, []);
              return (
                <div key={entry.rosterId} className={`cmp-strip-hero${entry.down ? ' is-down' : ''}`}>
                  <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-strip-portrait" />
                  <WoundBar hp={hp} maxHp={maxHp} />
                </div>
              );
            })}
            {expedition.freed && (
              <div className="cmp-strip-hero is-freed">
                <HeroPortrait heroId={expedition.freed.heroId} className="cmp-strip-portrait" />
              </div>
            )}
            {isGuided(state) && (
              <div className="cmp-strip-hero is-guide">
                <HeroPortrait heroId={guideEntry(state, content, 0).heroId} className="cmp-strip-portrait" />
              </div>
            )}
          </div>
          {expedition.unsecuredPaint > 0 && (
            <div className="cmp-pill is-carried">
              <img src={campaignIcon('paint')} alt="" draggable={false} />
              {expedition.unsecuredPaint}
            </div>
          )}
        </div>
      </div>
    </div>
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
function StopCard({ state, dungeon, floor, index, onTake }: { state: CampaignState; dungeon: Dungeon; floor: number; index: number; onTake: (stopIndex: number) => void }) {
  const expedition = state.expedition!;
  const stop = expedition.stops[floor][index];
  const location = locations[dungeon.locationId];
  const rank = rankOf(dungeon, expedition.rank);
  const here = { ...state, expedition: { ...expedition, floor } };
  const now = floor === expedition.floor;
  const fights = stop.kind === 'fight' || stop.kind === 'elite' || stop.kind === 'rescue' || stop.kind === 'boss' || stop.kind === 'pair';
  const unseen = stop.kind === 'rescue' && floor > expedition.floor;
  const side = useMemo(() => (fights && !unseen ? floorEncounter(here, content, dungeon, location, enemies, index).ai.run.roster : []), [state, floor, index]);
  const foes = side.map((e) => e.heroId);
  const reward = stop.kind === 'elite' ? ELITE_REWARD : 1;
  const perFoe = stop.kind === 'boss' || stop.kind === 'pair' ? rank.bossEssencePerFoe : rank.essencePerFoe * reward;
  const essence = foeEssence(dungeon, foes, allCombatants, perFoe);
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
          ? 'Everyone heals, and the Paint you carry is safe.'
          : stop.kind === 'box'
            ? 'No fight. Anything could be inside.'
            : stop.keeper
              ? `Win, and ${KEEPER.name} opens a Shop at your camp.`
              : undefined;
  const go = stop.kind === 'rest' ? 'Rest' : stop.kind === 'box' ? 'Open it' : stop.kind === 'item' ? 'Take it' : stop.kind === 'boss' ? (dungeon.finale ? 'Turn the last page' : 'Face the Guardian') : 'Fight';

  return (
    <div className={`cmp-stop-card is-${stop.kind}`}>
      <b className="cmp-stop-card-title">{title}</b>
      {line && <span className="cmp-stop-card-line">{line}</span>}
      {item && <ItemCard item={item} />}
      {unseen && <InkBlot className="cmp-stop-foe" />}
      {foes.length > 0 && (
        <div className="cmp-stop-foes">
          {foes.map((id, i) => (
            <HeroPortrait key={`${id}:${i}`} heroId={id} className="cmp-stop-foe" look={id === stop.heroId ? INKED_LOOK.id : undefined} />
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
      {now && (
        <PlateButton className="cmp-coach-go" onClick={() => onTake(index)}>
          {go}
        </PlateButton>
      )}
    </div>
  );
}
