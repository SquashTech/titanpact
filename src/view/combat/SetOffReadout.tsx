import type { CSSProperties } from 'react';
import { StatusGlyph, StatusPips, statusColor, statusTint } from '../shared/statusIcons';
import { stageText } from '../shared/statusFacts';
import { koLabel, type SetOffForecast } from './forecast';

/** What this cast does to the marks one foe holds (docs/element-verbs.md §3d): the mark and its count, then what each kind of set-off does there. */
export function SetOffReadout({ forecast, koChance }: { forecast: SetOffForecast; koChance?: number }) {
  const { statusId, stacks, amount, stages, mana } = forecast;
  const ko = koChance ? koLabel(koChance) : null;
  return (
    <span className={`setoff-readout${stacks === 0 ? ' is-empty' : ''}`} style={{ '--status-color': statusColor(statusId), '--status-tint': statusTint(statusId, 0.18) } as CSSProperties}>
      <span className="setoff-mark">
        <StatusGlyph statusId={statusId} />
        <StatusPips instance={{ statusId, magnitude: stacks }} />
      </span>
      {stacks === 0 && <span className="setoff-none">None here</span>}
      {amount > 0 && <span className="setoff-amount">−{amount} HP</span>}
      {stages.length > 0 && <span className="setoff-amount">{stageText(stages)}</span>}
      {mana > 0 && <span className="setoff-amount">Take {mana} Mana</span>}
      {ko && <span className={`forecast-ko ${ko === 'KO' ? 'is-sure' : 'is-maybe'}`}>{ko}</span>}
    </span>
  );
}
