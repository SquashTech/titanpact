// Where a saved run resumes (docs/save-system.md §4): the screen it was written on, and for a fight
// the board mid-way. Pure, so the node tests reach it; App owns the screen machine itself.
//
// A screen that grants once (a Boon, a Banner, an item given) marks itself `settled` the moment its
// grant reaches the run. A resume onto a settled screen goes past it (`resumeTarget`), since the
// screen's own record of having granted died with the page and it would offer the grant again.

import type { OpeningCard } from '../data/opening';
import { patrons } from '../data/patrons';
import { CAPSTONE_TRUST } from './patrons';
import type { CombatState, Side } from '../engine/state';
import type { ConsumableKind, ConsumablePurse } from './consumables';
import { CONSUMABLE_KINDS } from './consumables';
import type { Encounter, EncounterNodeType } from './enemyGen';
import type { GauntletResult } from './gauntlet';
import type { HeroLevelUp } from './growth';
import type { RewardNodeType } from './map';
import { GEM_ORDER, rollGems, type Gem, type GemPlan } from './gems';
import { campBundle, rollCampDoors } from './camp';
import type { GrowthStatKey, TypeId } from '../engine/content';
import type { MvpLedger, MvpTally } from './mvp';
import type { Squad } from './squad';
import type { RosterEntry, RunState } from './state';
import { createRunState } from './state';
import { advanceToNode } from './runProgress';
import { combatantIdFor } from './combatantIds';
import {
  Rejected,
  decodeConsumables,
  decodeRosterEntry,
  isInt,
  isObject,
  isStringArray,
  reject,
  type SaveContentIndex,
} from './save';

/**
 * A replace-or-decline the level report has put to the player at the move cap. The offer is spent
 * the moment it is made, so a reload that dropped the question would decline it for them.
 */
export type LevelUpQuestion =
  | { kind: 'offer' | 'signature'; rosterId: string; moveId: string }
  | { kind: 'overflow'; rosterId: string; queue: string[]; eyebrow?: string };

