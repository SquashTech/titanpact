// The campaign's play data as tables (docs/telemetry.md): rows in, lines out.

import type { CampaignRow } from '../../src/app/campaignRecords';

interface FightData {
  fight: string;
  id: string | null;
  recommendedLevel: number | null;
  outcome: 'win' | 'loss' | 'giveUp';
  rounds: number;
  kos: number | null;
  repeat: boolean;
}

interface GateData {
  id: string;
  element: string;
  needs: number;
  has: number | null;
  verdict?: 'weak' | 'missing' | 'able';
}

const MINUTE = 60_000;
const BIG = ['guardian', 'reader', 'quill'];

const pct = (n: number, d: number): string => (d === 0 ? '—' : `${((100 * n) / d).toFixed(0)}%`);
const mean = (ns: readonly number[]): number | null => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null);
const median = (ns: readonly number[]): number | null => (ns.length ? [...ns].sort((a, b) => a - b)[Math.floor(ns.length / 2)] : null);
const fixed = (n: number | null, digits = 1): string => (n === null ? '—' : n.toFixed(digits));
const minutes = (ms: number | null): string => (ms === null ? '—' : `${(ms / MINUTE).toFixed(0)} min`);
const partyLevel = (row: CampaignRow): number => mean(row.party.map((e) => e.level)) ?? 0;
const placeOf = (row: CampaignRow): string => (row.chapter_no === null ? 'camp' : `ch ${row.chapter_no}${row.area === null ? '' : ` area ${row.area}`}`);

function grouped<T>(items: readonly T[], keyOf: (item: T) => string): [string, T[]][] {
  const out = new Map<string, T[]>();
  for (const item of items) out.set(keyOf(item), [...(out.get(keyOf(item)) ?? []), item]);
  return [...out].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }));
}

function table(title: string, head: readonly string[], rows: readonly (readonly (string | number)[])[]): string[] {
  if (rows.length === 0) return [];
  const all = [head, ...rows].map((row) => row.map(String));
  const widths = head.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  return ['', title, ...all.map((row) => `  ${row.map((cell, i) => cell.padEnd(widths[i])).join('  ')}`.trimEnd())];
}

/** First clears in the order they came, each with the play time since the one before it. */
function firstClears(rows: readonly CampaignRow[]): { row: CampaignRow; took: number | null }[] {
  const start = rows.find((r) => r.kind === 'start');
  let last = start?.data.fresh ? start.play_ms : null;
  return rows
    .filter((r) => r.kind === 'clear' && r.data.count === 1)
    .map((row) => {
      const took = last === null ? null : row.play_ms - last;
      last = row.play_ms;
      return { row, took };
    });
}

