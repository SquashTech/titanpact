// The roster baseline: what every authored hero owes, and what every Evolution node owes.
// The move-tier gate and the FLOOR live in moveTiers.test.ts; this file pins the two things
// that pass established as content policy — the 550 stat total and the Evolution framework's
// "no path is bare stats" (docs/leveling-and-ranks.md "The Evolution framework"). The GRADE budget
// is the 550's second half and sits directly beneath it.

import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { allCombatants } from '../src/data/content';
import { moves } from '../src/data/moves';
import { passives } from '../src/data/passives';
import { statuses } from '../src/data/statuses';
import { progressionTable } from '../src/data/progression';
import type { GrowthStatKey } from '../src/engine/content';
import { GRADE_BUDGET, GROWTH_STATS, gradeBudgetOf, gradeExpectedPoints, gradesFor } from '../src/run/growth';
import { BURDEN_SURPLUS, HERO_STAT_TOTAL, heroStatTotal, heroStatTotalFor } from '../src/run/statBudget';
import { TYPES, WHEEL_ELEMENTS } from '../src/data/typechart';

/** HP + Mana + the five battle stats at face value. MP Regen is a flat 10 outside the total. */
test('roster: every seven-stat line sums to 550 — a Burden hero to 550 + the surplus — and MP Regen is flat 10 outside it', () => {
  const { isBurden } = require('../src/data/passives') as typeof import('../src/data/passives');
  const offBudget = Object.values(heroes)
    .map((hero) => ({ id: hero.id, total: heroStatTotal(hero.baseStats), owed: heroStatTotalFor(hero, isBurden) }))
    .filter((row) => row.total !== row.owed)
    .map((row) => `${row.id}=${row.total} (owes ${row.owed})`);
  assert.deepStrictEqual(offBudget, [], 'these lines do not sum to what they owe');
  // The exemption is a printed, fixed figure, and exactly the Burden heroes use it.
  const burdened = Object.values(heroes).filter((hero) => (hero.passiveIds ?? []).some(isBurden)).map((hero) => hero.id);
  assert.deepStrictEqual(burdened, ['leviathan', 'steamColossus'], 'the Burden roster is a decision, one hero at a time');
  assert.strictEqual(heroStatTotalFor(heroes.steamColossus, isBurden), HERO_STAT_TOTAL + BURDEN_SURPLUS);

  const offRegen = Object.values(heroes).filter((hero) => hero.baseStats.mpRegen !== 10).map((hero) => hero.id);
  assert.deepStrictEqual(offRegen, [], 'MP Regen is not a stat-total axis — every hero carries 10');
});

// Off the grade budget by name (docs/hero-audit.md): under it for a dominant kit, over it for a
// hero that falls off late or splits its growth across both offensive stats.
const gradeExceptions: Record<string, number> = { ronin: 27, marrow: 30, slate: 30, mindweaver: 30, motley: 33 };

/** The second budget. The 550 alone stops saying a hero is fairly costed the moment growth exists. */
test('roster: every growth-grade line sums to 28, save the named exceptions, and no hero is still on the placeholder', () => {
  const offBudget = Object.values(heroes)
    .map((hero) => ({ id: hero.id, spent: gradeBudgetOf(gradesFor(hero)) }))
    .filter((row) => row.spent !== (gradeExceptions[row.id] ?? GRADE_BUDGET))
    .map((row) => `${row.id}=${row.spent}`);
  assert.deepStrictEqual(
    offBudget,
    [],
    `these grade lines do not sum to ${GRADE_BUDGET} — taking one stat to S costs another from B to D`
  );

  const unauthored = Object.values(heroes).filter((hero) => !hero.growthGrades).map((hero) => hero.id);
  assert.deepStrictEqual(unauthored, [], 'every hero authors its own grades; all-B is a placeholder, not a line');

  const allB = Object.values(heroes)
    .filter((hero) => GROWTH_STATS.every((stat) => hero.growthGrades?.[stat] === 'B'))
    .map((hero) => hero.id);
  assert.deepStrictEqual(allB, [], 'an all-B line says nothing about the hero — spike something and pay for it');
});

/**
 * A grade's mean is linear in cost (0.1 + 0.3 x cost), so an on-budget line buys every hero the
 * SAME points a level, however each grade splits them between odds and size. A grade line is a
 * shape, never a size — which is what lets a mismatch be authored without also handing that hero
 * more growth than the roster.
 */
