// Dev-only: open /art/concepts/feel/ on the vite dev server. The game's own synth plays every sound.
import { playSpec, setMasterVolume, setSfxVolume, unlockAudio, type SoundSpec } from '../../../src/audio/synth';
import { sounds } from '../../../src/audio/sounds';
import coinsIcon from '../../campaign/icons/coins.png';
import bookmarkIcon from '../../campaign/icons/bookmark.png';
import fireIcon from '../../campaign/icons/essence/Fire.png';
import natureIcon from '../../campaign/icons/essence/Nature.png';

let unlocked = false;
window.addEventListener('pointerdown', () => {
  unlockAudio();
  if (!unlocked) {
    setMasterVolume(1);
    setSfxVolume(0.8);
    unlocked = true;
  }
}, { capture: true });

// ---------- new sounds ----------
const SFX: Record<string, SoundSpec> = {
  plink: { gain: 0.42, jitter: 0.02, voices: [
    { wave: 'sine', freq: 700, freqEnd: 1500, gain: 0.5, attack: 0.002, decay: 0.07 },
    { wave: 'triangle', freq: 1760, gain: 0.16, attack: 0.002, decay: 0.08, delay: 0.025 },
  ] },
  squish: { gain: 0.55, jitter: 0.04, voices: [
    { wave: 'sine', freq: 240, freqEnd: 85, gain: 0.7, attack: 0.003, decay: 0.15 },
    { wave: 'noise', gain: 0.18, attack: 0.001, decay: 0.05, filter: { type: 'lowpass', freq: 1100 } },
    { wave: 'triangle', freq: 1046, freqEnd: 1320, gain: 0.12, attack: 0.002, decay: 0.08, delay: 0.04 },
  ] },
  slam: { gain: 0.6, jitter: 0.01, voices: [
    { wave: 'sine', freq: 180, freqEnd: 55, gain: 0.8, attack: 0.002, decay: 0.28 },
    { wave: 'noise', gain: 0.3, attack: 0.001, decay: 0.12, filter: { type: 'lowpass', freq: 1600, freqEnd: 300 } },
    { wave: 'triangle', freq: 784, gain: 0.2, attack: 0.002, decay: 0.3, delay: 0.05 },
    { wave: 'triangle', freq: 1175, gain: 0.16, attack: 0.002, decay: 0.3, delay: 0.09 },
  ] },
  tick: { gain: 0.3, jitter: 0.03, voices: [{ wave: 'triangle', freq: 2400, gain: 0.4, attack: 0.001, decay: 0.035 }] },
  whoosh: { gain: 0.3, jitter: 0.05, voices: [{ wave: 'noise', gain: 0.35, attack: 0.04, decay: 0.2, filter: { type: 'bandpass', freq: 500, freqEnd: 2600, q: 1.4 } }] },
  press: { gain: 0.5, jitter: 0.03, voices: [
    { wave: 'triangle', freq: 330, freqEnd: 240, gain: 0.5, attack: 0.002, decay: 0.08, filter: { type: 'lowpass', freq: 1800 } },
    { wave: 'noise', gain: 0.08, attack: 0.001, decay: 0.02, filter: { type: 'lowpass', freq: 2500 } },
  ] },
  release: { gain: 0.3, jitter: 0.03, voices: [{ wave: 'sine', freq: 480, freqEnd: 760, gain: 0.4, attack: 0.002, decay: 0.06 }] },
  denied: { gain: 0.35, voices: [
    { wave: 'square', freq: 150, gain: 0.25, attack: 0.002, decay: 0.09, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'square', freq: 140, gain: 0.25, attack: 0.002, decay: 0.09, delay: 0.1, filter: { type: 'lowpass', freq: 900 } },
  ] },
};
const sfx = (id: string, pitch = 1, delay = 0) => playSpec(SFX[id] ?? (sounds as Record<string, SoundSpec>)[id], { pitch, delay });

// ---------- helpers ----------
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const anim = (el: Element, frames: Keyframe[], ms: number, easing = 'ease-out') => el.animate(frames, { duration: ms, easing, fill: 'forwards' }).finished;
const center = (el: Element, root: Element) => {
  const a = el.getBoundingClientRect(), b = root.getBoundingClientRect();
  return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
};
const squashPunch = (el: Element, k = 1) => anim(el, [
  { scale: '1 1' }, { scale: `${1 + 0.32 * k} ${1 - 0.18 * k}`, offset: 0.25 }, { scale: `${1 - 0.1 * k} ${1 + 0.12 * k}`, offset: 0.55 }, { scale: '1.03 0.98', offset: 0.8 }, { scale: '1 1' },
], 320);

