import type { CSSProperties } from 'react';
import type { CombatState } from '../../engine/state';
import { allCombatants } from '../../data/content';
import { statuses } from '../../data/statuses';
import { HeroPortrait } from '../shared/HeroPortrait';
import { StatusGlyph } from '../shared/statusIcons';
import type { Beat, BeatPopup } from './buildBeats';
import { clashCards, MAX_CLASH_CARDS, type ClashCard } from './clash';
import './clash.css';

/** Figures a side stands when a beat has no caster. */
const MAX_TALLY_ROWS = 3;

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
        <b>{mark.className === 'popup-mana' && /^\+\d+$/.test(mark.text) ? `${mark.text} Mana` : mark.text}</b>
      </span>
    </span>
  );
}

/** The number, its verdict, and whatever came with it. */
function Result({ card }: { card: ClashCard }) {
  const { hit, marks } = card;
  const headless = !hit && marks.length > 0;
  const small = headless ? marks.slice(1) : marks;
  if (!hit && !headless) return null;
  return (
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
  );
}

function Card({ card, combat, playerSide, winding, index }: { card: ClashCard; combat: CombatState; playerSide: string; winding: boolean; index: number }) {
  const { heroId, formPathId, side } = combat.combatants[card.id];
  const { hit, marks, ko } = card;
  const quiet = !winding && !hit && marks.length === 0 && !ko;
  return (
    <div
      className={`clash-card${side === playerSide ? ' is-ally' : ' is-enemy'}${winding ? ' is-winding' : ' is-landed'}${hit ? ` hit-${hit.tone}` : ''}${ko ? ' is-ko' : ''}${quiet ? ' is-quiet' : ''}`}
      style={{ '--i': index } as CSSProperties}
    >
      <span className="clash-figure">
        <HeroPortrait heroId={heroId} pathId={formPathId} pose={hit && !winding ? 'hurt' : 'idle'} className="clash-portrait" />
        <span className="clash-name">{allCombatants[heroId]?.name}</span>
        {winding && <span className="clash-reticle" aria-hidden="true" />}
        {ko && !winding && <span className="clash-ko">KO!</span>}
      </span>
      {!winding && <Result card={card} />}
    </div>
  );
}

/** Lines about the action that belong to nobody on the panel. */
function Notes({ notes }: { notes: readonly string[] }) {
  if (notes.length === 0) return null;
  return (
    <span className="clash-notes">
      {notes.map((note, i) => (
        <span key={i} className="clash-note">
          {note}
        </span>
      ))}
    </span>
  );
}

