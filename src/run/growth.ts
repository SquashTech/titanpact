// Automatic levelling and growth grades (docs/growth-overhaul.md §3). Every roster hero levels
// every won encounter, fielded or benched, and every level rolls each stat independently against
// that hero's authored grade for it. There is no pool, no allocation and no screen: Level is what
// a hero IS, and the only lane of growth the player never touches.
//
// Level is DERIVED from XP on a convex curve (docs/xp-overhaul.md §2): a won encounter pays the
// roster an AUTHORED amount of XP by act (ENCOUNTER_XP_BY_ACT), a level costs what the cube says,
// and the same XP is worth more levels to a hero below par than to one above it. Par is whatever
// that adds up to, and a bar part-way to the next level is the normal state, not an edge case.
//
// Roster-wide rather than participation-based (Fire Emblem's actual model) on purpose. Per-hero XP
// produces the runaway where your best four level, your sideboard rots, and by Act 4 you cannot
// rotate. This gets the screen removal without buying that problem — a hero rotated in is at
// parity, so rotating is free, which is BETTER for strategic churn than participation XP.

import type { GrowthStatKey, HeroDefinition, StatKey } from '../engine/content';
import type { MapNodeType } from './map';
import type { RosterEntry, RunState } from './state';
import { mergeStatMods } from './statMods';
import { createRng, nextFloat } from '../engine/rng/seededRng';

export const MAX_LEVEL = 100;

/** The stats a grade exists for: the seven the 550 budget covers. MP Regen is excluded, as it is from every other per-hero grant. */
export const GROWTH_STATS: readonly GrowthStatKey[] = [
  'hp',
  'attack',
  'defense',
  'intelligence',
  'wisdom',
  'speed',
  'manaPool',
];

export type GrowthGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

/**
 * What one level can do to one stat, per grade: the odds (in %) of gaining 0, 1 or 2 POINTS,
 * indexed by the points. A grade is how often a stat grows: an S lands about half its levels and
 * sometimes +2, an F almost never.
 *
 * Every row's mean is exactly `GROWTH_PER_LEVEL × (0.1 + 0.3 × GRADE_COST)`: the old roll's
 * figure scaled so level 100 stands about where level 30 stood (docs/campaign.md §6), which keeps
 * HP growing no faster than the damage formula can follow.
 */
export const GRADE_ROLL: Record<GrowthGrade, readonly number[]> = {
  S: [52, 39, 9],
  A: [58, 36, 6],
  B: [65, 31, 4],
  C: [72, 26, 2],
  D: [79, 21],
  E: [88, 12],
  F: [97, 3],
};

/** The share of the old cap-30 roll HP and Mana take a level now. */
export const GROWTH_PER_LEVEL = 0.3;

/** Chance a level's roll for that stat lands at all — everything in the row past the miss. */
export const GRADE_CHANCE: Record<GrowthGrade, number> = Object.fromEntries(
  (Object.entries(GRADE_ROLL) as [GrowthGrade, readonly number[]][]).map(([grade, row]) => [grade, (100 - row[0]) / 100])
) as Record<GrowthGrade, number>;

/** Mean points a level pays that stat. Linear in cost — see GRADE_ROLL. */
export function gradeExpectedPoints(grade: GrowthGrade): number {
  return GRADE_ROLL[grade].reduce((sum, weight, points) => sum + (weight / 100) * points, 0);
}

/** The most points one level can land on a stat of that grade. */
export function gradeMaxPoints(grade: GrowthGrade): number {
  return GRADE_ROLL[grade].length - 1;
}

/**
 * The stats a level pays in bulk (2026-12-22, per user direction, docs/campaign.md §6): five levels apart
 * should be a hard fight, and damage reads only their ratio, so these can grow fast without
 * lengthening a fight between equals. HP and Mana keep the slow roll above: HP is what a fight's
 * length is made of, and a move's price is fixed.
 */
export const FIGHTING_STATS: readonly GrowthStatKey[] = ['attack', 'defense', 'intelligence', 'wisdom', 'speed'];

/** Points every level pays across the fighting stats, whatever the hero: grades decide where, never how much. */
export const FIGHTING_POINTS_PER_LEVEL = 10;

export function isFightingStat(stat: StatKey): boolean {
  return (FIGHTING_STATS as readonly StatKey[]).includes(stat);
}

