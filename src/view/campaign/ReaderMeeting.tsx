// A Reader met at the fire of their own chapter's Rest, played out on the map's own land (docs/readers.md §4a).
// The figures are moved straight on the page each frame, as the map's are; React only draws who is here.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import type { Gym } from '../../data/gyms';
import { locations } from '../../data/locations';
import { INKED_LOOK } from '../../data/looks';
import { MEETINGS, QUILL_TELLS, type Emote, type MeetActor, type MeetBeat } from '../../data/readerMeetings';
import type { LocationMap } from '../../data/maps/types';
import { roadFrom, type Point } from '../../run/campaignMap';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { getTypeColor, getTypeColorRgb } from '../combat/typeColors';
import { shade, useGroundColor } from '../run/MapRoad';
import { burst, pointIn } from '../shared/juice';
import { HeroPortrait } from '../shared/HeroPortrait';
import { locationBackdrop } from '../shared/locationBackdrops';
import { lookFilter } from '../shared/looks';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { readerPortrait } from '../shared/readerArt';
import { walkerArt } from '../shared/walkerArt';
import { CampFire } from './CampFire';
import { drawArea } from './explore/land';
import { lands } from './explore/lands';
import { MARGIN } from './explore/sight';
import { QUILL, RoadSpeech } from './Road';
import { useSpoken } from './Spoken';
import './explore/explore.css';
import './ReaderMeeting.css';

const ZOOM = 1.35;
/** What the view rests on, and how high up the screen: the words stand over its foot. */
const FIRESIDE: Point = { x: -48, y: 0 };
const EYE = 0.44;
const PARTY: readonly Point[] = [{ x: 14, y: 14 }, { x: 50, y: 38 }, { x: 6, y: 54 }];
const QUILL_AT: Point = { x: 62, y: 4 };
const STEPS_OUT: Record<'reader' | 'hero', Point> = { reader: { x: -138, y: 12 }, hero: { x: 130, y: 20 } };
const ARRIVE_FROM = 300;
const PACE = 100;
const INK = '#2b2340';
const EMOTE_MS = 850;

type Way = 'south' | 'east' | 'west' | 'north';
interface Body extends Point {
  way: Way;
  path: Point[];
  pace: number;
  drawn: string;
}

const wayOf = (dx: number, dy: number): Way => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north');
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The place `far` along a road, and the corners on the way to it. */
function along(road: readonly Point[], far: number): Point[] {
  const out: Point[] = [];
  for (let i = 1; i < road.length && far > 0; i++) {
    out.push(road[i]);
    far -= gap(road[i - 1], road[i]);
  }
  return out.length > 0 ? out : [road[0]];
}
const endOf = (path: readonly Point[]) => path[path.length - 1];

interface Props {
  gym: Gym;
  /** The first Reader this campaign has met. */
  first: boolean;
  /** Quill still walks with the party. */
  quill: boolean;
  party: readonly RosterEntry[];
  map: LocationMap;
  /** The campfire the party has stopped at. */
  spotId: string;
  locationId: string;
  onDone: () => void;
}

