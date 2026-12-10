import { useEffect, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import type { RunState } from '../../run/state';
import { HOARD_TAKE, heldTypes, rollHoard, rollTreasure } from '../../run/treasure';
import { rosterHeroes } from '../../data/content';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { seededRandom } from '../shared/seededRandom';
import { ItemCounter } from './ItemCounter';
import { mapNodeIcon } from './mapNodeArt';
import { RoadScene } from './RoadEncounter';
import cacheOpen from '../../../art/cache/chest-open.png';

import type { RewardNodeType } from '../../run/map';
export type { RewardNodeType };

/** The chest on the road (ms from mount): the map tile's chest drops in, rattles, bursts open. */
const CHEST_FLASH_AT = 1300;
const CHEST_BURST_AT = CHEST_FLASH_AT + 700;
/** Held open before the piece is laid out. */
const CHEST_OPEN_AT = CHEST_BURST_AT + 1500;

/** Sparks off the gold as the lid gives: x offset (px), delay (s), drift (px). */
const CACHE_SPARKS = [
  [-54, 0.05, -18],
  [-30, 0.2, -6],
  [-8, 0, 4],
  [14, 0.12, 12],
  [36, 0.28, 20],
  [58, 0.08, 26],
  [-40, 0.4, -24],
  [24, 0.45, 8],
] as const;

interface Props {
  nodeType: RewardNodeType;
  run: RunState;
  onContinue: () => void;
  /** Fixes what the chest holds, so a resumed run finds the same (docs/save-system.md D2). */
  seed: number;
  /** Pieces already seated, held by the caller so a reload neither repays nor forgets them. */
  taken: readonly number[];
  onTaken: (slot: number, next: RunState) => void;
}

/** Treasure (docs/seats-and-copies.md §4), met on the road: a chest that flashes and swings open on three pieces, one of them taken. */
export function NodeRewardScreen({ run, onContinue, seed, taken, onTaken }: Props) {
  const [itemIds] = useState(() => rollTreasure(run.actNumber, seededRandom(seed, 'treasure'), heldTypes(run, rosterHeroes)));
  const [phase, setPhase] = useState<'road' | 'flash' | 'burst' | 'open'>(() => (prefersReducedMotion() || taken.length > 0 ? 'open' : 'road'));

  // One timer a phase, so a tap that skips ahead re-times everything after it.
  useEffect(() => {
    if (phase === 'open') return;
    const next = phase === 'road' ? 'flash' : phase === 'flash' ? 'burst' : 'open';
    const wait = phase === 'road' ? CHEST_FLASH_AT : phase === 'flash' ? CHEST_BURST_AT - CHEST_FLASH_AT : CHEST_OPEN_AT - CHEST_BURST_AT;
    const timer = window.setTimeout(() => setPhase(next), wait);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'burst') playSfx('cache.open');
  }, [phase]);

  if (phase !== 'open') {
    return (
      <RoadScene
        className={`is-place is-arrival is-chest is-${phase}`}
        label="A Forgotten Chest"
        onClick={() => setPhase(phase === 'burst' ? 'open' : 'burst')}
      >
        <span className="road-cache" aria-hidden="true">
          <span className="road-cache-rays" />
          <span className="road-cache-shadow" />
          <img src={mapNodeIcon('equipmentReward')} className="road-cache-art is-closed" alt="" draggable={false} />
          <img src={cacheOpen} className="road-cache-art is-open" alt="" draggable={false} />
          {CACHE_SPARKS.map(([x, delay, drift], i) => (
            <span
              key={i}
              className="road-cache-spark"
              style={{ '--spark-x': `${x}px`, '--spark-drift': `${drift}px`, animationDelay: `${delay}s` } as CSSProperties}
            />
          ))}
        </span>
        <span className="road-chest-flash" aria-hidden="true" />
        <span className="road-encounter-label" aria-hidden="true">
          A Forgotten Chest
          <span className="road-encounter-more" />
        </span>
      </RoadScene>
    );
  }

  return <ItemCounter run={run} itemIds={itemIds} take={1} title="Treasure" eyebrow="A Forgotten Chest" icon={mapNodeIcon('equipmentReward')} color="#e8b64a" taken={taken} onTaken={onTaken} onContinue={onContinue} />;
}

/** The Hoard after a Guardian: its own chapter's best tier, read before the run moves on to the next. */
export function HoardScreen({ run, seed, chapter, taken, onTaken, onContinue }: Omit<Props, 'nodeType'> & { chapter: number }) {
  const [itemIds] = useState(() => rollHoard(chapter, seededRandom(seed, 'hoard'), heldTypes(run, rosterHeroes)));
  return <ItemCounter run={run} itemIds={itemIds} take={HOARD_TAKE} title="The Hoard" eyebrow="The Guardian's" icon={mapNodeIcon('boss')} color="#d9a441" hoard taken={taken} onTaken={onTaken} onContinue={onContinue} />;
}
