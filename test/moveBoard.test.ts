import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { progressionTable } from '../src/data/progression';
import { equipment } from '../src/data/equipment';
import { passives } from '../src/data/passives';
import { locations } from '../src/data/locations';
import { relics } from '../src/data/relics';
import { TYPES } from '../src/data/typechart';
import { CHAMPION_IDS } from '../src/data/enemies';
import { campaignProgression, allCombatants, rosterHeroes } from '../src/data/content';
import { dungeons } from '../src/data/dungeons';
import { STARTING_LEVEL, awardXp, campaignHero, createCampaign, joinHero, type CampaignState } from '../src/run/campaign';
import { decodeCampaign, encodeCampaign } from '../src/run/campaignSave';
import { buildContentIndex } from '../src/run/save';
import { learnsetFor } from '../src/run/learnset';
import { BOARD_SLOTS, boardFor, buyMove, buyRefusal, buySphere, canBuyAny, canClimb, essenceLeft, knownMoveIds, legacyPourRefund, movePool, movePrice, poolMovesKnown, sphereRefusal, startingMoves, treeFor } from '../src/run/moveBoard';
import { idleHand, setsUp, type TreeNode } from '../src/run/moveTree';
import { unlockForm } from '../src/run/campaignForms';
import { forms } from '../src/data/forms';
import { moveTrees } from '../src/data/moveTrees';
import { campaignPoolChanges } from '../src/data/campaignPools';
import { ROAD_PRICE, SPHERE_POINTS, SPHERE_PRICE } from '../src/run/moveTree';
import { isInnateMastered } from '../src/run/mastery';

const content = { heroes, moves, progression: progressionTable };
const index = () => buildContentIndex({ heroes: rosterHeroes, moves, equipment, relics, passives, locations, championIds: CHAMPION_IDS, types: TYPES, progression: progressionTable, combatants: allCombatants });

/** Every move and sphere the filter takes, bought as the way opens. */
function climb(state: CampaignState, rosterId: string, take: (n: Extract<TreeNode, { zone: string }>) => boolean): CampaignState {
  const tree = treeFor(state.roster.find((e) => e.rosterId === rosterId)!.heroId);
  for (let pass = 0; pass < 60; pass++) {
    const start = state;
    for (const n of tree.nodes) {
      if (n.kind === 'move' && take(n)) state = buyMove(state, rosterId, n.moveId);
      if (n.kind === 'sphere' && take(n)) state = buySphere(state, rosterId, n.id);
    }
    if (state === start) break;
  }
  return state;
}

function withFire(fire: number): CampaignState {
  return { ...createCampaign(content, 'cinderKnight', 0), essence: { Fire: fire } };
}

/** The same hero with its third move bought, standing at the fork. */
function atFork(fire: number): CampaignState {
  const rich = withFire(1000);
  const climbed = climb(rich, rich.roster[0].rosterId, (n) => n.zone === 'trunk');
  return { ...climbed, essence: { Fire: fire + climbed.roster[0].essenceSpent! } };
}

test('move board: every pool is evened to the board, the kit and the signature on it, nothing twice', () => {
  const max = BOARD_SLOTS.early + BOARD_SLOTS.mid + BOARD_SLOTS.late;
  for (const hero of Object.values(heroes)) {
    const pool = movePool(hero, progressionTable, moves);
    assert.ok(pool.length <= max, hero.id);
    for (const tier of ['early', 'mid', 'late'] as const) assert.ok(pool.filter((m) => m.tier === tier).length <= BOARD_SLOTS[tier], `${hero.id} ${tier}`);
    assert.strictEqual(new Set(pool.map((m) => m.moveId)).size, pool.length, hero.id);
    for (const id of hero.moveIds) assert.ok(pool.some((m) => m.moveId === id), `${hero.id} kit ${id}`);
    if (hero.signatureMoveId) assert.ok(pool.some((m) => m.signature && m.moveId === hero.signatureMoveId), `${hero.id} signature`);
  }
});

