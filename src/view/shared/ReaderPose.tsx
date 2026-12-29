// A Reader striking their pose: from standing to held, once, as it is drawn.
import { readerPoseSheet } from './readerArt';
import './readerPose.css';

export function ReaderPose({ art, name, className = '' }: { art: string; name: string; className?: string }) {
  return (
    <span className={`reader-pose ${className}`} role="img" aria-label={name}>
      <i style={{ backgroundImage: `url(${readerPoseSheet(art)})` }} />
    </span>
  );
}