/** Expected points a level pays each fighting stat: the fixed budget split by grade weight, cost + 1. */
export function fightingShares(grades: GrowthGrades): Record<string, number> {
  const weight = (stat: GrowthStatKey) => GRADE_COST[grades[stat]] + 1;
  const total = FIGHTING_STATS.reduce((sum, stat) => sum + weight(stat), 0);
  return Object.fromEntries(FIGHTING_STATS.map((stat) => [stat, (FIGHTING_POINTS_PER_LEVEL * weight(stat)) / total]));
}

/** Mean raw growth a level pays one stat of this line. */
export function expectedLevelGain(grades: GrowthGrades, stat: GrowthStatKey): number {
  return isFightingStat(stat) ? fightingShares(grades)[stat] : gradeExpectedPoints(grades[stat]) * growthUnitFor(stat);
}

/**
 * What a grade costs against the grade budget. The SECOND budget: the 550 stat rule alone stops
 * being enough to say a hero is fairly costed the moment growth exists, because a low base with
 * S-grades outruns a high base with F-grades however the 550 is spent.
 */
export const GRADE_COST: Record<GrowthGrade, number> = { S: 6, A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };

/** Every hero's grades sum to exactly this — seven stats at an average of B. */
export const GRADE_BUDGET = 28;

/**
 * What one POINT of a roll is worth on the stat line. HP is NOT a special case: CLAUDE.md's own
 * measured break-even is ≈0.33 a point, so 3 HP is 1 point's worth of anything else. Mana grows
 * 1 a point (2026-09-28, per user direction, back from 2026-09-13's 2): at 2 the pool outgrew
 * every price by Act 3 and mana stopped being a decision. A deeper pool is bought now — the
 * Wellspring, the Mana Well, gear (docs/mana.md "Growing the pool").
 */
export const GROWTH_UNIT = 1;
export const GROWTH_UNIT_HP = 3;
export const GROWTH_UNIT_MANA = 1;

export function growthUnitFor(stat: StatKey): number {
  return stat === 'hp' ? GROWTH_UNIT_HP : stat === 'manaPool' ? GROWTH_UNIT_MANA : GROWTH_UNIT;
}

/** One stat's roll: the points the grade's row lands on, for one uniform draw. */
export function rollGradePoints(grade: GrowthGrade, random: () => number = Math.random): number {
  const row = GRADE_ROLL[grade];
  const draw = random();
  let cumulative = 0;
  for (let points = 0; points < row.length; points++) {
    cumulative += row[points];
    if (draw < cumulative / 100) return points;
  }
  return row.length - 1;
}

export type GrowthGrades = Record<GrowthStatKey, GrowthGrade>;

/**
 * The fallback for a hero with no authored line. Every one of the 36 authors its own as of
 * 2026-09-10 and test/roster.test.ts refuses a hero that does not, so this is reached only by a
 * hero definition mid-authoring. All-B is exactly the budget, so such a hero is fairly costed
 * rather than free.
 */
export const DEFAULT_GRADES: GrowthGrades = Object.fromEntries(
  GROWTH_STATS.map((stat) => [stat, 'B' as GrowthGrade])
) as GrowthGrades;

export function gradesFor(hero: HeroDefinition | undefined): GrowthGrades {
  return hero?.growthGrades ?? DEFAULT_GRADES;
}

/** Every roll from level 1 to `level` at its grade's mean, rounded once — a line nobody rolled (Constructed). */
export function expectedGrowthAt(hero: HeroDefinition | undefined, level: number): Partial<Record<StatKey, number>> {
  const grades = gradesFor(hero);
  const levels = Math.max(0, level - 1);
  const grants: Partial<Record<StatKey, number>> = {};
  for (const stat of GROWTH_STATS) {
    const amount = Math.round(levels * expectedLevelGain(grades, stat));
    if (amount !== 0) grants[stat] = amount;
  }
  return grants;
}

/** The grades THIS hero rolls against: a rewire path trades the Attack and Intelligence grades with the stats (docs/evolution-simplification.md §4). */
export function entryGradesFor(hero: HeroDefinition | undefined, entry: Pick<RosterEntry, 'offenseSwapped'>): GrowthGrades {
  const grades = gradesFor(hero);
  return entry.offenseSwapped ? { ...grades, attack: grades.intelligence, intelligence: grades.attack } : grades;
}