test('move board: a move is bought once in the hero\'s own element, kept, and another element never pays', () => {
  const fresh = atFork(1000);
  const id = fresh.roster[0].rosterId;
  const firstGem = treeFor('cinderKnight').nodes.find((n) => sphereRefusal(fresh, fresh.roster[0], n.id) === null)!;
  const state = buySphere(fresh, id, firstGem.id);
  const target = boardFor('cinderKnight').find((m) => buyRefusal(state, state.roster[0], m.moveId) === null)!;
  const bought = buyMove(state, id, target.moveId);
  assert.strictEqual(essenceLeft(bought, bought.roster[0]), essenceLeft(state, state.roster[0]) - movePrice('cinderKnight', target.moveId));
  assert.strictEqual(bought.essence.Fire, state.essence.Fire, 'the pool never falls');
  assert.ok(knownMoveIds(bought.roster[0]).includes(target.moveId));
  assert.strictEqual(buyRefusal(bought, bought.roster[0], target.moveId), 'known');
  assert.strictEqual(buyMove(bought, id, target.moveId), bought);

  const poor = { ...state, essence: { Nature: 999 } };
  assert.strictEqual(buyRefusal(poor, poor.roster[0], target.moveId), 'short');
  assert.strictEqual(buyMove(poor, id, target.moveId), poor);
});

test('move tree: every hero\'s tree holds its whole pool once, two roads to two forms, the signature where they meet', () => {
  for (const hero of Object.values(rosterHeroes)) {
    if (!forms[hero.id]) continue;
    const tree = treeFor(hero.id);
    const pool = boardFor(hero.id).map((m) => m.moveId);
    assert.deepStrictEqual([...tree.moveIds].sort(), [...pool].sort(), hero.id);
    assert.ok(tree.roads[0].length >= 3 && tree.roads[1].length >= 3, `${hero.id} roads ${tree.roads[0].length}/${tree.roads[1].length}`);
    assert.ok(tree.nodes.some((n) => n.kind === 'form' && n.formIndex === 0) && tree.nodes.some((n) => n.kind === 'form' && n.formIndex === 1), hero.id);
    const sig = tree.nodes.find((n) => n.kind === 'move' && n.signature);
    if (hero.signatureMoveId) assert.ok(sig && sig.kind === 'move' && sig.zone === 'meet', `${hero.id} signature`);
    const spheres = tree.nodes.filter((n) => n.kind === 'sphere').length * SPHERE_POINTS;
    assert.ok(spheres <= 50, `${hero.id} spheres ${spheres}`);
  }
  for (const [id, row] of Object.entries(moveTrees)) {
    const all = [...row.trunk, ...row.spurs, ...row.roads[0], ...row.roads[1], ...row.meet, ...row.crown[0], ...row.crown[1]];
    assert.strictEqual(new Set(all).size, all.length, `${id} authored twice`);
  }
});

test('move tree: every road of every hero costs the same from its starting kit, in rising steps', () => {
  for (const hero of Object.values(rosterHeroes)) {
    if (!forms[hero.id]) continue;
    for (const zone of ['road0', 'road1'] as const) {
      const buys = treeFor(hero.id).nodes.flatMap((n) => ((n.kind === 'move' && !startingMoves(hero.id).includes(n.moveId)) || n.kind === 'sphere') && n.zone === zone ? [n] : []);
      assert.strictEqual(buys.reduce((sum, n) => sum + n.price, 0), ROAD_PRICE, `${hero.id} ${zone}`);
      const walked = buys.filter((n) => n.kind === 'move').map((n) => n.price);
      assert.deepStrictEqual([...walked].sort((a, b) => a - b), walked, `${hero.id} ${zone} rises`);
    }
  }
});

