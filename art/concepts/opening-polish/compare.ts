import libraryArt from '../../campaign/opening/library.png';
import deskBookArt from '../../campaign/opening/desk-book.png';
import writingHandArt from '../../campaign/opening/writing-hand.png';
import quillArt from '../../heroes/apprentice/quill.png';
import silA from './sil-a.png';
import silB from './sil-b.png';
import { startSong, type ChipPlayer } from '../../../src/audio/chiptune';
import { chipSongs, type ChipSong } from '../../../src/audio/chipSongs';
import { getMusicBus, unlockAudio } from '../../../src/audio/synth';

const $ = (id: string) => document.getElementById(id)!;
function h(tag: string, css: Partial<CSSStyleDeclaration> = {}, cls = '', parent?: HTMLElement): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  Object.assign(e.style, css);
  parent?.appendChild(e);
  return e;
}
function im(src: string, cls: string, css: Partial<CSSStyleDeclaration>, parent: HTMLElement) {
  const e = h('img', css, cls, parent) as HTMLImageElement;
  e.src = src;
  return e;
}
function logo(parent: HTMLElement, css: Partial<CSSStyleDeclaration>) {
  const l = h('div', css, 'logo', parent);
  h('span', {}, 'big', l).textContent = 'Twofold';
  h('span', {}, 'small', l).textContent = 'HEROES';
  return l;
}
function card(row: HTMLElement, title: string, text: string) {
  const o = h('div', {}, 'opt', row);
  const phone = h('div', {}, 'phone', o);
  const stage = h('div', {}, 'stage', phone);
  h('b', {}, '', o).textContent = title;
  h('p', {}, '', o).textContent = text;
  return { o, phone, stage };
}

// 1 · Loading screens. Each `run` builds its stage and plays load → ready.
const loaders: [string, string, (s: HTMLElement) => void][] = [
  ['A · His desk', 'The plum book he takes off the shelf, shut on his desk by candlelight, the wordmark in gold. On the tap, the cover swings open and the opening begins.', (s) => {
    s.style.background = '#2a1428';
    im(deskBookArt, 'paint', {}, s);
    const cover = h('div', { transformOrigin: '0 50%', transition: 'transform 1.2s cubic-bezier(.5,0,.3,1)' }, 'cover', s);
    logo(cover, {});
    h('div', { left: '14px', top: '108px', width: '40px', height: '40px', background: 'radial-gradient(#ffd27a, transparent 70%)' }, 'glow', s);
    const st = h('div', { bottom: '64px', color: '#e9cf9a' }, 'status', s);
    st.textContent = 'Loading…';
    setTimeout(() => { st.textContent = 'Tap to open'; st.classList.add('tap'); }, 2000);
    s.parentElement!.onclick = () => { cover.style.transform = 'perspective(900px) rotateY(-100deg)'; setTimeout(() => rebuild(0), 1600); };
  }],
  ['B · The aisle', "The cutscene's first painting, his lamp at the end of the aisle, the wordmark above it. An ink drip fills under the title as it loads.", (s) => {
    im(libraryArt, 'paint', { filter: 'brightness(.75)' }, s);
    h('div', { left: '111px', top: '370px', width: '60px', height: '60px', background: 'radial-gradient(#ffd27a, transparent 70%)' }, 'glow', s);
    logo(s, { left: '0', right: '0', top: '120px' });
    const track = h('div', { left: '87px', top: '210px', width: '120px', height: '4px', background: 'rgba(0,0,0,.35)' }, 'inkline', s);
    const fill = h('div', { left: '87px', top: '210px', width: '0', height: '4px', background: '#ffd27a', transition: 'width 2s linear' }, 'inkline', s);
    void track;
    requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = '120px')));
    const st = h('div', { top: '228px', color: '#ffe9b0', opacity: '0' }, 'status', s);
    st.textContent = 'Tap to begin';
    setTimeout(() => { st.style.opacity = '1'; st.classList.add('tap'); fill.style.opacity = '0'; track.style.opacity = '0'; }, 2100);
    s.parentElement!.onclick = () => rebuild(1);
  }],
  ['C · His pen', 'A blank page. His nib writes a line under the wordmark as it loads, the same hand the cutscene writes with. Light, like the rest of the game.', (s) => {
    h('div', {}, 'paper', s);
    logo(s, { left: '0', right: '0', top: '170px' });
    const line = h('div', { left: '80px', top: '262px', width: '0' }, 'inkline', s);
    const nib = im(writingHandArt, 'nib', { left: '80px', top: '264px' }, s);
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 2000);
      line.style.width = `${134 * k}px`;
      nib.style.left = `${80 + 134 * k}px`;
      nib.style.top = `${264 + Math.sin(k * 40) * 1.5}px`;
      if (k < 1) requestAnimationFrame(step);
      else { nib.style.transition = 'opacity .5s, transform .5s'; nib.style.opacity = '0'; st.style.opacity = '1'; st.classList.add('tap'); }
    };
    requestAnimationFrame(step);
    const st = h('div', { top: '284px', color: '#1b1430', opacity: '0' }, 'status', s);
    st.textContent = 'Tap to begin';
    s.parentElement!.onclick = () => rebuild(2);
  }],
];
const loadRow = $('loading');
const stages: HTMLElement[] = [];
loaders.forEach(([t, d, run], i) => {
  const c = card(loadRow, t, d);
  stages[i] = c.stage;
  run(c.stage);
});
function rebuild(i: number) {
  stages[i].replaceChildren();
  stages[i].removeAttribute('style');
  loaders[i][2](stages[i]);
}

