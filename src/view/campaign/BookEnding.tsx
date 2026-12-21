// The book's endings (docs/campaign.md §13): the Hands sink back into the ink, the pen drops, Quill says
// what being free costs him and goes, the Inkmaster is seen, the book closes, and the credits roll. In the
// true ending the player picks the pen up and writes him into the margin, and the credits are not rolled again.
// The opening's stage and ink (OpeningCutscene.tsx), run backwards.
import { useEffect, useRef } from 'react';
import libraryArt from '../../../art/campaign/opening/library.png';
import deskBookArt from '../../../art/campaign/opening/desk-book.png';
import writingHandArt from '../../../art/campaign/opening/writing-hand.png';
import leftHandArt from '../../../art/heroes/titan/eye.png';
import rightHandArt from '../../../art/heroes/titan/righteye.png';
import quillArt from '../../../art/heroes/apprentice/quill.png';
import inkmasterArt from '../../../art/campaign/ending/inkmaster.png';
import { CREDITS_CLOSE, INKMASTER_LAST_LINE, INKMASTER_TRUE_LINE, QUILL_FREED_LINES, QUILL_LAST_LINES, QUILL_TRUE_LINES, WRITE_HIM_OUT } from '../../data/bookEnding';
import { playSfx } from '../../audio/sfx';

const STAGE_W = 294;
const STAGE_H = 516;
const LETTERS = 'QUILLABCDEFGHIJKMNOPRSTWY';

type Token = { dead: boolean };
const DEAD = Symbol('dead');

export interface CreditLine {
  head: string;
  name: string;
}

function sleep(ms: number, tok: Token): Promise<void> {
  return new Promise((res, rej) => setTimeout(() => (tok.dead ? rej(DEAD) : res()), ms));
}
function el(tag: string, cls: string, parent: HTMLElement): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  parent.appendChild(e);
  return e;
}
function img(src: string, cls: string, parent: HTMLElement): HTMLImageElement {
  const e = el('img', cls, parent) as HTMLImageElement;
  e.src = src;
  e.alt = '';
  return e;
}
function style(e: HTMLElement, s: Partial<CSSStyleDeclaration>) {
  Object.assign(e.style, s);
}
function inkLine(parent: HTMLElement, text: string, cls: string): HTMLElement {
  const d = el('div', `opn-ink ${cls}`, parent);
  for (const ch of text) el('span', '', d).textContent = ch;
  return d;
}
async function write(line: HTMLElement, tok: Token, ms: number) {
  for (const [i, s] of [...line.querySelectorAll('span')].entries()) {
    s.classList.add('on');
    if (i % 5 === 0 && s.textContent !== ' ') playSfx('quill.scratch', { gain: 0.4 });
    await sleep(s.textContent === ' ' ? ms * 0.6 : ms, tok);
  }
}
/** A tap anywhere moves a line on; one left alone moves on by itself. */
function tapOr(ms: number, tok: Token, target: HTMLElement): Promise<void> {
  return new Promise((res, rej) => {
    const go = () => {
      target.removeEventListener('pointerdown', go);
      clearTimeout(timer);
      if (tok.dead) rej(DEAD);
      else res();
    };
    const timer = setTimeout(go, ms);
    target.addEventListener('pointerdown', go);
  });
}

/** Quill's lines, one a tap or a pause. */
async function say(box: HTMLElement, lines: readonly string[], tok: Token, outer: HTMLElement) {
  for (const words of lines) {
    box.textContent = words;
    box.style.opacity = '1';
    await tapOr(6500, tok, outer);
    box.style.opacity = '0';
    await sleep(250, tok);
  }
}

