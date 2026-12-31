// Dev-only driver for audition.html (`npm run dev`, open /audition.html). Has its own HTML
// entry, so the app build never pulls it in.

import { sounds, type SfxId } from './sounds';
import { initSfx, playSfx, setMuted, setSfxLevel, getAudioPrefs } from './sfx';
import { renderSpec } from './synth';
import { damageVoicing } from './beatSfx';

initSfx();

const UI_IDS: SfxId[] = [
  'ui.tap',
  'ui.tab',
  'ui.pick',
  'ui.trade',
  'ui.confirm',
  'ui.commit',
  'ui.launch',
  'ui.key',
  'ui.back',
  'ui.select',
  'ui.move',
  'ui.target',
  'ui.denied',
  'ui.page',
  'victory',
  'defeat',
  'levelUp',
  'pact.bind',
  'equip',
  'contract.sign',
  'quill.scratch',
  'wax.stamp',
  'evolve.charge',
  'evolve.fanfare',
  'shrine',
  'blessing',
  'class.learn',
  'seal.strike',
  'seal.shatter',
  'titan.stir',
  'titan.gaze',
  'map.path',
  'map.select',
  'map.boon',
  'map.threat',
  'star.rise',
  'star.fall',
  'star.land',
  'star.tick',
  'star.lock',
  'star.charge',
  'star.reveal',
];

const NOTES: Partial<Record<SfxId, string>> = {
  'ui.tap': 'default for every tappable control — a small wood block',
  'ui.tab': 'a tab switched — a page turned',
  'ui.pick': 'a card chosen: a hero, a Banner, a drop — a wooden tile set down',
  'ui.trade': 'something changing hands — two coins plinked, then the box',
  'ui.confirm': 'commit — lock in, claim — a block and two bars up a fourth',
  'ui.commit': 'the big one — draft sealed, class taken, evolution chosen',
  'ui.launch': 'Start a Run — the biggest sound in the UI table',
  'ui.key': 'the camp’s Play key going down, ahead of ui.launch on the way up',
  levelUp: 'a hero gains a level',
  'pact.bind': 'a hero bound in the draft',
  equip: 'gear going onto a hero',
  'contract.sign': 'a Recruit Contract signed',
  'quill.scratch': 'a name signed across a Recruit Contract',
  'wax.stamp': 'the wax seal pressed onto the contract',
  'evolve.charge': 'an Evolution charging through its morph',
  'evolve.fanfare': 'the new form revealed',
  shrine: 'arriving at a blessing shrine — re-pitched per shrine',
  blessing: 'a shrine grant landing on a hero',
  'class.learn': 'a Class conferred on a hero',
  'seal.strike': 'a warden struck off the Pact Seal',
  'seal.shatter': 'the fifth socket — the seal itself giving way',
  'star.rise': 'a spent star lifting into the Observatory — re-pitched per star',
  'star.fall': 'the Starfall — a star leaving the sky',
  'star.land': 'the star landing, a hero standing up out of it',
  'star.tick': 'the summoning wheel passing a sigil — re-pitched as it slows',
  'star.lock': 'the wheel stopping on the hero’s type',
  'star.charge': 'the answering star swelling before it falls',
  'star.reveal': 'the hero coloured in — the Starfall fanfare',
  'titan.stir': 'the cold open at the top of a run, under the black',
  'titan.gaze': 'the eyes reaching open',
  'map.path': 'the route drawing forward out of the node just finished',
  'map.select': 'setting off down one of them',
  'map.boon': 'a path reaching a reward — a landmark is this at 0.75 pitch',
  'map.threat': 'a path reaching monsters — a Guardian is this at 0.66 pitch',
  'ui.back': 'close, cancel, exit — felt and low wood, nothing rings',
  'ui.select': 'highlight without committing',
  'ui.move': 'a move taken off the combat grid',
  'ui.target': 'a target locked in combat',
  'ui.denied': 'unaffordable move, unreachable node',
  'ui.page': 'screen transition',
  cast: 'the "X uses Y" beat — the wind-up; the element lands under the hit',
  'cast.Fire': 'a fwoomp, a roar behind it, wood cracking',
  'cast.Water': 'a splash and two bubbles',
  'cast.Nature': 'leaves rustling, two soft bars lifting',
  'cast.Light': 'a quick xylophone run up',
  'cast.Shadow': 'a hush and a slide whistle sinking',
  'cast.Arcane': 'a boing, then sparkling bars',
  'cast.Spirit': 'soft fifths, nothing struck',
  'cast.Steel': 'a swipe and a clean shing',
  'cast.Basic': 'a cartoon thwack',
  'wind.Fire': 'the element drawn in, under the declaration',
  'tick.Burn': 'the round’s end: the fire catching again',
  'tick.Poison': 'the round’s end: thick bubbles and a wet burst',
  'tick.Bleed': 'the round’s end: two cuts and drops falling',
  'tick.Renew': 'the round’s end: a soft roll up over leaves',
  douse: 'a Rest putting a Burn out',
  'cast.Ink': 'a low marimba bar — the one cast allowed to outlast its beat',
  'hit.physical': 'Attack vs Defense',
  'hit.magical': 'Intelligence vs Wisdom',
  'hit.crit': 'layered on top of the base hit',
  'hit.quake': 'under a blow that shakes the arena',
  heal: 'Healed beat',
  buff: 'StatChanged, positive',
  debuff: 'StatChanged, negative',
  status: 'a condition with no sound of its own landing',
  detonate: 'A Rune going off',
  faint: 'knockout',
  mana: 'mana regen, Rest',
  switchIn: 'a hero arriving',
  field: 'a Field Effect taking the battlefield',
  'battle.join': 'the beat a fight opens on',
};

