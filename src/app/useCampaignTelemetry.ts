// Watches the campaign screens and records them. The rules never know: what the state shows is read by
// comparing it with the one before, and only a fight's end has to be told.

import { useEffect, useRef } from 'react';
import { rosterHeroes } from '../data/content';
import type { CombatState } from '../engine/state';
import type { CampaignState } from '../run/campaign';
import { addTime, changesBetween, fightEvent, leaveEvent, newLog, placeNow, rowFor, startEvent, type CampaignEvent, type CampaignLog, type FightOutcome, type FightSource } from './campaignRecords';
import { BUILD, campaignOutbox, campaignTelemetryOn, localStore, newId, playerId } from './telemetry';

const LOG_KEY = 'titanpact.telemetry.campaign';
const BANK_MS = 30_000;
/** Put away again this soon on the same screen, it is the same leaving. */
const SAME_LEAVE_MS = 10_000;

export interface CampaignRecorder {
  /** A round waiting on the player: how far a fight given up had got. */
  onCommandPhase: (snapshot: { state: CombatState }) => void;
  /** Call before the campaign takes the result, so the party is recorded as it fought. */
  fightEnded: (outcome: FightOutcome, combat?: CombatState) => void;
}

/** A record that can't be made is dropped: it never stops the game. */
function quietly(record: () => void): void {
  try {
    record();
  } catch (error) {
    console.warn('Play data not recorded', error);
  }
}

export function useCampaignTelemetry(state: CampaignState | null, screen: string, source: FightSource | null): CampaignRecorder {
  const now = useRef({ state, screen, source });
  now.current = { state, screen, source };
  /** The state already compared, whose place the running time belongs to. */
  const seen = useRef<CampaignState | null>(null);
  const span = useRef<number | null>(null);
  const round = useRef<number | null>(null);
  const left = useRef<{ screen: string; playMs: number } | null>(null);

  /** The log of the campaign being played, with the time since last asked added. */
  const bank = (of: CampaignState): CampaignLog => {
    const held = localStore.read<CampaignLog>(LOG_KEY);
    const at = Date.now();
    // Longer than the timer allows is a device that slept with the game open.
    const ms = span.current === null ? 0 : Math.min(at - span.current, 2 * BANK_MS);
    if (span.current !== null) span.current = at;
    if (held?.seed === of.seed) return addTime(held, placeNow(seen.current ?? of), ms);
    const { log, row } = rowFor(newLog(of, newId()), of, startEvent(of), { playerId: playerId(), build: BUILD, now: at });
    campaignOutbox.add(row);
    return log;
  };
  const record = (of: CampaignState, events: CampaignEvent[]) => {
    let log = bank(of);
    for (const event of events) {
      const next = rowFor(log, of, event, { playerId: playerId(), build: BUILD, now: Date.now() });
      log = next.log;
      campaignOutbox.add(next.row);
    }
    localStore.write(LOG_KEY, log);
    if (events.length > 0) void campaignOutbox.flush();
    return log;
  };

  useEffect(() => {
    if (!campaignTelemetryOn || !state) return;
    quietly(() => {
      const before = seen.current;
      const [was, is] = [before && placeNow(before), placeNow(state)];
      const events = before ? changesBetween(before, state, rosterHeroes) : [];
      if (before?.seed !== state.seed || events.length > 0 || was?.chapter !== is?.chapter || was?.area !== is?.area) record(state, events);
    });
    seen.current = state;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    if (!campaignTelemetryOn) return;
    const visible = () => document.visibilityState === 'visible';
    span.current = visible() ? Date.now() : null;
    void campaignOutbox.flush();

    const leave = () => {
      const { state: of, screen: on, source: fight } = now.current;
      if (of && span.current !== null) quietly(() => {
        const log = record(of, []);
        if (left.current?.screen !== on || log.playMs - left.current.playMs >= SAME_LEAVE_MS) {
          record(of, [leaveEvent(of, on, fight, fight ? round.current : null)]);
          left.current = { screen: on, playMs: log.playMs };
        }
      });
      span.current = null;
    };
    const change = () => {
      if (visible()) span.current = Date.now();
      else leave();
    };
    // A page brought back from the browser's cache starts its clock again.
    const show = () => {
      if (visible()) span.current ??= Date.now();
    };
    const timer = window.setInterval(() => {
      const { state: of } = now.current;
      if (of && span.current !== null) quietly(() => record(of, []));
    }, BANK_MS);
    document.addEventListener('visibilitychange', change);
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', show);
    return () => {
      leave();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', change);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', show);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    onCommandPhase: (snapshot) => {
      round.current = snapshot.state.round;
    },
    fightEnded: (outcome, combat) => {
      const { state: of, source: fight } = now.current;
      if (campaignTelemetryOn && of && fight) quietly(() => record(of, [fightEvent(of, fight, outcome, { combat, round: round.current })]));
      round.current = null;
    },
  };
}
