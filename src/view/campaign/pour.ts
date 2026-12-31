// Press and hold to pay: essence runs out of the jar for as long as the finger is down, and only a hold
// seen through to the end buys. Let go early and it all runs back.
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { playSfx } from '../../audio/sfx';
import { flyHome, pointIn } from '../shared/juice';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { essenceIcon } from './campaignIcons';

/** A press shorter than this is a tap. */
const TAP_MS = 150;
const SLIP_PX = 10;
const WANDER_PX = 60;
const DROP_EVERY_MS = 80;
const SPILL_MS = 220;
/** Dearer steps take longer to fill, within reason. */
export const pourMs = (price: number) => Math.min(1250, 520 + price * 6);

const jars = new Set<(poured: number) => void>();
const setPoured = (n: number) => jars.forEach((set) => set(n));

/** How much of the jar is on its way into a node, not yet paid. */
export function usePoured(): number {
  const [poured, set] = useState(0);
  useEffect(() => {
    jars.add(set);
    return () => void jars.delete(set);
  }, []);
  return poured;
}

export interface PourInput {
  type: string;
  price: number;
  /** The jar can't cover it: a hold is refused. */
  short?: boolean;
  onDone: () => void;
}

/** Handlers for the thing held; `onTap` is a press let go before anything ran, and all there is with no input. It wears `--pour`, 0 to 1, and `is-pouring` while it fills. */
export function useHoldToPour(input: PourInput | null, onTap: () => void) {
  const live = useRef(input);
  live.current = input;
  const el = useRef<HTMLButtonElement>(null);
  const hold = useRef<{ x: number; y: number; frame: number; timer: number; t: number; running: boolean } | null>(null);
  /** The press was spent on a hold, so its click is not a tap. */
  const spent = useRef(false);

  const show = (t: number) => {
    el.current?.style.setProperty('--pour', t.toFixed(3));
    setPoured(Math.round(t * (live.current?.price ?? 0)));
  };
  const clear = () => {
    el.current?.classList.remove('is-pouring');
    el.current?.style.removeProperty('--pour');
    setPoured(0);
  };

  const begin = () => {
    const h = hold.current;
    const { type, price, short } = live.current!;
    const button = el.current;
    if (!h || !button) return;
    spent.current = true;
    const root = (button.closest('.log-panel') ?? button.closest('.cmp-board')) as HTMLElement | null;
    const jar = root?.querySelector('.cmp-jar');
    if (short) {
      playSfx('ui.denied');
      const shake = { duration: 260 };
      for (const e of [jar, button.firstElementChild]) e?.animate([{ translate: '0 0' }, { translate: '-5px 0' }, { translate: '5px 0' }, { translate: '-3px 0' }, { translate: '0 0' }], shake);
      return release();
    }
    h.running = true;
    button.classList.add('is-pouring');
    const calm = prefersReducedMotion();
    const src = essenceIcon(type);
    const start = performance.now();
    let dropped = -DROP_EVERY_MS;
    const run = (now: number) => {
      const spentMs = Math.max(0, now - start);
      h.t = Math.min(1, spentMs / pourMs(price));
      show(h.t);
      if (spentMs - dropped >= DROP_EVERY_MS && h.t < 0.92) {
        dropped = spentMs;
        playSfx('loot.plink', { pitch: 0.75 + h.t * 0.9, gain: 0.6 });
        if (!calm && root && jar && src) void flyHome(root, src, pointIn(jar, root), pointIn(button, root), 20);
      }
      if (h.t < 1) return void (h.frame = requestAnimationFrame(run));
      hold.current = null;
      if (typeof navigator.vibrate === 'function') navigator.vibrate(18);
      live.current?.onDone();
      clear();
    };
    h.frame = requestAnimationFrame(run);
  };

  const release = () => {
    const h = hold.current;
    if (!h) return;
    hold.current = null;
    clearTimeout(h.timer);
    cancelAnimationFrame(h.frame);
    if (!h.running) return;
    playSfx('loot.squish', { pitch: 0.8, gain: 0.6 });
    const from = performance.now();
    const back = (now: number) => {
      if (hold.current) return;
      const t = h.t * (1 - Math.min(1, Math.max(0, now - from) / SPILL_MS));
      show(t);
      if (t > 0) requestAnimationFrame(back);
      else clear();
    };
    requestAnimationFrame(back);
  };

  const holds = input !== null;
  useEffect(() => {
    const button = el.current;
    if (!button || !holds) return;
    // Not React's own, which can't stop the tree scrolling out from under a hold.
    const still = (e: TouchEvent) => {
      if (hold.current?.running && e.cancelable) e.preventDefault();
    };
    button.addEventListener('touchmove', still, { passive: false });
    return () => button.removeEventListener('touchmove', still);
  }, [holds]);
  useEffect(
    () => () => {
      const h = hold.current;
      hold.current = null;
      if (!h) return;
      clearTimeout(h.timer);
      cancelAnimationFrame(h.frame);
      setPoured(0);
    },
    []
  );

  return {
    ref: el,
    onPointerDown: (e: PointerEvent) => {
      spent.current = false;
      if (!live.current || hold.current || e.button !== 0) return;
      hold.current = { x: e.clientX, y: e.clientY, frame: 0, t: 0, running: false, timer: window.setTimeout(begin, TAP_MS) };
    },
    onPointerMove: (e: PointerEvent) => {
      const h = hold.current;
      if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > (h.running ? WANDER_PX : SLIP_PX)) release();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onClick: () => {
      if (!spent.current) onTap();
      spent.current = false;
    },
  };
}
