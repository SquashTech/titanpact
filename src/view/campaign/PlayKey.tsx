import { useEffect, useRef, useState } from 'react';
import { playSfx } from '../../audio/sfx';
import { burst, pointIn } from '../shared/juice';
import { prefersReducedMotion } from '../shared/reducedMotion';
import './playKey.css';

/** Long enough for the cap to spring back and the party to leave the ground. */
const SEND_OFF_MS = 440;

/** The camp's Play: one tall key that sinks, springs back and shakes the camp as the party sets off. */
export function PlayKey({ onPlay }: { onPlay: () => void }) {
  const [sent, setSent] = useState(false);
  const key = useRef<HTMLButtonElement>(null);
  const sendOff = useRef(0);
  // Leaving for another tab mid-press calls the trip off.
  useEffect(() => () => clearTimeout(sendOff.current), []);

  const press = () => {
    if (sent) return;
    playSfx('ui.launch');
    const root = key.current?.closest<HTMLElement>('.cmp-camp');
    if (!key.current || !root || prefersReducedMotion()) return onPlay();
    setSent(true);
    const { x, y } = pointIn(key.current, root);
    for (const side of [-1, 1]) burst(root, { x: x + (side * key.current.offsetWidth) / 2, y }, '#ff9a8f', 9);
    root
      .querySelector('.cmp-camp-view')
      ?.animate([{ translate: '0 0' }, { translate: '0 7px' }, { translate: '0 -4px' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: 240 });
    root
      .querySelectorAll('.cmp-camp-figure.is-party .cmp-camp-body')
      .forEach((body, i) =>
        body.animate([{ translate: '0 0' }, { translate: '0 -26px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 300, delay: i * 24, easing: 'ease-out' })
      );
    sendOff.current = window.setTimeout(onPlay, SEND_OFF_MS);
  };

  return (
    <button ref={key} type="button" className={`cmp-venture${sent ? ' is-sent' : ''}`} data-sfx="ui.key" onClick={press}>
      <span className="cmp-venture-base" aria-hidden="true" />
      <span className="cmp-venture-cap">Play</span>
    </button>
  );
}
