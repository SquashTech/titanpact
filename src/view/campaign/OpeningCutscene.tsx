// The campaign's opening (docs/campaign.md §13, "The library"): the Inkmaster takes a book off his
// shelves and writes the reader into it. One imperative timeline on a 294×516 stage scaled to cover,
// ending on white, which QuillArrival fades out of.
import { useEffect, useRef } from 'react';
import libraryArt from '../../../art/campaign/opening/library.png';
import shelfArt from '../../../art/campaign/opening/shelf.png';
import deskBookArt from '../../../art/campaign/opening/desk-book.png';
import writingHandArt from '../../../art/campaign/opening/writing-hand.png';
import shadowArt from '../../../art/campaign/opening/shadow.png';
import openHandArt from '../../../art/heroes/titan/righteye.png';
import closedHandArt from '../../../art/heroes/titan/righteyeclosed.png';
import { playSfx } from '../../audio/sfx';

const STAGE_W = 294;
const STAGE_H = 516;
// The nib's tip in writing-hand.png sits at (2.5, 124) of 128.
const NIB = 'translate(-2%,-97%)';
const INK = ['#120c22', '#1b1430', '#2c1f4f', '#4b2f86', '#8a6ce0'];
const GOLD = ['#f6d77e', '#fff4c2'];
// 3×5 letters that lift out of the flood.
const GLYPHS = ['.#.#.#####.##.#', '####..##.#..###', '.#.#.##.##.#.#.', '.###...#...###.', '###.#..#..#..#.', '##.#.###.#.##.#', '#.########.##.#', '#.##.#.#..#..#.', '#.##.##.##.#.#.'];

type Token = { dead: boolean };
const DEAD = Symbol('dead');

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