export type RunScreen =
  | { kind: 'title' }
  /** The tutorial playing (docs/the-tutorial.md); never saved, it starts over from the top. */
  | { kind: 'tutorial' }
  /** A later Cycle's lore cards, ahead of its first draft on an account (docs/cycles.md §7). */
  | { kind: 'lore'; next: RunScreen; title: string; cards: readonly OpeningCard[]; tipId: string }
  | { kind: 'draft'; optionIds: string[] }
  /** The seal: four rings, one per Guardian — the run's opening frame, and every act's close (docs/run-loop.md §4). */
  | { kind: 'pactSeal' }
  /** Per-act arrival beat; reads its location off the run's itinerary. */
  | { kind: 'blessing' }
  | { kind: 'actIntro' }
  /** The Herald announced before its fight; `next` is the fight. */
  | { kind: 'herald'; next: RunScreen }
  /** The Eyes have closed: the collapse and the re-binding, ahead of everything the fight pays. */
  | { kind: 'titanBound'; next: RunScreen }
  | { kind: 'map' }
  | {
      kind: 'fight';
      nodeId: string;
      nodeType: EncounterNodeType;
      squad: Squad;
      encounter: Encounter;
      xpGained: number;
      /** Rolled at fight entry so the victory screen can spotlight it; handleFightResolved reuses it. */
      equipmentRewardId: string | null;
      /** The potion drop, rolled and carried the same way. */
      consumableReward: ConsumableKind | null;
      /** The fight's Gem drop (run/gems.ts rollGemDrop), placed after the item's who-screen. */
      gemReward: Gem[];
      /** Seeds the level roll, so the victory screen shows the growth handleFightResolved will land (run/growth.ts previewLevelUp). */
      levelSeed: number;
    }
  | { kind: 'quickBattle'; player: Encounter; ai: Encounter }
  | { kind: 'sandboxBattle' }
  | { kind: 'sandboxFight'; player: Encounter; ai: Encounter; playerRelics: string[] }
  /** TEMPORARY DEV/TEST — the Trials before the teambuilder (docs/constructed.md §11 step 6). */
  | { kind: 'trialsDev' }
  | { kind: 'trialsFight'; player: Encounter; ai: Encounter }
  /** The teambuilder (docs/constructed.md §9). `unlockAll` is the dev route's every-hero gate. */
  | { kind: 'constructed'; startTeam?: number | null; unlockAll?: boolean; notice?: string | null }
  /** `locationId`: where the fight stands, for backdrop and music (run/locations.ts arenaLocationIds); the two modes borrow a run's places. */
  | { kind: 'constructedFight'; player: Encounter; ai: Encounter; teamIndex: number; trialId: string; unlockAll?: boolean; locationId?: string | null }
  /** The Gauntlet (docs/gauntlet.md). Its run lives on the profile; `result` is a run that just ended, said once. */
  | { kind: 'gauntlet'; result?: GauntletResult | null; notice?: string | null }
  /** Versus (docs/versus.md): the room, the draft and the fight live on the screen, never saved. */
  | { kind: 'versus'; local?: boolean }
  /** `aiPilot`: run/pilot.ts flies the opponent (run/gauntlet.ts gauntletAiPilot), else Classic's AI. */
  | { kind: 'gauntletFight'; player: Encounter; ai: Encounter; locationId?: string | null; aiPilot: boolean }
  /** TEMPORARY DEV/TEST — src/run/statusTestFight.ts. Own kind so leaving returns to the title. */
  | { kind: 'statusTestFight'; player: Encounter; ai: Encounter }
  /** The Camp's three doors (run/camp.ts), rolled once; `chosen` is the Mend door taken on the screen itself. */
  | { kind: 'camp'; nodeId: string; doorIds: string[]; chosen?: number }
  /**
   * A Camp door's pieces played in turn: `step` is the piece in hand, `seed` fixes what each piece
   * lays out. `campNodeId`, not `nodeId`, so a settled piece resumes on the next one rather than
   * walking the node (`resumeTarget`).
   */
  | { kind: 'campDoor'; campNodeId: string; bundleId: string; step: number; seed: number; taken?: number[]; settled?: boolean }
  /** `seed` fixes what the chest holds, so a reload opens the same one. */
  | { kind: 'reward'; nodeId: string; nodeType: RewardNodeType; seed: number; settled?: boolean }
  /** An item has arrived and asks who carries it (docs/gear-absorption.md §2). `next` is where the run goes once it is absorbed or sold. */
  | { kind: 'itemWho'; itemId: string; next: RunScreen; settled?: boolean }
  | { kind: 'manaWell'; nodeId: string; settled?: boolean }
  | { kind: 'blessingShrine'; nodeId: string; settled?: boolean }
  | { kind: 'forge'; nodeId: string; settled?: boolean }
  | { kind: 'leyLine'; nodeId: string; settled?: boolean }
  | { kind: 'rest'; nodeId: string; settled?: boolean }
  /**
   * Gems to whoever the player taps (run/gems.ts, docs/gems.md): the Scribe's
   * forced row, the Gem Cache's reward seat, and the Camp's Gems door. `progress` is the pips still to land and the heroes already paid,
   * kept here so a reload neither repays nor forgets them.
   */
  | { kind: 'scrolls'; plan: GemPlan; nodeId: string | null; bought: boolean; next: RunScreen; progress?: ScrollProgress }
  | { kind: 'boonNode'; nodeId: string; seed: number; settled?: boolean }
  /** A won Elite's Boon, the last of its chain (docs/guild-hall-overhaul.md §4.3). */
  | { kind: 'eliteBoon'; seed: number; next: RunScreen; settled?: boolean }
  /** The Mentor (acts 1-3): pick a hero, and one Mid move is rolled for it. */
  | { kind: 'mentorNode'; nodeId: string; seed: number; settled?: boolean }
  /** The Tutor (acts 4-5): pick a hero, and one Late move is rolled for it. */
  | { kind: 'tutorNode'; nodeId: string; seed: number; settled?: boolean }
  /** The Academy (docs/academy.md): pick a hero, and it learns a Class. `seed` fixes the three offered. */
  | { kind: 'academyNode'; nodeId: string; seed: number; settled?: boolean }
  /**
   * A patron meeting (run/patrons.ts): the Trust it raised is already on the run, so `rung` is what it
   * pays and `stepsDone` how much of it has landed. `nodeId` is the seat, or null for the capstone,
   * which goes on to `next` (the last Guardian's fight).
   */
  | { kind: 'patronNode'; nodeId: string | null; patronId: string; rung: number; seed: number; stepsDone?: number; next: RunScreen }
  /** Two patrons owed their capstone: which one comes. */
  | { kind: 'patronCapstone'; candidates: readonly string[]; next: RunScreen }
  /** Which event this node is gets rolled ONCE at node-select time; `seed` fixes what its options hold. */
  | { kind: 'event'; nodeId: string; eventId: string; seed: number; settled?: boolean }
  /** A hero fight's tile, entered: which enemy type to fight (run/encounters.ts heroFightTypes, fixed by the map). */
  | { kind: 'heroFightPick'; nodeId: string; settled?: boolean }
  /** A won hero fight's pay: one copy of a hero beaten (run/copies.ts). `candidates` are the beaten heroes and what they knew. */
  | { kind: 'copyPick'; candidates: readonly CopyCandidate[]; next: RunScreen; settled?: boolean }
  /** The copy node: two copies of one hero, `seed` fixing which. */
  | { kind: 'copyNode'; nodeId: string; seed: number; settled?: boolean }
  /** A Recruit (run/recruitNode.ts): `seed` fixes the types on offer and who answers; `pickedType` is set once one is chosen. */
  | { kind: 'recruitNode'; nodeId: string; seed: number; pickedType?: TypeId; settled?: boolean }
  /** What the fight just did to the roster. `taken` is who has already taken a schedule entry this report; `asking` the replace-or-decline still open. */
  | { kind: 'levelUp'; report: readonly HeroLevelUp[]; next: RunScreen; seed: number; taken?: string[]; asking?: LevelUpQuestion }
  /** Guardian's Banner after a Guardian win. Not a map node, so no nodeId. */
  | { kind: 'guardianBanner'; next: RunScreen; settled?: boolean }
  /** The Eyes have closed: the roster presented as the heroes of the land, then the summary. */
  | { kind: 'champions' }
  | { kind: 'runComplete' }
  | { kind: 'runFailed' };

