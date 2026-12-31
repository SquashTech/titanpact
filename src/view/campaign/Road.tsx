// The road from above, where the story's scenes are played (docs/exploration.md §3d): small walking
// sprites on a 200×400 painting. A hero without one is drawn as its battle sprite.
import { useEffect, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { APPRENTICE_NAME, apprenticeId } from '../../data/apprentice';
import { INKED_LOOK } from '../../data/looks';
import { heroArt } from '../shared/heroArt';
import { HeroPortrait } from '../shared/HeroPortrait';
import { locationBackdrop } from '../shared/locationBackdrops';
import { lookFilter } from '../shared/looks';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { walkerArt } from '../shared/walkerArt';
import { SpokenLine, type Speech } from './Spoken';
import './QuillArrival.css';
import './Road.css';

export interface Spot {
  x: number;
  y: number;
}
type Way = 'south' | 'east' | 'west' | 'north';

export const QUILL = 'quill';
const PACE = 84;
const at = (p: Spot) => ({ left: `${p.x / 2}%`, top: `${p.y / 4}%`, zIndex: Math.round(p.y) + 100 });
const wayOf = (a: Spot, b: Spot): Way => (Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? (b.x > a.x ? 'east' : 'west') : b.y > a.y ? 'south' : 'north');
const legMs = (a: Spot, b: Spot, pace: number) => (Math.hypot(b.x - a.x, b.y - a.y) / pace) * 1000;

/** How long a walk takes, so a scene knows when everyone is there. */
export const walkMs = (path: readonly Spot[], pace = PACE) => path.slice(1).reduce((sum, p, i) => sum + legMs(path[i], p, pace), 0);

export const hasRoad = (locationId: string) => !!locationBackdrop(locationId, 'road');

export function Road({ locationId, stage, shake, children }: { locationId: string; stage?: Ref<HTMLDivElement>; shake?: boolean; children: ReactNode }) {
  return (
    <div ref={stage} className={`road-stage${shake ? ' is-shaken' : ''}`}>
      <img className="road-ground" src={locationBackdrop(locationId, 'road') ?? locationBackdrop('wildsEdge', 'road')} alt="" draggable={false} />
      {children}
    </div>
  );
}

interface WalkerProps {
  heroId: string;
  pathId?: string | null;
  /** Corner by corner; the first is where it stands to begin with. */
  path: readonly Spot[];
  /** The way it looks once there. */
  facing?: Way;
  /** Already there. */
  arrived?: boolean;
  alarmed?: boolean;
  inked?: boolean;
  /** Ground covered a second. */
  pace?: number;
  className?: string;
  figure?: Ref<HTMLSpanElement>;
  /** A Reader's standing picture, drawn in place of a hero. */
  reader?: string;
}

export function Walker({ heroId, pathId, path, facing = 'north', arrived = false, alarmed = false, inked = false, pace = PACE, className = '', figure, reader }: WalkerProps) {
  const last = path.length - 1;
  const [leg, setLeg] = useState(0);
  const now = arrived || prefersReducedMotion() ? last : leg;
  useEffect(() => {
    if (now >= last) return;
    // The first leg starts a frame after the walker is drawn where it stands.
    const timer = setTimeout(() => setLeg(now + 1), now === 0 ? 40 : legMs(path[now - 1], path[now], pace));
    return () => clearTimeout(timer);
  }, [now, last, pace]);
  const [there, setThere] = useState(last === 0);
  useEffect(() => {
    if (now < last || there) return;
    const timer = setTimeout(() => setThere(true), last > 0 && !arrived ? legMs(path[last - 1], path[last], pace) : 0);
    return () => clearTimeout(timer);
  }, [now, last, there]);
  const done = arrived || there || prefersReducedMotion();
  const way = done || now === 0 ? (done ? facing : wayOf(path[0], path[Math.min(1, last)])) : wayOf(path[now - 1], path[now]);
  const sheet = (pathId && walkerArt[pathId]) || walkerArt[heroId];
  const moving = !done && last > 0;
  const style = {
    ...at(path[now]),
    ...(moving && now > 0 ? { transitionDuration: `${legMs(path[now - 1], path[now], pace)}ms` } : { transitionDuration: '0ms' }),
  } as CSSProperties;
  return (
    <span ref={figure} className={`road-fig${alarmed ? ' is-alarmed' : ''}${inked ? ' is-taken' : ''} ${className}`} style={style}>
      <span className="road-hop">
        {reader ? (
          <img src={reader} alt="" draggable={false} className="road-tall" />
        ) : sheet ? (
          <span
            className={`road-walker is-${way}${moving ? ' is-walking' : ''}`}
            style={{ backgroundImage: `url(${sheet})`, ...(inked ? { filter: lookFilter(INKED_LOOK.id) } : {}) }}
          />
        ) : (
          <HeroPortrait heroId={heroId} pathId={pathId} className="road-big" look={inked ? INKED_LOOK.id : undefined} />
        )}
        {alarmed && <Alarm />}
      </span>
    </span>
  );
}

function Alarm() {
  return (
    <svg className="road-alarm" viewBox="0 0 13 14" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#22303a" d="M1 0h11v1h1v9h-1v1H8v1H7v1H6v-1H5v-1H1v-1H0V1h1z" />
      <path fill="#fff8e6" d="M1 1h11v9H7v1H6v-1H1z" />
      <path fill="#ff4e58" d="M5 2h3v3H7v1H6V5H5zM5 7h3v2H5z" />
    </svg>
  );
}

/** A Doodle leaps out from off the road. */
export function RoadDoodle({ heroId, spot, seed, late, here }: { heroId: string; spot: Spot; seed: string; late: boolean; here: boolean }) {
  return (
    <span className={`road-fig is-doodle${here ? '' : ' is-leaping'}${late ? ' is-late' : ''}`} style={at(spot)}>
      <HeroPortrait heroId={heroId} seed={seed} className="road-big" />
    </span>
  );
}

/** Someone the player can tap, over the figure standing there. */
export function RoadChoice({ spot, label, onTap, children }: { spot: Spot; label: string; onTap: () => void; children: ReactNode }) {
  return (
    <button
      className="road-choice"
      style={at(spot)}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
    >
      <span className="road-choice-plate">{children}</span>
    </button>
  );
}

/** Words at the foot of the road, the speaker's face beside them: Quill, unless named. */
export function RoadSpeech({ line, speech, on, more, by, children }: { by?: { name: string; face: string }; line: string; speech: Speech; on: boolean; more?: boolean; children?: ReactNode }) {
  return (
    <div className="qar-foot">
      <div className={`qar-bubble road-speech${on ? ' is-on' : ''}`}>
        <img src={by?.face ?? heroArt[apprenticeId('Fire')]} alt="" draggable={false} />
        <div>
          <b>{by?.name ?? APPRENTICE_NAME}</b>
          <SpokenLine line={line} count={speech.count} />
        </div>
        {more && <span className="qar-more" />}
      </div>
      {children}
    </div>
  );
}