test('move tree: a move opens once the one below it is known, the meeting waits on a form, the whole tree masters the innate', () => {
  let state = atFork(100000);
  const id = state.roster[0].rosterId;
  const tree = treeFor('cinderKnight');
  const [road0, road1] = tree.roads;
  const meet = tree.nodes.find((n) => n.kind === 'move' && n.zone === 'meet')!;
  const crown = tree.nodes.find((n) => n.kind === 'move' && n.zone === 'crown0')!;
  assert.ok(meet.kind === 'move' && crown.kind === 'move');
  const far = road0.find((m) => !knownMoveIds(state.roster[0]).includes(m) && m !== road0[0]);
  if (far && !knownMoveIds(state.roster[0]).includes(road0[road0.indexOf(far) - 1])) assert.strictEqual(buyRefusal(state, state.roster[0], far), 'locked');
  const firstSphere = tree.nodes.find((n) => n.kind === 'sphere' && n.zone === 'road0' && sphereRefusal(state, state.roster[0], n.id) === null && !knownMoveIds(state.roster[0]).some((m) => n.id === `s:${m}`))!;
  const behind = tree.nodes.find((n) => n.parents.includes(firstSphere.id))!;
  assert.ok(behind.kind === 'move');
  assert.strictEqual(buyRefusal(state, state.roster[0], behind.moveId), 'locked', 'a move waits on the sphere below it');
  const before = essenceLeft(state, state.roster[0]);
  state = buySphere(state, id, firstSphere.id);
  assert.ok(firstSphere.kind === 'sphere' && essenceLeft(state, state.roster[0]) === before - firstSphere.price, 'a sphere is paid for');
  assert.ok(firstSphere.price < behind.price, 'a sphere costs less than its move');
  assert.strictEqual(sphereRefusal(state, state.roster[0], firstSphere.id), 'known');
  const reread = decodeCampaign(encodeCampaign(state), index(), new Set(Object.keys(dungeons)));
  assert.ok(reread.ok && reread.state.roster[0].treeSpheres?.includes(firstSphere.id), 'a bought sphere survives the save');
  state = climb(state, id, (n) => n.zone === 'road0');
  assert.ok(road0.every((m) => knownMoveIds(state.roster[0]).includes(m)), 'a road walks in order');
  assert.strictEqual(buyRefusal(state, state.roster[0], meet.moveId), 'locked', 'the meeting waits on a form taken');
  state = unlockForm(state, id, forms.cinderKnight[0].id);
  state = buySphere(state, id, `s:${meet.moveId}`);
  assert.strictEqual(buyRefusal(state, state.roster[0], meet.moveId), null, 'either form opens the meeting');
  assert.ok((state.roster[0].treeStatGrants?.attack ?? 0) > 0, 'the road\'s spheres were walked');
  assert.ok(!isInnateMastered(state.roster[0]));
  state = climb(state, id, () => true);
  assert.strictEqual(poolMovesKnown(state.roster[0]), tree.moveIds.length, 'the whole pool can be owned');
  assert.ok(!canBuyAny(state, state.roster[0]));
  assert.ok(!canClimb(state, state.roster[0]));
  assert.ok(isInnateMastered(state.roster[0]), 'the finished tree masters the innate');
});

test('move board: a hero can climb only when its essence buys a step toward something unlearned', () => {
  const poor = atFork(4);
  assert.ok(!canClimb(poor, poor.roster[0]));
  const rich = atFork(1000);
  const able = atFork(Math.min(...treeFor('cinderKnight').nodes.flatMap((n) => (n.kind === 'sphere' && sphereRefusal(rich, rich.roster[0], n.id) === null ? [n.price] : []))));
  assert.ok(canClimb(able, able.roster[0]));
  const spent = { ...able, roster: able.roster.map((e) => ({ ...e, spareMoveIds: treeFor(e.heroId).moveIds.filter((m) => !e.unlockedMoveIds.includes(m)) })) };
  assert.ok(!canClimb(spent, spent.roster[0]), 'gems below moves already known lead nowhere');
});

test('move board: a level teaches nothing; a hero joining arrives with the pool moves its level reached', () => {
  const state = createCampaign(content, 'rime', 4);
  const before = knownMoveIds(state.roster[0]);
  const grown = awardXp(state, content, [40, 40, 40], true, 1).state;
  assert.deepStrictEqual(knownMoveIds(grown.roster[0]), before);

  const joined = campaignHero(content, 'rime', 'rime', 30, () => 0.5);
  const pool = new Set(movePool(heroes.rime, progressionTable, moves).map((m) => m.moveId));
  const reached = learnsetFor(heroes.rime, progressionTable, moves).filter((e) => e.level <= 30 && pool.has(e.moveId)).map((e) => e.moveId);
  assert.deepStrictEqual(new Set(knownMoveIds(joined)), new Set(reached));
});

test('move tree: a hero starts on two moves with only its third to buy, that buy opens one step on each road, and it joins at any level with nothing known past a step it lacks', () => {
  const rich = Object.fromEntries(TYPES.map((t) => [t, 100000]));
  const openNow = (state: CampaignState, entry: CampaignState['roster'][number]) =>
    treeFor(entry.heroId).nodes.filter((n) => (n.kind === 'move' ? buyRefusal(state, entry, n.moveId) === null : n.kind === 'sphere' && sphereRefusal(state, entry, n.id) === null));
  for (const heroId of Object.keys(forms)) {
    const tree = treeFor(heroId);
    const trunk = tree.nodes.flatMap((n) => (n.kind === 'move' && n.zone === 'trunk' ? [n.moveId] : []));
    assert.strictEqual(trunk.length, 3, heroId);
    assert.deepStrictEqual(startingMoves(heroId), trunk.slice(0, 2), `${heroId} starts up its trunk`);
    for (const level of [STARTING_LEVEL, 12, 30, 60]) {
      const base = createCampaign(content, heroId === 'valor' ? 'rime' : 'valor', 1);
      let state: CampaignState = { ...joinHero(base, { ...content, heroes: rosterHeroes }, heroId, level, 3), essence: rich };
      let entry = state.roster.find((e) => e.heroId === heroId)!;
      if (level === STARTING_LEVEL) {
        assert.strictEqual(knownMoveIds(entry).length, 2, heroId);
        assert.deepStrictEqual(openNow(state, entry).map((n) => n.id), [`m:${trunk[2]}`], `${heroId} opens on its third move alone`);
        state = buyMove(state, entry.rosterId, trunk[2]);
        entry = state.roster.find((e) => e.heroId === heroId)!;
      }
      const open = openNow(state, entry);
      assert.deepStrictEqual(open.map((n) => 'zone' in n && n.zone).sort(), ['road0', 'road1'], `${heroId} at ${level}`);
      for (const n of tree.nodes) if (n.kind === 'move' && n.zone !== 'trunk' && knownMoveIds(entry).includes(n.moveId)) assert.ok(entry.treeSpheres!.includes(n.parents[0]), `${heroId} at ${level}: ${n.moveId} has its step below`);
    }
  }
});

