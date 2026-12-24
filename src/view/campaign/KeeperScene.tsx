// The Shop's keeper, met cornered on the trail and heard from once saved.
import { KEEPER, KEEPER_SAVED, QUILL_KEEPER } from '../../data/quillLines';
import type { RosterEntry } from '../../run/state';
import { HeroPortrait } from '../shared/HeroPortrait';
import { at, QuillTalk } from './QuillTalk';

const STANDS = { x: 128, y: 110 };
const CLOSE = { x: 128, y: 144 };

export function KeeperScene({ saved, lead, locationId, onDone }: { saved: boolean; lead: RosterEntry; locationId: string; onDone: () => void }) {
  return (
    <QuillTalk
      lines={saved ? KEEPER_SAVED : QUILL_KEEPER}
      speaker={saved ? KEEPER.name : undefined}
      lead={lead}
      locationId={locationId}
      onDone={onDone}
      met={() => (
        <span className="joi-fig" style={at(saved ? CLOSE : STANDS)}>
          <HeroPortrait heroId={KEEPER.id} className="joi-sprite" />
        </span>
      )}
    />
  );
}
