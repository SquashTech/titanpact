// The Rest: night falls on the chapter's own ground, the fire takes, and its warmth mends the party one by one until morning.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { allCombatants } from '../../data/content';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { BigKey } from '../shared/BigKey';
import { HeroPortrait } from '../shared/HeroPortrait';
import { locationBackdrop } from '../shared/locationBackdrops';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { hpTier } from '../shared/StatBars';
import { entryHp } from '../shared/WoundBar';
import { CampFire } from './CampScene';
import './JoinScene.css';
import './restScene.css';

const LIT_MS = 700;
const FIRST_MEND_MS = 1500;
const MEND_GAP_MS = 380;
const DAWN_AFTER_MS = 850;
/** A major scale climbing with each hero mended. */
const CLIMB = [1, 1.125, 1.25, 1.335, 1.5, 1.68, 2];

/** Around the fire, from its foot, in design pixels: the two sides, the pair behind, the pair in front. */
const SEATS = [
  { x: -124, y: 4 },
  { x: 124, y: 4 },
  { x: -64, y: -74 },
  { x: 64, y: -74 },
  { x: -66, y: 88 },
  { x: 66, y: 88 },
  { x: 0, y: 104 },
];

/** `party` as it sat down, wounds and all. */
export function RestScene({ party, locationId, onDone }: { party: readonly RosterEntry[]; locationId: string; onDone: () => void }) {
  const [lit, setLit] = useState(false);
  const [mended, setMended] = useState(0);
  const [dawn, setDawn] = useState(false);
  const timers = useRef<number[]>([]);

  const finish = () => {
    timers.current.forEach(window.clearTimeout);
    setLit(true);
    setMended(party.length);
    setDawn(true);
  };
  useEffect(() => {
    if (prefersReducedMotion()) return finish();
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(LIT_MS, () => {
      setLit(true);
      playSfx('forge.roar', { gain: 0.35 });
    });
    party.forEach((entry, i) =>
      at(FIRST_MEND_MS + i * MEND_GAP_MS, () => {
        setMended(i + 1);
        playSfx(entry.down ? 'switchIn' : 'heal', { pitch: CLIMB[i % CLIMB.length] });
      })
    );
    at(FIRST_MEND_MS + (party.length - 1) * MEND_GAP_MS + DAWN_AFTER_MS, () => {
      setDawn(true);
      playSfx('blessing');
    });
    return () => timers.current.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`cmp-screen joi rst${lit ? ' is-lit' : ''}${dawn ? ' is-dawn' : ''}`} onClick={() => !dawn && finish()}>
      <div className="joi-stage" style={{ backgroundImage: `url(${locationBackdrop(locationId, 'battle') ?? ''})` }} />
      <div className="rst-night" aria-hidden="true" />
      <div className="rst-ring">
        <span className="rst-glow" aria-hidden="true" />
        {mended > 0 && !dawn && <span key={mended} className="rst-wave" aria-hidden="true" />}
        <span className="rst-fire" aria-hidden="true">
          <CampFire className="rst-fire-art" viewBox="66 236 36 24" />
        </span>
        {party.map((entry, i) => (
          <Camper key={entry.rosterId} entry={entry} seat={SEATS[i % SEATS.length]} mended={i < mended} order={i} />
        ))}
      </div>
      {dawn && <h2 className="joi-title rst-title">Good as new!</h2>}
      {dawn && (
        <span className="big-key-holder rst-go cmp-coach-go">
          <BigKey onClick={onDone}>Go on</BigKey>
        </span>
      )}
    </div>
  );
}

function Camper({ entry, seat, mended, order }: { entry: RosterEntry; seat: { x: number; y: number }; mended: boolean; order: number }) {
  const { hp, maxHp } = entryHp(allCombatants[entry.heroId], entry, []);
  const was = entry.down ? 0 : hp;
  const share = mended ? 1 : was / maxHp;
  const gained = maxHp - was;
  return (
    <span
      className={`rst-camper${mended ? ' is-mended' : ''}${entry.down ? ' was-down' : ''}`}
      style={{ left: seat.x, top: seat.y, zIndex: 200 + seat.y, '--order': order } as CSSProperties}
    >
      <span className="rst-hero">
        <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="rst-hero-art" pose={!mended && !entry.down && was < maxHp / 2 ? 'hurt' : 'idle'} />
      </span>
      <span className={`rst-hp ${hpTier(share)}`}>
        <span style={{ width: `${share * 100}%` }} />
      </span>
      {mended && gained > 0 && <b className="rst-gain">+{gained}</b>}
    </span>
  );
}