/** A beat with nobody's number in it: the line on a plate, with the figures it is about. */
function Plate({ beat, combat, playerSide, bare = false }: { beat: Beat; combat: CombatState; playerSide: string; bare?: boolean }) {
  const about = beat.summonCombatantIds ?? beat.events.flatMap((e) => (e.type === 'ActionBlocked' || e.type === 'MoveGuarded' || e.type === 'Fainted' || e.type === 'Rested' ? [e.combatantId] : []));
  const figures = [...new Set(about)].filter((id) => combat.combatants[id]).slice(0, 2);
  const line = beat.bannerFocus ?? beat.banner;
  const down = beat.events.some((e) => e.type === 'ActionBlocked' || e.type === 'Fainted');
  const enemy = figures.length > 0 && combat.combatants[figures[0]].side !== playerSide;
  return (
    <div className={`clash-plate${down ? ' is-down' : ''}${enemy ? ' is-enemy' : ''}${figures.length > 0 ? '' : ' is-bare'}`}>
      {!bare && figures.map((id) => (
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
 * The console while a round plays. A move is a split: its caster (FightScreen's ActionStrip) on one side of the
 * slant and whoever it is aimed at on the other. The split is mounted with the declaration and stays for the
 * hit, so the reticle closes and the number lands in one picture. A beat with no caster is a tally: your side against theirs, a row a figure.
 */
export function ClashPanel({ beat, beatSeq, actionKey, combat, playerSide }: { beat: Beat; beatSeq: number; actionKey: string | null; combat: CombatState; playerSide: string }) {
  const action = actionKey ? beat.actionMove : undefined;
  const winding = !!beat.bannerMove;
  const cards = clashCards(beat, action?.targetIds ?? []).filter((c) => combat.combatants[c.id]);
  const told = cards.some((c) => c.hit || c.marks.length > 0);
  const useCards = (winding && cards.length > 0) || (told && beat.bannerFocusKind !== 'field' && !beat.summonCombatantIds && !(beat.bannerFocusKind === 'mana' && !action));
  const riders = beat.bannerRiders ?? [];
  const notes = [
    ...(beat.bannerNote ? [beat.bannerNote] : []),
    ...riders.filter((r) => !r.who).map((r) => (r.source && r.source !== r.text ? `${r.source}: ${r.text}` : r.text)),
  ].slice(0, 3);
  const allNotes = riders.slice(0, 5).map((r) => [r.source, r.who, r.text].filter(Boolean).join(' · '));
  const title = !winding && (!action || beat.bannerFocusKind === 'detonate') ? beat.bannerLead : undefined;

  if (action) {
    const own = useCards ? cards.find((c) => c.id === action.casterId) : undefined;
    const foes = useCards ? cards.filter((c) => c !== own).slice(0, MAX_CLASH_CARDS) : [];
    const friendly = foes.length > 0 && foes.every((c) => combat.combatants[c.id].side === combat.combatants[action.casterId].side);
    const solo = foes.length === 0;
    const ownTold = !!own && !winding && (!!own.hit || own.marks.length > 0 || own.ko);
    return (
      <div key={actionKey} className={`clash is-split${action.enemy ? ' is-from-enemy' : ''}${friendly ? ' is-friendly' : ''}${solo ? ' is-solo' : ''}`}>
        <span className="clash-ground" aria-hidden="true" />
        {title && useCards && <span className="clash-title">{title}</span>}
        {foes.length > 0 && (
          <div className={`clash-cards of-${foes.length}`}>
            {foes.map((card, i) => (
              <Card key={card.id} card={card} combat={combat} playerSide={playerSide} winding={winding} index={i} />
            ))}
          </div>
        )}
        {ownTold && (
          <span className={`clash-own${own.hit ? ` hit-${own.hit.tone}` : ''}`} style={{ '--i': 0 } as CSSProperties}>
            {own.ko && <span className="clash-ko">KO!</span>}
            <Result card={own} />
          </span>
        )}
        {!useCards && !winding && <Plate beat={beat} combat={combat} playerSide={playerSide} bare />}
        {!winding && <Notes notes={useCards ? notes : allNotes} />}
      </div>
    );
  }

  if (!useCards) {
    if (winding) return null;
    return (
      <div className="clash" key={beatSeq}>
        <Plate beat={beat} combat={combat} playerSide={playerSide} />
        <Notes notes={allNotes} />
        {beat.bannerMeta && <span className="clash-meta">{beat.bannerMeta}</span>}
      </div>
    );
  }
  const sides = [true, false]
    .map((ally) => ({ ally, cards: cards.filter((c) => (combat.combatants[c.id].side === playerSide) === ally).slice(0, MAX_TALLY_ROWS) }))
    .filter((side) => side.cards.length > 0);
  return (
    <div className={`clash is-tally${sides.length > 1 ? ' is-both' : sides[0]?.ally === false ? ' is-enemy-only' : ''}${title ? ' has-title' : ''}`} key={beatSeq}>
      <span className="clash-ground" aria-hidden="true" />
      {title && <span className="clash-tally-title">{title}</span>}
      {sides.map((side) => (
        <div key={String(side.ally)} className={`clash-tally-side of-${side.cards.length}${side.ally ? '' : ' is-far'}`}>
          {side.cards.map((card, i) => (
            <Card key={card.id} card={card} combat={combat} playerSide={playerSide} winding={winding} index={i} />
          ))}
        </div>
      ))}
      <Notes notes={notes} />
    </div>
  );
}
