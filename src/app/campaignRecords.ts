// What a campaign's play data says (docs/telemetry.md): read off the state from outside, never by the rules themselves.
// No storage, clock or network here; useCampaignTelemetry.ts has those.

import type { HeroDefinition } from '../engine/content';
import type { CombatState } from '../engine/state';
import type { Gym, GymBout } from '../data/gyms';
import { koRosterIdsOf } from '../run/buildCombatState';
import { campaignDungeon, currentStops, partyEntries, rankOf, type CampaignState, type FloorEncounter, type Interlude } from '../run/campaign';
import { facing, gateLevel, mapOf, pathsOf, strongest } from '../run/campaignMap';
import { boutLevel } from '../run/gyms';
import { levelOf } from '../run/growth';

/** One campaign's running count, kept beside its save. */
export interface CampaignLog {
  campaignId: string;
  /** The save it belongs to. */
  seed: number;
  /** Rows written so far. */
  seq: number;
  /** Foreground time. */
  playMs: number;
  /** The same, by `chapter:area`, and `camp` for the rest. */
  areaMs: Record<string, number>;
}

export interface Place {
  chapter: string;
  area: number | null;
}

export interface CampaignEvent {
  kind: 'start' | 'fight' | 'clear' | 'gate' | 'gateOpened' | 'leave';
  /** Null at camp. */
  place: Place | null;
  data: Record<string, unknown>;
}

export interface CampaignRow extends Record<string, unknown> {
  player_id: string;
  campaign_id: string;
  seq: number;
  build: string;
  at: string;
  kind: CampaignEvent['kind'];
  chapter: string | null;
  /** The chapter's number in this player's order, from 1. */
  chapter_no: number | null;
  area: number | null;
  play_ms: number;
  area_ms: number;
  chapters_cleared: number;
  party: { heroId: string; level: number }[];
  data: Record<string, unknown>;
}

export type FightOutcome = 'win' | 'loss' | 'giveUp';

/** Which of the campaign's fights is on screen. */
export type FightSource =
  | { of: 'walk'; fight: FloorEncounter }
  | { of: 'reader'; fight: FloorEncounter; gym: Gym; bout: GymBout }
  | { of: 'quill'; fight: FloorEncounter; interlude: Interlude }
  | { of: 'tutorial' | 'practice' | 'sable'; fight: FloorEncounter };

const placeKey = (place: Place | null) => (place ? `${place.chapter}:${place.area ?? 'reader'}` : 'camp');

export function placeNow(state: CampaignState): Place | null {
  return state.expedition ? { chapter: state.expedition.dungeonId, area: state.expedition.rank } : null;
}

export function newLog(state: CampaignState, campaignId: string): CampaignLog {
  return { campaignId, seed: state.seed, seq: 0, playMs: 0, areaMs: {} };
}

export function addTime(log: CampaignLog, place: Place | null, ms: number): CampaignLog {
  if (!(ms > 0)) return log;
  const key = placeKey(place);
  return { ...log, playMs: log.playMs + ms, areaMs: { ...log.areaMs, [key]: (log.areaMs[key] ?? 0) + ms } };
}

export function rowFor(log: CampaignLog, state: CampaignState, event: CampaignEvent, who: { playerId: string; build: string; now: number }): { log: CampaignLog; row: CampaignRow } {
  const { place } = event;
  const row: CampaignRow = {
    player_id: who.playerId,
    campaign_id: log.campaignId,
    seq: log.seq + 1,
    build: who.build,
    at: new Date(who.now).toISOString(),
    kind: event.kind,
    chapter: place?.chapter ?? null,
    chapter_no: place ? state.order.indexOf(place.chapter) + 1 : null,
    area: place?.area ?? null,
    play_ms: Math.round(log.playMs),
    area_ms: Math.round(log.areaMs[placeKey(place)] ?? 0),
    chapters_cleared: Object.values(state.cleared).filter((area) => area > 0).length,
    party: partyEntries(state).map((e) => ({ heroId: e.heroId, level: levelOf(e) })),
    data: event.data,
  };
  return { log: { ...log, seq: row.seq }, row };
}

/** `fresh` is false on a campaign begun before it was being recorded: its earlier hours are not in its time. */
export function startEvent(state: CampaignState): CampaignEvent {
  return { kind: 'start', place: placeNow(state), data: { fresh: state.tutorial, starter: state.roster[0].heroId } };
}

