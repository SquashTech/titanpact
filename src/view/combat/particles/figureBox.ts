import type { Point } from './field';

export interface FigureBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Where the body is: the middle of the sprite. */
  body: Point;
  /** Where the feet are. */
  foot: Point;
}

/** Turns screen rectangles into the battlefield's own pixels, whatever the design canvas is scaled to. */
export class FieldFrame {
  private readonly origin: DOMRect;
  private readonly k: number;

  constructor(readonly field: HTMLElement) {
    this.origin = field.getBoundingClientRect();
    this.k = this.origin.width / (field.offsetWidth || this.origin.width) || 1;
  }

  local(r: DOMRect) {
    return {
      left: (r.left - this.origin.left) / this.k,
      right: (r.right - this.origin.left) / this.k,
      top: (r.top - this.origin.top) / this.k,
      bottom: (r.bottom - this.origin.top) / this.k,
    };
  }

  card(id: string): HTMLElement | null {
    return this.field.querySelector<HTMLElement>(`[data-combatant="${CSS.escape(id)}"]`);
  }

  figure(id: string): FigureBox | null {
    const stage = this.card(id)?.querySelector('.combatant-stage');
    if (!stage) return null;
    const b = this.local(stage.getBoundingClientRect());
    const cx = (b.left + b.right) / 2;
    const h = Math.min(b.bottom - b.top, 96);
    return { ...b, body: { x: cx, y: b.bottom - h * 0.45 }, foot: { x: cx, y: b.bottom - 6 } };
  }
}