export type RunScreenKind = RunScreen['kind'];

/** A beaten hero a copy can be taken of, with the moves it fought with. */
export interface CopyCandidate {
  heroId: string;
  moveIds: readonly string[];
}

export interface ScrollProgress {
  remaining: number;
  pickedIds: string[];
}

/** What a fight needs to carry on from a command phase. Everything else on the board is playback. */
export interface CombatSnapshot {
  state: CombatState;
  usedConsumables: ConsumablePurse;
  leadsPending: boolean;
  mvpTally: MvpTally;
}

export interface ResumePayload {
  screen: RunScreen;
  /** Present when `screen` is a fight saved at a command phase. */
  combat?: CombatSnapshot;
  /** Across an act break the ambient place is still the act just cleared (App's actBreak). */
  actBreak?: boolean;
}

/** The screens a run is saved on. The title, the run's end, and anything outside a run are not. */
const RESUMABLE: ReadonlySet<RunScreenKind> = new Set<RunScreenKind>([
  'pactSeal',
  'blessing',
  'actIntro',
  'herald',
  'titanBound',
  'map',
  'fight',
  'camp',
  'campDoor',
  'reward',
  'itemWho',
  'manaWell',
  'blessingShrine',
  'forge',
  'leyLine',
  'rest',
  'scrolls',
  'boonNode',
  'eliteBoon',
  'mentorNode',
  'tutorNode',
  'academyNode',
  'patronNode',
  'patronCapstone',
  'event',
  'levelUp',
  'guardianBanner',
  'recruitNode',
  'heroFightPick',
  'copyPick',
  'copyNode',
  'champions',
]);

export function isResumable(kind: RunScreenKind): boolean {
  return RESUMABLE.has(kind);
}

/** A depth past this is a corrupt file, not a post-fight chain: the longest real one is under ten. */
const MAX_CHAIN_DEPTH = 24;

/**
 * Where a resumed screen actually opens, and the run it opens on. A settled screen is skipped: a
 * node's walks the node, a chain link's opens what follows it.
 */
export function resumeTarget(screen: RunScreen, run: RunState): { screen: RunScreen; run: RunState } {
  let cursor = screen;
  let current = run;
  for (let depth = 0; depth < MAX_CHAIN_DEPTH && 'settled' in cursor && cursor.settled; depth++) {
    // A Camp door's piece taken: the next piece (a step past the last walks the node on screen).
    if (cursor.kind === 'campDoor') return { screen: { ...cursor, step: cursor.step + 1, taken: undefined, settled: undefined }, run: current };
    if ('nodeId' in cursor && typeof cursor.nodeId === 'string') {
      return { screen: { kind: 'map' }, run: advanceToNode(current, cursor.nodeId) };
    }
    if ('next' in cursor) cursor = cursor.next;
    else break;
  }
  return { screen: cursor, run: current };
}

// --- Encoding ---

/** Plain data already; the encode is the identity, named so the write site reads as one. */
export function encodeResume(payload: ResumePayload): ResumePayload {
  return payload;
}

// --- Decoding ---

interface Ctx {
  index: SaveContentIndex;
  /** The same index with every fieldable body as a hero: an enemy party, a contract offer. */
  enemyIndex: SaveContentIndex;
  run: RunState;
}

function str(value: unknown, label: string): string {
  if (typeof value !== 'string') reject(`${label} is not a string`);
  return value;
}

function int(value: unknown, label: string, min = 0): number {
  if (!isInt(value, min)) reject(`${label} is not a count`);
  return value;
}

function bool(value: unknown): boolean {
  return value === true;
}

function nodeId(value: unknown, ctx: Ctx, label: string): string {
  const id = str(value, label);
  if (!ctx.run.map?.nodes[id]) reject(`${label} names missing node "${id}"`);
  return id;
}

function rosterIds(value: unknown, ctx: Ctx, label: string): string[] {
  if (!isStringArray(value)) reject(`${label} is not a list of ids`);
  const known = new Set(ctx.run.roster.map((entry) => entry.rosterId));
  for (const id of value) if (!known.has(id)) reject(`${label} names "${id}", not on the roster`);
  return [...value];
}

