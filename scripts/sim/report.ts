// Aggregate -> a plain-text balance report. Nothing here decides anything; it
// only lays the counters out so a designer can read them.

import { INK_FROM_ROUND as INK_START } from '../../src/engine/combat/inkmaster';
import { heroes } from '../../src/data/heroes';
import { runEvents } from '../../src/data/events';
import { allCombatants } from '../../src/data/content';
import { relics } from '../../src/data/relics';
import { passives } from '../../src/data/passives';
import { fieldEffects } from '../../src/data/fieldEffects';
import { classes } from '../../src/data/classes';
import { locations } from '../../src/data/locations';
import { progressionTable } from '../../src/data/progression';
import { moves } from '../../src/data/moves';
import { equipment } from '../../src/data/equipment';
import { ITEM_CATALOG } from '../../src/data/itemCatalog';
import { DEFAULT_SCHEDULE, fullMovepool } from '../../src/run/progression';
import type { MoveAgg } from './types';
import { TOTAL_ACTS } from '../../src/run/state';
import type { Aggregate, ChoiceAgg, HeroAgg } from './types';
import { addTimeCounts, emptyTimeCounts, PACE_PROFILES, SCREEN_SECONDS, secondsFor, type ScreenKind } from './time';

function pct(numerator: number, denominator: number): string {
  if (denominator === 0) return '   -  ';
  return `${((100 * numerator) / denominator).toFixed(1).padStart(5)}%`;
}

function num(value: number, digits = 1): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '-';
}

function mean(sum: number, n: number): string {
  return n > 0 ? num(sum / n, 2) : '-';
}

function pad(text: string, width: number): string {
  return text.length >= width ? text.slice(0, width) : text + ' '.repeat(width - text.length);
}

function padStart(text: string, width: number): string {
  return text.length >= width ? text : ' '.repeat(width - text.length) + text;
}

/** Mean and quantiles of a whole-minute histogram (index = minutes). */
function quantiles(histogram: readonly number[]): { mean: number; p10: number; p50: number; p90: number } {
  let n = 0;
  let sum = 0;
  for (let m = 0; m < histogram.length; m++) {
    n += histogram[m] ?? 0;
    sum += (histogram[m] ?? 0) * (m + 0.5);
  }
  if (n === 0) return { mean: NaN, p10: NaN, p50: NaN, p90: NaN };
  const at = (q: number) => {
    let seen = 0;
    for (let m = 0; m < histogram.length; m++) {
      seen += histogram[m] ?? 0;
      if (seen >= q * n) return m + 0.5;
    }
    return histogram.length;
  };
  return { mean: sum / n, p10: at(0.1), p50: at(0.5), p90: at(0.9) };
}

function heading(title: string): string {
  return `\n${'='.repeat(78)}\n${title}\n${'='.repeat(78)}`;
}

/**
 * The lift of taking an option over leaving it on the table. Both arms come
 * from the same randomized decision points, so the difference is the option's
 * own contribution; `se` is the two-sample standard error of that difference.
 */
export interface Lift {
  n: number;
  lift: number;
  se: number;
  z: number;
  pickRate: number;
  winRatePicked: number;
}

export function liftOf(choice: ChoiceAgg): Lift {
  const nPicked = choice.picked;
  const nRest = choice.offered - choice.picked;
  const restProgress = choice.offeredProgress - choice.pickedProgress;
  const restProgressSq = choice.offeredProgressSq - choice.pickedProgressSq;
  if (nPicked < 2 || nRest < 2) {
    return { n: nPicked, lift: 0, se: Infinity, z: 0, pickRate: 0, winRatePicked: 0 };
  }
  const meanPicked = choice.pickedProgress / nPicked;
  const meanRest = restProgress / nRest;
  const varPicked = Math.max(0, choice.pickedProgressSq / nPicked - meanPicked * meanPicked);
  const varRest = Math.max(0, restProgressSq / nRest - meanRest * meanRest);
  const se = Math.sqrt(varPicked / nPicked + varRest / nRest);
  const lift = meanPicked - meanRest;
  return {
    n: nPicked,
    lift,
    se,
    z: se > 0 ? lift / se : 0,
    pickRate: choice.picked / choice.offered,
    winRatePicked: nPicked > 0 ? choice.pickedWins / nPicked : 0,
  };
}

function liftTable(title: string, bucket: Record<string, ChoiceAgg>, label: (id: string) => string, minN = 30): string {
  const rows = Object.keys(bucket)
    .map((id) => ({ id, ...liftOf(bucket[id]) }))
    .filter((row) => row.n >= minN)
    .sort((a, b) => b.lift - a.lift);
  if (rows.length === 0) return `${title}\n  (no option reached n=${minN})\n`;
  const lines = [
    title,
    `  ${pad('option', 34)}${padStart('n', 6)}${padStart('lift', 8)}${padStart('±se', 7)}${padStart('z', 7)}${padStart('win%', 7)}`,
  ];
  for (const row of rows) {
    const flag = Math.abs(row.z) >= 2 ? (row.z > 0 ? '  <<' : '  >>') : '';
    lines.push(
      `  ${pad(label(row.id), 34)}${padStart(String(row.n), 6)}${padStart(num(row.lift, 2), 8)}${padStart(num(row.se, 2), 7)}${padStart(num(row.z, 1), 7)}${padStart(num(100 * row.winRatePicked, 1), 7)}${flag}`
    );
  }
  return lines.join('\n') + '\n';
}

const pathNames: Record<string, string> = {};
for (const heroId of Object.keys(progressionTable.evolutions)) {
  for (const node of progressionTable.evolutions[heroId]) {
    for (const path of node.paths) {
      pathNames[path.id] = `${heroes[heroId]?.name ?? heroId}: ${path.name}`;
    }
  }
}

/**
 * Which player heroes can ever hold a move, and by what route: the level pool, an Evolution path's
 * grant or graft line, a Class, or the signature slot. A move with no route is enemy-only content
 * (a spawn kit, a Guardian's) and is reported under the enemy side alone.
 */
type MoveRoute = 'pool' | 'evolution' | 'class' | 'signature';
const moveRoutes: Record<string, { route: MoveRoute; heroIds: Set<string> }> = {};
function addRoute(moveId: string, route: MoveRoute, heroId: string): void {
  const slot = (moveRoutes[moveId] ??= { route, heroIds: new Set() });
  slot.heroIds.add(heroId);
}
for (const heroId of Object.keys(heroes)) {
  const hero = heroes[heroId];
  for (const id of fullMovepool(progressionTable, hero)) addRoute(id, 'pool', heroId);
  for (const node of progressionTable.evolutions[heroId] ?? []) {
    for (const path of node.paths) {
      for (const id of [...path.unlocksMoveIds, ...(path.learnableMoveIds ?? [])]) addRoute(id, 'evolution', heroId);
    }
  }
  if (hero.signatureMoveId) addRoute(hero.signatureMoveId, 'signature', heroId);
}
for (const cls of Object.values(classes)) {
  if (cls.grantsMoveId) addRoute(cls.grantsMoveId, 'class', '*');
}

/** The bucket a move is reported under: its authored tier, or the route that makes it tierless. */
function moveBucket(id: string): string {
  const route = moveRoutes[id]?.route;
  if (route === 'signature' || route === 'class') return route;
  return moves[id]?.tier ?? (route ? 'untiered' : 'enemy-only');
}