function burst(root: HTMLElement, x: number, y: number, color: string, n = 9) {
  const b = h(`<span class="burst" style="left:${x}px;top:${y}px;--c:${color}"></span>`);
  root.appendChild(b);
  for (let i = 0; i < n; i++) {
    const dot = document.createElement('i');
    b.appendChild(dot);
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.5, d = 26 + Math.random() * 22, s = 0.6 + Math.random() * 0.7;
    anim(dot, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(${s})`, opacity: 1, offset: 0.6 }, { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d * 1.15 + 10}px) scale(0)`, opacity: 0 }], 520, 'cubic-bezier(.2,.8,.3,1)');
  }
  setTimeout(() => b.remove(), 600);
}

/** A sprite flung out a little, then pulled home along a curve; resolves on arrival. */
async function fly(root: HTMLElement, src: string, from: { x: number; y: number }, to: { x: number; y: number }, spread = 34, ms = 520) {
  const img = h(`<img class="flyer" src="${src}" alt="">`) as HTMLImageElement;
  root.appendChild(img);
  const a = Math.random() * Math.PI * 2;
  const p0 = { x: from.x + Math.cos(a) * spread * (0.5 + Math.random() * 0.5), y: from.y + Math.sin(a) * spread * (0.5 + Math.random() * 0.5) };
  const ctrl = { x: p0.x + (to.x - p0.x) * 0.15 + (Math.random() - 0.5) * 80, y: Math.min(p0.y, to.y) - 30 - Math.random() * 40 };
  const frames: Keyframe[] = [{ transform: `translate(${from.x}px,${from.y}px) scale(.4)`, offset: 0 }, { transform: `translate(${p0.x}px,${p0.y}px) scale(1.25)`, offset: 0.22, easing: 'ease-in' }];
  for (let i = 1; i <= 10; i++) {
    const t = i / 10, u = 1 - t;
    const x = u * u * p0.x + 2 * u * t * ctrl.x + t * t * to.x, y = u * u * p0.y + 2 * u * t * ctrl.y + t * t * to.y;
    frames.push({ transform: `translate(${x}px,${y}px) scale(${1.25 - 0.55 * t})`, offset: 0.22 + 0.78 * t });
  }
  await img.animate(frames, { duration: ms, easing: 'linear', fill: 'forwards' }).finished;
  img.remove();
}

async function rollNumber(el: HTMLElement, from: number, to: number, ms: number, onTick?: (i: number) => void) {
  const steps = Math.min(Math.abs(to - from), 10) || 1;
  for (let i = 1; i <= steps; i++) {
    await wait(ms / steps);
    el.textContent = String(Math.round(from + ((to - from) * i) / steps));
    onTick?.(i);
  }
}

// ---------- the haul ----------
interface Loot { key: string; icon: string; n: number; label: string; color: string; start: number }
const LOOT: Loot[] = [
  { key: 'coins', icon: coinsIcon, n: 34, label: 'Coins', color: '#f5b93a', start: 120 },
  { key: 'fire', icon: fireIcon, n: 12, label: 'Fire', color: '#ff6a3d', start: 40 },
  { key: 'nature', icon: natureIcon, n: 7, label: 'Nature', color: '#5cc46a', start: 15 },
  { key: 'bookmark', icon: bookmarkIcon, n: 1, label: 'Bookmark', color: '#d9534f', start: 2 },
];

type Variant = 'now' | 'squish' | 'fly';

