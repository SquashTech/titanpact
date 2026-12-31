// Declarative Web Audio voice renderer. Every sound is generated at runtime from a
// SoundSpec (sounds.ts) — no audio assets. Presentation-only: the engine never calls in.

import type { FilterSpec, NoiseWave, SoundSpec, VoiceSpec, Wave } from './soundSpec';

export type { FilterSpec, SoundSpec, VoiceSpec, Wave };

export interface PlayOptions {
  /** Multiplies every voice's frequency. */
  pitch?: number;
  /** Multiplies the sound's level. */
  gain?: number;
  /** Seconds to delay the whole sound. */
  delay?: number;
}

// Exponential ramps can't reach 0 and a linear tail to 0 clicks; decay to this, then stop.
const SILENCE = 0.0001;

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let musicGain: GainNode | null = null;
const noiseBuffers = new Map<NoiseWave, AudioBuffer>();

// Safety valve: a held auto-advance can queue beats faster than they decay.
let liveVoices = 0;
const MAX_LIVE_VOICES = 64;

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  // Older Safari/webview builds only expose the prefixed constructor.
  const Ctor: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  ctx = new Ctor();
  // iOS mutes Web Audio under the ringer switch unless the page declares itself media. Games are
  // media; a score that only plays with the switch flipped reads as broken, not as polite.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  masterGain = ctx.createGain();
  masterGain.connect(ctx.destination);

  // Separate sfx and music buses so the two faders are independent.
  sfxGain = ctx.createGain();
  sfxGain.connect(masterGain);
  musicGain = ctx.createGain();
  musicGain.connect(masterGain);

  return ctx;
}

/** Resumes the suspended context. Cheap and idempotent — call from any input handler. */
export function unlockAudio(): void {
  const c = ensureContext();
  // Not `=== 'suspended'`: iOS parks a backgrounded context in a non-standard 'interrupted'
  // state, and the resume it needs on return is the same one.
  if (c && c.state !== 'running') void c.resume().catch(() => {});
}

export function getMusicBus(): { context: AudioContext; bus: GainNode } | null {
  const c = ensureContext();
  if (!c || !musicGain) return null;
  return { context: c, bus: musicGain };
}

export function setMasterVolume(v: number): void {
  const c = ensureContext();
  if (c && masterGain) masterGain.gain.setValueAtTime(clamp01(v), c.currentTime);
}

export function setSfxVolume(v: number): void {
  const c = ensureContext();
  if (c && sfxGain) sfxGain.gain.setValueAtTime(clamp01(v), c.currentTime);
}

export function setMusicVolume(v: number): void {
  const c = ensureContext();
  if (c && musicGain) musicGain.gain.setValueAtTime(clamp01(v), c.currentTime);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Pops a second in `crackle`. */
const POPS = 34;

function fillNoise(buffer: AudioBuffer, wave: NoiseWave): AudioBuffer {
  const data = buffer.getChannelData(0);
  const white = () => Math.random() * 2 - 1;
  if (wave === 'noise') for (let i = 0; i < data.length; i++) data[i] = white();
  else if (wave === 'roar') {
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      low = (low + 0.02 * white()) / 1.02;
      data[i] = low * 3.5;
    }
  } else {
    for (let n = 0; n < (data.length / buffer.sampleRate) * POPS; n++) {
      const at = Math.floor(Math.random() * data.length);
      // Mostly ticks, now and then a knot going off.
      const size = Math.random() ** 3;
      const length = buffer.sampleRate * (0.0015 + size * 0.009);
      for (let i = 0; i < length * 4 && at + i < data.length; i++) data[at + i] += white() * (0.2 + size * 0.4) * Math.exp(-i / length);
    }
  }
  return buffer;
}

/** Two seconds of each noise, generated once and re-triggered as a looping source. */
function getNoiseBuffer(c: BaseAudioContext, wave: NoiseWave): AudioBuffer {
  let buffer = noiseBuffers.get(wave);
  if (!buffer) {
    buffer = fillNoise(c.createBuffer(1, Math.floor(c.sampleRate * 2), c.sampleRate), wave);
    noiseBuffers.set(wave, buffer);
  }
  return buffer;
}

type NoiseSource = (c: BaseAudioContext, wave: NoiseWave, t0: number, endAt: number) => AudioBufferSourceNode;

const liveNoise: NoiseSource = (c, wave, t0) => {
  const src = c.createBufferSource();
  src.buffer = getNoiseBuffer(c, wave);
  src.loop = true;
  // Random offset so impacts don't all start on the same samples (audible as a "tick").
  src.start(t0, Math.random() * 1.5);
  return src;
};