function moveId(value: unknown, ctx: Ctx, label: string): string {
  const id = str(value, label);
  if (!ctx.index.moveIds.has(id)) reject(`${label} references unknown move "${id}"`);
  return id;
}

function decodeLevelUpQuestion(value: unknown, ctx: Ctx): LevelUpQuestion {
  if (!isObject(value)) reject('levelUp.asking is not an object');
  const [rosterId] = rosterIds([value.rosterId], ctx, 'levelUp.asking.rosterId');
  if (value.kind === 'offer' || value.kind === 'signature') return { kind: value.kind, rosterId, moveId: moveId(value.moveId, ctx, 'levelUp.asking.moveId') };
  if (value.kind !== 'overflow') reject(`levelUp.asking has unknown kind "${String(value.kind)}"`);
  if (!isStringArray(value.queue) || value.queue.length === 0) reject('levelUp.asking.queue is not a list of moves');
  const queue = value.queue.map((id, at) => moveId(id, ctx, `levelUp.asking.queue[${at}]`));
  return { kind: 'overflow', rosterId, queue, ...(typeof value.eyebrow === 'string' ? { eyebrow: value.eyebrow } : {}) };
}

function itemId(value: unknown, ctx: Ctx, label: string): string {
  const id = str(value, label);
  if (!ctx.index.equipmentIds.has(id)) reject(`${label} references unknown equipment "${id}"`);
  return id;
}

function heroId(value: unknown, ctx: Ctx, label: string): string {
  const id = str(value, label);
  if (!ctx.index.combatantIds.has(id)) reject(`${label} references unknown hero "${id}"`);
  return id;
}

function settled(raw: Record<string, unknown>): { settled?: true } {
  return raw.settled === true ? { settled: true } : {};
}

function decodeSquad(value: unknown, label: string): Squad {
  if (!isObject(value)) reject(`${label} is not an object`);
  const active = value.activeIds;
  if (!Array.isArray(active) || active.length !== 2 || !active.every((id) => id === null || typeof id === 'string')) {
    reject(`${label}.activeIds is not two slots`);
  }
  if (!isStringArray(value.benchIds)) reject(`${label}.benchIds is not a list of ids`);
  const squad: Squad = { activeIds: [active[0] as string | null, active[1] as string | null], benchIds: [...value.benchIds] };
  if (value.reserves !== undefined) {
    if (!Array.isArray(value.reserves) || !value.reserves.every(isStringArray)) reject(`${label}.reserves is not a list of phases`);
    squad.reserves = (value.reserves as string[][]).map((phase) => [...phase]);
  }
  if (value.downIds !== undefined) {
    if (!isStringArray(value.downIds)) reject(`${label}.downIds is not a list of ids`);
    squad.downIds = [...value.downIds];
  }
  return squad;
}

function decodeEncounter(value: unknown, ctx: Ctx, label: string): Encounter {
  if (!isObject(value) || !isObject(value.run) || !Array.isArray(value.run.roster)) reject(`${label} has no party`);
  const roster = value.run.roster.map((entry, at) => decodeRosterEntry(entry, ctx.enemyIndex, `${label}.roster[${at}]`));
  const squad = decodeSquad(value.squad, `${label}.squad`);
  const ids = new Set(roster.map((entry) => entry.rosterId));
  const placed = [...squad.activeIds.filter((id): id is string => id !== null), ...squad.benchIds, ...(squad.reserves ?? []).flat()];
  for (const id of placed) if (!ids.has(id)) reject(`${label}.squad names "${id}", not in its party`);
  return { run: { ...createRunState(), roster }, squad };
}

function decodeLevelUps(value: unknown, ctx: Ctx): HeroLevelUp[] {
  if (!Array.isArray(value)) reject('levelUp.report is not a list');
  return value.map((row, at) => {
    const label = `levelUp.report[${at}]`;
    if (!isObject(row)) reject(`${label} is not an object`);
    const gained: Partial<Record<string, number>> = {};
    if (!isObject(row.gained)) reject(`${label}.gained is not a stat map`);
    for (const [key, amount] of Object.entries(row.gained)) gained[key] = int(amount, `${label}.gained.${key}`);
    return {
      rosterId: str(row.rosterId, `${label}.rosterId`),
      heroId: heroId(row.heroId, ctx, `${label}.heroId`),
      fromLevel: int(row.fromLevel, `${label}.fromLevel`, 1),
      toLevel: int(row.toLevel, `${label}.toLevel`, 1),
      fromXp: int(row.fromXp, `${label}.fromXp`),
      toXp: int(row.toXp, `${label}.toXp`),
      gained: gained as HeroLevelUp['gained'],
    };
  });
}