function haulPhone(variant: Variant) {
  const phone = h(`<div class="phone"></div>`);
  const hud = h(`<div class="hud">${LOOT.map((l) => `<span class="pill" data-k="${l.key}"><img src="${l.icon}" alt=""><b>${l.start}</b></span>`).join('')}</div>`);
  const title = h(`<div class="title">Victory!</div>`);
  const grid = h(`<div class="loot">${LOOT.map((l) => `<div class="card" data-k="${l.key}" style="--c:${l.color}"><span class="shine"></span><img src="${l.icon}" alt=""><b>+${l.n}</b><small>${l.label}</small></div>`).join('')}</div>`);
  const cta = h(`<div class="cta">Back to camp</div>`);
  phone.append(hud, title, grid, cta);
  const pill = (k: string) => hud.querySelector<HTMLElement>(`[data-k="${k}"]`)!;
  const card = (k: string) => grid.querySelector<HTMLElement>(`[data-k="${k}"]`)!;

  let running = 0;
  const reset = () => {
    running++;
    phone.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    phone.querySelectorAll('.flyer,.burst').forEach((e) => e.remove());
    LOOT.forEach((l) => { pill(l.key).querySelector('b')!.textContent = String(l.start); card(l.key).querySelector('b')!.textContent = `+${l.n}`; card(l.key).style.filter = ''; });
    return running;
  };

  const play = async () => {
    const run = reset();
    const live = () => run === running;
    sfx('victory');
    if (variant === 'now') {
      anim(title, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)' }], 260);
      await wait(520);
      for (const [i, l] of LOOT.entries()) {
        if (!live()) return;
        anim(card(l.key), [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], 220);
        if (l.key === 'coins') rollNumber(card(l.key).querySelector('b')!, 0, l.n, 600, (k) => sfx('gold.coin', 1 + k * 0.07)).then(() => (card('coins').querySelector('b')!.textContent = `+${l.n}`));
        else sfx('loot.twinkle', 1 + i * 0.12);
        await wait(190);
      }
      await wait(700);
      if (!live()) return;
      LOOT.forEach((l) => (pill(l.key).querySelector('b')!.textContent = String(l.start + l.n)));
      anim(cta, [{ opacity: 0 }, { opacity: 1 }], 200);
      return;
    }

    // Squish and Fly share the entrance.
    sfx('slam', 1, 0.08);
    anim(title, [
      { opacity: 0, transform: 'scale(2.6) rotate(-6deg)' }, { opacity: 1, transform: 'scale(.86) rotate(2deg)', offset: 0.45 }, { transform: 'scale(1.1) rotate(-1deg)', offset: 0.7 }, { opacity: 1, transform: 'scale(1) rotate(0)' },
    ], 460, 'cubic-bezier(.2,.7,.3,1)');
    await wait(480);
    for (const [i, l] of LOOT.entries()) {
      if (!live()) return;
      const c = card(l.key);
      anim(c, [
        { opacity: 0, transform: 'translateY(-70px) scale(.8, 1.25)' },
        { opacity: 1, transform: 'translateY(0) scale(1.28, .7)', offset: 0.45, easing: 'ease-out' },
        { transform: 'translateY(-6px) scale(.92, 1.1)', offset: 0.7 },
        { opacity: 1, transform: 'translateY(0) scale(1, 1)' },
      ], 420, 'cubic-bezier(.5,0,.75,0)');
      setTimeout(() => {
        if (!live()) return;
        sfx('squish', 1 + i * 0.1);
        const p = center(c, phone);
        burst(phone, p.x, p.y + 20, l.color);
        c.classList.remove('shining'); void c.offsetWidth; c.classList.add('shining');
        const b = c.querySelector<HTMLElement>('b')!;
        rollNumber(b, 0, l.n, 380, (k) => sfx('tick', 1 + k * 0.08 + i * 0.1)).then(() => { b.textContent = `+${l.n}`; squashPunch(b, 1.2); });
      }, 190);
      await wait(260);
    }
    await wait(650);
    if (!live()) return;

    if (variant === 'squish') {
      LOOT.forEach((l, i) => setTimeout(() => { if (!live()) return; pill(l.key).querySelector('b')!.textContent = String(l.start + l.n); squashPunch(pill(l.key)); sfx('tick', 1.4 + i * 0.1); }, i * 70));
    } else {
      for (const l of LOOT) {
        if (!live()) return;
        const c = card(l.key), pl = pill(l.key), b = c.querySelector('b')!, pb = pl.querySelector('b')!;
        const flyers = Math.min(l.n, 8);
        const share = (k: number) => Math.round((l.n * k) / flyers);
        sfx('whoosh');
        const from = center(c, phone), to = center(pl.querySelector('img')!, phone);
        const arrivals: Promise<void>[] = [];
        for (let k = 1; k <= flyers; k++) {
          arrivals.push(wait((k - 1) * 55).then(() => {
            if (!live()) return;
            b.textContent = `+${l.n - share(k)}`;
            return fly(phone, l.icon, from, to).then(() => {
              if (!live()) return;
              pb.textContent = String(l.start + share(k));
              sfx('plink', 1 + k * 0.06);
              squashPunch(pl, 0.7);
            });
          }));
        }
        await wait(140);
        await Promise.all(arrivals.slice(0, 2));
        c.style.filter = 'saturate(.35) opacity(.7)';
      }
      await wait(500);
    }
    if (!live()) return;
    await anim(cta, [{ opacity: 0, transform: 'translateY(30px) scale(.8)' }, { opacity: 1, transform: 'translateY(-4px) scale(1.06)', offset: 0.6 }, { opacity: 1, transform: 'translateY(0) scale(1)' }], 320);
    sfx('release', 1.2);
  };
  return { phone, play };
}

