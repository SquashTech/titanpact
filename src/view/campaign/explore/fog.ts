// Unseen land is blank paper, coloured in as the party reaches it.
import type { LocationMap } from '../../../data/maps/types';
import { memoryOf, pathsOf, standing } from '../../../run/campaignMap';
import type { CampaignState } from '../../../run/campaign';

export interface Hole {
  x: number;
  y: number;
  r: number;
}

const SCALE = 0.5;
const PAPER = 'rgba(247,238,214,0.92)';
const NEAR = 26;

/** Spots the party has stood on: the ends of every path it has walked, and where it is. */
export function visited(state: CampaignState, map: LocationMap): Set<string> {
  const { walked } = memoryOf(state, map);
  return new Set([...pathsOf(map).flatMap((p) => (walked.includes(p.key) ? [p.from, p.to] : [])), state.expedition!.walk!.at]);
}

/** Everything the party has laid eyes on, as holes in the paper. */
export function holesFor(state: CampaignState, map: LocationMap): Hole[] {
  const { seen, walked, tried } = memoryOf(state, map);
  const been = visited(state, map);
  const barred = pathsOf(map).filter((p) => p.gate && (tried.includes(p.gate.id) || been.has(p.from) || been.has(p.to)));
  return [
    ...seen.map((id) => ({ x: map.spots[id].x, y: map.spots[id].y - 10, r: been.has(id) ? (map.spots[id].kind === 'turn' ? 130 : 150) : 96 })),
    ...pathsOf(map).flatMap((p) => (walked.includes(p.key) ? p.points.filter((_, i) => i % 8 === 0).map((q) => ({ ...q, r: 96 })) : [])),
    ...barred.map((p) => ({ x: p.barAt!.x, y: p.barAt!.y - 20, r: 84 })),
    { ...standing(state, map), r: 118 },
  ];
}

export class Fog {
  private readonly ink: CanvasRenderingContext2D | null;
  private readonly cut: Hole[] = [];
  private growing: (Hole & { now: number })[] = [];

  constructor(canvas: HTMLCanvasElement, private readonly top: number, width: number, height: number) {
    canvas.width = width * SCALE;
    canvas.height = height * SCALE;
    this.ink = canvas.getContext('2d');
    if (!this.ink) return;
    this.ink.fillStyle = PAPER;
    this.ink.fillRect(0, 0, canvas.width, canvas.height);
    this.ink.globalCompositeOperation = 'destination-out';
  }

  /** Cuts a hole, at once or spreading. A hole is never closed, so each is only drawn while it grows. */
  open(hole: Hole, now: boolean): void {
    if (this.cut.some((h) => h.r >= hole.r && Math.hypot(h.x - hole.x, h.y - hole.y) < NEAR)) return;
    this.cut.push(hole);
    if (now) this.punch(hole, hole.r);
    else this.growing.push({ ...hole, now: 0 });
  }

  tick(): void {
    if (this.growing.length === 0) return;
    for (const h of this.growing) {
      h.now = Math.min(h.r, h.now + Math.max(1.6, (h.r - h.now) * 0.09));
      this.punch(h, h.now);
    }
    this.growing = this.growing.filter((h) => h.now < h.r);
  }

  private punch({ x, y }: Hole, r: number): void {
    if (!this.ink) return;
    const [cx, cy, cr] = [x * SCALE, (y - this.top) * SCALE, r * SCALE];
    const g = this.ink.createRadialGradient(cx, cy, cr * 0.62, cx, cy, cr);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    this.ink.fillStyle = g;
    this.ink.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
  }
}