const offlineNoise: NoiseSource = (c, wave, t0, endAt) => {
  const frames = Math.max(1, Math.ceil(c.sampleRate * (endAt - t0 + 0.05)));
  const src = c.createBufferSource();
  src.buffer = fillNoise(c.createBuffer(1, frames, c.sampleRate), wave);
  src.start(t0);
  return src;
};

function scheduleVoiceOn(
  c: BaseAudioContext,
  destination: GainNode,
  voice: VoiceSpec,
  startAt: number,
  pitch: number,
  level: number,
  noise: NoiseSource
): { sources: AudioScheduledSourceNode[]; env: GainNode; tail: AudioNode } {
  const attack = Math.max(0.001, voice.attack);
  const hold = voice.hold ?? 0;
  const decay = Math.max(0.005, voice.decay);
  const t0 = startAt + (voice.delay ?? 0);
  const peakAt = t0 + attack;
  const decayFrom = peakAt + hold;
  const endAt = decayFrom + decay;

  const env = c.createGain();
  env.gain.setValueAtTime(SILENCE, t0);
  env.gain.linearRampToValueAtTime(Math.max(SILENCE, voice.gain * level), peakAt);
  if (hold > 0) env.gain.setValueAtTime(Math.max(SILENCE, voice.gain * level), decayFrom);
  env.gain.exponentialRampToValueAtTime(SILENCE, endAt);

  let tail: AudioNode = env;
  if (voice.filter) {
    const filter = c.createBiquadFilter();
    filter.type = voice.filter.type;
    filter.Q.value = voice.filter.q ?? 1;
    filter.frequency.setValueAtTime(Math.max(20, voice.filter.freq * pitch), t0);
    if (voice.filter.freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, voice.filter.freqEnd * pitch), endAt);
    }
    env.connect(filter);
    tail = filter;
  }
  tail.connect(destination);

  const sources: AudioScheduledSourceNode[] = [];

  if (voice.wave === 'noise' || voice.wave === 'roar' || voice.wave === 'crackle') {
    const src = noise(c, voice.wave, t0, endAt);
    src.connect(env);
    src.stop(endAt);
    sources.push(src);
  } else {
    const freq = Math.max(20, (voice.freq ?? 440) * pitch);
    const freqEnd = voice.freqEnd !== undefined ? Math.max(20, voice.freqEnd * pitch) : undefined;
    const detunes = voice.detune ? [-voice.detune / 2, voice.detune / 2] : [0];
    for (const cents of detunes) {
      const osc = c.createOscillator();
      osc.type = voice.wave;
      osc.detune.value = cents;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== undefined) {
        if (voice.sweep === 'lin') osc.frequency.linearRampToValueAtTime(freqEnd, endAt);
        else osc.frequency.exponentialRampToValueAtTime(freqEnd, endAt);
      }
      osc.connect(env);
      osc.start(t0);
      osc.stop(endAt);
      sources.push(osc);
    }
  }

  return { sources, env, tail };
}

function scheduleVoice(c: AudioContext, destination: GainNode, voice: VoiceSpec, startAt: number, pitch: number, level: number): void {
  const { sources, env, tail } = scheduleVoiceOn(c, destination, voice, startAt, pitch, level, liveNoise);
  liveVoices += sources.length;
  sources[sources.length - 1].onended = () => {
    liveVoices -= sources.length;
    env.disconnect();
    tail.disconnect();
  };
}

/** Renders one sound. False when audio is unavailable or the voice budget is spent. */
export function playSpec(spec: SoundSpec, opts: PlayOptions = {}): boolean {
  const c = ensureContext();
  if (!c || !sfxGain) return false;
  if (c.state === 'suspended') return false;
  if (liveVoices >= MAX_LIVE_VOICES) return false;

  const jitter = spec.jitter ?? 0;
  const pitch = (opts.pitch ?? 1) * (jitter ? 1 + (Math.random() * 2 - 1) * jitter : 1);
  const level = (opts.gain ?? 1) * (spec.gain ?? 1);
  const startAt = c.currentTime + (opts.delay ?? 0);

  for (const voice of spec.voices) scheduleVoice(c, sfxGain, voice, startAt, pitch, level);
  return true;
}

/** Offline-renders a sound to raw samples (un-jittered) for the audition page's waveform. */
export async function renderSpec(spec: SoundSpec, seconds = 1.5): Promise<Float32Array | null> {
  const Ctor: typeof OfflineAudioContext | undefined =
    window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!Ctor) return null;

  const sampleRate = 44100;
  const offline = new Ctor(1, Math.ceil(sampleRate * seconds), sampleRate);
  const bus = offline.createGain();
  bus.connect(offline.destination);
  const level = spec.gain ?? 1;
  for (const voice of spec.voices) scheduleVoiceOn(offline, bus, voice, 0, 1, level, offlineNoise);
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}