function decodeGems(value: unknown, label: string): Gem[] {
  if (!Array.isArray(value)) reject(`${label} is not a list of Gems`);
  return value.map((gem, i) =>
    isObject(gem) && GEM_ORDER.includes(gem.stat as GrowthStatKey) && typeof gem.points === 'number'
      ? { stat: gem.stat as GrowthStatKey, points: gem.points }
      : reject(`${label}[${i}] is not a Gem`)
  );
}

function decodePlan(value: unknown, ctx: Ctx): GemPlan {
  if (isObject(value) && (value.source === 'scribe' || value.source === 'cache' || value.source === 'camp' || value.source === 'shelf' || value.source === 'drop') && Array.isArray(value.gems)) {
    // A shelf Gem bought in the Guild Hall (deleted 2026-11-11) places as the Camp's do.
    return { source: value.source === 'shelf' ? 'camp' : value.source, gems: decodeGems(value.gems, 'scrolls.plan.gems') };
  }
  // A screen saved before Gems: its Scrolls arrive as Gems, rolled now.
  if (isObject(value) && value.kind === 'scribe') return { source: 'scribe', gems: rollGems(4, ctx.run.actNumber) };
  if (isObject(value) && value.kind === 'scrolls') return { source: 'cache', gems: rollGems(int(value.count, 'scrolls.plan.count', 1), ctx.run.actNumber) };
  reject('scrolls.plan is unknown');
}

const NODE_SCREENS = ['manaWell', 'blessingShrine', 'forge', 'leyLine', 'rest', 'heroFightPick'] as const;
const SEEDED_NODE_SCREENS = ['boonNode', 'mentorNode', 'tutorNode', 'academyNode', 'copyNode'] as const;
const PASS_THROUGH = ['pactSeal', 'blessing', 'actIntro', 'map', 'champions'] as const;