function pageBox(parent: HTMLElement, left: number, top: number, width: number): HTMLElement {
  const d = el('div', 'opn-flow', parent);
  style(d, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
  return d;
}
/** A line of letters, each word held whole so a line only breaks between words. */
function flowLine(box: HTMLElement, text: string, size = 10, gap = 0): HTMLElement {
  const row = el('div', '', box);
  row.style.marginTop = `${gap}px`;
  const d = el('div', 'opn-ink', row);
  d.style.fontSize = `${size}px`;
  text.split(' ').forEach((word, i) => {
    if (i) d.appendChild(document.createTextNode(' '));
    const w = el('span', 'opn-word', d);
    for (const ch of word) el('span', 'opn-ch', w).textContent = ch;
  });
  return d;
}

/** Writes a line a letter at a time: the nib draws across each letter as it is revealed, and lifts between words. */
async function pen(line: HTMLElement, tok: Token, frame: HTMLElement, hand: HTMLElement, ms: number) {
  hand.style.opacity = '1';
  for (const [i, s] of [...line.querySelectorAll<HTMLElement>('.opn-ch')].entries()) {
    const fr = frame.getBoundingClientRect();
    const k = fr.width / STAGE_W;
    const r = s.getBoundingClientRect();
    const x0 = (r.left - fr.left) / k;
    const x1 = (r.right - fr.left) / k;
    const y = (r.top - fr.top + r.height * 0.7) / k;
    if (Math.hypot(x0 - parseFloat(hand.style.left), y - parseFloat(hand.style.top)) > 1.5) {
      hand.style.transition = 'opacity .4s, left .14s ease-in-out, top .14s ease-in-out';
      style(hand, { left: `${x0}px`, top: `${y}px` });
      await sleep(150, tok);
    }
    hand.style.transition = `opacity .4s, left ${ms}ms linear, top ${ms}ms linear`;
    s.style.transition = `clip-path ${ms}ms linear`;
    s.classList.add('on');
    style(hand, { left: `${x1}px`, top: `${y}px` });
    if (i % 5 === 0) playSfx('quill.scratch', { gain: 0.5 });
    await sleep(ms, tok);
  }
}

function blotsIn(frame: HTMLElement): HTMLElement[] {
  return [[50, 104, 620], [8, 98, 380], [92, 96, 420], [30, 92, 300], [72, 90, 340]].map(([x, y, s], i) => {
    const b = el('div', 'opn-blot', frame);
    style(b, { left: `${(x / 100) * STAGE_W - s / 2}px`, top: `${(y / 100) * STAGE_H - s / 2}px`, width: `${s}px`, height: `${s}px`, transitionDelay: `${i * 0.12}s` });
    return b;
  });
}

/** The ink out of the book: drips down both shelf walls, then a tide with gold letters lifting off it, on the painting's grid. */
async function inkFlood(cv: HTMLCanvasElement, tok: Token, ms: number) {
  const c = cv.getContext('2d');
  if (!c) return;
  const W = 100;
  const H = 172;
  const t0 = performance.now();
  const drips = [[1, 0.2], [8, 0.6], [15, 0.05], [22, 0.45], [29, 0.8], [35, 1.1], [63, 1], [69, 0.35], [76, 0.7], [83, 0], [90, 0.5], [96, 0.25]].map(([x, d]) => ({ x, d, max: 110 + Math.random() * 70 }));
  const sparks: { x: number; y: number; v: number; life: number; g: string | null }[] = [];
  const px = (x: number, y: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(x, y, 1, 1);
  };
  let tick = 0;
  while (performance.now() - t0 < ms) {
    if (tok.dead) throw DEAD;
    const t = (performance.now() - t0) / 1000;
    c.clearRect(0, 0, W, H);
    for (const d of drips) {
      const k = Math.max(0, Math.min(1, (t - d.d) / 3.4));
      if (!k) continue;
      const len = Math.round(d.max * k * k);
      const w = 3 + Math.round(3 * k);
      const x = d.x;
      c.fillStyle = INK[1];
      c.fillRect(x, 0, w, len);
      c.fillStyle = INK[3];
      c.fillRect(x, 0, 1, len);
      c.fillStyle = INK[0];
      c.fillRect(x + w - 1, 0, 1, len);
      for (let y = x % 2; y < len; y += 2) px(x + 1, y, INK[2]);
      c.fillStyle = INK[1];
      c.fillRect(x - 1, len, w + 2, 2);
      c.fillRect(x, len + 2, w, 1);
      c.fillRect(x + 1, len + 3, Math.max(1, w - 2), 1);
      c.fillStyle = INK[3];
      c.fillRect(x - 1, len, 1, 2);
      px(x, len + 2, INK[3]);
      px(x + 1, len, INK[4]);
    }
    const k = Math.max(0, Math.min(1, (t - 0.5) / 4.6));
    const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
    const level = H + 3 - (H + 9) * e;
    for (let x = 0; x < W; x++) {
      const wave = Math.sin(x * 0.45 + t * 5);
      const top = Math.round(level + 1.6 * wave + 0.8 * Math.sin(x * 1.1 - t * 3.2));
      if (top >= H) continue;
      c.fillStyle = INK[1];
      c.fillRect(x, Math.max(top + 2, 0), 1, H);
      for (let y = Math.max(top + 4, 0); y < Math.min(top + 7, H); y++) if ((x + y) % 2) px(x, y, INK[2]);
      px(x, top + 1, INK[2]);
      px(x, top, wave > 0.85 ? INK[4] : INK[3]);
      if (Math.random() < 0.025) sparks.push({ x, y: top - 1, v: 0.6 + Math.random() * 0.8, life: 20 + Math.random() * 16, g: Math.random() < 0.45 ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : null });
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.y -= s.v;
      s.life--;
      if (s.life <= 0 || s.y < -6) {
        sparks.splice(i, 1);
        continue;
      }
      if (s.life < 6 && tick % 2) continue;
      const sx = Math.round(s.x);
      const sy = Math.round(s.y);
      if (!s.g) {
        px(sx, sy, INK[4]);
        continue;
      }
      for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (s.g[r * 3 + q] === '#') px(sx + q, sy + r, r ? GOLD[0] : GOLD[1]);
    }
    tick++;
    await sleep(66, tok);
  }
}

async function play(frame: HTMLElement, tok: Token) {
  const black = el('div', 'opn-black', frame);
  black.style.zIndex = '9';

  // The endless library, pushing down the aisle to his lamp.
  const s1 = el('div', 'opn-shot', frame);
  const lib = img(libraryArt, 'opn-paint', s1);
  await sleep(300, tok);
  style(lib, { transition: 'transform 4.5s ease-in-out', transformOrigin: '141px 405px', transform: 'scale(1.6)' });
  await sleep(3800, tok);
  black.style.opacity = '1';
  await sleep(450, tok);
  s1.remove();

  // One shelf, one book taken.
  const s2 = el('div', 'opn-shot', frame);
  img(shelfArt, 'opn-paint', s2);
  const slot = el('div', 'opn-slot', s2);
  const book = el('div', 'opn-pulled', s2);
  for (const e of [slot, book]) style(e, { left: '153px', top: '216px', width: '24px', height: '90px' });
  style(book, { backgroundImage: `url(${shelfArt})`, backgroundPosition: '-156px -216px' });
  const grab = img(openHandArt, 'opn-grab', s2);
  black.style.opacity = '0';
  await sleep(700, tok);
  style(grab, { left: '117px', top: '140px' });
  await sleep(1100, tok);
  grab.src = closedHandArt;
  playSfx('ui.pick');
  await sleep(350, tok);
  for (const e of [book, grab]) style(e, { transition: 'transform .5s ease-out', transform: 'translateY(-28px)' });
  await sleep(650, tok);
  for (const e of [book, grab]) style(e, { transition: 'transform .8s ease-in', transform: 'translate(0,-420px)' });
  await sleep(600, tok);
  black.style.opacity = '1';
  await sleep(450, tok);
  s2.remove();

  // Back down the aisle, the book carried to his desk.
  const s2b = el('div', 'opn-shot', frame);
  const lib2 = img(libraryArt, 'opn-paint', s2b);
  style(lib2, { transformOrigin: '141px 405px', transform: 'scale(3.4)' });
  const carry = el('div', 'opn-carry', s2b);
  const carried = el('div', 'opn-pulled', carry);
  style(carried, { left: '36px', top: '76px', width: '24px', height: '90px', backgroundImage: `url(${shelfArt})`, backgroundPosition: '-156px -216px' });
  const carrier = img(closedHandArt, '', carry);
  style(carrier, { position: 'absolute', left: '0', top: '0', width: '96px', zIndex: '3', transition: 'transform .7s ease-in' });
  black.style.opacity = '0';
  await sleep(400, tok);
  style(carry, { left: '27px', top: '296px' });
  await sleep(1700, tok);
  playSfx('card.slam', { gain: 0.4 });
  carrier.src = openHandArt;
  await sleep(300, tok);
  carrier.style.transform = 'translate(60px,-460px)';
  await sleep(1100, tok);
  black.style.opacity = '1';
  await sleep(450, tok);
  s2b.remove();

  // His desk from above: the cover swings open and he writes.
  const cam = el('div', 'opn-cam', frame);
  img(deskBookArt, 'opn-paint', cam);
  const patch = el('div', 'opn-deskpatch', cam);
  const cover = el('div', 'opn-cover', cam);
  el('div', 'opn-face opn-front', cover);
  const back = el('div', 'opn-face opn-back', cover);
  back.style.backgroundImage = `url(${deskBookArt})`;
  const left = pageBox(cam, 38, 198, 72);
  const right = pageBox(cam, 159, 198, 84);
  const wanders = flowLine(left, 'Someone wanders into my library.');
  const noticed = flowLine(left, 'Ah. A Reader. I thought I had rid the world of your kind.', 10, 8);
  const room = flowLine(right, 'No matter. There is always room for one more.');
  const closer = flowLine(right, "Come closer. The story can't start without you...", 10, 8);
  const words = closer.querySelectorAll<HTMLElement>('.opn-word');
  const you = words[words.length - 1];
  const under = el('div', 'opn-underline', you);
  // His shadow over the spread while he writes: the finale's hood, never his face (scripts/art/inkmaster-shadow.mjs).
  const shade = img(shadowArt, 'opn-shade', cam);
  const hand = img(writingHandArt, 'opn-nibhand', frame);
  hand.style.transform = NIB;
  const blots = blotsIn(frame);
  const white = el('div', 'opn-white', frame);
  black.style.opacity = '0';
  await sleep(900, tok);
  playSfx('ui.page');
  cover.style.transform = 'perspective(900px) rotateY(-180deg)';
  await sleep(1250, tok);
  patch.remove();
  cover.remove();
  await sleep(300, tok);
  cam.style.transform = 'translate(4px,-186px) scale(1.7)';
  shade.style.opacity = '0.45';
  await sleep(1500, tok);
  style(hand, { left: '300px', top: '300px' });
  await sleep(50, tok);
  await pen(wanders, tok, frame, hand, 65);
  await sleep(1000, tok);
  await pen(noticed, tok, frame, hand, 60);
  await sleep(800, tok);
  hand.style.opacity = '0';
  cam.style.transform = 'translate(-195px,-186px) scale(1.7)';
  shade.style.left = '147px';
  await sleep(1500, tok);
  await pen(room, tok, frame, hand, 55);
  await sleep(700, tok);
  await pen(closer, tok, frame, hand, 70);
  await sleep(300, tok);
  const lastY = you.querySelectorAll<HTMLElement>('.opn-ch')[2];
  under.style.width = `${lastY.offsetLeft + lastY.offsetWidth}px`;
  await sleep(700, tok);

  // The underline comes off the page at the reader.
  hand.style.opacity = '0';
  shade.style.opacity = '0';
  playSfx('entrance.dread');
  style(under, { transition: 'all .35s ease-in', left: '-300%', width: '700%', top: '500%', height: '6px' });
  for (const b of blots) b.style.transform = 'scale(1)';
  await sleep(1000, tok);
  black.style.opacity = '1';
  await sleep(450, tok);
  cam.remove();
  hand.remove();
  for (const b of blots) b.remove();

  // The ink gets out of the book and takes the library.
  const s4 = el('div', 'opn-shot', frame);
  const view = el('div', 'opn-inkcam', s4);
  img(libraryArt, 'opn-paint', view);
  const cv = el('canvas', 'opn-paint', view) as HTMLCanvasElement;
  cv.width = 100;
  cv.height = 172;
  view.style.transform = 'scale(1.8)';
  void view.offsetWidth;
  view.style.transition = 'transform 5s cubic-bezier(.3,0,.2,1)';
  black.style.opacity = '0';
  await sleep(100, tok);
  view.style.transform = 'scale(1)';
  playSfx('titan.stir');
  await inkFlood(cv, tok, 5800);
  white.style.opacity = '1';
  await sleep(700, tok);
  s4.remove();
}

export function OpeningCutscene({ onDone }: { onDone: () => void }) {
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
    play(frame, tok).then(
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
