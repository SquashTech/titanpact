import type { CSSProperties, ReactNode } from 'react';
import type { CombatState } from '../../engine/state';
import { allCombatants } from '../../data/content';
import { statuses } from '../../data/statuses';
import { HeroPortrait } from '../shared/HeroPortrait';
import { StatusGlyph } from '../shared/statusIcons';
import type { Beat, BeatPopup } from './buildBeats';
import { clashCards, MAX_CLASH_CARDS, type ClashCard } from './clash';
import './clash.css';

const STATUS_ID_BY_NAME = new Map(Object.entries(statuses).map(([id, def]) => [def.name ?? id, id]));

/** The colour family a mark wears, off the popup it repeats on the figure. */
function markTone(className: string): string {
  if (/heal|renew/.test(className)) return 'heal';
  if (/buff|ceiling/.test(className) && !/debuff/.test(className)) return 'buff';
  if (/debuff|floor/.test(className)) return 'debuff';
  if (/mana/.test(className)) return 'mana';
  if (/shield/.test(className)) return 'shield';
  if (/status|haunt/.test(className)) return 'status';
  if (/rune/.test(className)) return 'rune';
  return 'hurt';
}

function Mark({ mark, lead = false }: { mark: BeatPopup; lead?: boolean }) {
  const glyph = mark.glyph ?? STATUS_ID_BY_NAME.get(mark.text);
  return (
    <span className={`clash-mark tone-${markTone(mark.className)}${lead ? ' is-lead' : ''}${lead && mark.text.length > 9 ? ' is-long' : ''}`}>
      {mark.source && <small>{mark.source}</small>}
      <span className="clash-mark-body">
        {glyph && statuses[glyph] && <StatusGlyph statusId={glyph} className="clash-mark-glyph" />}
        <b>{mark.text}</b>
      </span>
    </span>
  );
}