test('roster: the grade budget buys every hero the same expected growth', () => {
  const perLevel = Object.values(heroes).filter((hero) => !gradeExceptions[hero.id]).map((hero) => {
    const grades = gradesFor(hero);
    const stats: readonly GrowthStatKey[] = GROWTH_STATS;
    const total = stats.reduce((sum, stat) => sum + gradeExpectedPoints(grades[stat]), 0);
    return Math.round(total * 100) / 100;
  });
  assert.deepStrictEqual([...new Set(perLevel)], [2.73], 'an on-budget line must not out-grow another on-budget line');
});

test('roster: no hero starts with a move it cannot pay for', () => {
  for (const hero of Object.values(heroes)) {
    for (const moveId of hero.moveIds) {
      assert.ok(moves[moveId], `${hero.id} starts with unknown move ${moveId}`);
      assert.ok(
        moves[moveId].manaCost <= hero.baseStats.manaPool,
        `${hero.id} cannot afford its own starting move ${moveId}`
      );
    }
  }
});

test('roster: every Evolution node keeps at least one mono path, so mono stays a terminal identity', () => {
  for (const [heroId, nodes] of Object.entries(progressionTable.evolutions)) {
    for (const node of nodes) {
      assert.ok(
        node.paths.some((path) => !path.typeGraft),
        `${heroId} offers nothing but grafts`
      );
    }
  }
});

test('roster: no Evolution path is bare stats — each pays a type, a move, or a passive on top', () => {
  // Framework clauses 2, 3 and 5 (docs/leveling-and-ranks.md): a path offering only a stat line
  // cannot compete with one that also buys a second column of the type chart.
  for (const [heroId, nodes] of Object.entries(progressionTable.evolutions)) {
    for (const node of nodes) {
      for (const path of node.paths) {
        const pays =
          path.typeGraft !== undefined ||
          path.unlocksMoveIds.length > 0;
        assert.ok(pays, `${path.id} is a stat line and nothing else`);
      }
    }
  }
});

test('roster: an Evolution never hands over a move the hero could already be offered', () => {
  // A grant that duplicates the base pool pays in timing alone. A derived line (evolutionLine)
  // leaves the pool out by construction, so Reverie's off-type Cog Bop no longer needs exempting.
  const EXEMPT = new Set<string>();
  const found: string[] = [];
  for (const hero of Object.values(heroes)) {
    const known = new Set([...hero.moveIds, ...(progressionTable.moveTiers[hero.id] ?? [])]);
    for (const node of progressionTable.evolutions[hero.id] ?? []) {
      for (const path of node.paths) {
        for (const id of [...path.unlocksMoveIds, ...(path.learnableMoveIds ?? [])]) {
          if (known.has(id) && !EXEMPT.has(`${path.id}:${id}`)) found.push(`${path.id}:${id}`);
        }
      }
    }
  }
  assert.deepStrictEqual(found.sort(), [], 'these grants duplicate the hero\'s own level-up pool');
});

test('roster: every passive an Evolution grants exists, and every status a passive names exists', () => {
  for (const passive of Object.values(passives)) {
    const effect = passive.reactive?.effect;
    if (effect && 'statusId' in effect) {
      assert.ok(statuses[effect.statusId], `${passive.id} applies unknown status ${effect.statusId}`);
    }
    const named = passive.reactive?.condition.eventFieldEquals?.statusId;
    if (named) assert.ok(statuses[named], `${passive.id} reads unknown status ${named}`);
    const required = passive.conditionalStatGrants?.requiresEnemyStatus;
    if (required) assert.ok(statuses[required], `${passive.id} requires unknown status ${required}`);
  }
});

