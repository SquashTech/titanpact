// Where each node of a move tree stands on the scrolling page: the trunk up the middle from the hero, the two
// roads climbing either side to their forms, the meeting back in the middle at the signature, the crown above.

import type { MoveTree, TreeNode } from '../../run/moveTree';

export const TREE_WIDTH = 380;
const STEP = 140;
const MID = TREE_WIDTH / 2;
const ROAD_X = [92, TREE_WIDTH - 92] as const;
const CROWN_X = [112, TREE_WIDTH - 112] as const;
const SWAY = 24;

export interface Placed {
  node: TreeNode;
  x: number;
  y: number;
}

export interface Edge {
  from: Placed;
  to: Placed;
}

export interface TreeLayout {
  height: number;
  placed: Map<string, Placed>;
  edges: Edge[];
  /** Where each zone's glow sits, for the sky. */
  glows: { zone: 'trunk' | 'road0' | 'road1' | 'meet' | 'crown'; x: number; y: number; r: number }[];
}

export function layoutTree(tree: MoveTree): TreeLayout {
  const up = new Map<string, { x: number; up: number }>();
  const zone = (z: string) => tree.nodes.filter((n) => n.kind === 'move' && n.zone === z);
  const put = (n: TreeNode, x: number, u: number) => up.set(n.id, { x, up: u });

  let u = 116;
  put(tree.nodes.find((n) => n.kind === 'root')!, MID, u);
  const trunk = zone('trunk');
  trunk.forEach((n) => put(n, MID, (u += STEP)));
  const trunkBase = trunk.length > 0 ? up.get(trunk[0].id)!.up : 116;
  zone('spur').forEach((n, i) => put(n, i % 2 === 0 ? 54 : TREE_WIDTH - 54, trunkBase + 26 + Math.floor(i / 2) * STEP));

  const fork = u + STEP * 1.05;
  const roads = [zone('road0'), zone('road1')];
  const longest = Math.max(1, roads[0].length, roads[1].length);
  const roadTop = fork + STEP * (longest - 1);
  roads.forEach((road, side) => {
    const span = road.length > 1 ? (roadTop - fork) / (road.length - 1) : 0;
    const lean = side === 0 ? -1 : 1;
    road.forEach((n, j) => put(n, ROAD_X[side] + (j % 2 === 0 ? 0 : lean * SWAY), fork + span * j));
  });
  const gateUp = roadTop + STEP * 1.25;
  for (const n of tree.nodes) if (n.kind === 'form') put(n, ROAD_X[n.formIndex], gateUp);

  u = gateUp + STEP * 0.3;
  for (const n of zone('meet')) put(n, MID, (u += n.kind === 'move' && n.signature ? STEP * 1.2 : STEP));
  const meetTop = u;
  const crowns = [zone('crown0'), zone('crown1')];
  crowns.forEach((c, side) => c.forEach((n, j) => put(n, CROWN_X[side], meetTop + STEP * (j + 1.05))));
  const crownTop = meetTop + STEP * (Math.max(0, crowns[0].length, crowns[1].length) + 0.05);
  put(tree.nodes.find((n) => n.kind === 'cap')!, MID, crownTop + STEP * 1.15);
  // A sphere halfway along the way into its move.
  for (const n of tree.nodes) {
    if (n.kind !== 'sphere') continue;
    const child = tree.nodes.find((c) => c.parents.includes(n.id));
    const to = child && up.get(child.id);
    const from = n.parents.map((p) => up.get(p)).filter((p): p is { x: number; up: number } => !!p);
    if (!to || from.length === 0) continue;
    const fx = from.reduce((s, p) => s + p.x, 0) / from.length;
    const fu = from.reduce((s, p) => s + p.up, 0) / from.length;
    put(n, (fx + to.x) / 2, (fu + to.up) / 2);
  }

  const height = Math.max(...[...up.values()].map((p) => p.up)) + 130;
  const placed = new Map<string, Placed>();
  for (const n of tree.nodes) {
    const p = up.get(n.id);
    if (p) placed.set(n.id, { node: n, x: p.x, y: height - p.up });
  }
  const edges: Edge[] = [];
  for (const n of tree.nodes) {
    const to = placed.get(n.id);
    for (const parent of n.parents) {
      const from = placed.get(parent);
      if (from && to) edges.push({ from, to });
    }
  }
  const at = (u: number) => height - u;
  const glows: TreeLayout['glows'] = [
    { zone: 'trunk', x: MID, y: at(116 + STEP), r: 190 },
    { zone: 'road0', x: ROAD_X[0], y: at((fork + gateUp) / 2), r: 150 + STEP * longest * 0.25 },
    { zone: 'road1', x: ROAD_X[1], y: at((fork + gateUp) / 2), r: 150 + STEP * longest * 0.25 },
    { zone: 'meet', x: MID, y: at(meetTop), r: 200 },
    { zone: 'crown', x: MID, y: at(crownTop + STEP * 0.6), r: 220 },
  ];
  return { height, placed, edges, glows };
}

/** A soft S between two nodes, upright at both ends. */
export function edgePath(e: Edge): string {
  const mid = (e.from.y + e.to.y) / 2;
  return `M${e.from.x},${e.from.y} C${e.from.x},${mid} ${e.to.x},${mid} ${e.to.x},${e.to.y}`;
}

