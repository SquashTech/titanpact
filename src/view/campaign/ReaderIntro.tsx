// The first Reader in the way: Quill says what a Reader is, over their portrait, ahead of the page their gym stands on.
import type { CSSProperties } from 'react';
import type { Gym } from '../../data/gyms';
import { quillReader } from '../../data/quillLines';
import type { RosterEntry } from '../../run/state';
import { getTypeColorRgb } from '../combat/typeColors';
import { readerPortrait } from '../shared/readerArt';
import { at, QuillTalk } from './QuillTalk';

const READER = { x: 130, y: 108 };

export function ReaderIntro({ gym, lead, locationId, onDone }: { gym: Gym; lead: RosterEntry; locationId: string; onDone: () => void }) {
  return (
    <QuillTalk
      lines={quillReader(gym.reader, gym.element)}
      lead={lead}
      locationId={locationId}
      onDone={onDone}
      met={() => (
        <span className="joi-reader" style={{ ...at(READER), '--el': getTypeColorRgb(gym.element) } as CSSProperties}>
          <img src={readerPortrait(gym.bouts[0].art)} alt={gym.reader} draggable={false} />
        </span>
      )}
    />
  );
}
