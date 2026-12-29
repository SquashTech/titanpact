import type { CSSProperties, ReactNode } from 'react';
import type { StatKey } from '../../engine/content';
import { statuses } from '../../data/statuses';
import { StatGlyph, STAT_COLORS } from './statIcons';
import { StatusGlyph, statusColor } from './statusIcons';
import { Explained } from './ExplainedKeyword';
import { fieldEffects } from '../../data/fieldEffects';
import { FieldGlyph } from './fieldIcons';
import { FIELD_EFFECT_DURATION_ROUNDS } from '../../engine/combat/fieldEffectEngine';
import { stageMultiplier, STAGE_LIMIT } from '../../engine/state';
import { getTypeColor } from '../combat/typeColors';

// The abbreviations the move rows print beside a stage; HP and MP stay words, being everywhere.
const STAT_WORDS: Record<string, StatKey> = { ATK: 'attack', DEF: 'defense', INT: 'intelligence', WIS: 'wisdom', SPD: 'speed' };

// Longest names first, so "Ice Shell" wins over a shorter name inside it.
const STATUS_BY_NAME = new Map(Object.values(statuses).map((def) => [def.name, def.id]));
const STATUS_NAMES = [...STATUS_BY_NAME.keys()].sort((a, b) => b.length - a.length);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const STATUS_PATTERN = new RegExp(STATUS_NAMES.map((n) => `\\b${escape(n)}\\b`).join('|'), 'g');
const FIELD_BY_NAME = new Map(Object.values(fieldEffects).map((def) => [def.name, def.id]));
const TERM_NAMES = [...STATUS_NAMES, ...[...FIELD_BY_NAME.keys()].filter((n) => !STATUS_BY_NAME.has(n))].sort((a, b) => b.length - a.length);
const PATTERN = new RegExp(
  `(${[...TERM_NAMES.map((n) => `\\b${escape(n)}\\b`), `\\b(?:${Object.keys(STAT_WORDS).join('|')})\\b(?:\\s*[▲▼]+)?`, '[▲▼]+'].join('|')})`,
  'g'
);
const STAT_TOKEN = /^([A-Z]{3})\s*([▲▼]*)$/;
// Between two stat tags the joining word goes: the tags sit side by side.
const JOINER = /^(?:\s*,?\s*(?:and|&)?\s*)$/;

/** The statuses a sentence names, in reading order, each at its first mention. */
export function statusMentions(text: string): { statusId: string; at: number }[] {
  const seen = new Set<string>();
  const out: { statusId: string; at: number }[] = [];
  for (const match of text.matchAll(STATUS_PATTERN)) {
    const statusId = STATUS_BY_NAME.get(match[0])!;
    if (seen.has(statusId)) continue;
    seen.add(statusId);
    out.push({ statusId, at: match.index ?? 0 });
  }
  return out;
}

/**
 * A rules sentence with the icons the move rows use set beside their words — a status by its
 * glyph and colour, a stat and its stage as one tag in the stat's colour, stage chevrons in their
 * colours — so reading the words is how the row's icons are learned. `glyphs: false` keeps only
 * the chevron colour, for a line whose own tile already draws the glyph; `tags: false` keeps a
 * stat as its glyph and word. A status, a field or a stat tag answers a tap with its rule unless `explain` is false.
 */