test('roster: every passive in the catalog has a granter — a passive nobody grants is dead content', () => {
  // The mirror of the per-type "every move has a holder" tests. Forge Heat was the first casualty:
  // it was filler on Cinder's Thunderblaze, and the Storm retype replaced the reason it existed.
  const { equipment } = require('../src/data/equipment') as typeof import('../src/data/equipment');
  const { relics } = require('../src/data/relics') as typeof import('../src/data/relics');
  const { runEvents } = require('../src/data/events') as typeof import('../src/data/events');
  const { curses } = require('../src/data/curses') as typeof import('../src/data/curses');
  const { boonPassives, chargeBoonPassives, familyBoonPassives, fieldHeraldPassiveFor, typeDamagePassiveFor } = require('../src/data/passives') as typeof import('../src/data/passives');

  const granted = new Set<string>();
  // The Boon node (src/run/boons.ts) hands out both halves of its pool.
  for (const id of Object.keys(boonPassives)) granted.add(id);
  for (const id of Object.values(typeDamagePassiveFor)) granted.add(id);
  for (const id of Object.values(fieldHeraldPassiveFor)) granted.add(id);
  // The Charge refills join the Boon pool per roster (run/boons.ts chargeBoonFits).
  for (const id of Object.keys(chargeBoonPassives)) granted.add(id);
  for (const id of Object.keys(familyBoonPassives)) granted.add(id);
  // Retired with the path passives (docs/evolution-classes.md), kept for a later granter.
  for (const id of Object.keys(require('../src/data/evolutionPassives').pathPassives)) granted.add(id);
  for (const id of Object.keys(require('../src/data/passives').evolutionPassives)) granted.add(id);
  for (const item of Object.values(equipment)) for (const id of item.grantsPassiveIds ?? []) granted.add(id);
  for (const relic of Object.values(relics)) for (const id of relic.grantsPassiveIds ?? []) granted.add(id);
  // Every outcome an event can resolve to: a choice's options, a gamble's two branches, a curse's Turn.
  type Outcome = (typeof runEvents)[string]['outcome'];
  const grantsOf = (outcome: Outcome): string[] => {
    if (outcome.kind === 'grantPassive') return [outcome.passiveId];
    if (outcome.kind === 'choice') return outcome.options.flatMap((option) => grantsOf(option.outcome));
    if (outcome.kind === 'gamble') return [...grantsOf(outcome.win), ...grantsOf(outcome.lose)];
    if (outcome.kind === 'curse') return [...(curses[outcome.curseId]?.passiveIds ?? []), ...(curses[outcome.curseId]?.masteredPassiveIds ?? [])];
    return [];
  };
  for (const event of Object.values(runEvents)) for (const id of grantsOf(event.outcome)) granted.add(id);
  // Innate to a definition (HeroDefinition.passiveIds): every hero's one, the spawn's Marks, the Titan's pieces.
  for (const definition of Object.values(allCombatants)) for (const id of definition.passiveIds ?? []) granted.add(id);
  // The tenth Mastery pip's upgrade (HeroDefinition.masteredPassiveIds, docs/mastery.md §5b).
  for (const definition of Object.values(allCombatants)) for (const id of definition.masteredPassiveIds ?? []) granted.add(id);
  // A Cycle's rule (run/encounters.ts): the Long Winter wards every Guardian.
  granted.add(require('../src/data/passives').TITANS_WARD_ID);
  // The Elite's affixes and opening field (run/eliteAffixes.ts).
  for (const affix of require('../src/data/eliteAffixes').ELITE_AFFIXES) if (affix.passiveId) granted.add(affix.passiveId);
  for (const id of Object.values(require('../src/data/passives').eliteOpeningFieldPassiveFor as Record<string, string>)) granted.add(id);
  // The Doodle a fight asks the party to keep standing (run/fightGoals.ts).
  granted.add(require('../src/run/fightGoals').WARD_PASSIVE_ID);
  // A lesson fight's party (data/lessons.ts StoryHeroSpec.passiveIds).
  const { TUTORIAL_FIGHT } = require('../src/data/tutorial');
  for (const spec of [...TUTORIAL_FIGHT.player, ...TUTORIAL_FIGHT.enemy]) for (const id of spec.passiveIds ?? []) granted.add(id);

  // Static Tide was RESERVED for a year and then used (Pincer). A new orphan should be a decision.
  const orphans = Object.keys(passives).filter((id) => !granted.has(id)).sort();
  assert.deepStrictEqual(orphans, [], 'these passives exist but nothing hands them out');
});
test('roster: every type the content names is one of the wheel\'s nine, and no hero holds one twice', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  const { moves } = require('../src/data/moves') as typeof import('../src/data/moves');
  const { fieldEffects } = require('../src/data/fieldEffects') as typeof import('../src/data/fieldEffects');
  const { allCombatants } = require('../src/data/content') as typeof import('../src/data/content');
  const known = new Set<string>(TYPES);
  for (const hero of Object.values(allCombatants)) {
    for (const type of hero.types) assert.ok(known.has(type), `${hero.id} is ${type}`);
    assert.strictEqual(new Set(hero.types).size, hero.types.length, `${hero.id} holds a type twice`);
  }
  for (const move of Object.values(moves)) assert.ok(known.has(move.type), `${move.id} is ${move.type}`);
  for (const field of Object.values(fieldEffects)) if (field.flavorType) assert.ok(known.has(field.flavorType), `${field.id} is ${field.flavorType}`);
  for (const [heroId, nodes] of Object.entries(progressionTable.evolutions)) {
    for (const path of nodes.flatMap((node) => node.paths)) {
      if (!path.typeGraft) continue;
      assert.ok(known.has(path.typeGraft), `${path.id} grafts ${path.typeGraft}`);
      assert.ok(!heroes[heroId] || heroes[heroId].types[0] !== path.typeGraft, `${path.id} grafts its own element`);
    }
  }
});

