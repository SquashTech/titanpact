// Unseen land is blank paper, coloured in as the party reaches it.
import { CLEAR, type Hole } from './sight';

const SCALE = 0.5;
const PAPER = 'rgba(247,238,214,0.92)';
const NEAR = 26;

export class Fog {
  private readonly ink: CanvasRenderingContext2D | null;
  private readonly cut: Hole[] = [];
  private growing: (Hole & { now: number })[] = [];

  constructor(canvas: HTMLCanvasElement, private readonly left: number, private readonly top: number, width: number, height: number) {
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
    const [cx, cy, cr] = [(x - this.left) * SCALE, (y - this.top) * SCALE, r * SCALE];
    const g = this.ink.createRadialGradient(cx, cy, cr * CLEAR, cx, cy, cr);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    this.ink.fillStyle = g;
    this.ink.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
  }
}
