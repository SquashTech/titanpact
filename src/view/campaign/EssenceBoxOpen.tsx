import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../audio/sfx';
import { getTypeColorRgb } from '../combat/typeColors';
import { PlateButton } from '../shared/PlateButton';
import { overlayHost } from '../shared/overlayHost';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { campaignIcon, essenceIcon } from './campaignIcons';

const SHAKE_MS = 1100;
const CRACK_MS = 260;
const PILE_STAGGER_MS = 260;
const SHARDS_PER_PILE = 7;

type Stage = 'shake' | 'crack' | 'spill' | 'done';

/**
 * An Essence Box opening as a draw: it rattles harder and harder, cracks in a flash, and every pile
 * arcs out of it as a spray of crystals, landing with its count; a jackpot pile lands in gold.
 */
export function EssenceBoxOpen({ essence, jackpotAt, goLabel, onDone }: { essence: Record<string, number>; jackpotAt: number; goLabel: string; onDone: () => void }) {
  const piles = Object.entries(essence).sort(([, a], [, b]) => a - b);
  const [stage, setStage] = useState<Stage>(() => (prefersReducedMotion() ? 'done' : 'shake'));

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    [0, 380, 680, 900, 1020].forEach((ms, i) => at(ms, () => playSfx('card.flip', { pitch: 0.8 + i * 0.12 })));
    at(SHAKE_MS, () => {
      setStage('crack');
      playSfx('seal.shatter');
    });
    at(SHAKE_MS + CRACK_MS, () => setStage('spill'));
    piles.forEach(([, n], i) => at(SHAKE_MS + CRACK_MS + 200 + i * PILE_STAGGER_MS, () => playSfx(n >= jackpotAt ? 'star.reveal' : 'loot.twinkle', { pitch: 1 + i * 0.15 })));
    at(SHAKE_MS + CRACK_MS + 400 + piles.length * PILE_STAGGER_MS, () => setStage('done'));
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = stage === 'spill' || stage === 'done';
  return createPortal(
    <div className={`cmp-boxopen is-${stage}`} onClick={() => setStage('done')}>
      <span className="cmp-boxopen-rays" aria-hidden="true" />
      <div className="cmp-boxopen-stage">
        <img className="cmp-boxopen-box" src={campaignIcon('essenceBox')} alt="An Essence Box" draggable={false} />
        <span className="cmp-boxopen-flash" aria-hidden="true" />
        {open &&
          piles.map(([type, n], i) =>
            Array.from({ length: SHARDS_PER_PILE }, (_, s) => (
              <img
                key={`${type}-${s}`}
                className="cmp-boxopen-shard"
                src={essenceIcon(type)}
                alt=""
                draggable={false}
                style={{ '--pile': i, '--piles': piles.length, '--shard': s, '--spread': (s - (SHARDS_PER_PILE - 1) / 2) / SHARDS_PER_PILE } as CSSProperties}
              />
            ))
          )}
      </div>
      <div className="cmp-boxopen-piles">
        {open &&
          piles.map(([type, n], i) => (
            <span key={type} className={`cmp-boxopen-pile${n >= jackpotAt ? ' is-jackpot' : ''}`} style={{ '--pile': i, '--el-rgb': getTypeColorRgb(type) } as CSSProperties}>
              <img src={essenceIcon(type)} alt="" draggable={false} />
              <b>+{n}</b>
              <small>{type}</small>
            </span>
          ))}
      </div>
      <PlateButton
        className={`cmp-coach-go cmp-boxopen-go${stage === 'done' ? ' is-lit' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          if (stage !== 'done') return setStage('done');
          onDone();
        }}
      >
        {goLabel}
      </PlateButton>
    </div>,
    overlayHost()
  );
}