function decodeScreen(value: unknown, ctx: Ctx, depth: number): RunScreen {
  if (depth > MAX_CHAIN_DEPTH) reject('the screen chain is too deep');
  if (!isObject(value) || typeof value.kind !== 'string') reject('screen has no kind');
  const raw = value;
  // A run saved on the old cold open (deleted 2026-10-06, its eyes now on the lore cards) picks up on the screen it led to.
  if (raw.kind === 'titanWake') return { kind: 'blessing' };
  // A run saved in the Guardian's Crucible (moved onto the map as the Academy, 2026-10-09) walks on past it.
  if (raw.kind === 'crucible') return decodeScreen(raw.next, ctx, depth + 1);
  // A run saved on Permadeath's Fallen beat (deleted 2026-10-15) walks on past it, its heroes still down.
  if (raw.kind === 'fallen') return decodeScreen(raw.next, ctx, depth + 1);
  // A run saved on the Location pick (deleted 2026-10-16) reopens on the seal, which draws the place.
  if (raw.kind === 'locationChoice') return { kind: 'pactSeal' };
  // A run saved on a companion beat (deleted 2026-11-09) walks on past it.
  if (raw.kind === 'companion' || raw.kind === 'companionAwakens') return decodeScreen(raw.next, ctx, depth + 1);
  // A run saved on a contract claim or a Tavern hire's swap (deleted 2026-11-11) walks on past it.
  if (raw.kind === 'recruit' || raw.kind === 'rosterReplace') return decodeScreen(raw.next, ctx, depth + 1);
  // A run saved in the Guild Hall (deleted 2026-11-11) opens on the Camp in its place.
  if (raw.kind === 'shop') return { kind: 'camp', nodeId: nodeId(raw.nodeId, ctx, 'shop.nodeId'), doorIds: rollCampDoors(ctx.run) };
  // A run saved at the Camp's first Gear door (2026-11-11) opens on its bundle's twin.
  if (raw.kind === 'campGear') return { kind: 'campDoor', campNodeId: nodeId(raw.nodeId, ctx, 'campGear.nodeId'), bundleId: 'gear', step: 0, seed: int(raw.seed, 'campGear.seed') };
  const kind = raw.kind as RunScreenKind;
  if (!isResumable(kind)) reject(`screen "${kind}" is not one a run is saved on`);
  const next = () => decodeScreen(raw.next, ctx, depth + 1);

  if ((PASS_THROUGH as readonly string[]).includes(kind)) return { kind } as RunScreen;
  if ((NODE_SCREENS as readonly string[]).includes(kind)) {
    return { kind, nodeId: nodeId(raw.nodeId, ctx, `${kind}.nodeId`), ...settled(raw) } as RunScreen;
  }
  if ((SEEDED_NODE_SCREENS as readonly string[]).includes(kind)) {
    return { kind, nodeId: nodeId(raw.nodeId, ctx, `${kind}.nodeId`), seed: int(raw.seed, `${kind}.seed`), ...settled(raw) } as RunScreen;
  }

  switch (kind) {
    case 'herald':
    case 'titanBound':
      return { kind, next: next() };
    case 'patronNode': {
      if (typeof raw.patronId !== 'string' || !(raw.patronId in patrons)) reject('patronNode.patronId is unknown');
      const node = raw.nodeId === null ? null : nodeId(raw.nodeId, ctx, 'patronNode.nodeId');
      return {
        kind,
        nodeId: node,
        patronId: raw.patronId,
        rung: Math.min(int(raw.rung, 'patronNode.rung', 1), CAPSTONE_TRUST),
        seed: int(raw.seed, 'patronNode.seed'),
        stepsDone: raw.stepsDone === undefined ? 0 : int(raw.stepsDone, 'patronNode.stepsDone', 0),
        next: node === null ? next() : { kind: 'map' },
      };
    }
    case 'patronCapstone': {
      if (!Array.isArray(raw.candidates) || !raw.candidates.every((id) => typeof id === 'string' && id in patrons)) reject('patronCapstone.candidates is unknown');
      return { kind, candidates: [...(raw.candidates as string[])], next: next() };
    }
    case 'fight': {
      if (raw.nodeType !== 'fight' && raw.nodeType !== 'elite' && raw.nodeType !== 'boss') reject('fight.nodeType is unknown');
      const reward = raw.equipmentRewardId === null || raw.equipmentRewardId === undefined ? null : itemId(raw.equipmentRewardId, ctx, 'fight.equipmentRewardId');
      const drop = raw.consumableReward ?? null;
      if (drop !== null && !CONSUMABLE_KINDS.includes(drop as ConsumableKind)) reject('fight.consumableReward is unknown');
      const squad = decodeSquad(raw.squad, 'fight.squad');
      const roster = new Set(ctx.run.roster.map((entry) => entry.rosterId));
      for (const id of [...squad.activeIds, ...squad.benchIds, ...(squad.downIds ?? [])]) {
        if (id !== null && !roster.has(id)) reject(`fight.squad names "${id}", not on the roster`);
      }
      return {
        kind,
        nodeId: nodeId(raw.nodeId, ctx, 'fight.nodeId'),
        nodeType: raw.nodeType,
        squad,
        encounter: decodeEncounter(raw.encounter, ctx, 'fight.encounter'),
        xpGained: int(raw.xpGained, 'fight.xpGained'),
        equipmentRewardId: reward,
        consumableReward: drop as ConsumableKind | null,
        // Absent on a fight saved before fights dropped Gems.
        gemReward: raw.gemReward === undefined ? [] : decodeGems(raw.gemReward, 'fight.gemReward'),
        levelSeed: int(raw.levelSeed, 'fight.levelSeed'),
      };
    }
    case 'camp': {
      // A Camp saved before its doors were bundles rolls them now.
      const doorIds = Array.isArray(raw.doorIds) ? raw.doorIds : rollCampDoors(ctx.run);
      if (!doorIds.every((id) => typeof id === 'string' && campBundle(id))) reject('camp.doorIds holds an unknown bundle');
      if (raw.chosen !== undefined && !(isInt(raw.chosen, 0) && raw.chosen < doorIds.length)) reject('camp.chosen is not a door');
      return { kind, nodeId: nodeId(raw.nodeId, ctx, 'camp.nodeId'), doorIds: doorIds as string[], ...(raw.chosen !== undefined ? { chosen: raw.chosen as number } : {}) };
    }
    case 'campDoor': {
      const bundle = typeof raw.bundleId === 'string' ? campBundle(raw.bundleId) : undefined;
      if (!bundle) reject('campDoor.bundleId is unknown');
      if (!isInt(raw.step, 0) || (raw.step as number) > bundle.pieces.length) reject('campDoor.step is not a piece');
      const taken = Array.isArray(raw.taken) && raw.taken.every((slot) => isInt(slot, 0)) ? (raw.taken as number[]) : [];
      return { kind, campNodeId: nodeId(raw.campNodeId, ctx, 'campDoor.campNodeId'), bundleId: bundle.id, step: raw.step as number, seed: int(raw.seed, 'campDoor.seed'), ...(taken.length > 0 ? { taken: [...taken] } : {}), ...settled(raw) };
    }
    case 'reward':
      // The Contract node's chest (deleted 2026-11-11) is a Recruit now.
      if (raw.nodeType === 'contractReward') return { kind: 'recruitNode', nodeId: nodeId(raw.nodeId, ctx, 'reward.nodeId'), seed: int(raw.seed, 'reward.seed'), ...settled(raw) };
      // The purse (deleted with gold, 2026-11-13) opens the Item Cache's chest in its place.
      if (raw.nodeType !== 'currencyReward' && raw.nodeType !== 'equipmentReward') reject('reward.nodeType is unknown');
      return { kind, nodeId: nodeId(raw.nodeId, ctx, 'reward.nodeId'), nodeType: 'equipmentReward', seed: int(raw.seed, 'reward.seed'), ...settled(raw) };
    case 'recruitNode': {
      const picked = raw.pickedType;
      if (picked !== undefined && (typeof picked !== 'string' || !ctx.index.typeIds.has(picked as TypeId))) reject('recruitNode.pickedType is unknown');
      return {
        kind,
        nodeId: nodeId(raw.nodeId, ctx, 'recruitNode.nodeId'),
        seed: int(raw.seed, 'recruitNode.seed'),
        ...(picked !== undefined ? { pickedType: picked as TypeId } : {}),
        ...settled(raw),
      };
    }
    case 'eliteBoon':
      return { kind, seed: int(raw.seed, 'eliteBoon.seed'), next: next(), ...settled(raw) };
    case 'copyPick': {
      if (!Array.isArray(raw.candidates)) reject('copyPick.candidates is not a list');
      const candidates = (raw.candidates as unknown[]).map((c, i) => {
        if (!isObject(c)) reject(`copyPick.candidates[${i}] is not an object`);
        heroId(c.heroId, ctx, `copyPick.candidates[${i}].heroId`);
        if (!isStringArray(c.moveIds) || !c.moveIds.every((id) => ctx.index.moveIds.has(id))) reject(`copyPick.candidates[${i}].moveIds names unknown moves`);
        return { heroId: c.heroId as string, moveIds: [...(c.moveIds as string[])] };
      });
      return { kind, candidates, next: next(), ...settled(raw) };
    }
    case 'itemWho':
      return { kind, itemId: itemId(raw.itemId, ctx, 'itemWho.itemId'), next: next(), ...settled(raw) };
    case 'scrolls': {
      const progress = raw.progress === undefined
        ? undefined
        : isObject(raw.progress)
          ? { remaining: int(raw.progress.remaining, 'scrolls.progress.remaining'), pickedIds: rosterIds(raw.progress.pickedIds, ctx, 'scrolls.progress.pickedIds') }
          : reject('scrolls.progress is not an object');
      return {
        kind,
        plan: decodePlan(raw.plan, ctx),
        nodeId: raw.nodeId === null ? null : nodeId(raw.nodeId, ctx, 'scrolls.nodeId'),
        bought: bool(raw.bought),
        next: next(),
        ...(progress ? { progress } : {}),
      };
    }
    case 'event': {
      const eventId = str(raw.eventId, 'event.eventId');
      if (!ctx.index.eventIds.has(eventId)) reject(`event references unknown event "${eventId}"`);
      return { kind, nodeId: nodeId(raw.nodeId, ctx, 'event.nodeId'), eventId, seed: int(raw.seed, 'event.seed'), ...settled(raw) };
    }
    case 'levelUp':
      return {
        kind,
        report: decodeLevelUps(raw.report, ctx),
        next: next(),
        seed: int(raw.seed, 'levelUp.seed'),
        ...(raw.taken !== undefined ? { taken: rosterIds(raw.taken, ctx, 'levelUp.taken') } : {}),
        ...(raw.asking !== undefined ? { asking: decodeLevelUpQuestion(raw.asking, ctx) } : {}),
      };
    case 'guardianBanner':
      return { kind, next: next(), ...settled(raw) };
    default:
      reject(`screen "${kind}" has no reader`);
  }
}