const HAUL: [Variant, string, string][] = [
  ['now', 'A · Now', 'Roughly today: cards pop in with a twinkle, the coins roll, and the camp counters just change.'],
  ['squish', 'B · Squish', 'The title slams down. Each card drops and squashes on landing with a thud, sprays confetti, a shine sweeps across it and its count ticks up. The counters bump.'],
  ['fly', 'C · Fly home', 'B, then each pile empties: crystals and coins burst off the card and arc up into their counter, and every one plinks a step higher as it lands (Clash Royale\'s chest-to-wallet).'],
];
const haulRow = document.getElementById('haul')!;
for (const [v, name, blurb] of HAUL) {
  const { phone, play } = haulPhone(v);
  const opt = h(`<div class="opt"><h3>${name}</h3><p>${blurb}</p></div>`);
  const btn = h(`<button class="play">▶ Play</button>`);
  btn.addEventListener('click', play);
  opt.append(phone, btn);
  haulRow.appendChild(opt);
}

// ---------- pouring ----------
const STATS = [
  { key: 'HP', color: '#3ec46d', base: 180, step: 15, max: 300 },
  { key: 'ATK', color: '#e2483c', base: 62, step: 5, max: 140 },
  { key: 'DEF', color: '#8a97a8', base: 48, step: 5, max: 140 },
  { key: 'SPD', color: '#f0b030', base: 55, step: 5, max: 140 },
];
const COST = 2;

function pourPhone(squishy: boolean) {
  const phone = h(`<div class="phone short ${squishy ? 'squishy' : 'now'}"></div>`);
  const hud = h(`<div class="hud"><span class="pill"><img src="${fireIcon}" alt=""><b>40</b></span></div>`);
  const list = h(`<div class="pour"></div>`);
  phone.append(hud, list);
  const pill = hud.querySelector<HTMLElement>('.pill')!, held = pill.querySelector('b')!;
  let essence = 40;
  const reset = h(`<button class="play">↺ Refill</button>`);

  const rows = STATS.map((s) => {
    const row = h(`<div class="prow" style="--c:${s.color}"><span>${s.key}</span><span class="bar"><span class="fill"></span><span class="cap"></span></span><span class="val">${s.base}</span><button class="pbtn"><img src="${fireIcon}" alt="">${COST}</button></div>`);
    list.appendChild(row);
    const st = { value: s.base };
    const fill = row.querySelector<HTMLElement>('.fill')!, cap = row.querySelector<HTMLElement>('.cap')!, val = row.querySelector<HTMLElement>('.val')!, btn = row.querySelector<HTMLElement>('.pbtn')!;
    const draw = () => { const w = (st.value / s.max) * 100; fill.style.width = `${w}%`; cap.style.left = `${w}%`; val.textContent = String(st.value); };
    draw();

    let timer = 0, streak = 0;
    const stop = () => {
      if (timer) clearTimeout(timer);
      timer = 0;
      if (squishy && btn.classList.contains('down')) {
        btn.classList.remove('down');
        anim(btn, [{ transform: 'scale(1.1, .86)' }, { transform: 'scale(.94, 1.08)', offset: 0.4 }, { transform: 'scale(1.03, .98)', offset: 0.7 }, { transform: 'scale(1)' }], 300);
        sfx('release', 1 + Math.min(streak, 10) * 0.03);
      }
      streak = 0;
    };
    const once = (): boolean => {
      if (essence < COST || st.value + s.step > s.max) {
        if (squishy) { anim(btn, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], 260); sfx('denied'); }
        else sfx('ui.denied');
        return false;
      }
      essence -= COST;
      held.textContent = String(essence);
      const pitch = 1 + Math.min(streak, 16) * 0.055;
      streak++;
      if (!squishy) {
        st.value += s.step;
        draw();
        sfx('loot.twinkle', pitch);
        return true;
      }
      squashPunch(pill, 0.5);
      const from = center(btn.querySelector('img')!, phone), to = center(cap, phone);
      const k = streak;
      fly(phone, fireIcon, from, { x: to.x - 4, y: to.y }, 6, 230).then(() => {
        st.value += s.step;
        draw();
        sfx('plink', pitch);
        anim(cap, [{ opacity: 1, transform: 'scaleY(1.8)' }, { opacity: 0, transform: 'scaleY(1)' }], 260);
        anim(row.querySelector('.bar')!, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.03,1.35)', offset: 0.3 }, { transform: 'scale(.99,.9)', offset: 0.6 }, { transform: 'scale(1,1)' }], 260);
        anim(val, [{ transform: 'scale(1)', color: '#233041' }, { transform: 'scale(1.45)', color: s.color, offset: 0.3 }, { transform: 'scale(1)', color: '#233041' }], 300);
        const f = h(`<span class="floater" style="--c:${s.color};left:${to.x + 6}px;top:${to.y - 10}px">+${s.step}</span>`);
        phone.appendChild(f);
        anim(f, [{ transform: 'translateY(0) scale(.6)', opacity: 1 }, { transform: 'translateY(-14px) scale(1.15)', opacity: 1, offset: 0.35 }, { transform: 'translateY(-30px) scale(1)', opacity: 0 }], 650).then(() => f.remove());
        if (k % 5 === 0) { burst(phone, to.x, to.y, s.color, 7); sfx('tick', 1.6); }
      });
      return true;
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stop();
      if (squishy) {
        btn.classList.add('down');
        anim(btn, [{ transform: 'scale(1)' }, { transform: 'scale(1.1, .86)' }], 70);
        sfx('press');
      }
      if (!once()) return;
      let gap = 420;
      const again = () => { timer = window.setTimeout(() => { if (!once()) return; gap = Math.max(110, gap * 0.75); again(); }, gap); };
      again();
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    return { st, draw, base: s.base };
  });
  reset.addEventListener('click', () => { essence = 40; held.textContent = '40'; rows.forEach((r) => { r.st.value = r.base; r.draw(); }); });
  return { phone, reset };
}