export function campaignReport(all: readonly CampaignRow[]): string[] {
  const campaigns = grouped(all, (r) => r.campaign_id).map(([, rows]) => [...rows].sort((a, b) => a.seq - b.seq));
  const out = [`${campaigns.length} campaigns from ${new Set(all.map((r) => r.player_id)).size} players`];

  out.push(
    ...table(
      'Where each campaign stands',
      ['player', 'played', 'chapters', 'party', 'last seen', 'stopped at', 'on'],
      campaigns
        .map((rows) => rows[rows.length - 1])
        .sort((a, b) => b.play_ms - a.play_ms)
        .map((last) => {
          const { screen, fight, id, round } = last.data as { screen?: string; fight?: string; id?: string | null; round?: number | null };
          const on = last.kind !== 'leave' ? `after a ${last.kind}` : fight ? `${fight}${id ? ` ${id}` : ''} fight, round ${round ?? 1}` : String(screen);
          return [last.player_id.slice(0, 8), minutes(last.play_ms), last.chapters_cleared, `Lv ${fixed(partyLevel(last), 0)}`, last.at.slice(0, 10), placeOf(last), on];
        })
    )
  );

  const clears = campaigns.flatMap(firstClears);
  out.push(
    ...table(
      'First clears (median play time)',
      ['', 'campaigns', 'since the last clear', 'spent there', 'into the campaign', 'party', 'recommended'],
      grouped(clears, ({ row }) => placeOf(row)).map(([place, group]) => [
        place,
        group.length,
        minutes(median(group.flatMap((c) => (c.took === null ? [] : [c.took])))),
        minutes(median(group.map((c) => c.row.area_ms))),
        minutes(median(group.map((c) => c.row.play_ms))),
        fixed(median(group.map((c) => partyLevel(c.row)))),
        fixed(median(group.map((c) => Number(c.row.data.recommendedLevel))), 0),
      ])
    )
  );

  const fights = campaigns.flatMap((rows) => rows.filter((r) => r.kind === 'fight')).map((row) => ({ row, data: row.data as unknown as FightData }));
  const count = (group: typeof fights, outcome: FightData['outcome']) => group.filter((f) => f.data.outcome === outcome).length;
  const tally = (group: typeof fights) => [group.length, count(group, 'win'), count(group, 'loss'), count(group, 'giveUp'), fixed(mean(group.map((f) => f.data.rounds)))];

  const first = fights.filter((f) => BIG.includes(f.data.fight) && !f.data.repeat);
  out.push(
    ...table(
      'Guardians, Readers and Quill, until each is first beaten',
      ['', 'tries', 'won', 'lost', 'gave up', 'rounds', 'campaigns', 'first try', 'party', 'recommended', 'gap when won', 'gap when not'],
      grouped(first, (f) => (f.data.fight === 'quill' ? `quill ${f.data.id}` : `${f.data.fight} ${placeOf(f.row)}`)).map(([name, group]) => {
        const each = grouped(group, (f) => f.row.campaign_id).map(([, own]) => own);
        const gap = (some: typeof fights) => fixed(mean(some.map((f) => partyLevel(f.row) - (f.data.recommendedLevel ?? 0))));
        return [
          name,
          ...tally(group),
          each.length,
          pct(each.filter((own) => own[0].data.outcome === 'win').length, each.length),
          fixed(mean(group.map((f) => partyLevel(f.row)))),
          fixed(mean(group.map((f) => f.data.recommendedLevel ?? 0)), 0),
          gap(group.filter((f) => f.data.outcome === 'win')),
          gap(group.filter((f) => f.data.outcome !== 'win')),
        ];
      })
    )
  );

  const rest = fights.filter((f) => !BIG.includes(f.data.fight));
  out.push(
    ...table(
      'Every other fight',
      ['', 'fought', 'won', 'lost', 'gave up', 'rounds', 'avg KOs'],
      grouped(rest, (f) => `${placeOf(f.row)} ${f.data.fight}`).map(([name, group]) => [name, ...tally(group), fixed(mean(group.flatMap((f) => (f.data.kos === null ? [] : [f.data.kos]))))])
    )
  );

  const repeats = campaigns.map((rows) => ({
    player: rows[0].player_id.slice(0, 8),
    clears: rows.filter((r) => r.kind === 'clear' && Number(r.data.count) > 1).length,
    nests: rows.filter((r) => r.kind === 'fight' && r.data.fight === 'nest').length,
    hours: rows[rows.length - 1].play_ms / (60 * MINUTE),
  }));
  out.push(...table('Going back for more', ['player', 'repeat clears', 'nest fights', 'nest fights an hour'], repeats.map((r) => [r.player, r.clears, r.nests, fixed(r.hours > 0 ? r.nests / r.hours : null)])));

  const gates = campaigns.flatMap((rows) =>
    grouped(
      rows.filter((r) => r.kind === 'gate' || r.kind === 'gateOpened'),
      (r) => `${r.chapter} ${(r.data as unknown as GateData).id}`
    ).map(([id, own]) => {
      const of = (verdict: string) => own.filter((r) => r.data.verdict === verdict);
      const opened = own.find((r) => r.kind === 'gateOpened');
      const weak = of('weak');
      return { id, weak, missing: of('missing'), opened, waited: weak.length > 0 && opened ? opened.play_ms - weak[0].play_ms : null };
    })
  );
  out.push(
    ...table(
      'Roadblocks',
      ['', 'campaigns', 'opened', 'met too weak', 'times', 'levels short', 'then opened', 'after', 'met without the element'],
      grouped(gates, (g) => g.id).map(([id, group]) => {
        const weak = group.filter((g) => g.weak.length > 0);
        const short = weak.map((g) => g.weak[0].data as unknown as GateData).map((d) => d.needs - (d.has ?? 0));
        return [
          id,
          group.length,
          group.filter((g) => g.opened).length,
          weak.length,
          weak.reduce((sum, g) => sum + g.weak.length, 0),
          fixed(mean(short)),
          pct(weak.filter((g) => g.opened).length, weak.length),
          minutes(median(weak.flatMap((g) => (g.waited === null ? [] : [g.waited])))),
          group.filter((g) => g.missing.length > 0).length,
        ];
      })
    )
  );
  return out;
}
