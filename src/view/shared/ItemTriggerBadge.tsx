import { useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { canvasPoint, overlayHost } from './overlayHost';
import type { ItemTrigger, PassiveDefinition, StatKey } from '../../engine/content';
import type { EquipmentDefinition } from '../../run/equipment';
import { statuses } from '../../data/statuses';
import { passives } from '../../data/passives';
import { MoveKindGlyph, StatGlyph, STAT_COLORS } from './statIcons';
import { KeywordGlyph } from './keywordIcons';
import { StatusGlyph, statusColor } from './statusIcons';
import { STAT_LABELS } from './StatBars';
import { triggerPhrase } from './itemTriggerText';
import '../combat/activeItems.css';

interface Badge {
  glyph: ReactNode;
  label: string;
  count: number;
  tint?: string;
}

const statusName = (id: string) => statuses[id]?.name ?? id;

/** An item trigger as a keyword: a glyph, one or two words, and the count it wants. */
export function itemTriggerBadge(trigger: ItemTrigger): Badge {
  const { condition, count } = trigger;
  const wanted = condition.eventFieldEquals ?? {};
  const stat = wanted.stat as StatKey | undefined;
  if (trigger.stepsFrom === 'manaSpent') return { glyph: <StatGlyph stat="manaPool" tone="inherit" />, label: `Spend ${count} Mana`, count: 1, tint: STAT_COLORS.manaPool };
  if (trigger.spread) return { glyph: <KeywordGlyph keyword="hit" />, label: 'Hit Both', count };
  switch (trigger.hook) {
    case 'DamageDealt': {
      if (condition.targetsOwner) return { glyph: <KeywordGlyph keyword="struck" />, label: 'Struck', count };
      if (condition.finishingBlow) return { glyph: <KeywordGlyph keyword="takedown" />, label: 'Takedown', count };
      const category = wanted.category as 'physical' | 'magical' | undefined;
      return category
        ? { glyph: <MoveKindGlyph kind={category} />, label: 'Hit', count, tint: `var(--${category})` }
        : { glyph: <KeywordGlyph keyword="hit" />, label: 'Hit', count };
    }
    case 'StatusApplied': {
      const ids = trigger.statusIds ?? [String(wanted.statusId)];
      const self = trigger.statusIds && condition.subjectRole !== 'source';
      return { glyph: <StatusGlyph statusId={ids[0]} />, label: self ? `${statusName(ids[0])} Self` : ids.map(statusName).join(' / '), count, tint: statusColor(ids[0]) };
    }
    case 'StatChanged': {
      const glyph = stat ? <StatGlyph stat={stat} tone="inherit" /> : <span className="item-kw-arrow">{condition.eventFieldNegative ? '▼' : '▲'}</span>;
      const tint = stat ? STAT_COLORS[stat] : undefined;
      if (condition.eventFieldNegative) return { glyph, label: stat ? `Lower ${STAT_LABELS[stat]}` : 'Lower Foe', count, tint };
      if (condition.relativeTo === 'ally') return { glyph, label: 'Raise Ally', count, tint };
      return { glyph, label: stat ? `Raise ${STAT_LABELS[stat]}` : 'Raise', count, tint };
    }
    case 'Healed':
      return { glyph: <KeywordGlyph keyword="healed" />, label: 'Heal', count, tint: STAT_COLORS.hp };
    case 'Fainted':
      return { glyph: <KeywordGlyph keyword="fall" />, label: 'Foe Falls', count };
    case 'SwitchedIn':
      return { glyph: <KeywordGlyph keyword="enter" />, label: 'Enter', count };
    default:
      return { glyph: <KeywordGlyph keyword="hit" />, label: 'Act', count };
  }
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/** A keyword the player can tap: the card under it never hears the tap, and a bubble says the rule in full. */
function Explained({ className, style, explain, children }: { className: string; style?: CSSProperties; explain: string; children: ReactNode }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const open = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const host = overlayHost();
    const { x, y } = canvasPoint(rect.left + rect.width / 2, rect.bottom);
    setAt({ x: Math.max(110, Math.min(host.offsetWidth - 110, x)), y: y + 6 });
  };
  return (
    <>
      <span
        role="button"
        tabIndex={0}
        className={`${className} is-tappable`}
        style={style}
        aria-label={explain}
        data-sfx="none"
        onPointerDown={stop}
        onPointerUp={stop}
        onClick={(e) => {
          e.stopPropagation();
          open(e.currentTarget);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          e.stopPropagation();
          open(e.currentTarget);
        }}
      >
        {children}
      </span>
      {at &&
        createPortal(
          <span className="item-kw-explain-catcher" onPointerDown={(e) => { e.stopPropagation(); setAt(null); }}>
            <span className="item-kw-explain" style={{ left: at.x, top: at.y }}>{explain}</span>
          </span>,
          overlayHost(),
        )}
    </>
  );
}

function KeywordPill({ badge, explain }: { badge: Badge; explain: string }) {
  return (
    <Explained className="item-kw" style={badge.tint ? ({ '--item-kw-color': badge.tint } as CSSProperties) : undefined} explain={explain}>
      <span className="item-kw-glyph">{badge.glyph}</span>
      {badge.label}
      {badge.count > 1 && <span className="item-kw-count">×{badge.count}</span>}
    </Explained>
  );
}

const ONCE = (
  <Explained className="item-kw is-once" explain="It can fire only once a fight.">
    Once
  </Explained>
);

/** What fills an item, then an arrow, then what it does. */
export function ItemTriggerLine({ trigger, children }: { trigger: ItemTrigger; children: ReactNode }) {
  return (
    <span className="item-trigger-line">
      <KeywordPill badge={itemTriggerBadge(trigger)} explain={`Fires on its own once the hero ${triggerPhrase(trigger)}.`} />
      <span className="item-kw-then" aria-hidden="true">➜</span>
      {children}
    </span>
  );
}

const share = (value: number) => (value === 0.5 ? '½' : value === 0.25 ? '¼' : `${Math.round(value * 100)}%`);

/** A locket's passive read as a keyword line, when its trigger and payoff are the shapes a locket uses. */
function locketParts(passive: PassiveDefinition): { badge: Badge; gain: string; gainTint: string; once: boolean } | null {
  const r = passive.reactive;
  if (!r) return null;
  const c = r.condition;
  const badge: Badge | null =
    c.crossesHpBelow !== undefined
      ? { glyph: <StatGlyph stat="hp" tone="inherit" />, label: `Below ${share(c.crossesHpBelow)} HP`, count: 1, tint: STAT_COLORS.hp }
      : c.ownerManaBelow !== undefined
        ? { glyph: <StatGlyph stat="manaPool" tone="inherit" />, label: `Below ${share(c.ownerManaBelow)} Mana`, count: 1, tint: STAT_COLORS.manaPool }
        : null;
  const raw = 'amount' in r.effect ? r.effect.amount : undefined;
  const amount = typeof raw === 'object' ? raw : undefined;
  const gain =
    r.effect.kind === 'heal' && amount?.kind === 'percentMaxHp'
      ? { gain: `+${Math.round(amount.value * 100)}% HP`, gainTint: STAT_COLORS.hp }
      : r.effect.kind === 'manaGrant' && amount?.kind === 'percentMaxMana'
        ? { gain: `+${Math.round(amount.value * 100)}% Mana`, gainTint: STAT_COLORS.manaPool }
        : null;
  if (!badge || !gain) return null;
  return { badge, ...gain, once: Boolean(r.oncePerFight) };
}

const SHARE_WORDS: Record<number, string> = { 0.5: 'half', 0.25: 'a quarter of' };
const shareWords = (value: number) => SHARE_WORDS[value] ?? `${Math.round(value * 100)}% of`;
const WHEN: Partial<Record<string, string>> = { SwitchedIn: 'takes the field', RoundEnded: 'ends a round' };

/** A locket's rule in full, read off its passive: when it waits for, and what it gives. */
function locketExplain(passive: PassiveDefinition): string {
  const r = passive.reactive!;
  const parts = locketParts(passive)!;
  const once = r.oncePerFight ? 'Once a fight, w' : 'W';
  const pct = parts.gain.match(/\d+/)?.[0] ?? '';
  if (r.condition.crossesHpBelow !== undefined) return `${once}hen this hero falls under ${shareWords(r.condition.crossesHpBelow)} its HP, it heals ${pct}% of its max HP.`;
  const when = [r, passive.alsoReactive].flatMap((x) => (x && WHEN[x.hook] ? [WHEN[x.hook]] : [])).join(' or ') || 'acts';
  return `${once}hen this hero ${when} with under ${shareWords(r.condition.ownerManaBelow ?? 0)} its Mana, it regains ${pct}% of it.`;
}

/** The one passive an item grants, if it reads as a locket line. */
export function locketPassiveOf(item: EquipmentDefinition): PassiveDefinition | null {
  const ids = item.grantsPassiveIds ?? [];
  if (ids.length !== 1 || item.active) return null;
  const passive = passives[ids[0]];
  return passive && locketParts(passive) ? passive : null;
}

/** A locket as one line: the moment it waits for, an arrow, what it gives back, and Once. */
export function LocketFace({ item }: { item: EquipmentDefinition }) {
  const passive = locketPassiveOf(item);
  const parts = passive && locketParts(passive);
  if (!parts) return null;
  return (
    <span className="active-item-face">
      <span className="item-trigger-line">
        <KeywordPill badge={parts.badge} explain={locketExplain(passive)} />
        <span className="item-kw-then" aria-hidden="true">➜</span>
        <span className="item-kw-gain" style={{ '--item-kw-color': parts.gainTint } as CSSProperties}>{parts.gain}</span>
        {parts.once && ONCE}
      </span>
    </span>
  );
}
