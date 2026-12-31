// Quill stops a lesson fight to explain it (StoryCue.talk): one tap a line, the thing he means ringed or drawn above him.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CueTalk } from '../../run/story';
import { ElementChart } from '../campaign/ElementChart';
import { RoadSpeech } from '../campaign/Road';
import { useSpoken } from '../campaign/Spoken';
import { canvasPoint, overlayHost } from '../shared/overlayHost';
import '../campaign/panels.css';
import '../campaign/QuillArrival.css';
import './story.css';

const RING_PAD = 6;

/** The box round what `selector` finds, on the design canvas. */
function useRing(selector: string | null) {
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useEffect(() => {
    const rect = selector ? document.querySelector(selector)?.getBoundingClientRect() : undefined;
    if (!rect) return setBox(null);
    const from = canvasPoint(rect.left, rect.top);
    const to = canvasPoint(rect.right, rect.bottom);
    setBox({ left: from.x - RING_PAD, top: from.y - RING_PAD, width: to.x - from.x + RING_PAD * 2, height: to.y - from.y + RING_PAD * 2 });
  }, [selector]);
  return box;
}

export function FightTalk({ talk, onDone }: { talk: readonly CueTalk[]; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const { text, show } = talk[index];
  const speech = useSpoken(text);
  const ring = useRing(show === 'order' ? '.order-track' : null);
  const next = () => {
    if (!speech.done) return speech.finish();
    if (index === talk.length - 1) return onDone();
    setIndex(index + 1);
  };
  return createPortal(
    <div className={`fight-talk${ring ? ' has-ring' : ''}`} onClick={next}>
      {ring && <span className="fight-talk-ring" style={ring} aria-hidden="true" />}
      {show === 'basic' && <ElementChart beats={[]} basic />}
      {typeof show === 'object' && <ElementChart beats={show.beats} />}
      <RoadSpeech line={text} speech={speech} on more={speech.done} />
    </div>,
    overlayHost()
  );
}
