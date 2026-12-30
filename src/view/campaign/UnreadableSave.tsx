import { PlateButton } from '../shared/PlateButton';
import { useArmedTap } from '../shared/useArmedTap';

/** A save is here and will not open. Nothing is written until the player starts over, and then a copy is kept. */
export function UnreadableSave({ onStartOver }: { onStartOver: () => void }) {
  const over = useArmedTap(onStartOver, true);
  return (
    <div className="cmp-screen cmp-result">
      <h2 className="cmp-title">Your save won't open</h2>
      <p className="cmp-line">It is still on this device, and nothing has been deleted. An update may fix it.</p>
      <div className="cmp-actions">
        <PlateButton onClick={() => window.location.reload()}>Try again</PlateButton>
        <button ref={over.ref} className="cmp-quiet-button" onClick={over.onClick}>
          {over.armed ? 'Tap again to start over' : 'Start a new game'}
        </button>
      </div>
    </div>
  );
}
