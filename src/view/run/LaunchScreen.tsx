import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { preloadImages } from '../shared/preload';
import { loadCampaign } from '../../app/campaignStorage';
import { unlockAudio } from '../../audio/synth';
import { playSfx } from '../../audio/sfx';
import { TitleLogo } from './TitleLogo';
import deskBookArt from '../../../art/campaign/opening/desk-book.png';
import libraryArt from '../../../art/campaign/opening/library.png';
import shelfArt from '../../../art/campaign/opening/shelf.png';
import writingHandArt from '../../../art/campaign/opening/writing-hand.png';
import campArt from '../../../art/campaign/camp.png';
import './launchScreen.css';

interface Props {
  /** Mount the game under this screen; the cover opens and it fades out over the top of it. */
  onReveal: () => void;
  /** The fade has finished; unmount. */
  onDone: () => void;
}

const STAGE_W = 294;
const STAGE_H = 516;
/** The shortest the closed book holds (ms). */
const HOLD_MS = 1600;
/** The cover swings open, then the screen fades (ms; matches launchScreen.css). */
const OPEN_MS = 900;
const FADE_MS = 500;
const STILL_MS = 700;
/** The longest a slow connection may hold the launch for the opening's paintings (ms). */
const ART_WAIT_MS = 4000;

/**
 * The cold launch (docs/campaign.md §13): the plum book the Inkmaster takes off his shelf lies shut on
 * his desk by candlelight, the wordmark on its cover. A first launch waits for a tap, which opens the
 * book into the opening and is the touch that lets its music play; with a save it opens on its own.
 */
export function LaunchScreen({ onReveal, onDone }: Props) {
  const [ready, setReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const firstLaunch = useRef(loadCampaign() === null);
  const reveal = useRef(onReveal);
  reveal.current = onReveal;
  const done = useRef(onDone);
  done.current = onDone;
  const opened = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const open = () => {
    if (opened.current) return;
    opened.current = true;
    unlockAudio();
    playSfx('ui.page');
    setOpening(true);
    window.setTimeout(() => reveal.current(), OPEN_MS);
    window.setTimeout(() => done.current(), OPEN_MS + FADE_MS);
  };
  const tap = useRef(open);
  tap.current = open;

  useEffect(() => {
    const outer = box.current;
    const frame = stage.current;
    if (!outer || !frame) return;
    const fit = () => {
      const k = Math.min(outer.clientWidth / STAGE_W, outer.clientHeight / STAGE_H);
      frame.style.transform = `translate(-50%,-50%) scale(${k})`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(outer);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = { id: 0 };
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const minimum = new Promise<void>((resolve) => (timer.id = window.setTimeout(resolve, prefersReducedMotion() ? STILL_MS : HOLD_MS)));
    const art = preloadImages([deskBookArt, libraryArt, shelfArt, writingHandArt, campArt], ART_WAIT_MS);
    void Promise.all([fontsReady, minimum, art]).then(() => {
      if (cancelled) return;
      setReady(true);
      if (!firstLaunch.current) tap.current();
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer.id);
    };
  }, []);

  return (
    <div className={`launch-desk${opening ? ' is-open' : ''}`} ref={box} onClick={() => ready && tap.current()} aria-busy={!ready}>
      <div className="launch-desk-stage" ref={stage}>
        <img className="launch-desk-paint" src={deskBookArt} alt="" draggable={false} />
        <span className="launch-desk-flame" aria-hidden="true" />
        <div className="launch-desk-cover">
          <TitleLogo />
        </div>
      </div>
      <span className={`launch-desk-status${ready ? ' is-ready' : ''}`} role="status">
        {ready ? (firstLaunch.current ? 'Tap to open' : '') : 'Loading…'}
      </span>
    </div>
  );
}