// 2 · Music.
const musicBox: ChipSong = {
  bpm: 56,
  lead: 'triangle',
  gain: 0.7,
  fadeIn: 2,
  chords: ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Ab', 'Fm', 'Bdim'],
  melody: [
    'G5 - - - Eb5 - - - C5 - - - D5 - Eb5 -',
    'C5 - - - - - - - . . . . . . . .',
    'F5 - - - Ab5 - - - G5 - F5 - Eb5 - - -',
    'D5 - - - - - - - B4 - - - . . . .',
    'G5 - - - C6 - - - B5 - - - G5 - - -',
    'Ab5 - - - - - Eb5 - C5 - - - . . . .',
    'F5 - - - Eb5 - D5 - C5 - - - B4 - - -',
    'D5 - - - F5 - - - Ab5 - - - G5 - - -',
  ],
  arp: '0 . 1 . 2 . 1 . 0 . 1 . 2 . 1 .',
  arpOctave: 5,
  bass: 'R - - - - - - - - - - - - - - -',
  bassOctave: 1,
};
const heartbeat: ChipSong = {
  bpm: 50,
  lead: 'pulse25',
  gain: 0.75,
  fadeIn: 3,
  chords: ['Dm', 'Bb', 'Dm', 'C#dim', 'Dm', 'Gm', 'Bb', 'C#dim'],
  melody: [
    'D4 - - - - - - - - - - - F4 - E4 -',
    'D4 - - - - - - - - - - - . . . .',
    'A4 - - - - - - - G4 - - - F4 - - -',
    'E4 - - - - - - - C#4 - - - . . . .',
    'D4 - - - F4 - - - A4 - - - Bb4 - - -',
    'A4 - - - - - - - G4 - - - . . . .',
    'F4 - - - - - - - D4 - - - Bb3 - - -',
    'C#4 - - - - - - - - - - - . . . .',
  ],
  bass: 'R - - - - - - - - - - - - - - -',
  bassOctave: 1,
  drums: { kick: 'x..x............', snare: '................', hat: '................' },
};
const songs: [string, string, ChipSong][] = [
  ['A · Music box', 'A slow C minor lullaby, high and thin, over one held low note. Sweet on top and wrong underneath.', musicBox],
  ['B · The Threshold', "The roguelike's old Titan theme, already in the game and unused. Slow C minor, one kick a bar.", chipSongs.theThreshold],
  ['C · Heartbeat', 'Almost no tune: a low line in D minor and a heartbeat kick. Dread more than melody.', heartbeat],
];
let playing: { player: ChipPlayer; btn: HTMLButtonElement } | null = null;
const musicRow = $('music');
for (const [t, d, song] of songs) {
  const o = h('div', {}, 'opt', musicRow);
  h('b', {}, '', o).textContent = t;
  h('p', {}, '', o).textContent = d;
  const btn = h('button', {}, '', o) as HTMLButtonElement;
  btn.textContent = '▶ Play';
  btn.onclick = () => {
    unlockAudio();
    const was = playing?.btn;
    if (playing) { playing.player.stop(0.6); playing.btn.textContent = '▶ Play'; playing.btn.classList.remove('on'); playing = null; }
    if (was === btn) return;
    const bus = getMusicBus();
    if (!bus) return;
    playing = { player: startSong(bus.context, bus.bus, song, song.fadeIn ?? 2), btn };
    btn.textContent = '■ Stop';
    btn.classList.add('on');
  };
}

