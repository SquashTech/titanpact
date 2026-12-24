import { useEffect, useRef, useState, type ReactNode } from 'react';
import { playSfx } from '../../audio/sfx';
import { burst, pointIn } from './juice';
import { prefersReducedMotion } from './reducedMotion';
import './bigKey.css';

interface KeyProps {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

/** A cap over a dark base it sinks into: the one press a screen is waiting for, or its one way out. */
export function BigKey({ children, onClick, disabled, className = '', ...rest }: KeyProps & { 'data-sfx'?: string }) {
  return (
    <button type="button" className={`big-key ${className}`} disabled={disabled} onClick={onClick} {...rest}>
      <span className="big-key-base" aria-hidden="true" />
      <span className="big-key-cap">{children}</span>
    </button>
  );
}

interface LaunchProps extends KeyProps {
  /** The screen the burst is thrown over, and the part of it that shakes. */
  root: string;
  shake: string;
  /** How long the send-off plays before `onClick`. */
  holdMs: number;
  onLaunch?: (root: HTMLElement) => void;
}

/** A BigKey that sends the player off: it springs back, bursts, shakes the scene, and only then goes. */
export function LaunchKey({ children, onClick, disabled, className = '', root: rootSelector, shake, holdMs, onLaunch }: LaunchProps) {
  const [sent, setSent] = useState(false);
  const holder = useRef<HTMLSpanElement>(null);
  const sendOff = useRef(0);
  // Leaving the screen mid-press calls the send-off off.
  useEffect(() => () => clearTimeout(sendOff.current), []);

  const press = () => {
    if (sent) return;
    playSfx('ui.launch');
    const key = holder.current;
    const root = key?.closest<HTMLElement>(rootSelector);
    if (!key || !root || prefersReducedMotion()) return onClick();
    setSent(true);
    const { x, y } = pointIn(key, root);
    for (const side of [-1, 1]) burst(root, { x: x + (side * key.offsetWidth) / 2, y }, '#ff9a8f', 9);
    root.querySelector(shake)?.animate([{ translate: '0 0' }, { translate: '0 7px' }, { translate: '0 -4px' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: 240 });
    onLaunch?.(root);
    sendOff.current = window.setTimeout(onClick, holdMs);
  };

  return (
    <span ref={holder} className={`big-key-holder ${className}`}>
      <BigKey className={`is-launch${sent ? ' is-sent' : ''}`} disabled={disabled} data-sfx="ui.key" onClick={press}>
        {children}
      </BigKey>
    </span>
  );
}