// Peak-per-column waveform on a SQRT amplitude scale: linear buries the decay tail under
// one pixel, and the tail is what decides whether a sound feels big or cheap.
function drawWave(canvas: HTMLCanvasElement, samples: Float32Array): void {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.max(1, Math.floor(w * dpr));
  canvas.height = Math.max(1, Math.floor(h * dpr));
  const g = canvas.getContext('2d');
  if (!g) return;
  g.scale(dpr, dpr);

  g.strokeStyle = '#2a303c';
  g.beginPath();
  g.moveTo(0, h / 2);
  g.lineTo(w, h / 2);
  g.stroke();

  // Trim trailing silence.
  let end = samples.length - 1;
  while (end > 0 && Math.abs(samples[end]) < 0.0008) end--;
  const used = Math.max(1, end + 1);

  const step = used / w;
  let peak = 0;
  g.fillStyle = '#ffb454';
  for (let x = 0; x < w; x++) {
    let hi = 0;
    const from = Math.floor(x * step);
    const to = Math.min(used, Math.floor((x + 1) * step));
    for (let i = from; i < to; i++) {
      const v = Math.abs(samples[i]);
      if (v > hi) hi = v;
    }
    if (hi > peak) peak = hi;
    const barH = Math.max(1, Math.sqrt(hi) * (h - 4));
    g.fillRect(x, (h - barH) / 2, 1, barH);
  }

  // Clipping flag.
  if (peak >= 0.999) {
    g.fillStyle = '#ff6b6b';
    g.fillRect(0, 0, w, 2);
  }
}

function card(id: SfxId): HTMLElement {
  const el = document.createElement('button');
  el.className = 'card';
  el.type = 'button';

  const name = document.createElement('span');
  name.className = 'id';
  name.textContent = id;

  const canvas = document.createElement('canvas');

  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.textContent = NOTES[id] ?? '';

  el.append(name, canvas, meta);
  el.addEventListener('click', () => playSfx(id));

  void renderSpec(sounds[id], 2).then((samples) => {
    if (!samples) return;
    // Peak beside the note: UI presses sit around 0.10-0.17, impacts 0.36-0.42, nothing at 1.0.
    let peak = 0;
    for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i]) > peak) peak = Math.abs(samples[i]);
    meta.textContent = `${NOTES[id] ?? ''} · peak ${peak.toFixed(2)}`;
    // Redraw on resize: the grid's column width shifts as later cards land.
    const draw = () => drawWave(canvas, samples);
    requestAnimationFrame(draw);
    new ResizeObserver(draw).observe(canvas);
  });

  return el;
}

const uiGrid = document.getElementById('grid-ui')!;
const combatGrid = document.getElementById('grid-combat')!;
for (const id of Object.keys(sounds) as SfxId[]) {
  (UI_IDS.includes(id) ? uiGrid : combatGrid).append(card(id));
}

// Context demos, voiced through the same damage curve a real fight uses.
interface Demo {
  label: string;
  run: () => void;
}

const demos: Demo[] = [
  { label: 'chip hit (8)', run: () => playSfx('hit.physical', damageVoicing(8, 1)) },
  { label: 'solid hit (40)', run: () => playSfx('hit.physical', damageVoicing(40, 1)) },
  { label: 'heavy hit (110)', run: () => playSfx('hit.physical', damageVoicing(110, 1)) },
  { label: 'resisted (40 × 0.5)', run: () => playSfx('hit.physical', damageVoicing(40, 0.5)) },
  { label: 'super effective (40 × 2)', run: () => playSfx('hit.physical', damageVoicing(40, 2)) },
  {
    label: 'critical hit',
    run: () => {
      playSfx('hit.physical', damageVoicing(75, 1));
      playSfx('hit.crit');
    },
  },
  { label: 'magic hit (40)', run: () => playSfx('hit.magical', damageVoicing(40, 1)) },
  {
    label: 'exchange → KO',
    run: () => {
      playSfx('cast');
      window.setTimeout(() => playSfx('hit.physical', damageVoicing(60, 2)), 420);
      window.setTimeout(() => playSfx('faint'), 900);
    },
  },
];

const demoRow = document.getElementById('demos')!;
for (const demo of demos) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = demo.label;
  b.addEventListener('click', demo.run);
  demoRow.append(b);
}

const vol = document.getElementById('sfx-vol') as HTMLInputElement;
const mute = document.getElementById('mute') as HTMLInputElement;
const status = document.getElementById('status')!;

vol.value = String(getAudioPrefs().sfx);
mute.checked = getAudioPrefs().muted;
vol.addEventListener('input', () => setSfxLevel(Number(vol.value)));
mute.addEventListener('change', () => setMuted(mute.checked));

window.addEventListener(
  'pointerdown',
  () => {
    status.textContent = 'audio running';
  },
  { once: true }
);