const SIDES: readonly Side[] = ['A', 'B'];

/**
 * Structural checks on a saved board, then the board as written: it is the engine's own JSON, and
 * what a resume must refuse is a board that names content or heroes this run no longer has — that
 * is checked; a field-by-field rebuild of every status and modifier would only restate the engine.
 */
function decodeCombat(value: unknown, ctx: Ctx, fight: Extract<RunScreen, { kind: 'fight' }>): CombatSnapshot {
  if (!isObject(value) || !isObject(value.state)) reject('combat has no board');
  const state = value.state;
  if (!isInt(state.seed, 0) || !isInt(state.rngState, 0) || !isInt(state.round, 1)) reject('combat.state has no seed or round');
  if (!isObject(state.combatants) || !isObject(state.active) || !isObject(state.bench) || !isObject(state.koCount)) reject('combat.state is missing a part');
  const combatants = state.combatants as Record<string, unknown>;
  for (const [id, raw] of Object.entries(combatants)) {
    if (!isObject(raw) || raw.combatantId !== id) reject(`combat.state.combatants.${id} is keyed under a different id`);
    if (raw.side !== 'A' && raw.side !== 'B') reject(`combat.state.combatants.${id} has no side`);
    heroId(raw.heroId, ctx, `combat.state.combatants.${id}.heroId`);
    for (const key of ['currentHp', 'currentMana'] as const) {
      if (typeof raw[key] !== 'number' || !Number.isFinite(raw[key] as number) || (raw[key] as number) < 0) reject(`combat.state.combatants.${id}.${key} is not a number`);
    }
    if (typeof raw.fainted !== 'boolean') reject(`combat.state.combatants.${id}.fainted is not a flag`);
    if (!isObject(raw.statuses) || !isObject(raw.passives) || !isObject(raw.statModifiers)) reject(`combat.state.combatants.${id} is missing a part`);
    for (const passiveId of Object.keys(raw.passives)) if (!ctx.index.passiveIds.has(passiveId)) reject(`combat.state.combatants.${id} holds unknown passive "${passiveId}"`);
  }
  for (const side of SIDES) {
    const active = (state.active as Record<string, unknown>)[side];
    if (!Array.isArray(active) || active.length !== 2) reject(`combat.state.active.${side} is not two slots`);
    for (const id of active) if (id !== null && (typeof id !== 'string' || !combatants[id])) reject(`combat.state.active.${side} names a missing combatant`);
    const bench = (state.bench as Record<string, unknown>)[side];
    if (!isStringArray(bench)) reject(`combat.state.bench.${side} is not a list`);
    for (const id of bench) if (!combatants[id]) reject(`combat.state.bench.${side} names a missing combatant`);
    if (!isInt((state.koCount as Record<string, unknown>)[side], 0)) reject(`combat.state.koCount.${side} is not a count`);
  }
  // The board is the fight the screen names: the player's side is this roster, the other its party.
  const playerIds = new Set(Object.values(combatants).filter((c) => (c as { side: string }).side === 'A').map((c) => (c as { combatantId: string }).combatantId));
  for (const entry of ctx.run.roster) {
    const placed = [...fight.squad.activeIds, ...fight.squad.benchIds, ...(fight.squad.downIds ?? [])].includes(entry.rosterId);
    if (placed && !playerIds.has(combatantIdFor('A', entry.rosterId))) reject(`combat.state has no combatant for "${entry.rosterId}"`);
  }
  const used = value.usedConsumables === undefined ? { hpPotion: 0, mpPotion: 0 } : decodeConsumables(value.usedConsumables);
  for (const kind of CONSUMABLE_KINDS) if (used[kind] > ctx.run.consumables[kind]) reject(`combat drank more ${kind} than the purse holds`);
  return {
    state: JSON.parse(JSON.stringify(state)) as CombatState,
    usedConsumables: used,
    leadsPending: bool(value.leadsPending),
    mvpTally: decodeTally(value.mvpTally),
  };
}