function moveRow(id: string, m: MoveAgg, playerTurns: number, offers?: { offered: number; taken: number }): string {
  const move = moves[id];
  const perCast = (v: number) => (m.casts > 0 ? num(v / m.casts, 0) : '-');
  const heroCount = moveRoutes[id]?.heroIds.size ?? 0;
  const offerCell = offers ? `${offers.offered}/${offers.taken}` : '';
  return (
    `  ${pad(move?.name ?? id, 22)}${pad(move?.type ?? '', 8)}${pad(move?.category?.slice(0, 4) ?? '', 5)}${padStart(String(move?.manaCost ?? 0), 5)}` +
    `${padStart(heroCount ? String(heroCount) : '-', 6)}${padStart(offerCell, 11)}${padStart(String(m.casts), 8)}${padStart(num(playerTurns > 0 ? (m.casts * 1000) / playerTurns : 0, 1), 8)}` +
    `${padStart(perCast(m.damage), 9)}${padStart(m.dot > 0 ? pct(m.dot, m.damage).trim() : '', 6)}${padStart(perCast(m.healing), 9)}${padStart(m.casts > 0 ? num((100 * m.kos) / m.casts, 1) : '-', 8)}` +
    `${padStart(m.manaSpent > 0 ? num(m.damage / m.manaSpent, 2) : '-', 9)}`
  );
}

const MOVE_HEADER = `  ${pad('move', 22)}${pad('type', 8)}${pad('cat', 5)}${padStart('mana', 5)}${padStart('heroes', 6)}${padStart('offer/take', 11)}${padStart('casts', 8)}${padStart('/1k turn', 8)}${padStart('dmg/cast', 9)}${padStart('dot', 6)}${padStart('heal/cst', 9)}${padStart('KO/100', 8)}${padStart('dmg/mana', 9)}`;

