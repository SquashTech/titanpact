import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { locations } from '../../data/locations';
import { goalMedals, readerMedals, type MedalFace, type NoteReward, type SketchbookMedal } from '../../data/sketchbookNotes';
import { gyms } from '../../data/gyms';
import { allCombatants } from '../../data/content';
import { boxJackpotAt, chapterChoice, dungeonOpen, type CampaignState } from '../../run/campaign';
import { boxPerFoe } from '../../run/campaignShop';
import { formsFor } from '../../run/campaignForms';
import { levelOf } from '../../run/growth';
import { formIdFor } from '../../run/progression';
import { boutOpen, boutWon } from '../../run/gyms';
import { claim, claimable, medalState, rewardOf, sketchPages, type MedalState, type SketchPage } from '../../run/sketchbook';
import { playSfx } from '../../audio/sfx';
import { getTypeColor } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, flyHome, pointIn, squashPunch } from '../shared/juice';
import { locationBackdrop } from '../shared/locationBackdrops';
import { readerPortrait } from '../shared/readerArt';
import { campaignIcon, type CampaignIconId } from './campaignIcons';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import './partyTab.css';
import './sketchbook.css';

type SketchbookMode = 'notes' | 'sketches';

const REWARD_ICONS: Record<NoteReward['kind'], CampaignIconId> = { paint: 'paint', candy: 'candy', box: 'essenceBox' };
/** The tab a reward is spent on: where it flies when claimed. */
const REWARD_TABS: Partial<Record<NoteReward['kind'], string>> = { paint: 'shop', candy: 'party' };

const tint = (type: string) => ({ '--el': getTypeColor(type) }) as CSSProperties;

function RewardFace({ reward }: { reward: NoteReward }) {
  return (
    <span className="cmp-sk-reward">
      <img src={campaignIcon(REWARD_ICONS[reward.kind])} alt="" draggable={false} />
      {(reward.kind !== 'box' || reward.count > 1) && <b>×{reward.count}</b>}
    </span>
  );
}

function Progress({ have, need }: { have: number; need: number }) {
  return (
    <span className="cmp-sk-bar">
      <i style={{ width: `${(have / need) * 100}%` }} />
      <b>
        {have} / {need}
      </b>
    </span>
  );
}

const gymOf = (medal: SketchbookMedal) => gyms.find((g) => `reader:${g.id}` === medal.id);

/** A Reader is a silhouette with no name until its gym opens. */
function isHidden(state: CampaignState, medal: SketchbookMedal): boolean {
  const gym = gymOf(medal);
  return !!gym && !boutOpen(state, gym, gym.bouts[0]) && !boutWon(state, gym.bouts[0]);
}

function Face({ state, face, won }: { state: CampaignState; face: MedalFace; won: number }) {
  if (face === 'strongest') {
    const best = state.roster.reduce((a, b) => (levelOf(b) > levelOf(a) ? b : a));
    return <HeroPortrait heroId={best.heroId} className="cmp-sk-face" pathId={formIdFor(best)} />;
  }
  if (face === 'evolved') {
    const starter = state.roster[0].heroId;
    return <HeroPortrait heroId={starter} className={`cmp-sk-face${won > 0 ? '' : ' is-shade'}`} pathId={formsFor(starter)[0]?.id} />;
  }
  if ('hero' in face) return <HeroPortrait heroId={face.hero} className="cmp-sk-face" look={null} />;
  if ('icon' in face) return <img className="cmp-sk-face is-icon" src={campaignIcon(face.icon as CampaignIconId)} alt="" draggable={false} />;
  const gym = gyms.find((g) => g.id === face.reader)!;
  const beaten = boutWon(state, gym.bouts[0]);
  return <img className={`cmp-sk-face is-reader${beaten ? '' : ' is-shade'}`} src={readerPortrait(gym.bouts[0].art)} alt="" draggable={false} />;
}