function decodeTally(value: unknown): MvpTally {
  if (!isObject(value) || !isObject(value.ledgers)) reject('combat.mvpTally is not a tally');
  const ledgers: Record<string, MvpLedger> = {};
  for (const [id, raw] of Object.entries(value.ledgers)) {
    if (!isObject(raw)) reject(`combat.mvpTally.${id} is not a ledger`);
    const n = (key: keyof MvpLedger) => {
      const v = raw[key];
      if (typeof v !== 'number' || !Number.isFinite(v)) reject(`combat.mvpTally.${id}.${key} is not a number`);
      return v;
    };
    ledgers[id] = { rosterId: id, roundsActive: n('roundsActive'), damage: n('damage'), finishes: n('finishes'), support: n('support'), anchor: n('anchor'), control: n('control') };
  }
  const map = (key: string): Record<string, string> => {
    const raw = value[key];
    if (!isObject(raw)) reject(`combat.mvpTally.${key} is not a map`);
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) out[k] = str(v, `combat.mvpTally.${key}.${k}`);
    return out;
  };
  return {
    ledgers,
    shieldGranter: map('shieldGranter'),
    dotApplier: map('dotApplier'),
    lastHitter: map('lastHitter'),
    ...(typeof value.casterId === 'string' ? { casterId: value.casterId } : {}),
  };
}

/** The resumed screen, or null — never a throw — when any part of it fails against `run`. */
export function decodeResume(raw: unknown, index: SaveContentIndex, run: RunState): ResumePayload | null {
  try {
    if (!isObject(raw)) reject('resume is not an object');
    const ctx: Ctx = { index, enemyIndex: { ...index, heroIds: index.combatantIds }, run };
    const screen = decodeScreen(raw.screen, ctx, 0);
    // A board that fails costs the board, not the fight: the fight opens fresh, as it did before.
    let combat: CombatSnapshot | undefined;
    if (screen.kind === 'fight' && raw.combat !== undefined) {
      try {
        combat = decodeCombat(raw.combat, ctx, screen);
      } catch (err) {
        if (!(err instanceof Rejected)) throw err;
      }
    }
    return { screen, ...(combat ? { combat } : {}), ...(raw.actBreak === true ? { actBreak: true } : {}) };
  } catch (err) {
    if (err instanceof Rejected) return null;
    throw err;
  }
}