export function formatReport(
  agg: Aggregate,
  meta: { runs: number; levelPolicy: string; seed: number; xpMult: number; switching: boolean; pilot: string; cycle: number; wallMs: number }
): string {
  const out: string[] = [];
  const R = agg.runs || 1;

  out.push('TITANPACT — BATCH RUN SIMULATION');
  out.push(
    `runs=${agg.runs}  pilot=${meta.pilot}  cycle=${meta.cycle}  levelPolicy=${meta.levelPolicy}  xpMult=${meta.xpMult}  playerSwitching=${meta.switching ? 'on' : 'off'}` +
      `  baseSeed=${meta.seed}  wall=${(meta.wallMs / 1000).toFixed(1)}s  cpu=${(agg.elapsedMs / 1000).toFixed(0)}s`
  );
  if (meta.pilot === 'greedy') {
    out.push('The player side is piloted by scripts/sim/pilot.ts: it scores every option in HP off the');
    out.push('real damage, heal and status pipelines, finishes what it can kill, and cycles for a');
    out.push('better matchup. One ply deep — a better floor, not a ceiling.');
  } else {
    out.push('The player side is piloted by src/run/ai.ts, which aims at type matchups but never');
    out.push('plans, and cycles a hero out rather than Resting.');
  }
  out.push('The ENEMY is always src/run/ai.ts — what the game ships — and never switches. Player');
  out.push('skill is a CONSTANT within a batch, not a variable: absolute win rates are a floor,');
  out.push('and the comparisons between options are the part that transfers.');

  // --- Run outcomes ---
  out.push(heading('1. RUN OUTCOMES'));
  out.push(`  full-clear rate            ${pct(agg.wins, R)}   (${agg.wins}/${agg.runs})`);
  out.push(`  encounters won per run     ${num(agg.encountersWonSum / R, 2)}`);
  out.push(`  mean roster level at end   ${num(agg.rosterLevelEndSum / R, 2)}`);
  {
    const k = agg.knockouts;
    const fights = agg.encountersWonSum + (agg.runs - agg.wins);
    out.push(
      `  knockouts persisting       ${num(k.koInWins / R, 2)} /run in won fights; ${pct(k.shortHanded, Math.max(1, fights))} of fights entered short-handed ` +
        `(${num(k.downEntering / Math.max(1, k.shortHanded), 2)} down when so); ` +
        `stood up by a Rest ${num(k.restsWhileDown / R, 2)}, a mend ${num(k.mendsWhileDown / R, 2)} /run`
    );
    const byKind = Object.entries(k.koInWinsByKind).sort((a, b) => b[1] - a[1]);
    if (byKind.length > 0) {
      out.push(`    those KOs fell at: ${byKind.map(([kind, n]) => `${kind} ${pct(n, Math.max(1, k.koInWins))}`).join(', ')} — an act's last fight is mended at its end, so only the rest persist`);
    }
  }
  out.push('');
  out.push(`  ${pad('act', 6)}${padStart('entered', 10)}${padStart('cleared', 10)}${padStart('clear%', 9)}${padStart('died here', 11)}`);
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    out.push(
      `  ${pad(String(act), 6)}${padStart(String(agg.actEntered[act]), 10)}${padStart(String(agg.actCleared[act]), 10)}${padStart(pct(agg.actCleared[act], agg.actEntered[act]), 9)}${padStart(String(agg.deathAct[act]), 11)}`
    );
  }
  out.push('');
  {
    const sizes = Object.keys(agg.finaleBySize).map(Number).sort((a, b) => b - a);
    if (sizes.length > 0) {
      out.push(`  finale by heroes standing on entry: ${sizes.map((n) => `${n}: ${agg.finaleBySize[n].entered} (${pct(agg.finaleBySize[n].won, agg.finaleBySize[n].entered)} won)`).join(', ')}`);
      out.push('');
    }
  }
  out.push('  runs ended at node type:');
  for (const [type, count] of Object.entries(agg.deathByNodeType).sort((a, b) => b[1] - a[1])) {
    out.push(`    ${pad(type, 12)}${padStart(String(count), 7)}${padStart(pct(count, agg.runs - agg.wins), 8)}`);
  }

  // --- Run length ---
  out.push(heading('1b. RUN LENGTH (estimated wall-clock)'));
  out.push('  The sim counts beats, action declarations and screens; scripts/sim/time.ts prices each in');
  out.push('  seconds. The counts are measured, the prices are assumptions — read the shape, then fix');
  out.push('  the prices against a stopwatch.');
  out.push('');
  out.push(
    `  ${pad('completed runs, minutes', 26)}${padStart('mean', 8)}${padStart('p10', 8)}${padStart('median', 8)}${padStart('p90', 8)}${padStart('beats', 8)}${padStart('actions', 9)}${padStart('screens', 9)}`
  );
  const wholeWon = emptyTimeCounts();
  for (let act = 1; act <= TOTAL_ACTS; act++) addTimeCounts(wholeWon, agg.timeByActWon[act]);
  PACE_PROFILES.forEach((profile, i) => {
    const q = quantiles(agg.runMinutesWon[i]);
    const split = secondsFor(wholeWon, profile);
    const share = (part: number) => (split.total > 0 ? pct(part, split.total) : '-');
    out.push(
      `  ${pad(profile.label, 26)}${padStart(num(q.mean, 1), 8)}${padStart(num(q.p10, 0), 8)}${padStart(num(q.p50, 0), 8)}${padStart(num(q.p90, 0), 8)}${padStart(share(split.beats), 8)}${padStart(share(split.actions), 9)}${padStart(share(split.screens), 9)}`
    );
  });
  out.push('');
  out.push(`  ${pad('lost runs, minutes', 26)}${padStart('mean', 8)}${padStart('p10', 8)}${padStart('median', 8)}${padStart('p90', 8)}`);
  PACE_PROFILES.forEach((profile, i) => {
    const q = quantiles(agg.runMinutesLost[i]);
    out.push(`  ${pad(profile.label, 26)}${padStart(num(q.mean, 1), 8)}${padStart(num(q.p10, 0), 8)}${padStart(num(q.p50, 0), 8)}${padStart(num(q.p90, 0), 8)}`);
  });
  out.push('');
  out.push('  per act, completed runs, Reader profile (rounds = per fight, beats = per round):');
  out.push(
    `  ${pad('act', 6)}${padStart('fights', 8)}${padStart('rounds', 8)}${padStart('beats', 8)}${padStart('actions', 9)}${padStart('screens', 9)}${padStart('fight min', 11)}${padStart('other min', 11)}${padStart('total', 8)}`
  );
  const reader = PACE_PROFILES[0];
  const W = agg.wins || 1;
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    const t = agg.timeByActWon[act];
    const split = secondsFor(t, reader);
    const screens = Object.values(t.screens).reduce((a, b) => a + (b ?? 0), 0);
    out.push(
      `  ${pad(String(act), 6)}${padStart(num(t.fights / W, 1), 8)}${padStart(num(t.fights > 0 ? t.rounds / t.fights : 0, 1), 8)}${padStart(num(t.rounds > 0 ? t.beats / t.rounds : 0, 1), 8)}${padStart(num(t.actions / W, 0), 9)}${padStart(num(screens / W, 0), 9)}${padStart(num((split.beats + split.actions) / W / 60, 1), 11)}${padStart(num(split.screens / W / 60, 1), 11)}${padStart(num(split.total / W / 60, 1), 8)}`
    );
  }
  out.push('');
  out.push('  a full run PROJECTED, minutes: each act timed over the runs that finished it, summed:');
  out.push(`  ${pad('act', 6)}${padStart('runs', 7)}${PACE_PROFILES.map((p) => padStart(p.id, 10)).join('')}`);
  const projected = PACE_PROFILES.map(() => 0);
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    const n = agg.flow[`time:${act}:n`] ?? 0;
    const cells = PACE_PROFILES.map((p, i) => {
      const minutes = n > 0 ? (agg.flow[`time:${act}:${p.id}`] ?? 0) / n / 60 : 0;
      projected[i] += minutes;
      return padStart(n > 0 ? num(minutes, 1) : '-', 10);
    });
    out.push(`  ${pad(String(act), 6)}${padStart(String(n), 7)}${cells.join('')}`);
  }
  out.push(`  ${pad('total', 13)}${projected.map((m) => padStart(num(m, 1), 10)).join('')}`);
  out.push('');
  out.push('  where the out-of-fight minutes go, completed runs (Reader):');
  const screenRows = (Object.keys(wholeWon.screens) as ScreenKind[])
    .map((kind) => ({ kind, n: wholeWon.screens[kind] ?? 0, seconds: (wholeWon.screens[kind] ?? 0) * SCREEN_SECONDS[kind] }))
    .sort((a, b) => b.seconds - a.seconds);
  for (const row of screenRows) {
    out.push(`    ${pad(row.kind, 18)}${padStart(num(row.n / W, 1), 7)} /run${padStart(num(row.seconds / W / 60, 1), 8)} min`);
  }

  // --- Fight difficulty ---
  out.push(heading('2. FIGHT DIFFICULTY BY ACT AND NODE'));
  out.push('  player/enemy = fielded stat totals, six combat stats. It is the RATIO that says who is out-scaling whom.');
  out.push(
    `  ${pad('act:node', 16)}${padStart('n', 8)}${padStart('win%', 8)}${padStart('rounds', 8)}${padStart('endHP%', 8)}${padStart('player', 8)}${padStart('enemy', 8)}${padStart('ratio', 7)}`
  );
  const kindKeys = Object.keys(agg.fightKinds).sort((a, b) => {
    const [actA, typeA] = a.split(':');
    const [actB, typeB] = b.split(':');
    return Number(actA) - Number(actB) || typeA.localeCompare(typeB);
  });
  for (const key of kindKeys) {
    const k = agg.fightKinds[key];
    if (k.n < 5) continue;
    const player = k.playerStatsSum / k.n;
    const enemy = k.enemyStatsSum / k.n;
    out.push(
      `  ${pad(key, 16)}${padStart(String(k.n), 8)}${padStart(pct(k.wins, k.n), 8)}${padStart(num(k.roundsSum / k.n, 1), 8)}${padStart(num((100 * k.playerHpFracSum) / k.n, 1), 8)}${padStart(num(player, 0), 8)}${padStart(num(enemy, 0), 8)}${padStart(num(enemy > 0 ? player / enemy : 0, 2), 7)}`
    );
  }

  out.push('');
  out.push('  mana at the end of a won fight, standing player heroes (dry = cannot pay for its cheapest held move):');
  out.push(`  ${pad('act:node', 16)}${padStart('heroes', 8)}${padStart('mean%', 8)}${padStart('<half', 8)}${padStart('dry', 8)}${padStart('field%', 9)}${padStart('fieldDry', 10)}`);
  for (const key of kindKeys) {
    const k = agg.fightKinds[key];
    if (k.manaHeroes < 5) continue;
    out.push(
      `  ${pad(key, 16)}${padStart(String(k.manaHeroes), 8)}${padStart(num((100 * k.manaFracSum) / k.manaHeroes, 1), 8)}${padStart(pct(k.manaUnderHalf, k.manaHeroes), 8)}${padStart(pct(k.manaDry, k.manaHeroes), 8)}${padStart(k.manaActive > 0 ? num((100 * k.manaActiveFracSum) / k.manaActive, 1) : '-', 9)}${padStart(pct(k.manaActiveDry, k.manaActive), 10)}`
    );
  }

  // --- Guardians ---
  out.push(heading('3. GUARDIANS AND THE FINALE'));
  out.push(`  ${pad('fight', 30)}${padStart('n', 8)}${padStart('win%', 8)}${padStart('rounds', 8)}${padStart('endHP%', 8)}${padStart('ink%', 8)}`);
  const guardianKeys = Object.keys(agg.guardians).sort((a, b) => {
    if (a === 'FINALE') return 1;
    if (b === 'FINALE') return -1;
    return (a.split('@act')[1] ?? '').localeCompare(b.split('@act')[1] ?? '') || a.localeCompare(b);
  });
  for (const key of guardianKeys) {
    const g = agg.guardians[key];
    if (g.n < 3) continue;
    const [locId, act] = key.split('@act');
    const name = key === 'FINALE' ? 'The Endbringer (act 6)' : `${locations[locId]?.name ?? locId} (act ${act})`;
    out.push(
      `  ${pad(name, 30)}${padStart(String(g.n), 8)}${padStart(pct(g.wins, g.n), 8)}${padStart(num(g.roundsSum / g.n, 1), 8)}${padStart(num((100 * g.playerHpFracSum) / g.n, 1), 8)}${padStart(pct(g.inkFights, g.n), 8)}`
    );
  }

  // --- Heroes ---
  out.push(heading('4. HEROES'));
  out.push('  DPR = damage dealt per round on the field. dmg/taken > 1 means the hero out-trades. rest% = Rests per round on the field.');
  out.push(`  ${pad('hero', 20)}${padStart('runs', 6)}${padStart('fights', 8)}${padStart('win%', 7)}${padStart('DPR', 7)}${padStart('TPR', 7)}${padStart('ratio', 7)}${padStart('KO/f', 7)}${padStart('die%', 7)}${padStart('heal', 7)}${padStart('lvl', 6)}${padStart('rest%', 7)}`);
  const heroRows = Object.keys(agg.heroes)
    .filter((id) => agg.heroes[id].fielded >= 20)
    .sort((a, b) => {
      const ha = agg.heroes[a];
      const hb = agg.heroes[b];
      return hb.fieldedWins / hb.fielded - ha.fieldedWins / ha.fielded;
    });
  for (const id of heroRows) {
    const h = agg.heroes[id];
    const dpr = h.roundsActive > 0 ? h.damageDealt / h.roundsActive : 0;
    const tpr = h.roundsActive > 0 ? h.damageTaken / h.roundsActive : 0;
    out.push(
      `  ${pad(allCombatants[id]?.name ?? id, 20)}${padStart(String(h.runs), 6)}${padStart(String(h.fielded), 8)}${padStart(pct(h.fieldedWins, h.fielded), 7)}${padStart(num(dpr, 1), 7)}${padStart(num(tpr, 1), 7)}${padStart(num(tpr > 0 ? dpr / tpr : 0, 2), 7)}${padStart(num(h.kos / h.fielded, 2), 7)}${padStart(pct(h.deaths, h.fielded), 7)}${padStart(num(h.roundsActive > 0 ? h.healingDone / h.roundsActive : 0, 1), 7)}${padStart(num(h.runs > 0 ? h.finalLevelSum / h.runs : 0, 1), 6)}${padStart(pct(h.rests, h.roundsActive), 7)}`
    );
  }

  // Growth grades are authored to make placement, not size, the difference between heroes
  // (CLAUDE.md "Growth grades"): a late bloomer should read weak here and strong there. The
  // trade ratio is the per-hero number least confounded by which fights it was fielded in.
  out.push('');
  out.push('  HEROES BY HALF — acts 1-2 vs acts 3-6. ratio = damage dealt / damage taken per round on');
  out.push('  the field; delta = late minus early. Every hero grows the same 9.1 points a level, so a');
  out.push('  big positive delta is a late bloomer and a big negative one is front-loaded — or a kit');
  out.push('  the enemy curve outruns, which is the trap-pick shape to look for.');
  out.push(`  ${pad('hero', 20)}${padStart('early n', 8)}${padStart('ratio', 7)}${padStart('die%', 7)}${padStart('KO/f', 6)}${padStart('late n', 8)}${padStart('ratio', 7)}${padStart('die%', 7)}${padStart('KO/f', 6)}${padStart('delta', 7)}`);
  const halfRows = heroRows
    .map((id) => {
      const e = agg.heroesByHalf[`${id}:early`];
      const l = agg.heroesByHalf[`${id}:late`];
      const ratioOf = (h: HeroAgg | undefined) => (h && h.damageTaken > 0 ? h.damageDealt / h.damageTaken : NaN);
      return { id, e, l, re: ratioOf(e), rl: ratioOf(l) };
    })
    .filter((r) => r.e && r.l && r.e.fielded >= 20 && r.l.fielded >= 20)
    .sort((a, b) => b.rl - b.re - (a.rl - a.re));
  for (const r of halfRows) {
    const e = r.e!;
    const l = r.l!;
    out.push(
      `  ${pad(allCombatants[r.id]?.name ?? r.id, 20)}${padStart(String(e.fielded), 8)}${padStart(num(r.re, 2), 7)}${padStart(pct(e.deaths, e.fielded), 7)}${padStart(num(e.kos / e.fielded, 2), 6)}${padStart(String(l.fielded), 8)}${padStart(num(r.rl, 2), 7)}${padStart(pct(l.deaths, l.fielded), 7)}${padStart(num(l.kos / l.fielded, 2), 6)}${padStart((r.rl - r.re >= 0 ? '+' : '') + num(r.rl - r.re, 2), 7)}`
    );
  }

  out.push('');
  out.push(liftTable(
    '  DRAFT LIFT — extra encounters won when this starter was taken vs. left on the table:',
    agg.draftChoices,
    (id) => allCombatants[id]?.name ?? id,
    30
  ));

  out.push('  NODE LIFT — a map row offers several node types and the walk takes one at random, so');
  out.push('  this is the same matched comparison the tables above are: what taking THIS kind of node');
  out.push('  was worth against whatever else its row could have given. A row whose options were all');
  out.push('  one type contributes nothing.');
  out.push(liftTable('', agg.nodeChoices, (id) => id, 30));
  out.push('');

  out.push('  EVENT LIFT — an event node rolls one event among those eligible there, so this is which');
  out.push('  event was worth more than the others the same node could have been (not against the cache:');
  out.push('  read NODE LIFT for that). The pilot takes the first option it can, a gamble on its strongest');
  out.push('  hero, a recruit only into an empty seat, and never a curse.');
  out.push(liftTable('', agg.eventChoices, (id) => runEvents[id]?.name ?? id, 20));
  out.push('');

  // --- Enemies ---
  out.push(heading('5. ENEMIES'));
  out.push(`  ${pad('enemy', 22)}${padStart('fights', 8)}${padStart('lose%', 8)}${padStart('DPR', 8)}${padStart('TPR', 8)}${padStart('KO/f', 7)}${padStart('die%', 7)}`);
  const enemyRows = Object.keys(agg.enemies)
    .filter((id) => agg.enemies[id].fights >= 20)
    .sort((a, b) => agg.enemies[b].playerLosses / agg.enemies[b].fights - agg.enemies[a].playerLosses / agg.enemies[a].fights);
  // The finale's UNSEALED champions carry the same display name as the sealed ones they
  // replay, so a colliding name must show its id or the two rows are unreadable.
  const nameCounts: Record<string, number> = {};
  for (const id of enemyRows) {
    const name = allCombatants[id]?.name ?? id;
    nameCounts[name] = (nameCounts[name] ?? 0) + 1;
  }
  for (const id of enemyRows) {
    const e = agg.enemies[id];
    const name = allCombatants[id]?.name ?? id;
    const dpr = e.roundsActive > 0 ? e.damageDealt / e.roundsActive : 0;
    const tpr = e.roundsActive > 0 ? e.damageTaken / e.roundsActive : 0;
    out.push(
      `  ${pad(nameCounts[name] > 1 ? `${name} [${id}]` : name, 22)}${padStart(String(e.fights), 8)}${padStart(pct(e.playerLosses, e.fights), 8)}${padStart(num(dpr, 1), 8)}${padStart(num(tpr, 1), 8)}${padStart(num(e.kos / e.fights, 2), 7)}${padStart(pct(e.deaths, e.fights), 7)}`
    );
  }

  // --- Relics ---
  out.push(heading('6. RELICS'));
  out.push('  GUARDIAN BANNERS (fixed 1-of-5, so every offer count is identical):');
  out.push(liftTable('', agg.bannerChoices, (id) => relics[id]?.name ?? id, 15));
  out.push('  BOONS — the type-locked ones are only OFFERED to a roster that fields the type,');
  out.push('  so a low offer count there is the filter working, not a rare roll.');
  out.push(liftTable('', agg.boonChoices, (id) => passives[id]?.name ?? id, 15));

  // --- Classes ---
  out.push(heading('7. CLASSES'));
  out.push(liftTable('', agg.classChoices, (id) => classes[id]?.name ?? id, 20));

  // --- Evolution paths ---
  out.push(heading('8. EVOLUTION PATHS'));
  out.push('  Only paths that reached the minimum sample; a hero that rarely survives to level 5');
  out.push('  will not appear at all, which is itself worth noticing.');
  out.push(liftTable('', agg.evolutionChoices, (id) => pathNames[id] ?? id, 15));

  // --- Evolution timing ---
  // encountersWonAtChoice = fights won before the Evolution landed; three fights an act, so fight k
  // sits in act ceil(k/3) through act 5 and the finale after — a turn logged at k is after fight k.
  out.push('  when Evolutions land, by the act of the fight they followed (all runs):');
  {
    const byAct: number[] = [0, 0, 0, 0, 0, 0, 0];
    let total = 0;
    let weighted = 0;
    for (let k = 0; k < agg.evolutionAtEncounter.length; k++) {
      const n = agg.evolutionAtEncounter[k] ?? 0;
      if (!n) continue;
      total += n;
      weighted += n * k;
      byAct[Math.min(6, Math.max(1, Math.ceil(k / 3)))] += n;
    }
    out.push(`  ${pad('', 12)}${[1, 2, 3, 4, 5, 6].map((a) => padStart(`act ${a}`, 9)).join('')}${padStart('mean fight', 12)}`);
    out.push(`  ${pad('evolutions', 12)}${[1, 2, 3, 4, 5, 6].map((a) => padStart(pct(byAct[a], total), 9)).join('')}${padStart(total > 0 ? num(weighted / total, 1) : '-', 12)}`);
  }

  // --- Moves ---
  out.push(heading('8b. MOVES — player side'));
  out.push('  Every move the player side cast, by its bucket (authored tier; a signature or Class move is');
  out.push('  tierless). heroes = roster heroes that can ever hold it; /1k turn = casts per 1000 player');
  out.push('  turns; dmg/cast counts what hit the far side, Shield-absorbed included, recoil and self-cost');
  out.push('  excluded, the move\'s own DoT ticks credited to it (dot = their share); KO/100 = knockouts the');
  out.push('  move\'s last hit or tick landed per 100 casts; dmg/mana is damage per');
  out.push('  mana actually paid. Casts are pilot choices — a low count on a support move is the one-ply');
  out.push('  scorer as much as the card (see the credit floor in pilot.ts), so read damage moves as');
  out.push('  measured and utility moves as UNDER-measured. offer/take = rolled onto the table (schedule,');
  out.push('  Mentor, Tutor, signature) / taken by the kit — a move never offered is a pool-size question, a');
  out.push('  move offered and declined is the replace-at-cap scorer\'s call, a move held and never cast is the pilot\'s.');
  for (const bucket of ['early', 'mid', 'late', 'signature', 'class', 'untiered']) {
    const ids = Object.keys(agg.moves).filter((id) => moveBucket(id) === bucket).sort((a, b) => agg.moves[b].casts - agg.moves[a].casts);
    if (ids.length === 0) continue;
    const casts = ids.reduce((s, id) => s + agg.moves[id].casts, 0);
    const damage = ids.reduce((s, id) => s + agg.moves[id].damage, 0);
    out.push(`\n  ${bucket.toUpperCase()} — ${ids.length} moves cast, ${casts} casts, mean ${casts > 0 ? num(damage / casts, 0) : '-'} dmg/cast`);
    out.push(MOVE_HEADER);
    for (const id of ids) out.push(moveRow(id, agg.moves[id], agg.playerTurns, agg.moveOffers[id]));
  }
  {
    const never = Object.keys(moves)
      .filter((id) => moveRoutes[id] && !(id in agg.moves))
      .sort((a, b) => moveBucket(a).localeCompare(moveBucket(b)) || a.localeCompare(b));
    out.push(`\n  reachable by a roster hero but never cast by the player side (${never.length}); offered/taken says why:`);
    for (const id of never) {
      const route = moveRoutes[id];
      const o = agg.moveOffers[id];
      const why = !o ? 'never offered' : o.taken === 0 ? `offered ${o.offered}, always declined` : `taken ${o.taken}/${o.offered}, never cast`;
      const who = route.route === 'class' ? 'Class' : [...route.heroIds].map((h) => heroes[h]?.name ?? h).slice(0, 4).join(', ') + (route.heroIds.size > 4 ? ', …' : '');
      out.push(`    ${pad(moves[id].name, 22)}${pad(moveBucket(id), 11)}${pad(moves[id].type, 8)}${padStart(String(moves[id].manaCost), 5)}   ${pad(why, 30)}${who}`);
    }
  }
  out.push('\n  by type, player side (casts and mean damage per cast across every move of the type):');
  {
    const byType: Record<string, { casts: number; damage: number; healing: number; kos: number }> = {};
    for (const id of Object.keys(agg.moves)) {
      const type = moves[id]?.type ?? '?';
      const t = (byType[type] ??= { casts: 0, damage: 0, healing: 0, kos: 0 });
      t.casts += agg.moves[id].casts;
      t.damage += agg.moves[id].damage;
      t.healing += agg.moves[id].healing;
      t.kos += agg.moves[id].kos;
    }
    out.push(`  ${pad('type', 12)}${padStart('casts', 8)}${padStart('share', 8)}${padStart('dmg/cast', 10)}${padStart('heal/cast', 10)}${padStart('KO/100', 8)}`);
    const totalCastsByType = Object.values(byType).reduce((s, t) => s + t.casts, 0);
    for (const type of Object.keys(byType).sort((a, b) => byType[b].casts - byType[a].casts)) {
      const t = byType[type];
      out.push(`  ${pad(type, 12)}${padStart(String(t.casts), 8)}${padStart(pct(t.casts, totalCastsByType), 8)}${padStart(num(t.damage / t.casts, 0), 10)}${padStart(num(t.healing / t.casts, 0), 10)}${padStart(num((100 * t.kos) / t.casts, 1), 8)}`);
    }
  }
  out.push('\n  casts per FIGHT by bucket and act — is the expensive half of the catalog reached where it is priced to be?');
  {
    out.push(`  ${pad('', 12)}${[1, 2, 3, 4, 5, 6].map((a) => padStart(`act ${a}`, 9)).join('')}`);
    const perAct = (bucket: string) => [1, 2, 3, 4, 5, 6].map((act) => {
      let casts = 0;
      for (const key of Object.keys(agg.movesByAct)) {
        const [a, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
        if (Number(a) === act && moveBucket(id) === bucket) casts += agg.movesByAct[key].casts;
      }
      const turns = agg.fightsByAct[act] ?? 0;
      return padStart(turns > 0 ? num(casts / turns, 1) : '-', 9);
    }).join('');
    for (const bucket of ['early', 'mid', 'late', 'signature', 'class']) out.push(`  ${pad(`${bucket} /fight`, 12)}${perAct(bucket)}`);
  }

  out.push(heading('8c. MOVES — enemy side'));
  out.push('  The same ledger for what was cast AT the player. KO/100 here is player heroes dropped.');
  {
    const ids = Object.keys(agg.enemyMoves).sort((a, b) => agg.enemyMoves[b].kos - agg.enemyMoves[a].kos).slice(0, 40);
    out.push('  top 40 by knockouts landed:');
    out.push(MOVE_HEADER);
    for (const id of ids) out.push(moveRow(id, agg.enemyMoves[id], 0));
  }

  // --- Signatures ---
  out.push(heading('8d. SIGNATURES (docs/mastery.md §5)'));
  {
    let reachedRuns = 0;
    let reachedSum = 0;
    let reachedWonSum = 0;
    for (let k = 0; k < agg.signaturesPerRun.length; k++) {
      const n = agg.signaturesPerRun[k] ?? 0;
      reachedSum += n * k;
      if (k > 0) reachedRuns += n;
    }
    for (let k = 0; k < agg.signaturesPerRunWon.length; k++) reachedWonSum += (agg.signaturesPerRunWon[k] ?? 0) * k;
    out.push(`  signatures reached: ${num(reachedSum / R, 2)} per run, ${agg.wins > 0 ? num(reachedWonSum / agg.wins, 2) : '-'} per completed run; ${pct(reachedRuns, R)} of runs saw at least one`);
    out.push(`  per completed run: ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `${k}:${pct(agg.signaturesPerRunWon[k] ?? 0, agg.wins)}`).join('  ')}`);
    out.push('  by hero: reached = (hero, run) pairs at the signatureLevel; taken = the kit had room or the move beat');
    out.push('  the worst held; then the signature\'s own fight ledger against the mean of every Late-tier cast.');
    const lateIds = Object.keys(agg.moves).filter((id) => moveBucket(id) === 'late');
    const lateCasts = lateIds.reduce((s, id) => s + agg.moves[id].casts, 0);
    const lateDamage = lateIds.reduce((s, id) => s + agg.moves[id].damage, 0);
    const lateKos = lateIds.reduce((s, id) => s + agg.moves[id].kos, 0);
    out.push(`  ${pad('hero', 14)}${pad('signature', 20)}${padStart('reached', 8)}${padStart('taken%', 8)}${padStart('casts', 7)}${padStart('dmg/cast', 9)}${padStart('heal/cst', 9)}${padStart('KO/100', 8)}${padStart('vs late', 9)}`);
    out.push(`  ${pad('(all Late casts)', 34)}${padStart('', 8)}${padStart('', 8)}${padStart(String(lateCasts), 7)}${padStart(lateCasts > 0 ? num(lateDamage / lateCasts, 0) : '-', 9)}${padStart('', 9)}${padStart(lateCasts > 0 ? num((100 * lateKos) / lateCasts, 1) : '-', 8)}`);
    const rows = Object.keys(heroes)
      .filter((heroId) => heroes[heroId].signatureMoveId)
      .map((heroId) => ({ heroId, sig: heroes[heroId].signatureMoveId as string, s: agg.signatures[heroId], m: agg.moves[heroes[heroId].signatureMoveId as string] }))
      .sort((a, b) => (b.m?.damage ?? 0) / Math.max(1, b.m?.casts ?? 0) - (a.m?.damage ?? 0) / Math.max(1, a.m?.casts ?? 0));
    for (const row of rows) {
      const m = row.m;
      const perCast = m && m.casts > 0 ? m.damage / m.casts : 0;
      const vs = lateCasts > 0 && m && m.casts > 0 ? num(perCast / (lateDamage / lateCasts), 2) : '-';
      out.push(
        `  ${pad(heroes[row.heroId].name, 14)}${pad(moves[row.sig]?.name ?? row.sig, 20)}${padStart(String(row.s?.reached ?? 0), 8)}${padStart(row.s ? pct(row.s.taken, row.s.reached) : '-', 8)}` +
        `${padStart(String(m?.casts ?? 0), 7)}${padStart(m && m.casts > 0 ? num(perCast, 0) : '-', 9)}${padStart(m && m.casts > 0 ? num(m.healing / m.casts, 0) : '-', 9)}${padStart(m && m.casts > 0 ? num((100 * m.kos) / m.casts, 1) : '-', 8)}${padStart(vs, 9)}`
      );
    }
  }

  // --- Loot and pacing ---
  out.push(heading('9. LOOT AND PACING'));
  out.push('  equipment actually worn, by act and rarity:');
  const rarities = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  out.push(`  ${pad('act', 6)}${rarities.map((r) => padStart(r, 11)).join('')}${padStart('total', 9)}`);
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    const counts = rarities.map((r) => agg.equipRarityByAct[`${act}:${r}`] ?? 0);
    const total = counts.reduce((a, b) => a + b, 0);
    if (total === 0) continue;
    out.push(`  ${pad(String(act), 6)}${counts.map((c, i) => padStart(`${c} (${total > 0 ? ((100 * c) / total).toFixed(0) : 0}%)`, 11)).join('')}${padStart(String(total), 9)}`);
  }
  out.push('');
  out.push('  items obtained per run by source and act (all = per run that ENTERED the act; won = completed runs):');
  const itemSources = ['drop', 'node', 'event', 'shop', 'hoard'];
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  out.push(`  ${pad('act', 6)}${itemSources.map((s) => padStart(s, 10)).join('')}${padStart('total', 8)}   ${itemSources.map((s) => padStart(`won:${s}`, 13)).join('')}${padStart('total', 8)}`);
  const itemTotals = { all: 0, won: 0 };
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    const entered = agg.actEntered[act] || 1;
    const all = itemSources.map((s) => (agg.itemsBySource[`${act}:${s}`] ?? 0) / entered);
    const won = itemSources.map((s) => (agg.itemsBySourceWon[`${act}:${s}`] ?? 0) / (agg.wins || 1));
    itemTotals.all += sum(all);
    itemTotals.won += sum(won);
    out.push(`  ${pad(String(act), 6)}${all.map((v) => padStart(num(v, 2), 10)).join('')}${padStart(num(sum(all), 2), 8)}   ${won.map((v) => padStart(num(v, 2), 13)).join('')}${padStart(num(sum(won), 2), 8)}`);
  }
  out.push(`  ${pad('sum', 6)}${' '.repeat(40)}${padStart(num(itemTotals.all, 2), 8)}   ${' '.repeat(52)}${padStart(num(itemTotals.won, 2), 8)}`);
  out.push('  (the "all" sum adds per-act means conditioned on entering each act: a full run\'s expectation, not a mean over dying runs)');
  out.push(`  merge offered (somebody held the family)  ${num(agg.mergeOffers / R, 2)} /run  (completed runs ${agg.wins > 0 ? num(agg.mergeOffersWon / agg.wins, 2) : '-'})`);
  out.push(`  merge taken by the pilot                  ${num(agg.merges / R, 2)} /run  (completed runs ${agg.wins > 0 ? num(agg.mergesWon / agg.wins, 2) : '-'})`);
  out.push('');
  out.push('  the Shop, per visit: Pages walked in with and out with, what was bought, rerolls; items left a run that entered the act:');
  const shopKeys = ['copy', 'bookmark', 'typePack', 'item', 'reroll'];
  out.push(`  ${pad('act', 6)}${padStart('in', 7)}${padStart('out', 7)}${shopKeys.map((k) => padStart(k, 10)).join('')}${padStart('left', 8)}`);
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    const entered = agg.actEntered[act] || 1;
    const visits = agg.flow[`${act}:shop:visits`] ?? 0;
    const left = (agg.flow[`${act}:left`] ?? 0) / entered;
    if (visits === 0 && left === 0) continue;
    const per = (k: string) => (visits > 0 ? num((agg.flow[`${act}:shop:${k}`] ?? 0) / visits, 2) : '-');
    out.push(`  ${pad(String(act), 6)}${padStart(per('pagesIn'), 7)}${padStart(per('pagesOut'), 7)}${shopKeys.map((k) => padStart(per(k), 10)).join('')}${padStart(num(left, 2), 8)}`);
  }
  out.push('');
  const totalFights = agg.roundHistogram.reduce((a, b) => a + (b ?? 0), 0);
  const inkFights = agg.roundHistogram.slice(INK_START).reduce((a, b) => a + (b ?? 0), 0);
  let cumulative = 0;
  let median = 0;
  for (let i = 0; i < agg.roundHistogram.length; i++) {
    cumulative += agg.roundHistogram[i] ?? 0;
    if (median === 0 && cumulative >= totalFights / 2) median = i;
  }
  out.push(`  fights simulated           ${totalFights}`);
  out.push(`  median fight length        ${median} rounds`);
  out.push(`  fights reaching round ${INK_START}   ${pct(inkFights, totalFights)}  (the Inkmaster's ink)`);
  const stalemates = Object.values(agg.fightKinds).reduce((sum, k) => sum + k.stalemates, 0);
  out.push(`  fights hitting the cap     ${stalemates}  (engine stalls the Inkmaster did not close)`);
  out.push('');
  out.push('  the mana economy, player side:');
  out.push(`    turns taken              ${agg.playerTurns}`);
  out.push(`    spent Resting            ${pct(agg.playerRests, agg.playerTurns)}`);
  out.push(`    spent cycling out        ${pct(agg.playerSwitches, agg.playerTurns)}`);
  out.push(`    items fired              ${agg.playerItems} player, ${agg.enemyItems} enemy  (${(agg.playerItems / Math.max(1, totalFights)).toFixed(2)} and ${(agg.enemyItems / Math.max(1, totalFights)).toFixed(2)} a fight)`);
  out.push(`    Spark earned (player)    ${(agg.playerSpark / Math.max(1, totalFights)).toFixed(2)} a fight`);
  out.push(`    fights reaching lock-in  ${pct(agg.lockInFights, totalFights)}  (player side lost 2+ heroes)`);

  if (agg.mvp.fights) {
    const m = agg.mvp;
    const runs = m.runs ?? 1;
    out.push('');
    out.push(`  MVP pip (run/mvp.ts): ${m.fights} fights, a winner's mean share of its column ${(100 * (m.shareSum ?? 0) / m.fights).toFixed(1)}%, the no-repeat rule moved ${(100 * (m.repeatBlocked ?? 0) / m.fights).toFixed(1)}% of pips`);
    out.push(`    by column: ${Object.keys(m).filter((k) => k.startsWith('col:')).sort((a, b) => m[b] - m[a]).map((k) => `${k.slice(4)} ${(100 * m[k] / m.fights).toFixed(1)}%`).join(', ')}`);
    out.push(`    per run: ${(m.distinctSum / runs).toFixed(2)} distinct MVPs; the run's most-picked hero takes ${(100 * m.topShareSum / runs).toFixed(1)}% of its MVPs`);
    const heroes = Object.keys(m).filter((k) => k.startsWith('hero:')).sort((a, b) => m[b] - m[a]);
    out.push(`    most picked: ${heroes.slice(0, 10).map((k) => `${k.slice(5)} ${m[k]}`).join(', ')}`);
    out.push(`    least picked: ${heroes.slice(-8).map((k) => `${k.slice(5)} ${m[k]}`).join(', ')}`);
  }
  // Mastery pips by source (docs/mastery.md §3): the supply is the only balance number — the
  // target is every hero evolved and ~3 signatures a run, ~35-40 pips on the middle path.
  out.push('');
  out.push(`  Mastery pips landed, by source — per run (all ${R}) and per completed run (${agg.wins}):`);
  let pipsAll = 0;
  let pipsWon = 0;
  for (const source of Object.keys(agg.pipsBySource).sort()) {
    const all = agg.pipsBySource[source] ?? 0;
    const won = agg.pipsBySourceWon[source] ?? 0;
    pipsAll += all;
    pipsWon += won;
    out.push(`    ${pad(source, 24)}${padStart(mean(all, R), 8)}${padStart(agg.wins > 0 ? mean(won, agg.wins) : '-', 10)}`);
  }
  out.push(`    ${pad('TOTAL', 24)}${padStart(mean(pipsAll, R), 8)}${padStart(agg.wins > 0 ? mean(pipsWon, agg.wins) : '-', 10)}`);
  out.push('');
  out.push('  heroes joining after the draft, per run, by route:');
  for (const source of Object.keys(agg.recruitsBySource).sort()) {
    out.push(`    ${pad(source, 24)}${padStart(mean(agg.recruitsBySource[source], R), 8)}`);
  }

  // The movepool gate is the SCHEDULE (docs/xp-overhaul.md §4): a level opens Mid, one opens
  // Late, so the gates are read off best level reached (the Evolution is on Mastery pips now, not
  // a level — docs/mastery.md). EVERY move costing Late-tier is the expensive half of the catalog
  // (45+ since the phase-6 re-price), so this table says whether it is reachable at all, which is
  // what makes a big Mana pool worth anything. Read at the DEFAULT schedule; an authored per-hero
  // one (phase 4) moves a hero's own gates, not the table's.
  const levelHist = agg.heroLevelHistogram;
  const heroRuns = levelHist.reduce((sum, n) => sum + (n ?? 0), 0);
  const atLeast = (level: number) => levelHist.slice(level).reduce((sum, n) => sum + (n ?? 0), 0);
  const gates: readonly (readonly [string, number])[] = [
    [`Mid tier (Lv ${DEFAULT_SCHEDULE.midLevel})`, DEFAULT_SCHEDULE.midLevel],
    [`LATE tier (Lv ${DEFAULT_SCHEDULE.lateLevel})`, DEFAULT_SCHEDULE.lateLevel],
  ];
  // Split, because the whole-batch column is dominated by heroes that died in Act 1. The DEEP
  // column is the one that answers "does a player who gets there actually reach the late-tier
  // movepool".
  const deep = agg.heroLevelHistogramDeep;
  const deepRuns = deep.reduce((sum, n) => sum + (n ?? 0), 0);
  const atLeastDeep = (level: number) => deep.slice(level).reduce((sum, n) => sum + (n ?? 0), 0);
  out.push('');
  out.push(`  the movepool gate — best level reached, all ${heroRuns} (hero, run) pairs vs. the ${deepRuns} that reached act 4+:`);
  out.push(`    ${pad('', 24)}${padStart('all', 10)}${padStart('act 4+', 10)}`);
  for (const [label, level] of gates) {
    out.push(
      `    ${pad(label, 24)}${padStart(pct(atLeast(level), heroRuns), 10)}${padStart(pct(atLeastDeep(level), deepRuns), 10)}`
    );
  }
  // §11's stated target is a fully evolved roster by the end of a run.
  out.push(`    ${pad('roster evolved at end', 24)}${padStart(pct(agg.rosterEvolvedEndSum, R), 10)}   (every hero: ${pct(agg.runsRosterEvolved, R)} of runs)`);

  const totalCasts = ['early', 'mid', 'late'].reduce((sum, tier) => sum + (agg.castsByTier[tier] ?? 0), 0);
  out.push('');
  out.push('  player casts by move tier (whole run, then by act — the Late band cannot exist before it opens):');
  for (const tier of ['early', 'mid', 'late']) {
    const n = agg.castsByTier[tier] ?? 0;
    const byAct = [1, 2, 3, 4, 5, 6].map((act) => {
      const total = ['early', 'mid', 'late'].reduce((sum, t) => sum + (agg.castsByTier[`${act}:${t}`] ?? 0), 0);
      return padStart(pct(agg.castsByTier[`${act}:${tier}`] ?? 0, total), 8);
    });
    out.push(`    ${pad(tier, 20)}${padStart(String(n), 11)}${padStart(pct(n, totalCasts), 9)}   ${byAct.join('')}`);
  }
  out.push(`    ${pad('', 40)}   ${[1, 2, 3, 4, 5, 6].map((act) => padStart(`act ${act}`, 8)).join('')}`);
  out.push('  stat deltas (docs/stat-scaling.md), by the CASTER\'s side: landed/authored is the scaling; "past x4" / "under -S/2" the share of fights a modifier sat outside the [-1/2 S, +3S] band on that side (0 once each end is built), "floored" the share where a used stat reached 0 and the floor at 1 took over (§10); "held" is drops the −½S floor shortened, as a share of that side’s deltas (§3):');
  out.push(`    ${pad('', 20)}${padStart('player', 9)}${padStart('landed/auth', 13)}${padStart('enemy', 9)}${padStart('landed/auth', 13)}${padStart('peak mod/S', 12)}${padStart('past x4', 10)}${padStart('under -S/2', 12)}${padStart('floored', 10)}${padStart('held p/e', 14)}`);
  for (const act of [1, 2, 3, 4, 5, 6]) {
    const n = agg.statDeltaCountByAct[act] ?? 0;
    const fights = agg.fightsByAct[act] ?? 0;
    const ratio = (agg.statDeltaAuthoredByAct[act] ?? 0) > 0 ? ((agg.statDeltaLandedByAct[act] ?? 0) / (agg.statDeltaAuthoredByAct[act] ?? 1)).toFixed(2) : '-';
    const peak = fights > 0 ? ((agg.peakModifierFracSumByAct[act] ?? 0) / fights).toFixed(2) : '-';
    const en = agg.enemyStatDeltaCountByAct[act] ?? 0;
    const eRatio = (agg.enemyStatDeltaAuthoredByAct[act] ?? 0) > 0 ? ((agg.enemyStatDeltaLandedByAct[act] ?? 0) / (agg.enemyStatDeltaAuthoredByAct[act] ?? 1)).toFixed(2) : '-';
    out.push(`    ${pad(`act ${act}`, 20)}${padStart(String(n), 9)}${padStart(ratio, 13)}${padStart(String(en), 9)}${padStart(eRatio, 13)}${padStart(peak, 12)}${padStart(pct(agg.wouldHaveCappedUpByAct[act] ?? 0, fights), 10)}${padStart(pct(agg.wouldHaveCappedDownByAct[act] ?? 0, fights), 12)}${padStart(pct(agg.flooredByAct[act] ?? 0, fights), 10)}${padStart(`${pct(agg.heldDropsByAct[act] ?? 0, n)} / ${pct(agg.enemyHeldDropsByAct[act] ?? 0, en)}`, 14)}`);
  }
  out.push('  Shield (docs/shield.md §8 phase 4), by the HOLDER\'s side: casts = Shield riders landed, granted = pool added, absorbed = what pools took off hits, broken = pools a hit emptied, capped = casts the max-HP cap shortened; "absorbed/taken" is the player side\'s absorb as a share of every hit it was dealt (absorbed + through), and phys/mag that share of hits by category:');
  out.push(`    ${pad('', 20)}${padStart('fights', 8)}${padStart('casts p/e', 14)}${padStart('granted p/e', 18)}${padStart('absorbed p/e', 18)}${padStart('broken p/e', 14)}${padStart('capped p/e', 12)}${padStart('absorbed/taken', 16)}${padStart('phys/mag taken', 16)}`);
  const sh = (key: string, act: number) => agg.shieldByAct[key]?.[act] ?? 0;
  for (const act of [1, 2, 3, 4, 5, 6]) {
    const fights = agg.fightsByAct[act] ?? 0;
    const taken = sh('takenPhysical', act) + sh('takenMagical', act);
    out.push(
      `    ${pad(`act ${act}`, 20)}${padStart(String(fights), 8)}${padStart(`${sh('casts', act)} / ${sh('enemyCasts', act)}`, 14)}${padStart(`${sh('granted', act)} / ${sh('enemyGranted', act)}`, 18)}${padStart(`${sh('absorbed', act)} / ${sh('enemyAbsorbed', act)}`, 18)}${padStart(`${sh('broken', act)} / ${sh('enemyBroken', act)}`, 14)}${padStart(`${sh('capped', act)} / ${sh('enemyCapped', act)}`, 12)}${padStart(pct(sh('absorbed', act), taken), 16)}${padStart(`${pct(sh('takenPhysical', act), taken)} / ${pct(sh('takenMagical', act), taken)}`, 16)}`
    );
  }
  out.push('  the Shield cards, player casts (all runs) and per 1000 player turns:');
  for (const id of ['tideGuard', 'crest', 'seawall', 'bastion', 'ironSkin', 'livingWall', 'rampart', 'vigil', 'benediction', 'iceShell', 'rimeCoat']) {
    const n = agg.castsByMove[id] ?? 0;
    out.push(`    ${pad(id, 20)}${padStart(String(n), 11)}${padStart((agg.playerTurns > 0 ? (n * 1000) / agg.playerTurns : 0).toFixed(1), 9)}`);
  }
  out.push('  Field Effects (docs/field-effects.md "Heralds"): sets by the player side / the enemy side, both per 1000 player turns, and the share of every round that ended with the field up:');
  out.push(`    ${pad('', 20)}${padStart('sets p/e', 14)}${padStart('per 1000', 12)}${padStart('rounds up', 12)}`);
  for (const id of ['all', ...Object.keys(fieldEffects)]) {
    const p = agg.fieldSets[id] ?? 0;
    const e = agg.enemyFieldSets[id] ?? 0;
    const per = agg.playerTurns > 0 ? ((p + e) * 1000) / agg.playerTurns : 0;
    out.push(`    ${pad(id, 20)}${padStart(`${p} / ${e}`, 14)}${padStart(per.toFixed(1), 12)}${padStart(pct(agg.fieldRounds[id] ?? 0, agg.fightRounds), 12)}`);
  }
  out.push('  player casts by mana spent:');
  for (const band of ['0-19', '20-39', '40-59', '60-79', '80+']) {
    const n = agg.castsByManaBand[band] ?? 0;
    out.push(`    ${pad(band, 20)}${padStart(String(n), 11)}${padStart(pct(n, totalCasts), 9)}`);
  }

  // --- Roster, copies and items (docs/seats-and-copies.md) ---
  out.push(heading('10. ROSTER, COPIES AND ITEMS'));
  const f = (key: string) => agg.flow[key] ?? 0;
  out.push('  per run that ENTERED the act: copies taken, Evolutions, items seated (fill = an empty seat, replace = over a held one)');
  out.push(`  ${pad('act', 6)}${padStart('copy:held', 11)}${padStart('copy:new', 10)}${padStart('node:held', 11)}${padStart('node:new', 10)}${padStart('evolve', 8)}${padStart('fill', 7)}${padStart('replace', 9)}${padStart('left', 7)}`);
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    const n = agg.actEntered[act] || 0;
    if (n === 0) continue;
    const r = (k: string) => num(f(`${act}:${k}`) / n, 2);
    out.push(`  ${pad(String(act), 6)}${padStart(r('copy:held'), 11)}${padStart(r('copy:new'), 10)}${padStart(r('copyNode:held'), 11)}${padStart(r('copyNode:new'), 10)}${padStart(r('evolve'), 8)}${padStart(r('item:fill'), 7)}${padStart(r('item:replace'), 9)}${padStart(r('left'), 7)}`);
  }
  out.push('');
  out.push('  the roster as each act CLOSES (cleared it, or died in it), mean per run:');
  out.push(`  ${pad('act', 6)}${padStart('runs', 7)}${padStart('seated', 8)}${padStart('reserve', 9)}${padStart('w/ item', 9)}${padStart('evolved', 9)}${padStart('evo held', 10)}${padStart('mastered', 10)}${padStart('copies', 8)}${padStart('mean lvl', 10)}${padStart('pages', 7)}`);
  for (let act = 1; act <= TOTAL_ACTS; act++) {
    const n = f(`${act}:end:runs`);
    if (n === 0) continue;
    const r = (k: string) => num(f(`${act}:end:${k}`) / n, 2);
    out.push(`  ${pad(String(act), 6)}${padStart(String(n), 7)}${padStart(r('seated'), 8)}${padStart(r('reserve'), 9)}${padStart(r('items'), 9)}${padStart(r('evolvedSeated'), 9)}${padStart(r('evolvedHeld'), 10)}${padStart(r('mastered'), 10)}${padStart(r('copies'), 8)}${padStart(r('level'), 10)}${padStart(r('pages'), 7)}`);
  }
  out.push('');
  const byKind: Record<string, number> = {};
  for (const k of Object.keys(agg.flow).filter((key) => key.includes(':item:replaced:'))) {
    const kind = k.split(':item:replaced:')[1];
    byKind[kind] = (byKind[kind] ?? 0) + agg.flow[k];
  }
  out.push('  replacements by rarity (old > new), all acts:');
  for (const [kind, n] of Object.entries(byKind).sort((a, b) => b[1] - a[1])) out.push(`    ${pad(kind, 22)}${padStart(String(n), 7)}`);
  out.push('');
  out.push('  items, player side: fights a holder was in the squad, firings per such fight (n >= 30):');
  const itemRows = Object.keys(agg.flow)
    .filter((k) => k.startsWith('itemHeld:'))
    .map((k) => {
      const id = k.slice('itemHeld:'.length);
      return { id, held: agg.flow[k], per: f(`itemFire:${id}`) / agg.flow[k] };
    })
    .filter((row) => row.held >= 30)
    .sort((a, b) => b.per - a.per);
  out.push(`    ${pad('item', 26)}${pad('rarity', 11)}${padStart('fights', 8)}${padStart('fires/f', 9)}`);
  for (const row of itemRows) out.push(`    ${pad(row.id, 26)}${pad(equipment[row.id]?.rarity ?? '?', 11)}${padStart(String(row.held), 8)}${padStart(num(row.per, 2), 9)}`);
  const never = ITEM_CATALOG.filter((item) => !agg.flow[`itemHeld:${item.id}`]).map((item) => item.id);
  out.push(`  catalog items never held in a fight: ${never.length} of ${ITEM_CATALOG.length}${never.length ? ` — ${never.join(", ")}` : ""}`);

  return out.join('\n') + '\n';
}