test('roster: the BASE roster is 28, at least two an element, and a bundle hero is outside it', () => {
  // The heroes with no `unlock`: what defines the draftable types (run/deck.ts). Nothing is owned
  // free since docs/worlds.md §2.2; the old base is still the roster's spine.
  const base = Object.values(heroes).filter((hero) => !hero.unlock);
  assert.strictEqual(base.length, 28);
  for (const type of WHEEL_ELEMENTS) {
    const ofType = base.filter((hero) => hero.types[0] === type);
    assert.ok(ofType.length >= 2, `${type} holds ${ofType.length} base heroes`);
  }
  assert.strictEqual(base.filter((hero) => hero.types[0] === 'Ink').length, 0, 'Ancient is near-undraftable and holds no hero');
});

test('roster: every hero holds exactly ONE innate — a verb, never a bare stat line, in no pool — and every spawn and Guardian its type Mark', () => {
  // docs/innate-passives.md §1-3. The innate is what two heroes of one type do differently before
  // either has evolved; a statGrants-only card would be a 560 total through the side door.
  const { titansMarkFor, typeDamagePassiveFor, isTitansMark, isBurden } = require('../src/data/passives') as typeof import('../src/data/passives');
  const { titanspawn } = require('../src/data/titanspawn') as typeof import('../src/data/titanspawn');
  const { enemies, CHAMPION_IDS, unsealedChampions } = require('../src/data/enemies') as typeof import('../src/data/enemies');
  const { innatePassiveOf } = require('../src/run/innate') as typeof import('../src/run/innate');

  for (const hero of Object.values(heroes)) {
    const ids = hero.passiveIds ?? [];
    // ONE innate — a card that needs a second reaction (Broadside's load and its firing) is two ids
    // under one name, and the name is what the player reads.
    const names = new Set(ids.map((id) => passives[id]?.name));
    assert.strictEqual(names.size, 1, `${hero.id} holds ${names.size} innate passives, not one`);
    const passive = passives[ids[0]];
    assert.ok(passive, `${hero.id}'s innate ${ids[0]} does not exist`);
    assert.strictEqual(innatePassiveOf(hero)?.id, passive.id);
    const bareNumber = passive.statGrants !== undefined && !passive.reactive && !passive.damageModifier && !passive.conditionalStatGrants;
    assert.ok(!bareNumber, `${hero.id}'s innate ${passive.id} is a bare stat grant`);
    assert.ok(!isTitansMark(passive.id), `${hero.id} carries the Titan's Mark — that is a spawn's`);
    // A NEW innate card is in no pool (innatePassives is not folded into boonPassives). A reused
    // equipment card (Impale, Sunder) stays in the Boon pool as the equipment card it is, and stacks.
    assert.ok(!Object.values(typeDamagePassiveFor).includes(passive.id), `${hero.id}'s innate ${passive.id} is its own type's +20% Boon (§11 q6: never)`);
  }
  // A Burden is one of them, priced elsewhere; the Mark is on every spawn and on NO Guardian — the
  // seal keeps it off, and a Marked champion measured as the whole Act 1 loss (docs/innate-passives.md §8).
  assert.ok(Object.values(heroes).some((hero) => (hero.passiveIds ?? []).some(isBurden)));
  for (const spawn of Object.values(titanspawn)) {
    assert.deepStrictEqual(spawn.passiveIds, [titansMarkFor[spawn.types[0] as keyof typeof titansMarkFor]], `${spawn.id} does not carry its type's Mark`);
  }
  for (const id of CHAMPION_IDS) {
    assert.ok(!(enemies[id].passiveIds ?? []).some(isTitansMark), `${id} carries the Titan's Mark`);
    assert.ok(!Object.values(unsealedChampions).some((c) => (c.passiveIds ?? []).some(isTitansMark)), `${id} unsealed carries the Mark`);
  }
  assert.strictEqual(titansMarkFor.Ink, undefined, 'the Titan does not mark itself');
});

test('roster: every hero leads its starting kit with an attack (per user direction, 2026-12-08)', () => {
  for (const hero of Object.values(heroes)) {
    const first = moves[hero.moveIds[0]];
    // Kata and Trick Arrow turn into a slice or an arrow every round, so they land as attacks.
    const attacks = (first?.basePower ?? 0) > 0 || (typeof first?.metamorphic === 'object' && first.metamorphic.poolTag != null);
    assert.ok(attacks, `${hero.id} leads with ${hero.moveIds[0]}`);
    assert.ok(hero.moveIds.length >= 2, `${hero.id} starts with ${hero.moveIds.length} move`);
  }
});