/** Letters lifting off Quill (`away`) or coming back to him. */
function letters(parent: HTMLElement, away: boolean): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let i = 0; i < 18; i++) {
    const letter = el('div', 'end-letter', parent);
    letter.textContent = LETTERS[i % LETTERS.length];
    style(letter, { left: `${44 + ((i * 37) % 60)}px`, top: `${330 + ((i * 23) % 90)}px`, transitionDelay: `${(i % 6) * 0.15}s` });
    if (!away) style(letter, { opacity: '0', transform: `translateY(-${160 + ((i * 53) % 120)}px)` });
    out.push(letter);
  }
  return out;
}

/** The one choice the true ending asks: a button that waits for the tap. */
function choose(parent: HTMLElement, label: string, tok: Token): Promise<void> {
  const button = el('button', 'end-write', parent) as HTMLButtonElement;
  button.textContent = label;
  return new Promise((res, rej) => {
    button.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      button.remove();
      if (tok.dead) rej(DEAD);
      else res();
    });
  });
}

async function play(frame: HTMLElement, outer: HTMLElement, tok: Token, credits: readonly CreditLine[], truly: boolean) {
  const black = el('div', 'opn-black', frame);
  black.style.zIndex = '9';
  black.style.opacity = '1';

  // The Hands sink back into the ink they rose from.
  const s1 = el('div', 'opn-shot', frame);
  const lib = img(libraryArt, 'opn-paint', s1);
  style(lib, { transformOrigin: '141px 405px', transform: 'scale(1.6)' });
  const left = img(leftHandArt, 'end-hand', s1);
  const right = img(rightHandArt, 'end-hand', s1);
  style(left, { left: '18px', top: '230px' });
  style(right, { left: '160px', top: '222px', transform: 'scaleX(-1)' });
  await sleep(200, tok);
  black.style.opacity = '0';
  await sleep(1200, tok);
  playSfx('titan.stir');
  for (const h of [left, right]) {
    h.style.transition = 'transform 2.6s ease-in, opacity 2.6s ease-in, filter 2.6s';
    h.style.filter = 'brightness(0.3)';
    h.style.opacity = '0';
  }
  left.style.transform = 'translateY(170px) scaleY(0.4)';
  right.style.transform = 'scaleX(-1) translateY(170px) scaleY(0.4)';
  await sleep(2400, tok);

  // The pen falls out of the hand that held it.
  const pen = img(writingHandArt, 'end-pen', s1);
  style(pen, { left: '96px', top: '120px' });
  await sleep(900, tok);
  pen.style.transition = 'transform 1s cubic-bezier(.5,0,1,.5), opacity .3s 1s';
  pen.style.transform = 'translateY(250px) rotate(-70deg)';
  await sleep(1000, tok);
  playSfx('card.slam', { gain: 0.5 });
  if (!truly) pen.style.opacity = '0';
  await sleep(900, tok);

  // Quill, free of the page, and what that means.
  const quill = img(quillArt, 'end-quill', s1);
  quill.style.opacity = '0';
  await sleep(50, tok);
  quill.style.opacity = '1';
  await sleep(900, tok);
  const box = el('div', 'end-say', s1);
  await say(box, truly ? QUILL_TRUE_LINES : QUILL_LAST_LINES, tok, outer);
  playSfx('discovery');
  const lifting = letters(s1, true);
  await sleep(60, tok);
  for (const [i, letter] of lifting.entries()) {
    letter.style.opacity = '0';
    letter.style.transform = `translateY(-${160 + ((i * 53) % 120)}px)`;
  }
  quill.style.transition = 'opacity 1.6s';
  quill.style.opacity = truly ? '0.35' : '0';
  await sleep(truly ? 1400 : 2600, tok);

  if (truly) {
    // The pen picked up, and his name written where the book doesn't reach.
    await choose(s1, WRITE_HIM_OUT, tok);
    pen.style.transition = 'transform 1s ease-out';
    pen.style.transform = 'translate(95px, 175px) rotate(-25deg)';
    await sleep(900, tok);
    const note = inkLine(s1, 'Quill', 'end-margin');
    await write(note, tok, 160);
    playSfx('discovery');
    const coming = letters(s1, false);
    await sleep(60, tok);
    for (const letter of coming) {
      letter.style.opacity = '1';
      letter.style.transform = 'translateY(0)';
    }
    await sleep(1400, tok);
    for (const letter of coming) letter.style.opacity = '0';
    pen.style.opacity = '0';
    quill.style.opacity = '1';
    await sleep(1400, tok);
    await say(box, QUILL_FREED_LINES, tok, outer);
  }
  box.remove();
  black.style.opacity = '1';
  await sleep(600, tok);
  s1.remove();

  // The Inkmaster, seen once.
  const s2 = el('div', 'opn-shot end-dark', frame);
  const face = img(inkmasterArt, 'end-face', s2);
  const said = inkLine(s2, truly ? INKMASTER_TRUE_LINE : INKMASTER_LAST_LINE, 'end-his');
  black.style.opacity = '0';
  await sleep(400, tok);
  face.style.opacity = '1';
  await sleep(1800, tok);
  await write(said, tok, 85);
  await sleep(2200, tok);
  black.style.opacity = '1';
  await sleep(600, tok);
  s2.remove();

  // The book shuts.
  const s3 = el('div', 'opn-shot', frame);
  img(deskBookArt, 'opn-paint', s3);
  const cover = el('div', 'opn-cover', s3);
  el('div', 'opn-face opn-front', cover);
  const back = el('div', 'opn-face opn-back', cover);
  back.style.backgroundImage = `url(${deskBookArt})`;
  cover.style.transition = 'none';
  cover.style.transform = 'perspective(900px) rotateY(-180deg)';
  void cover.offsetWidth;
  cover.style.transition = '';
  black.style.opacity = '0';
  await sleep(1200, tok);
  playSfx('ui.page');
  cover.style.transform = 'perspective(900px) rotateY(0deg)';
  await sleep(1600, tok);
  const end = inkLine(s3, 'The End', 'end-title');
  await write(end, tok, 140);
  await sleep(2000, tok);
  black.style.opacity = '1';
  await sleep(700, tok);
  s3.remove();
  if (truly) return;

  // The credits: every chapter and who guarded it, then the close.
  const s4 = el('div', 'opn-shot end-dark', frame);
  const roll = el('div', 'end-roll', s4);
  for (const line of credits) {
    const row = el('div', 'end-credit', roll);
    el('div', 'end-credit-head', row).textContent = line.head;
    el('div', 'end-credit-name', row).textContent = line.name;
  }
  for (const words of CREDITS_CLOSE) el('div', 'end-credit end-credit-close', roll).textContent = words;
  black.style.opacity = '0';
  await sleep(300, tok);
  const travel = roll.offsetHeight + STAGE_H * 0.6;
  const ms = Math.max(14000, credits.length * 1400);
  roll.style.transition = `transform ${ms}ms linear`;
  roll.style.transform = `translateY(-${travel}px)`;
  await sleep(ms + 1500, tok);
}

export function BookEnding({ credits, truly = false, onDone }: { credits: readonly CreditLine[]; truly?: boolean; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const outer = box.current;
    const frame = stage.current;
    if (!outer || !frame) return;
    const fit = () => {
      const k = Math.max(outer.clientWidth / STAGE_W, outer.clientHeight / STAGE_H);
      frame.style.transform = `translate(-50%,-50%) scale(${k})`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(outer);
    const tok: Token = { dead: false };
    play(frame, outer, tok, credits, truly).then(
      () => done.current(),
      (e) => {
        if (e !== DEAD) throw e;
      },
    );
    return () => {
      tok.dead = true;
      watch.disconnect();
      frame.replaceChildren();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="opn" ref={box}>
      <div className="opn-stage" ref={stage} />
      <button className="opn-skip" onClick={() => done.current()}>
        Skip
      </button>
    </div>
  );
}