export function gradeBudgetOf(grades: GrowthGrades): number {
  return GROWTH_STATS.reduce((total, stat) => total + GRADE_COST[grades[stat]], 0);
}

// --- The XP curve ---

/** Every chapter runs three: the Doodles, a hero fight, the Guardian (docs/chapters.md, 2026-12-03, per user direction). */
export const ENCOUNTERS_PER_ACT = 3;

/**
 * The cumulative XP to BE a level — Pokémon's Medium Fast, `L³`, 27,000 to the cap
 * (docs/xp-overhaul.md §2). Convex on purpose: a fixed grant is worth more levels to a hero
 * below par and fewer to one above it, which is what makes one encounter's XP both the catch-up
 * and the carry's throttle without a rule for either.
 */
export function xpForLevel(level: number): number {
  const at = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return at * at * at;
}

/** The bar's top: XP never accumulates past it. */
export const MAX_XP = xpForLevel(MAX_LEVEL);

/** The level `xp` has reached — the largest L in 1..MAX_LEVEL with `xpForLevel(L) ≤ xp`. */
export function levelForXp(xp: number): number {
  let level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Math.cbrt(Math.max(0, xp)))));
  while (level < MAX_LEVEL && xpForLevel(level + 1) <= xp) level++;
  while (level > 1 && xpForLevel(level) > xp) level--;
  return level;
}

/** A hero's level is read off its XP, never stored beside it: two figures for one fact drift. */
export function levelOf(entry: Pick<RosterEntry, 'xp'>): number {
  return levelForXp(entry.xp);
}

/** How far into its level `xp` sits, 0..1 — the bar. 1 at the cap: full, with nowhere to go. */
export function xpProgress(xp: number): number {
  const level = levelForXp(xp);
  if (level >= MAX_LEVEL) return 1;
  const floor = xpForLevel(level);
  return Math.max(0, Math.min(1, (xp - floor) / (xpForLevel(level + 1) - floor)));
}

/** XP still owed before the next level — 0 at the cap. */
export function xpToNextLevel(xp: number): number {
  const level = levelForXp(xp);
  return level >= MAX_LEVEL ? 0 : xpForLevel(level + 1) - xp;
}

/**
 * XP a won encounter pays every roster hero, by act — the AUTHORED object (2026-09-13, per user
 * direction, reversing docs/xp-overhaul.md §2's "derived from the level table"). A level table
 * paid out in XP sized to land a hero at par exactly ON a level filled the bar to the top every
 * fight, so XP was a number nobody ever saw and a level-up count with no rhyme to it. Now the
 * number is what a fight pays, a level costs what the cube says, and the bar lands wherever that
 * leaves it — sometimes part-way, which is how a player reads that a hero behind par is climbing
 * faster and that the next fight is worth more than the last. Par is DERIVED
 * (`levelAfterEncounters`) and no longer authored.
 *
 * Sized so par reaches the chapter-end levels — 6 / 11 / 16 / 20 / 24 — which `enemyLevelFor`
 * reads (docs/chapters.md): a chapter is four fights' worth, two standard and the Guardian's
 * double. Index is the chapter, 0-based; the last entry is the finale's one fight. First-pass
 * playtest figures.
 */
export const ENCOUNTER_XP_BY_ACT: readonly number[] = [54, 279, 691, 976, 1456, 5000];

/**
 * What a fight's KIND pays over the act's base — the one place a node type prices its XP. The
 * Guardian is two fights' worth; the Elite (2026-09-14, per user direction) one and a half, so
 * the fork's harder tile pays in XP as well as in loot and the preview reads as a reason, not
 * only a risk. Par (below) assumes the Skirmish, so an Elite is XP ABOVE par — a player who takes
 * every Elite runs ~2,800 XP ahead over a run, a level by the end of act 5 and a fuller bar
 * throughout, never a whole act.
 */
export type EncounterXpKind = 'standard' | 'doodle' | 'heroFight' | 'elite' | 'guardian';
/** The Doodles pay less and the hero fight more (2026-12-08, per user direction): a chapter still sums to four standard fights, so par is unmoved at its ends. */
export const ENCOUNTER_XP_MULTIPLIER: Record<EncounterXpKind, number> = { standard: 1, doodle: 0.75, heroFight: 1.25, elite: 1.5, guardian: 2 };