export function ReaderMeeting({ gym, first, quill, party, map, spotId, locationId, onDone }: Props) {
  const meeting = MEETINGS[gym.id];
  const [tells] = useState(first && quill);
  const beats = useMemo<readonly MeetBeat[]>(() => [...(tells ? [{ say: QUILL_TELLS, by: 'quill' as const }] : []), ...(first && meeting.first ? [{ say: meeting.first }] : []), ...meeting.beats], [first, tells, meeting]);
  const fire = map.spots[spotId];
  const roads = useMemo(() => {
    const local = (points: readonly Point[]) => points.map((p) => ({ x: p.x - fire.x, y: p.y - fire.y }));
    return { up: local(roadFrom(map, spotId, 'boss')), down: local(roadFrom(map, spotId, 'camp')) };
  }, [map, spotId]);
  const crew = useMemo(() => party.filter((e) => !e.down).concat(party.filter((e) => e.down)).slice(0, PARTY.length), []);

  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const figures = useRef(new Map<string, HTMLElement>());
  const bodies = useRef(new Map<string, Body>());
  const eye = useRef<Point & { to: Point }>({ ...FIRESIDE, to: FIRESIDE });
  /** -1 while the party walks in. */
  const [index, setIndex] = useState(-1);
  const [inked, setInked] = useState(false);
  const [raining, setRaining] = useState(false);
  const [emote, setEmote] = useState<{ who: MeetActor; kind: Emote; n: number } | null>(null);
  const [shown, setShown] = useState({ reader: !!meeting.reader, hero: !!meeting.hero });
  /** The last thing said stays up while the next beats play. */
  const [line, setLine] = useState<{ say: string; by?: 'quill' } | null>(null);
  const beat = beats[index];
  const talking = !!beat && 'say' in beat;
  const speech = useSpoken(line?.say ?? null, talking);
  const crewKey = (i: number) => (i === 0 ? 'lead' : `crew${i}`);

  if (bodies.current.size === 0) {
    const put = (id: string, at: Point, way: Way) => bodies.current.set(id, { ...at, way, path: [], pace: PACE, drawn: '' });
    crew.forEach((_, i) => {
      const walk = along(roads.down, ARRIVE_FROM + i * 46);
      put(crewKey(i), endOf(walk), 'north');
      bodies.current.get(crewKey(i))!.path = [...[...walk].reverse().slice(1), PARTY[i]];
      bodies.current.get(crewKey(i))!.pace = 190;
    });
    if (tells) {
      const walk = along(roads.down, ARRIVE_FROM + 30);
      put('quill', endOf(walk), 'north');
      Object.assign(bodies.current.get('quill')!, { path: [...[...walk].reverse().slice(1), QUILL_AT], pace: 190 });
    }
    if (meeting.reader) put('reader', meeting.reader, 'east');
    if (meeting.hero) put('hero', meeting.hero, 'south');
  }

  const spotOf = (to: MeetActor | { up: number }): Point => (typeof to === 'string' ? bodies.current.get(to) ?? { x: 0, y: 0 } : endOf(along(roads.up, to.up)));
  const puff = (to: MeetActor | { up: number }, colour: string) => {
    const el = typeof to === 'string' ? figures.current.get(to) : null;
    if (!root.current || prefersReducedMotion()) return;
    const at = el ? pointIn(el, root.current) : screenOf(spotOf(to));
    burst(root.current, { x: at.x, y: at.y - 30 }, colour, 16);
  };
  const screenOf = (p: Point): Point => ({ x: root.current!.offsetWidth / 2 + (p.x - eye.current.x) * ZOOM, y: root.current!.offsetHeight * EYE + (p.y - eye.current.y) * ZOOM });
  const hop = (who: string, times = 1, high = 16) =>
    figures.current.get(who)?.querySelector('.xp-body')?.animate([{ translate: '0 0' }, { translate: `0 ${-high}px`, easing: 'ease-in' }, { translate: '0 0' }], { duration: 250, easing: 'ease-out', iterations: times });

  /** Does a beat, and says how long it holds the next one back; a line waits for a tap. `now` has it over at once. */
  const play = (b: MeetBeat, now: boolean): number => {
    if ('say' in b) {
      setLine(b);
      if (!now) hop(b.by ?? 'reader', 1, 7);
      return Infinity;
    }
    if ('walk' in b) {
      const body = bodies.current.get(b.walk)!;
      // Up the road from wherever it stands, never back to the fire first.
      const path = 'up' in b.to ? along(roads.up, b.to.up).filter((p, i, all) => i === all.length - 1 || gap(p, roads.up[0]) > gap(body, roads.up[0]) + 4) : [...b.to];
      if (now) Object.assign(body, endOf(path), { path: [] });
      else Object.assign(body, { path, pace: b.pace ?? PACE });
      return b.on ? 0 : path.reduce((sum, p, i) => sum + gap(i ? path[i - 1] : body, p), 0) / (b.pace ?? PACE) * 1000;
    }
    if ('look' in b) {
      const to = b.look === 'fire' ? FIRESIDE : spotOf(b.look);
      eye.current.to = b.look === 'fire' ? FIRESIDE : { x: to.x * 0.8, y: to.y };
      if (now) Object.assign(eye.current, eye.current.to);
      return 650;
    }
    if ('ink' in b) {
      setInked(true);
      if (!now) {
        playSfx('cast.Ink', { gain: 0.6 });
        puff('hero', INK);
      }
      return 750;
    }
    if ('rain' in b) {
      setRaining(b.rain);
      if (!now && b.rain) playSfx('wind.Water', { gain: 0.5 });
      return 350;
    }
    if ('appear' in b) {
      bodies.current.set(b.appear, { ...STEPS_OUT[b.appear], way: b.appear === 'reader' ? 'east' : 'west', path: [], pace: PACE, drawn: '' });
      setShown((s) => ({ ...s, [b.appear]: true }));
      if (!now) playSfx('loot.whoosh', { gain: 0.5 });
      return b.appear === 'reader' ? 500 : 0;
    }
    if (now) return 0;
    if ('hop' in b) {
      hop(b.hop, b.times);
      playSfx('ui.tap', { gain: 0.5 });
      return 250 * (b.times ?? 1) + 80;
    }
    if ('emote' in b) {
      setEmote((e) => ({ who: b.who, kind: b.emote, n: (e?.n ?? 0) + 1 }));
      if (b.emote === 'alarm') hop(b.who);
      playSfx(b.emote === 'alarm' ? 'ui.target' : 'ui.pick', { gain: 0.5 });
      return EMOTE_MS;
    }
    if ('puff' in b) {
      playSfx(b.colour === 'ink' ? 'cast.Ink' : `cast.${gym.element}` as Parameters<typeof playSfx>[0], { gain: 0.5 });
      puff(b.puff, b.colour === 'ink' ? INK : getTypeColor(gym.element));
      return 260;
    }
    if ('shake' in b) {
      playSfx('hit.quake', { gain: 0.6 });
      world.current?.parentElement?.animate([{ translate: '0 0' }, { translate: '-7px 4px' }, { translate: '6px -4px' }, { translate: '-4px 2px' }, { translate: '0 0' }], { duration: 320 });
      return 380;
    }
    return 'wait' in b ? b.wait : 0;
  };

  useEffect(() => {
    const still = prefersReducedMotion();
    if (index < 0) {
      const timer = setTimeout(() => setIndex(0), still ? 0 : ((ARRIVE_FROM + 60) / 190) * 1000);
      return () => clearTimeout(timer);
    }
    if (index >= beats.length) return onDone();
    const hold = play(beats[index], still);
    if (hold === Infinity) return;
    const timer = setTimeout(() => setIndex((i) => i + 1), still ? 0 : hold);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (!emote) return;
    const timer = setTimeout(() => setEmote(null), EMOTE_MS + 250);
    return () => clearTimeout(timer);
  }, [emote]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const all = bodies.current;
      const hero = all.get('hero');
      for (const [id, b] of all) {
        let left = prefersReducedMotion() ? Infinity : b.pace * dt;
        const moving = b.path.length > 0;
        while (b.path.length > 0 && left > 0) {
          const to = b.path[0];
          const away = gap(b, to);
          if (away > 0.5) b.way = wayOf(to.x - b.x, to.y - b.y);
          const part = away <= left ? 1 : left / away;
          b.x += (to.x - b.x) * part;
          b.y += (to.y - b.y) * part;
          left -= away;
          if (part === 1) b.path.shift();
        }
        // Whoever stands still watches whoever is on the move, or the one talking.
        if (!moving) {
          const at = id === 'reader' ? (hero?.path.length ? hero : all.get('lead')!) : hero?.path.length && id !== 'hero' ? hero : all.get('reader');
          if (at && at !== b && gap(at, b) > 4) b.way = wayOf(at.x - b.x, at.y - b.y);
        }
        const el = figures.current.get(id);
        if (!el) continue;
        const drawn = `road-walker is-${b.way}${moving ? ' is-walking' : ''}`;
        const sheet = el.querySelector<HTMLElement>('.road-walker');
        if (sheet && sheet.className !== drawn) sheet.className = drawn;
        el.style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px)`;
        el.style.zIndex = String(Math.round(b.y) + 1000);
      }
      const e = eye.current;
      const ease = prefersReducedMotion() ? 1 : Math.min(1, dt * 4.5);
      e.x += (e.to.x - e.x) * ease;
      e.y += (e.to.y - e.y) * ease;
      if (world.current && root.current) world.current.style.transform = `translate3d(${(root.current.offsetWidth / 2 - e.x * ZOOM).toFixed(2)}px, ${(root.current.offsetHeight * EYE - e.y * ZOOM).toFixed(2)}px, 0) scale(${ZOOM})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  /** On to the next thing said; whatever lay between is over at once. */
  const next = () => {
    if (talking && !speech.done) return speech.finish();
    for (const b of bodies.current.values()) {
      if (b.path.length > 0 && index < 0) Object.assign(b, endOf(b.path), { path: [] });
    }
    let i = index + 1;
    if (!talking) for (; i < beats.length && !('say' in beats[i]); i++) play(beats[i], true);
    if (!talking && beat && 'walk' in beat) play(beat, true);
    setIndex(i);
  };

  const land = lands[map.dungeonId]!;
  const area = useMemo(() => drawArea(map, land, fire.area), [map, land]);
  const ground = useGroundColor(locationBackdrop(locationId, 'map'));
  const vars = {
    '--tint': locations[locationId].tintRgb,
    '--road-ground': shade(ground, 0),
    '--road-ground-dark': shade(ground, -0.3),
    '--road-ground-mid': shade(ground, -0.18),
    '--road-ground-light': shade(ground, 0.18),
    '--el': getTypeColorRgb(gym.element),
  } as CSSProperties;
  const place = (id: string) => (el: HTMLElement | null) => void (el ? figures.current.set(id, el) : figures.current.delete(id));
  const over = (who: string) => emote?.who === who && <EmoteMark key={emote.n} kind={emote.kind} />;

  return (
    <div ref={root} className="cmp-screen xp-screen rmt" style={vars} onClick={next}>
      <div className="rmt-view">
        <div ref={world} className="xp-world">
          <div className="xp-ground" style={{ left: -fire.x - MARGIN, top: area.top - fire.y - MARGIN, width: map.width + MARGIN * 2, height: area.height + MARGIN * 2 }} />
          <div className="xp-land" style={{ left: -fire.x, top: area.top - fire.y }} dangerouslySetInnerHTML={{ __html: area.svg }} />
          <div className="xp-things">
            <span className="xp-spot" style={{ left: 0, top: 0, zIndex: 992 }}>
              <span className="xp-fire">
                <CampFire viewBox="66 236 36 24" />
              </span>
            </span>
            {shown.reader && (
              <span ref={place('reader')} className="xp-fig rmt-reader">
                <span className="xp-body">
                  <span className="road-walker is-east" style={{ backgroundImage: `url(${walkerArt[gym.bouts[0].art]})` }} />
                </span>
                {over('reader')}
              </span>
            )}
            {shown.hero && (
              <span ref={place('hero')} className={`xp-fig${inked ? ' rmt-inked' : ''}`}>
                <span className="xp-body">
                  <span className="road-walker is-south" style={{ backgroundImage: `url(${walkerArt[gym.signatureHeroId]})`, ...(inked ? { filter: lookFilter(INKED_LOOK.id) } : {}) }} />
                </span>
                {over('hero')}
              </span>
            )}
            {tells && (
              <span ref={place('quill')} className="xp-fig">
                <span className="xp-body">
                  <span className="road-walker is-north" style={{ backgroundImage: `url(${walkerArt[QUILL]})` }} />
                </span>
              </span>
            )}
            {crew.map((e, i) => {
              const form = formIdFor(e);
              const sheet = (form && walkerArt[form]) || walkerArt[e.heroId];
              return (
                <span key={e.rosterId} ref={place(crewKey(i))} className="xp-fig">
                  <span className="xp-body">{sheet ? <span className="road-walker is-north" style={{ backgroundImage: `url(${sheet})` }} /> : <HeroPortrait heroId={e.heroId} pathId={form} className="xp-big" />}</span>
                  {over(crewKey(i))}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <div className={`rmt-rain${raining ? ' is-on' : ''}`} aria-hidden="true" />
      <RoadSpeech by={line?.by === 'quill' ? undefined : { name: gym.reader, face: readerPortrait(gym.bouts[0].art), plate: getTypeColor(gym.element) }} line={line?.say ?? ''} speech={speech} on={talking} more={talking && speech.done} />
    </div>
  );
}

const MARK = { fill: '#ff4e58', stroke: 'none' } as const;
function EmoteMark({ kind }: { kind: Emote }) {
  return (
    <svg className="rmt-emote" viewBox="0 0 40 42" aria-hidden="true">
      <path d="M8 3 H32 Q37 3 37 8 V26 Q37 31 32 31 H25 L20 39 L15 31 H8 Q3 31 3 26 V8 Q3 3 8 3 Z" fill="#fffdf6" stroke="#233041" strokeWidth="3.4" strokeLinejoin="round" />
      {kind === 'alarm' && <path d="M17 7 H23 L22 19 H18 Z M17.4 22 H22.6 V27 H17.4 Z" {...MARK} />}
      {kind === 'heart' && <path d="M20 27 L11 18 Q7 12 12 9 Q17 7 20 12 Q23 7 28 9 Q33 12 29 18 Z" {...MARK} />}
      {kind === 'ask' && <path d="M14.5 13 Q14.5 8 20 8 Q26 8 26 13 Q26 16 20 18 V21 M20 25 V27" fill="none" stroke="#2f6fd0" strokeWidth="4" strokeLinecap="round" />}
      {kind === 'dots' && [11, 20, 29].map((x, i) => <circle key={x} cx={x} cy="17" r="3.2" fill="#233041" style={{ animationDelay: `${i * 0.15}s` }} />)}
    </svg>
  );
}
