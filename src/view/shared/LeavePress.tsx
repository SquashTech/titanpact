import type { Ref } from 'react';

interface Props {
  armed: boolean;
  buttonRef: Ref<HTMLButtonElement>;
  onClick: () => void;
  className?: string;
}

/** The one decline on a gear screen: the piece left behind. Two taps, since nothing comes back. */
export function LeavePress({ armed, buttonRef, onClick, className }: Props) {
  return (
    <button ref={buttonRef} className={`sell-press${armed ? ' is-armed' : ''}${className ? ` ${className}` : ''}`} onClick={onClick}>
      <span className="sell-press-verb">{armed ? 'Tap again to leave it' : 'Leave it'}</span>
    </button>
  );
}
