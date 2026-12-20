import { useMemo, useState, type CSSProperties } from 'react';
import { rosterHeroes, allCombatants } from '../../data/content';
import { moves } from '../../data/moves';
import { enemies } from '../../data/enemies';
import { locations } from '../../data/locations';
import { progressionTable } from '../../data/progression';
import { equipment } from '../../data/equipment';
import type { Dungeon } from '../../data/dungeons';
import { eliteAffix } from '../../run/eliteAffixes';
import { formIdFor } from '../../run/progression';
import {
  ELITE_REWARD,
  boxPiles,
  floorEncounter,
  guideEntry,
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
import { ItemCard } from './ItemSlot';
import { playSfx } from '../../audio/sfx';

const content = { heroes: rosterHeroes, moves, progression: progressionTable };
const ROMAN = ['', 'I', 'II', 'III', 'IV'];

const STOP_ICON: Partial<Record<Stop['kind'], string>> = {
  fight: campaignIcon('fight'),
  elite: campaignIcon('elite'),
  box: campaignIcon('essenceBox'),
  rest: campaignIcon('rest'),
};

/** Where a stop stands on the painting, in percent: floors climb from the foot, a fork spreads across. */
function place(floor: number, index: number, count: number, floors: number): { x: number; y: number } {
  const y = 90 - (floor * 80) / Math.max(1, floors - 1);
  if (count === 1) return { x: floor === 0 || floor === floors - 1 ? 50 : floor % 2 === 1 ? 40 : 60, y };
  return { x: count === 2 ? [27, 73][index] : 18 + (index * 64) / (count - 1), y };
}

/** A cubic between two stops, bending out vertically so the trail reads as a path. */
function segment(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const mid = (a.y + b.y) / 2;
  return `M${a.x} ${a.y} C${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`;
}

function Chip({ icon, n }: { icon: string | undefined; n: number }) {
  return (
    <span className="cmp-loot-chip">
      {icon && <img src={icon} alt="" draggable={false} />}
      {n}
    </span>
  );
}

/** The walk as a trail up the Location's painting to its Guardian; a tapped stop shows what it holds, and one on the next floor is taken from there. */
export function DungeonTrail({ state, dungeon, onTake }: { state: CampaignState; dungeon: Dungeon; onTake: (stopIndex: number) => void }) {
  const expedition = state.expedition!;
  const location = locations[dungeon.locationId];
  const rank = rankOf(dungeon, expedition.rank);
  const floors = expedition.stops.length;
  const [picked, setPicked] = useState<{ floor: number; index: number }>({ floor: expedition.floor, index: 0 });
  const current = picked.floor < expedition.floor ? { floor: expedition.floor, index: 0 } : picked;

  const spots = useMemo(() => expedition.stops.map((stops, f) => stops.map((_, i) => place(f, i, stops.length, floors))), [expedition.stops, floors]);
  const lead = partyEntries(state)[0];
  const walkerAt = expedition.floor === 0 ? { x: 50, y: 99 } : spots[expedition.floor - 1][expedition.taken[expedition.floor - 1] ?? 0];

  const lines: { d: string; kind: 'walked' | 'next' | 'ahead' | 'passed' }[] = [];
  for (let f = 0; f < floors - 1; f++) {
    expedition.stops[f].forEach((_, i) =>
      expedition.stops[f + 1].forEach((__, j) => {
        const walkedFrom = f < expedition.floor && expedition.taken[f] === i;
        const kind = walkedFrom && f + 1 < expedition.floor && expedition.taken[f + 1] === j ? 'walked' : walkedFrom && f + 1 === expedition.floor ? 'next' : f >= expedition.floor ? 'ahead' : 'passed';
        lines.push({ d: segment(spots[f][i], spots[f + 1][j]), kind });
      })
    );
  }
  if (expedition.floor === 0) lines.push({ d: segment(walkerAt, spots[0][0]), kind: 'next' });

  return (
    <div className="cmp-screen cmp-dungeon cmp-trail-screen" style={{ '--tint': location.tintRgb, backgroundImage: `url(${locationBackdrop(location.id, 'map') ?? ''})` } as CSSProperties}>
      <h2 className="cmp-title">
        {location.name} · Rank {ROMAN[rank.rank]}
      </h2>
      <div className="cmp-trail">
        <svg className="cmp-trail-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lines.map((line, i) => (
            <path key={i} d={line.d} className={`is-${line.kind}`} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {expedition.stops.map((stops, f) =>
          stops.map((stop, i) => {
            const at = spots[f][i];
            const state_ = f < expedition.floor ? (expedition.taken[f] === i ? 'is-past' : 'is-passed') : f === expedition.floor ? 'is-next' : 'is-ahead';
            const on = current.floor === f && current.index === i;
            return (
              <button
                key={`${f}:${i}`}
                className={`cmp-stop is-${stop.kind} ${state_}${on ? ' is-on' : ''}`}
                style={{ left: `${at.x}%`, top: `${at.y}%` }}
                disabled={f < expedition.floor}
                onClick={() => {
                  playSfx('ui.tab');
                  setPicked({ floor: f, index: i });
                }}
              >
                <StopFace stop={stop} guardianId={location.guardianFinalEnemyId} />
              </button>
            );
          })
        )}
        {lead && (
          <span className="cmp-trail-walker" style={{ left: `${walkerAt.x}%`, top: `${walkerAt.y}%` }}>
            <HeroPortrait heroId={lead.heroId} pathId={formIdFor(lead)} className="cmp-trail-walker-art" />
          </span>
        )}
      </div>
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
          {isGuided(state) && (
            <div className="cmp-strip-hero is-guide">
              <HeroPortrait heroId={guideEntry(state, content, 0).heroId} className="cmp-strip-portrait" />
            </div>
          )}
        </div>
        {expedition.unsecuredCoins > 0 && (
          <div className="cmp-coins is-carried">
            <img src={campaignIcon('coins')} alt="" draggable={false} />
            {expedition.unsecuredCoins}
          </div>
        )}
      </div>
    </div>
  );
}

function StopFace({ stop, guardianId }: { stop: Stop; guardianId: string | null }) {
  if (stop.kind === 'boss' && guardianId) return <HeroPortrait heroId={guardianId} className="cmp-stop-guardian" />;
  if (stop.kind === 'wanderer' && stop.heroId) return <HeroPortrait heroId={stop.heroId} className="cmp-stop-art" />;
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
  const fights = stop.kind === 'fight' || stop.kind === 'elite' || stop.kind === 'wanderer' || stop.kind === 'boss';
  const foes = useMemo(() => (fights ? floorEncounter(here, content, dungeon, location, enemies, index).ai.run.roster.map((e) => e.heroId) : []), [state, floor, index]);
  const reward = stop.kind === 'elite' ? ELITE_REWARD : 1;
  const perFoe = (stop.kind === 'boss' ? rank.bossEssencePerFoe : rank.essencePerFoe) * reward;
  const essence: Record<string, number> = {};
  for (const id of foes) {
    const type = allCombatants[id]?.types[0];
    if (type && type !== 'Ink') essence[type] = (essence[type] ?? 0) + perFoe;
  }
  const piles = stop.kind === 'box' ? boxPiles(here, dungeon, content, index) : {};
  const coins = stop.kind === 'boss' ? rank.bossCoins : fights ? rank.coinsPerFight * reward : 0;
  const item = stop.itemId ? equipment[stop.itemId] : undefined;
  const affix = stop.affixId ? eliteAffix(stop.affixId) : undefined;
  const guardian = location.guardianFinalEnemyId ? allCombatants[location.guardianFinalEnemyId]?.name : undefined;

  const title =
    stop.kind === 'wanderer' && stop.heroId
      ? `${rosterHeroes[stop.heroId].name} wanders here`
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
                : 'Fight';
  const line =
    stop.kind === 'wanderer'
      ? 'Win to meet it, and it goes on the Recruit Board.'
      : stop.kind === 'elite'
        ? affix?.words
        : stop.kind === 'rest'
          ? 'Everyone heals, and the coins you carry are safe.'
          : stop.kind === 'box'
            ? 'No fight.'
            : undefined;
  const go = stop.kind === 'rest' ? 'Rest' : stop.kind === 'box' ? 'Open it' : stop.kind === 'item' ? 'Take it' : stop.kind === 'boss' ? 'Face the Guardian' : 'Fight';

  return (
    <div className={`cmp-stop-card is-${stop.kind}`}>
      <b className="cmp-stop-card-title">{title}</b>
      {line && <span className="cmp-stop-card-line">{line}</span>}
      {item && <ItemCard item={item} />}
      {foes.length > 0 && (
        <div className="cmp-stop-foes">
          {foes.map((id, i) => (
            <HeroPortrait key={`${id}:${i}`} heroId={id} className="cmp-stop-foe" />
          ))}
        </div>
      )}
      {(coins > 0 || Object.keys(essence).length > 0 || Object.keys(piles).length > 0) && (
        <div className="cmp-stop-loot">
          {coins > 0 && <Chip icon={campaignIcon('coins')} n={coins} />}
          {Object.entries({ ...essence, ...piles }).map(([type, n]) => (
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