/** Which fight it is, and the level the game tells the player to bring to it. */
export function fightFacts(state: CampaignState, source: FightSource): { place: Place | null; data: Record<string, unknown> } {
  const foes = source.fight.ai.run.roster;
  const facts = (fight: string, id: string | null, recommendedLevel: number | null, repeat = false) => ({ fight, id, recommendedLevel, foeLevel: Math.max(...foes.map(levelOf)), foes: foes.map((e) => e.heroId), repeat });
  if (source.of === 'reader') return { place: { chapter: source.gym.dungeonId, area: null }, data: facts('reader', source.bout.id, boutLevel(state, source.gym, source.bout)) };
  if (source.of === 'quill') return { place: null, data: facts('quill', source.interlude.id, source.interlude.level) };
  if (source.of !== 'walk' || !state.expedition) return { place: null, data: facts(source.of, null, null) };
  const { fight } = source;
  const { dungeonId, rank } = state.expedition;
  const stop = fight.spot?.stop ?? currentStops(state)[fight.stopIndex ?? 0];
  const kind = fight.goal ? fight.goal.kind : fight.boss ? 'guardian' : fight.spot?.returns ? 'nest' : !stop || stop.kind === 'fight' ? 'doodles' : stop.kind;
  const repeat = (state.cleared[dungeonId] ?? 0) >= rank;
  return { place: placeNow(state), data: facts(kind, fight.spot?.id ?? null, rankOf(campaignDungeon(state, dungeonId), rank).recommendedLevel, repeat) };
}

/** `combat` is the board at the end; a fight given up has only the round it had reached. */
export function fightEvent(state: CampaignState, source: FightSource, outcome: FightOutcome, end: { combat?: CombatState; round?: number | null }): CampaignEvent {
  const { place, data } = fightFacts(state, source);
  // The counter stands one past the last round played.
  const round = end.combat?.round ?? end.round ?? 1;
  return { kind: 'fight', place, data: { ...data, outcome, rounds: Math.max(end.combat ? 1 : 0, round - 1), kos: end.combat ? koRosterIdsOf(end.combat, 'A').length : null } };
}

/** The app put away: the last of these a campaign has is where its player stopped. */
export function leaveEvent(state: CampaignState, screen: string, source: FightSource | null, round: number | null): CampaignEvent {
  if (!source) return { kind: 'leave', place: placeNow(state), data: { screen } };
  const { place, data } = fightFacts(state, source);
  return { kind: 'leave', place, data: { screen, fight: data.fight, id: data.id, round } };
}

/** The roadblock the party stands in front of, and how its strongest hero of that element compares. */
function roadblock(state: CampaignState, heroes: Record<string, HeroDefinition>): { id: string; data: Record<string, unknown> } | null {
  const map = state.expedition && mapOf(state.expedition.dungeonId);
  if (!map) return null;
  const dungeon = campaignDungeon(state, map.dungeonId);
  const ahead = facing(state, dungeon, map);
  if (!ahead?.gate?.needs) return null;
  const best = strongest(state, heroes, ahead.gate.needs);
  const needs = gateLevel(dungeon, map, ahead.path) ?? 0;
  const has = best ? levelOf(best) : null;
  return { id: ahead.gate.id, data: { id: ahead.gate.id, element: ahead.gate.needs, needs, has, verdict: has === null ? 'missing' : has < needs ? 'weak' : 'able' } };
}

/** What a change to the campaign was, for whatever the state alone can tell. */
export function changesBetween(before: CampaignState, after: CampaignState, heroes: Record<string, HeroDefinition>): CampaignEvent[] {
  if (before === after || before.seed !== after.seed) return [];
  const out: CampaignEvent[] = [];
  for (const [key, count] of Object.entries(after.clears)) {
    if (count <= (before.clears[key] ?? 0)) continue;
    const [chapter, area] = key.split(':');
    out.push({ kind: 'clear', place: { chapter, area: Number(area) }, data: { count, recommendedLevel: rankOf(campaignDungeon(after, chapter), Number(area)).recommendedLevel } });
  }
  if (before.expedition !== after.expedition || before.maps !== after.maps) {
    const met = roadblock(after, heroes);
    const was = roadblock(before, heroes);
    if (met && met.id !== was?.id) out.push({ kind: 'gate', place: placeNow(after), data: met.data });
    for (const [chapter, memory] of Object.entries(after.maps)) {
      const held = before.maps[chapter]?.open ?? [];
      const map = mapOf(chapter);
      for (const id of memory.open.filter((gate) => !held.includes(gate))) {
        const path = map && pathsOf(map).find((p) => p.gate?.id === id);
        if (!map || !path?.gate?.needs) continue;
        const best = strongest(after, heroes, path.gate.needs);
        out.push({ kind: 'gateOpened', place: { chapter, area: map.spots[path.from].area }, data: { id, element: path.gate.needs, needs: gateLevel(campaignDungeon(after, chapter), map, path) ?? 0, has: best && levelOf(best) } });
      }
    }
  }
  return out;
}
