import * as assert from 'assert';
import { test } from './harness';
import { ITEM_RICH_ACTS, encountersBeforeRow, generateMap } from '../src/run/map';

test('map: generateMap is deterministic for a given seed', () => {
  const a = generateMap(1234);
  const b = generateMap(1234);
  assert.deepStrictEqual(a, b);
});

test('map: different seeds produce different maps', () => {
  const a = generateMap(1);
  const b = generateMap(2);
  assert.notStrictEqual(JSON.stringify(a), JSON.stringify(b));
});

test('map: row 0 is a single plain fight, the funnel row is a single Camp, the boss row is a single boss', () => {
  const map = generateMap(7);
  const rows = map.rows;
  const rowTypes = (r: number) => rows[r].map((id) => map.nodes[id].type);

  assert.strictEqual(rows[0].length, 1);
  assert.deepStrictEqual(rowTypes(0), ['fight']);

  const funnelRow = rows.length - 2;
  const bossRow = rows.length - 1;
  assert.strictEqual(rows[funnelRow].length, 1);
  assert.deepStrictEqual(rowTypes(funnelRow), ['shop']);
  assert.strictEqual(rows[bossRow].length, 1);
  assert.deepStrictEqual(rowTypes(bossRow), ['boss']);

  assert.strictEqual(map.startNodeIds.join(','), rows[0].join(','));
  assert.strictEqual(map.bossNodeId, rows[bossRow][0]);
});

const REWARD_TYPES = new Set([
  // The Mentor (acts 1-3) and the Tutor (act 4) joined the reward rows when their seat became a patron's.
  'mentorReward',
  'tutorReward',
  'equipmentReward',
  'scrollReward',
  'passiveReward',
  'copyReward',
  'manaWellReward',
  'restReward',
  'forgeReward',
  'leyLineReward',
  'blessingReward',
  'event',
]);

test('map: the per-act shape — Doodles, reward, hero fight, packs, hero fight, reward, hero fight, packs, funnel, Guardian', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const actNumber of [1, 2, 3, 4]) {
      const map = generateMap(seed, actNumber);
      const rows = map.rows;
      const rowTypes = (r: number) => rows[r].map((id) => map.nodes[id].type);
      const where = `act ${actNumber} seed ${seed}`;

      assert.strictEqual(rows.length, 10, `${where}: every act is the 10-row shape`);
      assert.deepStrictEqual(rowTypes(0), ['fight']);
      assert.ok(rowTypes(1).every((t) => REWARD_TYPES.has(t)), `${where} row 1 has a non-reward type: ${rowTypes(1)}`);
      assert.strictEqual(rows[1].length, 3);
      assert.deepStrictEqual(rowTypes(2), ['skirmish', 'skirmish', 'skirmish'], `${where}: the first hero fight, a tile a type`);
      assert.deepStrictEqual(rowTypes(3), ['packReward', 'packReward'], `${where}: the first pack seat`);
      assert.deepStrictEqual(rowTypes(4), ['skirmish', 'skirmish', 'skirmish'], `${where}: the second hero fight, where the fork was`);
      assert.ok(rowTypes(5).every((t) => REWARD_TYPES.has(t)), `${where} row 5 has a non-reward type: ${rowTypes(5)}`);
      assert.strictEqual(rows[5].length, 3);
      assert.deepStrictEqual(rowTypes(6), ['skirmish', 'skirmish', 'skirmish'], `${where}: the third hero fight`);
      for (const r of [1, 2, 5, 6]) for (const id of rows[r]) assert.deepStrictEqual([...map.nodes[id].nextIds].sort(), [...rows[r + 1]].sort(), `${where}: row ${r} reaches every tile after it`);
      assert.deepStrictEqual(rowTypes(7), ['packReward', 'packReward'], `${where}: the second pack seat`);
      assert.deepStrictEqual(rowTypes(8), ['shop'], `${where}: the funnel is one forced Shop (docs/pages.md §2)`);
      assert.deepStrictEqual(rowTypes(9), ['boss']);
      assert.ok(!Object.values(map.nodes).some((n) => n.type === 'elite' || n.type === 'battle' || n.type === 'recruitReward'), `${where}: an Elite, Battle or Recruit node`);
      assert.ok(!Object.values(map.nodes).some((n) => n.type === 'scribeReward'), `${where}: a Lapidary node`);
      assert.strictEqual(Object.values(map.nodes).filter((n) => n.type === 'packReward').length, 4, `${where}: four pack tiles`);
      assert.ok(!Object.values(map.nodes).some((n) => n.type === 'patronSeat'), `${where}: a patron seat`);
      assert.ok(!Object.values(map.nodes).some((n) => n.type === 'academyReward'), `${where}: an Academy node`);
      for (const id of rows[4]) assert.deepStrictEqual(map.nodes[id].nextIds, rows[5], `${where}: the hero fight leads to the whole reward row`);
    }
  }
});

test('map: the funnel is one Guild Hall in every act, and a Guild Hall is never rolled elsewhere', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const actNumber of [1, 2, 3, 4]) {
      const map = generateMap(seed, actNumber);
      const funnelRow = map.rows.length - 2;
      assert.deepStrictEqual(map.rows[funnelRow].map((id) => map.nodes[id].type), ['shop'], `act ${actNumber} seed ${seed}`);
      for (let r = 0; r < map.rows.length; r++) {
        if (r === funnelRow) continue;
        for (const nodeId of map.rows[r]) {
          assert.notStrictEqual(map.nodes[nodeId].type, 'shop', `act ${actNumber} seed ${seed} row ${r}`);
        }
      }
    }
  }
});