export function IconText({ text, glyphs = true, tags = true, explain = true }: { text: string; glyphs?: boolean; tags?: boolean; explain?: boolean }) {
  const out: ReactNode[] = [];
  let cursor = 0;
  let lastWasTag = false;
  for (const match of text.matchAll(PATTERN)) {
    const token = match[0];
    const at = match.index ?? 0;
    const stat = STAT_TOKEN.exec(token);
    const isTag = glyphs && tags && stat != null && STAT_WORDS[stat[1]] != null;
    const between = text.slice(cursor, at);
    if (isTag && lastWasTag && stat![2] && JOINER.test(between)) out.push(' ');
    else if (between) out.push(between);
    const key = `${at}`;
    if (isTag) {
      const style = { '--tag-color': STAT_COLORS[STAT_WORDS[stat![1]]] } as CSSProperties;
      const face = (
        <>
          <span className="stat-tag-word">{stat![1]}</span>
          {stat![2] && ` ${stat![2]}`}
        </>
      );
      out.push(
        explain ? (
          <Explained key={key} className="stat-tag" style={style} explain={statRule(STAT_WORDS[stat![1]], stat![2])}>{face}</Explained>
        ) : (
          <span key={key} className="stat-tag" style={style}>{face}</span>
        )
      );
    } else if (/^[▲▼]+$/.test(token)) {
      out.push(
        <span key={key} className={`icon-text-chevrons${token[0] === '▲' ? ' is-up' : ' is-down'}`}>
          {token}
        </span>
      );
    } else if (stat && STAT_WORDS[stat[1]]) {
      const word = glyphs ? (
        <span key={key} className="icon-text-term">
          <StatGlyph stat={STAT_WORDS[stat[1]]} className="icon-text-glyph" />
          {stat[1]}
        </span>
      ) : (
        stat[1]
      );
      out.push(word);
      if (stat[2]) {
        out.push(' ');
        out.push(
          <span key={`${key}-c`} className={`icon-text-chevrons${stat[2][0] === '▲' ? ' is-up' : ' is-down'}`}>
            {stat[2]}
          </span>
        );
      }
    } else if (!glyphs) {
      out.push(token);
    } else if (!STATUS_BY_NAME.has(token)) {
      const def = fieldEffects[FIELD_BY_NAME.get(token)!];
      const style = { color: getTypeColor(def.flavorType ?? 'Arcane') } as CSSProperties;
      const face = (
        <>
          <FieldGlyph fieldEffectId={def.id} className="icon-text-glyph" />
          <span className="icon-text-word">{token}</span>
        </>
      );
      out.push(
        explain ? (
          <Explained key={key} className="icon-text-term" style={style} explain={`${def.description} Lasts ${FIELD_EFFECT_DURATION_ROUNDS} rounds.`}>{face}</Explained>
        ) : (
          <span key={key} className="icon-text-term" style={style}>{face}</span>
        )
      );
    } else {
      const id = STATUS_BY_NAME.get(token)!;
      const style = { color: statusColor(id) } as CSSProperties;
      const face = (
        <>
          <StatusGlyph statusId={id} className="icon-text-glyph" />
          <span className="icon-text-word">{token}</span>
        </>
      );
      const rule = statuses[id]?.description;
      out.push(
        explain && rule ? (
          <Explained key={key} className="icon-text-term" style={style} explain={rule}>{face}</Explained>
        ) : (
          <span key={key} className="icon-text-term" style={style}>{face}</span>
        )
      );
    }
    lastWasTag = isTag && !!stat![2];
    cursor = at + token.length;
  }
  if (cursor < text.length) out.push(text.slice(cursor));
  return <>{gluePunctuation(out)}</>;
}

/** What each stat does, in a line. */
export const STAT_MEANINGS: Partial<Record<StatKey, string>> = {
  attack: 'Attack powers physical hits.',
  defense: 'Defense softens physical hits.',
  intelligence: 'Intelligence powers magical hits.',
  wisdom: 'Wisdom softens magical hits and strengthens heals.',
  speed: 'Speed decides who moves first in a round.',
};

/** A stat tag's bubble: what the stat does, then what its arrows do to it. */
function statRule(stat: StatKey, chevrons: string): string {
  const meaning = STAT_MEANINGS[stat] ?? '';
  if (!chevrons) return meaning;
  const up = chevrons[0] === '▲';
  const sign = up ? '×' : '÷';
  return `${meaning} Each ${up ? '▲' : '▼'} is a step ${up ? 'up' : 'down'}: ${sign}${stageMultiplier(1)}, ${sign}${stageMultiplier(2)}… to ${sign}${stageMultiplier(STAGE_LIMIT)}, for the rest of the fight.`;
}

/** A comma or stop after an icon term stays on the term's line, never wrapping alone. */
function gluePunctuation(parts: ReactNode[]): ReactNode[] {
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const next = parts[i + 1];
    const punct = typeof next === 'string' ? /^[,.;:!?)]+/.exec(next)?.[0] : undefined;
    if (punct && typeof part === 'object' && part !== null) {
      out.push(
        <span key={`glue-${i}`} className="icon-text-glue">
          {part}
          {punct}
        </span>
      );
      parts[i + 1] = (next as string).slice(punct.length);
      continue;
    }
    if (part !== '') out.push(part);
  }
  return out;
}