test('move board: one hero\'s buys leave the whole pool to the next of its element, and none to another element', () => {
  const full = { ...content, heroes: rosterHeroes };
  let state: CampaignState = { ...createCampaign(content, 'cinderKnight', 0), essence: { Fire: 1000 } };
  state = climb(state, state.roster[0].rosterId, () => true);
  assert.ok(essenceLeft(state, state.roster[0]) < 1000);
  state = joinHero(joinHero(state, full, 'kiln', 20, 3), full, 'rime', 20, 4);
  const [, kiln, rime] = state.roster;
  assert.strictEqual(essenceLeft(state, kiln), 1000);
  assert.strictEqual(essenceLeft(state, rime), 0);
  const climbed = climb(state, kiln.rosterId, (n) => n.zone === 'road0');
  assert.ok(treeFor('kiln').roads[0].every((m) => knownMoveIds(climbed.roster[1]).includes(m)), 'a late joiner walks a road at once');
  assert.deepStrictEqual(climbed.roster[0], state.roster[0]);
});

test('move board: a save from before the pool gets every hero\'s buys back in it, and keeps what each could spend', () => {
  let state: CampaignState = { ...createCampaign(content, 'cinderKnight', 0), essence: { Fire: 500 } };
  state = joinHero(climb(state, state.roster[0].rosterId, (n) => n.zone === 'trunk' || n.zone === 'road0'), { ...content, heroes: rosterHeroes, progression: campaignProgression }, 'packAlpha', 20, 3);
  const spent = state.roster[0].essenceSpent!;
  assert.ok(spent > 0);
  const raw = JSON.parse(encodeCampaign(state));
  raw.essence.Fire = 500 - spent;
  for (const e of raw.roster) delete e.essenceSpent;
  const read = decodeCampaign(JSON.stringify(raw), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  if (!read.ok) return;
  assert.deepStrictEqual(read.state.essence, { Fire: 500 });
  assert.deepStrictEqual(read.state.roster.map((e) => e.essenceSpent), [spent, 0]);
  const again = decodeCampaign(encodeCampaign(read.state), index(), new Set(Object.keys(dungeons)));
  assert.deepStrictEqual(again.ok && again.state.essence, { Fire: 500 });
});

test('move board: a gem gone from the tree gives a hero its price back', () => {
  const raw = JSON.parse(encodeCampaign(withFire(100)));
  raw.roster[0].treeSpheres = ['s:singe'];
  raw.roster[0].essenceSpent = 50;
  const read = decodeCampaign(JSON.stringify(raw), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok && read.state.essence.Fire === 100 && read.state.roster[0].essenceSpent === 50 - SPHERE_PRICE.early);
});

test('move board: a gem an old save\'s tree no longer has pays its essence back once', () => {
  const raw = JSON.parse(encodeCampaign(withFire(0)));
  raw.roster[0].treeSpheres = ['s:singe'];
  delete raw.roster[0].essenceSpent;
  const read = decodeCampaign(JSON.stringify(raw), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.strictEqual(read.ok && read.state.essence.Fire, SPHERE_PRICE.early);
  const again = read.ok ? decodeCampaign(encodeCampaign(read.state), index(), new Set(Object.keys(dungeons))) : read;
  assert.strictEqual(again.ok && again.state.essence.Fire, SPHERE_PRICE.early);
});

test('move board: an old save gets its poured essence and held erasers back', () => {
  const state = withFire(0);
  const raw = JSON.parse(encodeCampaign(state));
  raw.roster[0].essenceSteps = { attack: 3, speed: 2 };
  delete raw.roster[0].essenceSpent;
  raw.erasers = 2;
  raw.coins = 10;
  raw.paint = 6;
  const read = decodeCampaign(JSON.stringify(raw), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.strictEqual(read.ok && read.state.essence.Fire, legacyPourRefund(5));
  assert.strictEqual(read.ok && read.state.paint, 10 + 6 * 5 + 2 * 150);
  assert.strictEqual(read.ok && 'essenceSteps' in read.state.roster[0], false);
});

test('move board: a saved hero from before its starting kit changed knows the new one, and keeps the old', () => {
  const raw = JSON.parse(encodeCampaign(withFire(0)));
  raw.roster[0].unlockedMoveIds = ['ember'];
  const read = decodeCampaign(JSON.stringify(raw), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  const known = read.ok ? knownMoveIds(read.state.roster[0]) : [];
  for (const id of ['ember', ...startingMoves('cinderKnight')]) assert.ok(known.includes(id), id);
});

test('move board: bought moves survive a save', () => {
  const state = withFire(1000);
  const target = boardFor('cinderKnight').find((m) => !knownMoveIds(state.roster[0]).includes(m.moveId) && m.tier === 'early')!;
  const bought = buyMove(state, state.roster[0].rosterId, target.moveId);
  const read = decodeCampaign(encodeCampaign(bought), index(), new Set(Object.keys(dungeons)));
  assert.ok(read.ok, read.ok ? '' : read.reason);
  assert.deepStrictEqual(read.ok && read.state, bought);
});

test("move tree: a form that adds an element finds two of that element's moves on its own side, and both roads are the same length", () => {
  for (const heroId of Object.keys(forms)) {
    const hero = rosterHeroes[heroId];
    const tree = treeFor(heroId);
    const side = (i: 0 | 1) => tree.nodes.flatMap((n) => (n.kind === 'move' && (n.zone === `road${i}` || n.zone === `crown${i}`) ? [moves[n.moveId]] : []));
    forms[heroId].forEach((form, i) => {
      for (const type of form.types.filter((t) => !hero.types.includes(t))) {
        const known = tree.nodes.filter((n) => n.kind === 'move' && n.zone === 'trunk' && moves[n.moveId].type === type).length;
        assert.ok(known + side(i as 0 | 1).filter((m) => m.type === type).length >= 2, `${heroId}'s ${form.name} has two ${type} moves on its side`);
      }
    });
    assert.equal(tree.roads[0].length, tree.roads[1].length, `${heroId}'s roads are the same length`);
  }
});

test('campaign pools: every move a change adds lands on the board, and every move it drops was in the shared pool', () => {
  for (const [heroId, change] of Object.entries(campaignPoolChanges)) {
    const board = new Set(boardFor(heroId).map((m) => m.moveId));
    for (const moveId of change.add) assert.ok(board.has(moveId), `${heroId}: ${moveId} is on the board`);
    for (const moveId of change.drop) assert.ok(progressionTable.moveTiers[heroId].includes(moveId), `${heroId}: ${moveId} was in the shared pool`);
  }
});

test('trees: no gem and no form raises an attack stat the hero hardly swings with', () => {
  for (const hero of Object.values(rosterHeroes)) {
    const tree = treeFor(hero.id);
    const idle = idleHand(hero, tree.moveIds, moves);
    if (!idle) continue;
    for (const node of tree.nodes) assert.ok(node.kind !== 'sphere' || node.stat !== idle, `${hero.id} ${node.id} raises ${idle}`);
    for (const form of forms[hero.id] ?? []) assert.ok(!form.statGrants[idle], `${form.id} raises ${idle}`);
  }
});

test('trees: an Elemental Force never comes before an attack of its element, nor a payoff before its setup on the same road', () => {
  for (const hero of Object.values(rosterHeroes)) {
    const tree = treeFor(hero.id);
    const trunk = tree.nodes.flatMap((n) => (n.kind === 'move' && n.zone === 'trunk' ? [n.moveId] : []));
    for (const road of tree.roads) {
      road.forEach((id, i) => {
        if (i === 0 && moves[id].kind === 'damage') return;
        const before = [...trunk, ...road.slice(0, i + 1)];
        if (before.some((s) => setsUp(moves[s], moves[id]))) return;
        const late = road.slice(i + 1).find((s) => setsUp(moves[s], moves[id]));
        assert.ok(!late, `${hero.id} learns ${id} before ${late}`);
      });
    }
  }
});
