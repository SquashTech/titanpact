import { useState } from 'react';
import { locations } from '../../data/locations';
import { sketchbookNotes, type NoteReward } from '../../data/sketchbookNotes';
import { allCombatants } from '../../data/content';
import { boxJackpotAt, type CampaignState } from '../../run/campaign';
import { boxPerFoe } from '../../run/campaignShop';
import { claim, claimable, noteProgress, rewardOf, sketchPages } from '../../run/sketchbook';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { campaignIcon, type CampaignIconId } from './campaignIcons';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import './sketchbook.css';

const REWARD_ICONS: Record<NoteReward['kind'], CampaignIconId> = { paint: 'paint', candy: 'candy', eraser: 'eraser', box: 'essenceBox', bookmark: 'bookmark' };

function RewardFace({ reward }: { reward: NoteReward }) {
  return (
    <span className={`cmp-sk-reward is-${reward.kind}`}>
      <img src={campaignIcon(REWARD_ICONS[reward.kind])} alt="" draggable={false} />
      {reward.kind !== 'box' && <b>×{reward.count}</b>}
    </span>
  );
}

/** A page a chapter of every foe beaten there, and the notes: both pay once, claimed here. */
export function SketchbookTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const pages = sketchPages(state);
  const waiting = claimable(state);
  const [at, setAt] = useState(() => {
    const ready = pages.findIndex((p) => waiting.includes(p.id));
    if (ready >= 0) return ready;
    const last = pages.map((p) => p.sketches.some((id) => state.sketched.includes(id))).lastIndexOf(true);
    return Math.max(0, last);
  });
  const [opened, setOpened] = useState<Record<string, number> | null>(null);
  const page = pages[at];
  const readyAt = pages.map((p, i) => (waiting.includes(p.id) ? i : -1)).filter((i) => i >= 0);

  const take = (id: string) => {
    const paid = claim(state, id);
    if (paid.state === state) return;
    playSfx(paid.essence ? 'card.flip' : 'loot.twinkle');
    onChange(paid.state);
    if (paid.essence) setOpened(paid.essence);
  };

  const order = (id: string) => (waiting.includes(id) ? 0 : state.claimed.includes(id) ? 2 : 1);
  const notes = [...sketchbookNotes].sort((a, b) => order(a.id) - order(b.id));

  return (
    <div className="cmp-tab-page cmp-sk-page">
      <h2 className="cmp-title">Sketchbook</h2>
      {page && (
        <section className="cmp-sk-book">
          <header className="cmp-sk-head">
            <button className={`cmp-sk-turn${readyAt.some((i) => i < at) ? ' has-pip' : ''}`} aria-label="Previous page" disabled={at === 0} onClick={() => (playSfx('card.flip'), setAt(at - 1))}>
              ‹
            </button>
            <span className="cmp-sk-place">
              <span className="cmp-chapter">Chapter {page.chapter}</span>
              {locations[page.locationId]?.name}
            </span>
            <button className={`cmp-sk-turn${readyAt.some((i) => i > at) ? ' has-pip' : ''}`} aria-label="Next page" disabled={at === pages.length - 1} onClick={() => (playSfx('card.flip'), setAt(at + 1))}>
              ›
            </button>
          </header>
          <div className="cmp-sk-grid">
            {page.sketches.map((id) => {
              const drawn = state.sketched.includes(id);
              return (
                <span key={id} className={`cmp-sk-cell${drawn ? '' : ' is-unseen'}${id === page.guardianId ? ' is-guardian' : ''}`}>
                  <HeroPortrait heroId={id} className="cmp-sk-sprite" look={null} />
                  <span className="cmp-sk-name">{drawn ? allCombatants[id]?.name : '?'}</span>
                </span>
              );
            })}
          </div>
          <footer className="cmp-sk-foot">
            <RewardFace reward={rewardOf(page.id)!} />
            {waiting.includes(page.id) ? (
              <button className="cmp-sk-claim" onClick={() => take(page.id)}>
                Claim
              </button>
            ) : state.claimed.includes(page.id) ? (
              <span className="cmp-sk-done" aria-label="Claimed">
                ✓
              </span>
            ) : (
              <span className="cmp-sk-count">
                {page.sketches.filter((id) => state.sketched.includes(id)).length} / {page.sketches.length}
              </span>
            )}
          </footer>
        </section>
      )}

      <h3 className="cmp-subtitle">Notes</h3>
      <div className="cmp-sk-notes">
        {notes.map((note) => {
          const ready = waiting.includes(note.id);
          const done = state.claimed.includes(note.id);
          const { have, need } = noteProgress(state, note.when);
          return (
            <div key={note.id} className={`cmp-sk-note${ready ? ' is-ready' : ''}${done ? ' is-done' : ''}`}>
              <RewardFace reward={note.reward} />
              <span className="cmp-sk-note-text">
                <span className="cmp-sk-note-name">{note.name}</span>
                <span className="cmp-sk-note-goal">{note.goal}</span>
              </span>
              {ready ? (
                <button className="cmp-sk-claim" onClick={() => take(note.id)}>
                  Claim
                </button>
              ) : done ? (
                <span className="cmp-sk-done" aria-label="Claimed">
                  ✓
                </span>
              ) : need > 1 ? (
                <span className="cmp-sk-count">
                  {Math.min(have, need)} / {need}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      {opened && <EssenceBoxOpen essence={opened} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Nice!" onDone={() => setOpened(null)} />}
    </div>
  );
}

/** The Sketchbook's tab stands once anything is sketched; a dot on it says something waits to be claimed. */
export function sketchbookOpen(state: CampaignState): boolean {
  return state.sketched.length > 0;
}

export function sketchbookWaiting(state: CampaignState): boolean {
  return claimable(state).length > 0;
}