function Card({ card, enemy, winding, heroId, pathId, index }: { card: ClashCard; enemy: boolean; winding: boolean; heroId: string; pathId?: string; index: number }) {
  const { hit, marks, ko } = card;
  const headless = !hit && marks.length > 0;
  const small = headless ? marks.slice(1) : marks;
  const quiet = !winding && !hit && marks.length === 0 && !ko;
  const tone = hit ? ` hit-${hit.tone}` : headless ? ` mark-${markTone(marks[0].className)}` : '';
  return (
    <div
      className={`clash-card${enemy ? ' is-enemy' : ' is-ally'}${winding ? ' is-winding' : ' is-landed'}${tone}${ko ? ' is-ko' : ''}${quiet ? ' is-quiet' : ''}`}
      style={{ '--i': index } as CSSProperties}
    >
      <span className="clash-figure">
        <HeroPortrait heroId={heroId} pathId={pathId} pose={hit && !winding ? 'hurt' : 'idle'} className="clash-portrait" />
        <span className="clash-name">{allCombatants[heroId]?.name}</span>
        {winding && <span className="clash-reticle" aria-hidden="true" />}
        {ko && !winding && <span className="clash-ko">KO!</span>}
      </span>
      {!winding && !quiet && (
        <span className="clash-result">
          {hit && (
            <span className="clash-burst">
              <span className="clash-burst-star" aria-hidden="true" />
              <b className="clash-number">{hit.amount}</b>
              {hit.count > 1 && <small className="clash-count">×{hit.count}</small>}
            </span>
          )}
          {hit?.tag && <span className="clash-tag">{hit.tag}</span>}
          {headless && <Mark mark={marks[0]} lead />}
          {small.length > 0 && (
            <span className="clash-marks">
              {small.slice(0, 4).map((mark, i) => (
                <Mark key={i} mark={mark} />
              ))}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

/** A beat with nobody's number in it: the line on a plate, with the figures it is about. */
function Plate({ beat, combat, playerSide }: { beat: Beat; combat: CombatState; playerSide: string }) {
  const about = beat.summonCombatantIds ?? beat.events.flatMap((e) => (e.type === 'ActionBlocked' || e.type === 'MoveGuarded' || e.type === 'Fainted' || e.type === 'Rested' ? [e.combatantId] : []));
  const figures = [...new Set(about)].filter((id) => combat.combatants[id]).slice(0, 2);
  const line = beat.bannerFocus ?? beat.banner;
  const down = beat.events.some((e) => e.type === 'ActionBlocked' || e.type === 'Fainted');
  const enemy = figures.length > 0 && combat.combatants[figures[0]].side !== playerSide;
  return (
    <div className={`clash-plate${down ? ' is-down' : ''}${enemy ? ' is-enemy' : ''}${figures.length > 0 ? '' : ' is-bare'}`}>
      {figures.map((id) => (
        <HeroPortrait key={id} heroId={combat.combatants[id].heroId} pathId={combat.combatants[id].formPathId} pose={down ? 'hurt' : 'idle'} className="clash-plate-figure" />
      ))}
      <span className="clash-plate-words">
        {beat.bannerLead && <small>{beat.bannerLead}</small>}
        <b className={line.length > 22 ? 'is-long' : ''}>{line}</b>
        {beat.bannerTag && <span className="clash-tag">{beat.bannerTag}</span>}
      </span>
    </div>
  );
}

/**
 * The console while a round plays. The cards are mounted with the declaration and stay for the hit,
 * so the wind-up and what it does are one picture: the reticle closes, then the number lands on it.
 */
export function ClashPanel({ beat, beatSeq, actionKey, combat, playerSide }: { beat: Beat; beatSeq: number; actionKey: string | null; combat: CombatState; playerSide: string }) {
  const action = beat.actionMove;
  const winding = !!beat.bannerMove;
  const cards = clashCards(beat, actionKey ? action!.targetIds : []).filter((c) => combat.combatants[c.id]);
  const told = cards.some((c) => c.hit || c.marks.length > 0);
  const useCards = (winding && cards.length > 0) || (told && beat.bannerFocusKind !== 'field' && !beat.summonCombatantIds && !(beat.bannerFocusKind === 'mana' && !action));
  const shown = cards.slice(0, MAX_CLASH_CARDS);
  const notes: ReactNode[] = [];
  if (useCards && !winding) {
    if (beat.bannerNote) notes.push(beat.bannerNote);
    for (const rider of beat.bannerRiders ?? []) if (!rider.who) notes.push(rider.source && rider.source !== rider.text ? `${rider.source}: ${rider.text}` : rider.text);
  }
  const title = useCards && !winding && (!action || beat.bannerFocusKind === 'detonate') ? beat.bannerLead : undefined;

  if (!useCards) {
    if (winding) return null;
    return (
      <div className="clash" key={beatSeq}>
        <Plate beat={beat} combat={combat} playerSide={playerSide} />
        {beat.bannerRiders && (
          <span className="clash-notes">
            {beat.bannerRiders.slice(0, 5).map((rider, i) => (
              <span key={i} className="clash-note">
                {[rider.source, rider.who, rider.text].filter(Boolean).join(' · ')}
              </span>
            ))}
          </span>
        )}
        {beat.bannerMeta && <span className="clash-meta">{beat.bannerMeta}</span>}
      </div>
    );
  }
  return (
    <div className="clash" key={actionKey ?? beatSeq}>
      {title && <span className="clash-title">{title}</span>}
      <div className={`clash-cards of-${shown.length}`}>
        {shown.map((card, i) => (
          <Card
            key={card.id}
            card={card}
            index={i}
            winding={winding}
            enemy={combat.combatants[card.id].side !== playerSide}
            heroId={combat.combatants[card.id].heroId}
            pathId={combat.combatants[card.id].formPathId}
          />
        ))}
      </div>
      {notes.length > 0 && (
        <span className="clash-notes">
          {notes.slice(0, 3).map((note, i) => (
            <span key={i} className="clash-note">
              {note}
            </span>
          ))}
        </span>
      )}
      {beat.bannerMeta && <span className="clash-meta">{beat.bannerMeta}</span>}
    </div>
  );
}