// 3 · Silhouettes, as stills from the cutscene.
const silRow = $('sil');
const sils: [string, string, (s: HTMLElement) => void][] = [
  ['A · At the end of the aisle', 'The first shot. As the camera pushes down the aisle, he is standing behind his desk against the lamp. Cut, and his Hand is at the shelf.', (s) => {
    const cam = h('div', { position: 'absolute', inset: '0', transformOrigin: '141px 405px', transform: 'scale(1.6)' }, '', s);
    im(libraryArt, 'paint', {}, cam);
    im(silA, 'sil', { left: '125px', top: '336px', width: '32px', height: '64px', filter: 'brightness(0) drop-shadow(0 0 2px #ffd27a)' }, cam);
    im(libraryArt, 'paint', { clipPath: 'inset(395px 0 0 0)' }, cam);
  }],
  ['B · Watching the flood', 'The last shot. The ink rises up the aisle, and he stands at the end of it, tall against the lamp, until it goes white.', (s) => {
    im(libraryArt, 'paint', {}, s);
    im(silB, 'sil', { left: '103px', top: '262px', width: '80px', height: '160px', filter: 'brightness(0) drop-shadow(0 0 3px #ffd27a)' }, s);
    h('div', { position: 'absolute', left: '0', right: '0', bottom: '0', height: '104px', background: 'linear-gradient(#4b2f86 0 3px, #1b1430 3px)' }, '', s);
    for (let i = 0; i < 14; i++) h('div', { position: 'absolute', width: '6px', height: '9px', left: `${10 + ((i * 47) % 270)}px`, top: `${370 + ((i * 29) % 30)}px`, background: '#f6d77e', opacity: '.85' }, '', s);
  }],
  ['C · His shadow on the page', 'While he writes, the candle throws his shadow across the open book: head, collar and shoulders over the words. No figure, just the shape.', (s) => {
    const cam = h('div', { position: 'absolute', inset: '0', transformOrigin: '0 0', transform: 'translate(4px,-186px) scale(1.7)' }, '', s);
    im(deskBookArt, 'paint', {}, cam);
    im(silA, 'sil', { left: '70px', top: '140px', width: '128px', height: '256px', filter: 'brightness(0)', opacity: '.5', maskImage: 'linear-gradient(#000 30%, transparent 55%)' }, cam);
    im(writingHandArt, '', { left: '150px', top: '230px', width: '64px', transform: 'translate(-2%,-97%)' }, cam);
  }],
];
for (const [t, d, run] of sils) run(card(silRow, t, d).stage);

// 4 · Icons.
const iconRow = $('icons');
const home = $('home');
const star = (e: HTMLElement, x: string, y: string, w: string) => h('div', { position: 'absolute', left: x, top: y, width: w, height: w, background: '#ffd27a', transform: 'rotate(45deg)' }, '', e);
const icons: [string, string, (e: HTMLElement) => void][] = [
  ['A · Sky (as before)', 'The storybook sky and a strip of grass.', (e) => {
    e.style.background = 'linear-gradient(#8fd8f2, #d9f2c9 70%, #8fcf6a 70%)';
    im(quillArt, 'sil', { position: 'absolute', left: '8%', top: '6%', width: '84%', height: '84%', filter: 'drop-shadow(0 3px 0 #2b2340)' }, e);
  }],
  ['B · Plum, a gold ring', "The opening's plum book behind him, with a gold ring like the cover's border.", (e) => {
    e.style.background = 'radial-gradient(#7a3a76, #4a1f48 75%)';
    e.style.boxShadow = 'inset 0 0 0 7px #c99a3c';
    star(e, '14%', '16%', '5%'); star(e, '80%', '22%', '4%'); star(e, '76%', '72%', '3%');
    im(quillArt, 'sil', { position: 'absolute', left: '8%', top: '6%', width: '84%', height: '84%', filter: 'drop-shadow(0 3px 0 #2b2340)' }, e);
  }],
  ['C · Sunset', 'Warm gold into rose, the colour of the camp at the end of a chapter.', (e) => {
    e.style.background = 'linear-gradient(160deg, #ffd27a, #f59a6b 55%, #c4577a)';
    im(quillArt, 'sil', { position: 'absolute', left: '8%', top: '6%', width: '84%', height: '84%', filter: 'drop-shadow(0 3px 0 #2b2340)' }, e);
  }],
  ['D · A page', 'Cream paper with a blot of ink behind him: he stepped out of the book.', (e) => {
    e.style.background = '#f6ecd3';
    h('div', { position: 'absolute', left: '16%', top: '20%', width: '68%', height: '62%', background: '#2c1f4f', borderRadius: '46% 54% 42% 58% / 52% 40% 60% 48%' }, '', e);
    im(quillArt, 'sil', { position: 'absolute', left: '8%', top: '6%', width: '84%', height: '84%', filter: 'drop-shadow(0 3px 0 #f6ecd3)' }, e);
  }],
];
for (const [t, d, draw] of icons) {
  const o = h('div', { width: '200px' }, 'opt', iconRow);
  draw(h('div', {}, 'icon', o));
  h('b', {}, '', o).textContent = t;
  h('p', {}, '', o).textContent = d;
  const slot = h('div', {}, '', home);
  draw(h('div', {}, 'icon', slot));
  h('span', {}, '', slot).textContent = 'Twofold Heroes';
}