/** The act's base fight, 1-based; the finale act reads its own entry. What the node dossier prices against. */
export function encounterXpForAct(actNumber: number): number {
  return ENCOUNTER_XP_BY_ACT[Math.max(1, Math.min(actNumber, ENCOUNTER_XP_BY_ACT.length)) - 1];
}

/** The kind a map node pays as. The finale is its own base figure, not a Guardian. */
export function encounterXpKind(nodeType: MapNodeType): EncounterXpKind {
  // The Titan's Eyes pay nothing anyone can spend — the run ends on them — so the kind is moot.
  if (nodeType === 'fight' || nodeType === 'battle') return 'doodle';
  if (nodeType === 'skirmish') return 'heroFight';
  return nodeType === 'boss' ? 'guardian' : nodeType === 'elite' ? 'elite' : 'standard';
}

/**
 * A fight's XP for one hero, scaled by the level gap on Pokémon Gen 5's shape (docs/campaign.md §6,
 * 2026-12-17, per user direction): an enemy above the hero pays more, one below pays less, equal
 * levels pay the figure. Grinding low content limits itself, and a hero behind catches up.
 */
export function gapScaledXp(xp: number, enemyLevel: number, heroLevel: number): number {
  return Math.round(xp * Math.pow((2 * enemyLevel + 10) / (enemyLevel + heroLevel + 10), 2.5));
}

/** Won encounters in a full clear: three an act for acts 1-5, then the finale's one fight. Nothing past it pays. */
export const TOTAL_ENCOUNTERS = ENCOUNTERS_PER_ACT * (ENCOUNTER_XP_BY_ACT.length - 1) + 1;

/**
 * The kind par assumes for the Nth won encounter: the map guarantees three an act with the
 * Guardian last, and the fork is taken as its Skirmish — the floor, so that the Elite's bonus
 * is above par rather than baked into it.
 */
export function encounterXpKindAtPar(encountersWon: number): EncounterXpKind {
  const act = Math.floor((encountersWon - 1) / ENCOUNTERS_PER_ACT);
  if (act >= ENCOUNTER_XP_BY_ACT.length - 1) return 'standard';
  const slot = encountersWon % ENCOUNTERS_PER_ACT;
  return slot === 0 ? 'guardian' : slot === 1 ? 'doodle' : 'heroFight';
}

/**
 * XP the Nth won encounter of a run pays every roster hero (1-based): the act's base, read off
 * the count, times the kind's multiplier, read off the node that was fought (par's kind when no
 * node is named). Known before the fight rather than rolled after it. A DELTA, never a target —
 * a hero that joined late missed the grants before it and is behind — but the same XP climbs
 * further from lower down the cube, so the gap closes slowly on its own.
 */
export function xpForEncounter(encountersWon: number, kind: EncounterXpKind = encounterXpKindAtPar(encountersWon)): number {
  if (encountersWon < 1 || encountersWon > TOTAL_ENCOUNTERS) return 0;
  const act = Math.floor((encountersWon - 1) / ENCOUNTERS_PER_ACT);
  return Math.round(encounterXpForAct(act + 1) * ENCOUNTER_XP_MULTIPLIER[kind]);
}

/** Par, in XP: what a hero that never missed a win holds after `encountersWon`. */
export function xpAfterEncounters(encountersWon: number): number {
  let xp = xpForLevel(1);
  for (let n = 1; n <= Math.min(encountersWon, TOTAL_ENCOUNTERS); n++) xp += xpForEncounter(n);
  return Math.min(MAX_XP, xp);
}

/** Par, in levels — DERIVED from the XP table, never authored beside it. */
export function levelAfterEncounters(encountersWon: number): number {
  return levelForXp(xpAfterEncounters(encountersWon));
}

/** Par after each encounter, index = encounters won. Derived; here so the tests and the docs can read the walk at a glance. */
export const LEVEL_AFTER_ENCOUNTER: readonly number[] = Array.from({ length: TOTAL_ENCOUNTERS + 1 }, (_, n) => levelAfterEncounters(n));

// --- The roll ---

/**
 * One level's worth of growth for one hero. Each fighting stat lands on its share rounded up or down,
 * the mean exact, so a level pays at least 6 of its 10; HP and Mana roll their grade's row.
 */
