import type { MouseEvent } from 'react';

const KEEPS_OPEN = 'button, a, input, select, textarea, [data-keep-open]';

/** A veil's click handler: any tap that isn't on a control closes it. */
export function closeOnTap(close: () => void) {
  return (e: MouseEvent) => {
    if (!(e.target instanceof Element) || !e.target.closest(KEEPS_OPEN)) close();
  };
}

/** The quiet line at the foot of a popup that any tap dismisses. */
export function TapToClose() {
  return <span className="cmp-tap-close">Tap anywhere to close</span>;
}
