// A Reader met on the road: at the fire of their own Rest, and in an older save over the page their gym stands on.
import type { CSSProperties } from 'react';
import type { Gym } from '../../data/gyms';
import { quillAtFire, quillReader } from '../../data/quillLines';
import type { RosterEntry } from '../../run/state';
import { APPRENTICE_NAME } from '../../data/apprentice';
import { getTypeColorRgb } from '../combat/typeColors';
import { readerPortrait } from '../shared/readerArt';
import { CampFire } from './CampScene';
import { at, QuillTalk } from './QuillTalk';

const READER = { x: 130, y: 108 };
const FIRE = { x: 136, y: 152 };

const portrait = (gym: Gym) => (
  <span className="joi-reader" style={{ ...at(READER), '--el': getTypeColorRgb(gym.element) } as CSSProperties}>
    <img src={readerPortrait(gym.bouts[0].art)} alt={gym.reader} draggable={false} />
  </span>
);

/** Already at the fire: they talk, with Quill either side of them the first time any Reader is met. */
export function ReaderAtFire({ gym, first, lead, locationId, onDone }: { gym: Gym; first: boolean; lead: RosterEntry; locationId: string; onDone: () => void }) {
  const quill = quillAtFire(gym.reader, gym.element);
  const lines = first ? [quill.before, ...gym.meet, quill.after] : gym.meet;
  const speaker = (i: number) => (first && (i === 0 || i === lines.length - 1) ? APPRENTICE_NAME : gym.reader);
  return <QuillTalk speaker={speaker} lines={lines} lead={lead} locationId={locationId} onDone={onDone} met={() => <>{portrait(gym)}<span className="joi-camp" style={at(FIRE)} aria-hidden="true"><CampFire className="rst-fire-art" viewBox="66 236 36 24" /></span></>} />;
}

export function ReaderIntro({ gym, lead, locationId, onDone }: { gym: Gym; lead: RosterEntry; locationId: string; onDone: () => void }) {
  return (
    <QuillTalk
      lines={quillReader(gym.reader, gym.element)}
      lead={lead}
      locationId={locationId}
      onDone={onDone}
      met={() => portrait(gym)}
    />
  );
}
