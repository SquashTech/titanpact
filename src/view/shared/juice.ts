// Shared reward feel: a squash-punch, a confetti burst and a token flown home to its counter.
// Plain Web Animations on DOM nodes, so any screen can use them without a component of its own.

export interface Point {
  x: number;
  y: number;
}

/** The centre of `el` in `root`'s own pixels, undoing the design canvas's scale. */
export function pointIn(el: Element, root: HTMLElement): Point {
  const a = el.getBoundingClientRect();
  const b = root.getBoundingClientRect();
  const scale = root.offsetWidth > 0 ? b.width / root.offsetWidth : 1;
  return { x: (a.left - b.left + a.width / 2) / scale, y: (a.top - b.top + a.height / 2) / scale };
}

/** A squash and a spring back; `k` scales how hard. */
export function squashPunch(el: Element, k = 1): void {
  el.animate(
    [
      { scale: '1 1' },
      { scale: `${1 + 0.32 * k} ${1 - 0.18 * k}`, offset: 0.25 },
      { scale: `${1 - 0.1 * k} ${1 + 0.12 * k}`, offset: 0.55 },
      { scale: '1.03 0.98', offset: 0.8 },
      { scale: '1 1' },
    ],
    { duration: 320, easing: 'ease-out' }
  );
}

/** A ring of inked dots thrown out from a point. */
export function burst(root: HTMLElement, at: Point, color: string, count = 8): void {
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('i');
    dot.dataset.juice = '';
    Object.assign(dot.style, {
      position: 'absolute',
      left: `${at.x - 4}px`,
      top: `${at.y - 4}px`,
      width: '8px',
      height: '8px',
      borderRadius: '50%',
      background: color,
      border: '2px solid #233041',
      pointerEvents: 'none',
      zIndex: '30',
    });
    root.appendChild(dot);
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const d = 22 + Math.random() * 18;
    dot
      .animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(0.9)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d * 1.15 + 8}px) scale(0)`, opacity: 0 },
        ],
        { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }
      )
      .finished.then(() => dot.remove(), () => dot.remove());
  }
}

/** Sweeps away every flyer and dot still in the air, for a screen tapped through to its end. */
export function clearJuice(root: HTMLElement): void {
  root.querySelectorAll('[data-juice]').forEach((el) => el.remove());
}

export const FLY_MS = 520;

/** A sprite flung a little way out of `from`, then pulled home to `to` along a curve; resolves as it lands. */
export function flyHome(root: HTMLElement, src: string, from: Point, to: Point, size = 28): Promise<void> {
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.draggable = false;
  img.dataset.juice = '';
  Object.assign(img.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: `${size}px`,
    height: `${size}px`,
    margin: `${-size / 2}px 0 0 ${-size / 2}px`,
    imageRendering: 'pixelated',
    pointerEvents: 'none',
    zIndex: '30',
    filter: 'drop-shadow(0 2px 0 rgba(35,48,65,.35))',
  });
  root.appendChild(img);
  const a = Math.random() * Math.PI * 2;
  const r = 17 + Math.random() * 17;
  const out = { x: from.x + Math.cos(a) * r, y: from.y + Math.sin(a) * r };
  const bend = { x: out.x + (to.x - out.x) * 0.15 + (Math.random() - 0.5) * 80, y: Math.min(out.y, to.y) - 30 - Math.random() * 40 };
  const frames: Keyframe[] = [
    { transform: `translate(${from.x}px,${from.y}px) scale(.4)`, offset: 0 },
    { transform: `translate(${out.x}px,${out.y}px) scale(1.25)`, offset: 0.22, easing: 'ease-in' },
  ];
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    const u = 1 - t;
    const x = u * u * out.x + 2 * u * t * bend.x + t * t * to.x;
    const y = u * u * out.y + 2 * u * t * bend.y + t * t * to.y;
    frames.push({ transform: `translate(${x}px,${y}px) scale(${1.25 - 0.55 * t})`, offset: 0.22 + 0.78 * t });
  }
  return img
    .animate(frames, { duration: FLY_MS, easing: 'linear', fill: 'forwards' })
    .finished.then(
      () => img.remove(),
      () => img.remove()
    );
}
