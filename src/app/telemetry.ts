// Play data for playtesting, sent to Supabase (docs/telemetry.md): a row per roguelike run here, and the
// ends of the wire the campaign's own records use (useCampaignTelemetry.ts).
// The fight log rides localStorage beside the save, so a reloaded run keeps its fights; a
// finished run goes to an outbox and leaves only once the server has it, so offline play
// sends on the next launch.

import { createOutbox, type Row, type Store } from './outbox';

// Blank = telemetry off. The anon key is public by design; the table's policy only allows insert.
export const SUPABASE_URL: string = 'https://iojeparerflkdtmtppbj.supabase.co';
export const SUPABASE_ANON_KEY: string = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvamVwYXJlcmZsa2R0bXRwcGJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1Njc4NDYsImV4cCI6MjEwNzE0Mzg0Nn0.OLdTgrBElDjSQYi6M8BvZnpuSgabIBO85meweSNlRvs';

const PLAYER_KEY = 'titanpact.telemetry.player';
const RUN_KEY = 'titanpact.telemetry.run';
const OUTBOX_KEY = 'titanpact.telemetry.outbox';
const CAMPAIGN_OUTBOX_KEY = 'titanpact.telemetry.campaignOutbox';
const OUTBOX_CAP = 50;
/** About 400 KB full, so the save beside it always has room. */
const CAMPAIGN_CAP = 600;
const CAMPAIGN_BATCH = 40;

export const BUILD: string = __BUILD_SHA__;

export interface FightLog {
  act: number;
  node: string;
  outcome: 'win' | 'loss';
  rounds: number | null;
  /** The player's heroes knocked out at the fight's end. */
  playerKos: number;
  roster: { heroId: string; level: number }[];
  enemies: string[];
}

interface RunLog {
  runId: string;
  startedAt: number;
  cycle: number;
  drafted: string[];
  fights: FightLog[];
}

export interface RunSummary {
  outcome: 'win' | 'loss';
  cycle: number;
  actReached: number;
  encountersWon: number;
  durationMs: number | null;
  locationIds: string[];
  roster: { heroId: string; level: number; evolutionPathId: string | null; curseId?: string | null }[];
}

const enabled = (): boolean => SUPABASE_URL !== '' && SUPABASE_ANON_KEY !== '';
/** Only a deployed build records a campaign, so a dev server's never mixes with the playtesters'. */
export const campaignTelemetryOn: boolean = enabled() && BUILD !== 'dev';

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage unavailable — this run goes unrecorded. */
  }
}

export const localStore: Store = { read, write };

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function playerId(): string {
  const held = read<string>(PLAYER_KEY);
  if (held) return held;
  const id = newId();
  write(PLAYER_KEY, id);
  return id;
}

/** The pact sealed. A log still open from a run never finished goes out as abandoned. */
export function telemetryRunStarted(cycle: number, drafted: readonly string[]): void {
  if (!enabled()) return;
  const stale = read<RunLog>(RUN_KEY);
  if (stale) runOutbox.add(rowFor(stale, null));
  write(RUN_KEY, { runId: newId(), startedAt: Date.now(), cycle, drafted: [...drafted], fights: [] } satisfies RunLog);
  void flushTelemetry();
}

export function telemetryFight(fight: FightLog): void {
  if (!enabled()) return;
  const log = read<RunLog>(RUN_KEY);
  if (!log) return;
  write(RUN_KEY, { ...log, fights: [...log.fights, fight] });
}

export function telemetryRunEnded(summary: RunSummary): void {
  if (!enabled()) return;
  const log = read<RunLog>(RUN_KEY);
  if (!log) return;
  write(RUN_KEY, null);
  runOutbox.add(rowFor(log, summary));
  void flushTelemetry();
}

function rowFor(log: RunLog, summary: RunSummary | null): Record<string, unknown> {
  const lastAct = log.fights.length > 0 ? log.fights[log.fights.length - 1].act : 1;
  return {
    player_id: playerId(),
    run_id: log.runId,
    build: BUILD,
    started_at: new Date(log.startedAt).toISOString(),
    outcome: summary?.outcome ?? 'abandoned',
    cycle: summary?.cycle ?? log.cycle,
    act_reached: summary?.actReached ?? lastAct,
    encounters_won: summary?.encountersWon ?? log.fights.filter((fight) => fight.outcome === 'win').length,
    duration_ms: summary?.durationMs ?? null,
    location_ids: summary?.locationIds ?? null,
    drafted: log.drafted,
    roster: summary?.roster ?? null,
    fights: log.fights,
  };
}

/** The server's status, or null when it was not reached. `keepalive` lets a row outlive the page that sent it. */
async function post(table: string, body: Row | Row[], keepalive: boolean): Promise<number | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      keepalive,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(body),
    });
    return res.status;
  } catch {
    return null;
  }
}

// A roguelike run's row can outgrow what `keepalive` carries, so it goes without.
const runOutbox = createOutbox(localStore, { key: OUTBOX_KEY, cap: OUTBOX_CAP, batch: 1, send: ([row]) => post('runs', row, false) });
export const campaignOutbox = createOutbox(localStore, { key: CAMPAIGN_OUTBOX_KEY, cap: CAMPAIGN_CAP, batch: CAMPAIGN_BATCH, send: (rows) => post('campaign_events', rows, true) });

export async function flushTelemetry(): Promise<void> {
  if (enabled()) await runOutbox.flush();
}

if (typeof window !== 'undefined')
  window.addEventListener('online', () => {
    void flushTelemetry();
    if (campaignTelemetryOn) void campaignOutbox.flush();
  });