export function rollLevelGrowth(
  grades: GrowthGrades,
  random: () => number = Math.random
): Partial<Record<StatKey, number>> {
  const gained: Partial<Record<StatKey, number>> = {};
  const shares = fightingShares(grades);
  for (const stat of GROWTH_STATS) {
    const amount = isFightingStat(stat) ? Math.floor(shares[stat] + random()) : rollGradePoints(grades[stat], random) * growthUnitFor(stat);
    if (amount > 0) gained[stat] = amount;
  }
  return gained;
}

/** A hero's growth re-rolled from level 1 to where it stands, for a save written under an older roll. */
export function rerolledGrowth(entry: RosterEntry, hero: HeroDefinition | undefined, random: () => number): Partial<Record<StatKey, number>> {
  const grades = entryGradesFor(hero, entry);
  let gained: Partial<Record<StatKey, number>> = {};
  for (let level = 1; level < levelOf(entry); level++) gained = mergeStatMods(gained, rollLevelGrowth(grades, random));
  return gained;
}

/**
 * `xp` onto one hero, capped at MAX_XP, rolling growth for every level the grant crosses. Returns
 * the entry and what it gained, so a caller can report it without re-deriving.
 */
export function grantXp(
  entry: RosterEntry,
  hero: HeroDefinition | undefined,
  xp: number,
  random: () => number = Math.random
): { entry: RosterEntry; gained: Partial<Record<StatKey, number>> } {
  const grades = entryGradesFor(hero, entry);
  const next = Math.min(MAX_XP, entry.xp + Math.max(0, xp));
  const target = levelForXp(next);
  let gained: Partial<Record<StatKey, number>> = {};
  for (let level = levelOf(entry); level < target; level++) {
    gained = mergeStatMods(gained, rollLevelGrowth(grades, random));
  }
  return {
    entry: { ...entry, xp: next, growthStatGrants: mergeStatMods(entry.growthStatGrants, gained) },
    gained,
  };
}

/**
 * `levels` whole levels onto one hero — what a generated hero takes on arrival (a Guild hire),
 * landing it exactly ON a level rather than part-way to the next.
 */
export function levelUpEntry(
  entry: RosterEntry,
  hero: HeroDefinition | undefined,
  levels: number,
  random: () => number = Math.random
): { entry: RosterEntry; gained: Partial<Record<StatKey, number>> } {
  const target = Math.min(MAX_LEVEL, levelOf(entry) + Math.max(0, levels));
  return grantXp(entry, hero, xpForLevel(target) - entry.xp, random);
}

/**
 * What one won encounter did to ONE hero. The roll is destructive — a grade is a coin, not a
 * schedule — so what it produced has to be carried out of the grant rather than read back off the
 * entry afterwards. The post-battle screen is the only reader.
 */
export interface HeroLevelUp {
  rosterId: string;
  heroId: string;
  fromLevel: number;
  /** Equal to `fromLevel` for a hero already at MAX_LEVEL; it is still on the roster and still reported. */
  toLevel: number;
  /** The bar's two ends: where the XP stood and where the grant left it. Capped at MAX_XP, so a hero at the cap gains none. */
  fromXp: number;
  toXp: number;
  gained: Partial<Record<StatKey, number>>;
}

/**
 * What one won encounter does to the whole roster — benched heroes included, which is the point —
 * and the per-hero report of what it rolled.
 */
export function applyEncounterLevels(
  run: RunState,
  heroLookup: Record<string, HeroDefinition>,
  random: () => number = Math.random,
  /** What was fought — the Elite and the Guardian pay more than the count alone says. */
  kind: EncounterXpKind = encounterXpKindAtPar(run.encountersWon)
): { run: RunState; report: HeroLevelUp[] } {
  return levelRoster(run, heroLookup, xpForEncounter(run.encountersWon, kind), () => random);
}

/**
 * The same grant with each hero rolling on its own stream off a fight's seed (`levelRandomFor`),
 * so the Victory screen can show exactly what the resolve will land (`previewLevelUp`).
 */