/** The Sketchbook two ways: the notes as medals, and a sticker page a chapter of every foe beaten. Both pay once, claimed here. */
export function SketchbookTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const waiting = claimable(state);
  const pageWaits = waiting.some((id) => id.startsWith('page:'));
  const noteWaits = waiting.some((id) => !id.startsWith('page:'));
  const [mode, setMode] = useState<SketchbookMode>(pageWaits && !noteWaits ? 'sketches' : 'notes');
  const [opened, setOpened] = useState<Record<string, number> | null>(null);

  const take = (id: string, e: MouseEvent<HTMLElement>) => {
    const paid = claim(state, id);
    if (paid.state === state) return;
    playSfx(paid.essence ? 'card.flip' : 'loot.twinkle');
    const reward = rewardOf(id)!;
    const root = e.currentTarget.closest<HTMLElement>('.cmp-home');
    const seat = root?.querySelector(`.cmp-tab[data-tab="${REWARD_TABS[reward.kind]}"] img`);
    if (root) burst(root, pointIn(e.currentTarget, root), '#ffc93c', 12);
    if (root && seat)
      void flyHome(root, campaignIcon(REWARD_ICONS[reward.kind]), pointIn(e.currentTarget, root), pointIn(seat, root), 40).then(() => seat.isConnected && squashPunch(seat, 0.6));
    onChange(paid.state);
    if (paid.essence) setOpened(paid.essence);
  };

  const modes: { id: SketchbookMode; label: string; waits: boolean }[] = [
    { id: 'notes', label: 'Notes', waits: noteWaits },
    { id: 'sketches', label: 'Sketches', waits: pageWaits },
  ];

  return (
    <div className="cmp-sk">
      <div className="cmp-party-modes" role="tablist">
        {modes.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={mode === m.id}
            className={`${mode === m.id ? 'is-on' : ''}${m.waits ? ' has-pip' : ''}`}
            onClick={() => {
              if (mode === m.id) return;
              playSfx('ui.tab');
              setMode(m.id);
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'notes' ? <Notes state={state} onTake={take} /> : <Sketches state={state} waiting={waiting} onTake={take} />}
      {opened && <EssenceBoxOpen essence={opened} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Nice!" onDone={() => setOpened(null)} />}
    </div>
  );
}

type Take = (id: string, e: MouseEvent<HTMLElement>) => void;

/** The medal to open on: one that waits to be paid, or the one nearest done. */
function firstPick(state: CampaignState): string {
  const all = [...goalMedals, ...readerMedals].map((m) => ({ id: m.id, at: medalState(state, m) }));
  const near = (s: MedalState) => (s.ready ? 2 : s.complete ? -1 : s.have / s.need);
  return all.reduce((a, b) => (near(b.at) > near(a.at) ? b : a)).id;
}

function Notes({ state, onTake }: { state: CampaignState; onTake: Take }) {
  const [picked, setPicked] = useState(() => firstPick(state));
  const medal = [...goalMedals, ...readerMedals].find((m) => m.id === picked)!;
  const at = medalState(state, medal);
  const hidden = isHidden(state, medal);
  const row = (m: SketchbookMedal) => {
    const s = medalState(state, m);
    const label = isHidden(state, m) ? `Reader of ${m.tint}` : s.note.name;
    return (
      <button
        key={m.id}
        className={`cmp-sk-medal${m.id === picked ? ' is-on' : ''}${s.ready ? ' is-ready' : ''}${s.complete ? ' is-complete' : ''}`}
        style={{ ...tint(m.tint), '--p': `${(s.have / s.need) * 100}%` } as CSSProperties}
        aria-label={label}
        aria-pressed={m.id === picked}
        onClick={(e) => {
          playSfx('ui.tab');
          squashPunch(e.currentTarget.firstElementChild!, 0.4);
          setPicked(m.id);
        }}
      >
        <span className="cmp-sk-ring">
          <span className="cmp-sk-disc">
            <Face state={state} face={m.face} won={s.won} />
          </span>
        </span>
        <span className="cmp-sk-steps">
          {m.noteIds.map((id, i) => (
            <i key={id} className={i < s.won ? 'is-won' : ''} />
          ))}
        </span>
      </button>
    );
  };
  return (
    <>
      <div className="cmp-sk-scroll">
        <h3 className="cmp-sk-head">Goals</h3>
        <div className="cmp-sk-medals">{goalMedals.map(row)}</div>
        <h3 className="cmp-sk-head">Readers</h3>
        <div className="cmp-sk-medals">{[...readerMedals].sort((a, b) => state.order.indexOf(gymOf(a)!.dungeonId) - state.order.indexOf(gymOf(b)!.dungeonId)).map(row)}</div>
      </div>
      <div className="cmp-sk-dock">
        <span className="cmp-sk-text">
          <b>{hidden ? '?' : at.note.name}</b>
          <span>{hidden ? `Beat the Reader of ${medal.tint}` : at.note.goal}</span>
          {!at.complete && <Progress have={at.have} need={at.need} />}
        </span>
        <Payout id={at.note.id} reward={at.note.reward} ready={at.ready} done={at.complete} onTake={onTake} />
      </div>
    </>
  );
}

function Payout({ id, reward, ready, done, onTake }: { id: string; reward: NoteReward; ready: boolean; done: boolean; onTake: Take }) {
  if (done)
    return (
      <span className="cmp-sk-done" aria-label="Claimed">
        ✓
      </span>
    );
  return (
    <>
      <RewardFace reward={reward} />
      {ready && (
        <button className="cmp-sk-claim" onClick={(e) => onTake(id, e)}>
          Claim
        </button>
      )}
    </>
  );
}

function Sketches({ state, waiting, onTake }: { state: CampaignState; waiting: readonly string[]; onTake: Take }) {
  const pages = sketchPages(state);
  const drawn = (id: string) => state.sketched.includes(id);
  const open = (page: SketchPage) => (dungeonOpen(state, page.dungeonId) && !chapterChoice(state)?.includes(page.dungeonId)) || page.sketches.some(drawn);
  const [at, setAt] = useState(() => {
    const ready = pages.findIndex((p) => waiting.includes(p.id));
    return ready >= 0 ? ready : Math.max(0, pages.map((p) => p.sketches.some(drawn)).lastIndexOf(true));
  });
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    const seat = el?.children[at] as HTMLElement | undefined;
    if (el && seat) el.scrollTo({ left: seat.offsetLeft - (el.clientWidth - seat.offsetWidth) / 2, behavior: 'smooth' });
  }, [at]);

  const page = pages[at];
  const ground = (p: SketchPage) => `url(${locationBackdrop(p.locationId, 'map') ?? ''})`;
  const doodles = page.sketches.filter((id) => id !== page.guardianId);
  const across = doodles.length <= 4 ? Math.max(3, doodles.length) : doodles.length <= 6 ? 3 : 4;
  const sticker = (id: string) => {
    const seen = drawn(id);
    const guardian = id === page.guardianId;
    return (
      <span
        key={id}
        className={`cmp-sk-sticker${seen ? '' : ' is-empty'}${guardian ? ' is-guardian' : ''}`}
        style={{ ...tint(allCombatants[id].types[0]), ...(guardian && seen ? { backgroundImage: ground(page) } : {}) }}
      >
        <HeroPortrait heroId={id} className="cmp-sk-sprite" look={null} />
        <span className="cmp-sk-name">{seen ? allCombatants[id].name : '?'}</span>
      </span>
    );
  };

  return (
    <>
      <div className="cmp-sk-strip" ref={strip}>
        {pages.map((p, i) => (
          <button
            key={p.id}
            className={`cmp-sk-chapter${i === at ? ' is-on' : ''}${waiting.includes(p.id) ? ' has-pip' : ''}`}
            style={open(p) ? { backgroundImage: ground(p) } : undefined}
            disabled={!open(p)}
            aria-label={open(p) ? locations[p.locationId].name : `Chapter ${p.chapter}`}
            onClick={() => {
              if (i === at) return;
              playSfx('card.flip');
              setAt(i);
            }}
          >
            {p.chapter}
          </button>
        ))}
      </div>
      <div className="cmp-sk-scroll">
        <section key={page.id} className="cmp-sk-album">
          <h3>{locations[page.locationId].name}</h3>
          {page.guardianId && sticker(page.guardianId)}
          <div className="cmp-sk-stickers" style={{ '--across': across } as CSSProperties}>
            {doodles.map(sticker)}
          </div>
          <footer className="cmp-sk-foot">
            {!state.claimed.includes(page.id) && <Progress have={page.sketches.filter(drawn).length} need={page.sketches.length} />}
            <Payout id={page.id} reward={rewardOf(page.id)!} ready={waiting.includes(page.id)} done={state.claimed.includes(page.id)} onTake={onTake} />
          </footer>
        </section>
      </div>
    </>
  );
}

/** The Sketchbook's tab stands once anything is sketched; a dot on it says something waits to be claimed. */
export function sketchbookOpen(state: CampaignState): boolean {
  return state.sketched.length > 0;
}

export function sketchbookWaiting(state: CampaignState): boolean {
  return claimable(state).length > 0;
}