test('map: the opener and both fork options connect to all 3 of the reward row after them (Act 4)', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const map = generateMap(seed, 4);
    assert.strictEqual(map.rows[1].length, 3, 'row 1 must be the pick-3 this test is about');
    assert.strictEqual(map.rows[5].length, 3, 'row 5 must be the pick-3 this test is about');
    assert.deepStrictEqual([...map.nodes[map.rows[0][0]].nextIds].sort(), [...map.rows[1]].sort());
    for (const id of map.rows[4]) assert.deepStrictEqual([...map.nodes[id].nextIds].sort(), [...map.rows[5]].sort());
  }
});

test('map: the boss node has no outgoing edges; every other node has at least one', () => {
  const map = generateMap(99);
  for (const node of Object.values(map.nodes)) {
    if (node.id === map.bossNodeId) {
      assert.deepStrictEqual(node.nextIds, []);
    } else {
      assert.ok(node.nextIds.length >= 1, `${node.id} has no outgoing edges`);
    }
  }
});





test('map: every tile of the row above leads to both packs, so no path loses one', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const map = generateMap(seed, 1);
    for (const [above, seat] of [[2, 3], [6, 7]]) {
      for (const id of map.rows[above]) assert.deepStrictEqual([...map.nodes[id].nextIds].sort(), [...map.rows[seat]].sort(), `seed ${seed} row ${above}`);
    }
  }
});

test('map: the Mentor is a reward-row tile in acts 1-3 and the Tutor in act 4, never the other way', () => {
  const seen = { mentor: 0, tutor: 0 };
  for (const seed of Array.from({ length: 30 }, (_, i) => i + 1)) {
    for (const actNumber of [1, 2, 3, 4]) {
      for (const node of Object.values(generateMap(seed, actNumber).nodes)) {
        if (node.type !== 'mentorReward' && node.type !== 'tutorReward') continue;
        assert.ok([1, 5].includes(node.row), `act ${actNumber} seed ${seed}: ${node.type} off a reward row`);
        assert.strictEqual(node.type, actNumber <= 3 ? 'mentorReward' : 'tutorReward', `act ${actNumber} seed ${seed}`);
        seen[node.type === 'mentorReward' ? 'mentor' : 'tutor'] += 1;
      }
    }
  }
  assert.ok(seen.mentor > 0 && seen.tutor > 0, 'both are rolled somewhere');
});

test('map: every node past row 0 has at least one incoming edge (no orphans)', () => {
  const map = generateMap(2024);
  for (let r = 1; r < map.rows.length; r++) {
    const incoming = new Set(map.rows[r - 1].flatMap((id) => map.nodes[id].nextIds));
    for (const nodeId of map.rows[r]) {
      assert.ok(incoming.has(nodeId), `${nodeId} (row ${r}) has no incoming edge from row ${r - 1}`);
    }
  }
});

test('map: every pack tile above the middle hero fight leads into it', () => {
  for (const act of [1, 2, 3, 4]) {
    for (const seed of [1, 7, 42, 99, 2024]) {
      const map = generateMap(seed, act);
      for (const fromId of map.rows[3]) assert.deepStrictEqual(map.nodes[fromId].nextIds, map.rows[4], `act ${act} seed ${seed}`);
    }
  }
});

// The lead-on markers on a choice card are derived from where its options actually go (MapRoute's leadOnsDiffer).
test('map: the row above the fork has nothing left to signpost', () => {
  for (const act of [1, 2, 3, 4]) {
    for (const seed of [1, 7, 42, 99, 2024]) {
      const map = generateMap(seed, act);
      const feeding = map.rows[3];
      const signatures = new Set(feeding.map((id) => [...map.nodes[id].nextIds].sort().join('+')));
      assert.strictEqual(signatures.size, 1, `act ${act} seed ${seed}: options still lead somewhere different`);
    }
  }
});


test('map: the encounters before a node counts the fights in the rows above it', () => {
  assert.deepStrictEqual([0, 2, 4, 6, 9].map(encountersBeforeRow), [0, 1, 2, 3, 4]);
});

test('map: every reward row holds one Treasure through Act 2, at most one after, and Act 1 row 1 a copy node beside it', () => {
  for (const seed of Array.from({ length: 30 }, (_, i) => i + 1)) {
    for (const actNumber of [1, 2, 3, 4]) {
      const map = generateMap(seed, actNumber);
      for (const row of [1, 5]) {
        const types = map.rows[row].map((id) => map.nodes[id].type);
        const treasures = types.filter((t) => t === 'equipmentReward').length;
        if (actNumber <= ITEM_RICH_ACTS) assert.strictEqual(treasures, 1, `act ${actNumber} seed ${seed} row ${row}`);
        else assert.ok(treasures <= 1, `act ${actNumber} seed ${seed} row ${row}`);
        assert.strictEqual(new Set(types).size, types.length, 'no repeat');
        if (actNumber === 1 && row === 1) assert.ok(types.includes('copyReward'));
      }
    }
  }
});