export function applySeededEncounterLevels(
  run: RunState,
  heroLookup: Record<string, HeroDefinition>,
  seed: number,
  kind: EncounterXpKind = encounterXpKindAtPar(run.encountersWon),
  /** The fight's MVP, paid its bonus on top of the roster's grant (run/mvp.ts). */
  mvpRosterId?: string
): { run: RunState; report: HeroLevelUp[] } {
  return levelRoster(run, heroLookup, xpForEncounter(run.encountersWon, kind), (rosterId) => levelRandomFor(seed, rosterId), mvpRosterId);
}

/** The MVP's bonus, as a share of the fight's grant. */
export const MVP_XP_SHARE = 0.5;

/** What one hero takes from a fight that paid the roster `xp`: the grant, and the MVP's bonus on top. */
export function fightXpFor(xp: number, rosterId: string, mvpRosterId?: string | null): number {
  return rosterId === mvpRosterId ? xp + Math.round(xp * MVP_XP_SHARE) : xp;
}

/** XP onto ONE hero (the Mentor), rolled on its own stream off `seed`, with its line of the report. */
export function applySeededXp(
  run: RunState,
  heroLookup: Record<string, HeroDefinition>,
  rosterId: string,
  xp: number,
  seed: number
): { run: RunState; line: HeroLevelUp } {
  const entry = run.roster.find((r) => r.rosterId === rosterId);
  if (!entry) throw new Error(`${rosterId} is not on the roster`);
  const { entry: levelled, line } = levelEntry(entry, heroLookup[entry.heroId], xp, levelRandomFor(seed, rosterId));
  return { run: { ...run, roster: run.roster.map((r) => (r.rosterId === rosterId ? levelled : r)) }, line };
}

/** One hero's line of the report, rolled on the stream `applySeededEncounterLevels` will use. */
export function previewLevelUp(entry: RosterEntry, hero: HeroDefinition | undefined, xp: number, seed: number): HeroLevelUp {
  return levelEntry(entry, hero, xp, levelRandomFor(seed, entry.rosterId)).line;
}

/**
 * A hero's own stream off a fight's seed, keyed by roster id rather than drawn in roster order —
 * so a hero leaving the roster between the Victory screen and the resolve moves nobody's roll.
 */
export function levelRandomFor(seed: number, rosterId: string): () => number {
  let h = 0x811c9dc5 ^ seed;
  for (let i = 0; i < rosterId.length; i++) {
    h ^= rosterId.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  let state = createRng(h >>> 0);
  return () => {
    const { value, nextState } = nextFloat(state);
    state = nextState;
    return value;
  };
}

function levelEntry(
  entry: RosterEntry,
  hero: HeroDefinition | undefined,
  xp: number,
  random: () => number
): { entry: RosterEntry; line: HeroLevelUp } {
  const { entry: levelled, gained } = grantXp(entry, hero, xp, random);
  return {
    entry: levelled,
    line: {
      rosterId: entry.rosterId,
      heroId: entry.heroId,
      fromLevel: levelOf(entry),
      toLevel: levelOf(levelled),
      fromXp: entry.xp,
      toXp: levelled.xp,
      gained,
    },
  };
}

function levelRoster(
  run: RunState,
  heroLookup: Record<string, HeroDefinition>,
  xp: number,
  randomFor: (rosterId: string) => () => number,
  mvpRosterId?: string
): { run: RunState; report: HeroLevelUp[] } {
  if (xp <= 0) return { run, report: [] };
  const report: HeroLevelUp[] = [];
  const roster = run.roster.map((entry) => {
    const { entry: levelled, line } = levelEntry(entry, heroLookup[entry.heroId], fightXpFor(xp, entry.rosterId, mvpRosterId), randomFor(entry.rosterId));
    report.push(line);
    return levelled;
  });
  // The reserve levels too, or it would rot — silently: the report is the seated six.
  const reserve = run.reserve.map((entry) => levelEntry(entry, heroLookup[entry.heroId], xp, randomFor(entry.rosterId)).entry);
  return { run: { ...run, roster, reserve }, report };
}

/** The same grant, for a caller with nowhere to report it (the simulator, the tests). */
export function grantEncounterLevels(
  run: RunState,
  heroLookup: Record<string, HeroDefinition>,
  random: () => number = Math.random,
  kind: EncounterXpKind = encounterXpKindAtPar(run.encountersWon)
): RunState {
  return applyEncounterLevels(run, heroLookup, random, kind).run;
}