const pourRow = document.getElementById('pour')!;
for (const [squishy, name, blurb] of [
  [false, 'A · Now', 'Roughly today: the bar steps and a twinkle climbs in pitch while you hold.'],
  [true, 'B · Squishy', 'The button squashes as you press and springs back on release. A crystal hops from the button into the bar, the bar wobbles, the number punches in the stat colour, "+5" floats off, and every fifth pour sparkles.'],
] as const) {
  const { phone, reset } = pourPhone(squishy);
  const opt = h(`<div class="opt"><h3>${name}</h3><p>${blurb}</p></div>`);
  opt.append(phone, reset);
  pourRow.appendChild(opt);
}

// ---------- buttons ----------
function buttonPhone(springy: boolean) {
  const phone = h(`<div class="phone short ${springy ? 'springy' : 'flat'}"><div class="btns"><button class="b go">Venture</button><button class="b alt">Party</button><button class="b warm">Hire</button></div></div>`);
  phone.querySelectorAll<HTMLElement>('.b').forEach((b) => {
    b.addEventListener('pointerdown', () => {
      if (!springy) return sfx('ui.tap');
      b.classList.add('down');
      anim(b, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(4px) scale(.96, .93)' }], 70);
      sfx('press', 1.15);
    });
    const up = () => {
      if (!springy || !b.classList.contains('down')) return;
      b.classList.remove('down');
      anim(b, [{ transform: 'translateY(4px) scale(.96,.93)' }, { transform: 'translateY(-3px) scale(1.05,1.04)', offset: 0.45 }, { transform: 'translateY(1px) scale(.99,1)', offset: 0.75 }, { transform: 'translateY(0) scale(1)' }], 320);
      sfx('ui.confirm');
    };
    ['pointerup', 'pointerleave'].forEach((ev) => b.addEventListener(ev, up));
  });
  return phone;
}
const btnRow = document.getElementById('buttons')!;
for (const [springy, name, blurb] of [
  [false, 'A · Flat', 'Roughly today: a wood-block tap on press and a slight darken.'],
  [true, 'B · Springy', 'A thick lip the face sinks into on press, a soft boop, and a bounce on release. The forward button breathes and a shine passes over it now and then.'],
] as const) {
  const opt = h(`<div class="opt"><h3>${name}</h3><p>${blurb}</p></div>`);
  opt.append(buttonPhone(springy));
  btnRow.appendChild(opt);
}

document.getElementById('note')!.textContent =
  'These are parts, not packages: pick any mix (the slam title, the drop-and-squash, the count roll, the fly-home, the squishy pour, the lipped buttons, the breathing CTA, the shine). Whatever you pick becomes a small shared kit (a squash-punch, a fly-to-counter, a burst, a handful of new sounds) that every reward screen and button in the game would use.';
