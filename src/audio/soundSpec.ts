// What a sound is, as data. Apart from the player (synth.ts), so the tables read outside a browser.

/** `noise` is a hiss, `roar` the same with its weight low, and `crackle` silence with pops scattered through it. */
export type NoiseWave = 'noise' | 'roar' | 'crackle';
export type Wave = 'sine' | 'triangle' | 'sawtooth' | 'square' | NoiseWave;

export interface FilterSpec {
  type: 'lowpass' | 'highpass' | 'bandpass' | 'notch' | 'peaking' | 'lowshelf' | 'highshelf' | 'allpass';
  /** Cutoff/centre in Hz at the voice's start. */
  freq: number;
  /** Cutoff sweep target over the voice's length. */
  freqEnd?: number;
  q?: number;
}

/** One layer of a sound; layers stack in time via `delay`. */
export interface VoiceSpec {
  wave: Wave;
  /** Hz. Ignored by the noises. */
  freq?: number;
  /** Pitch glide target over the voice's full length. */
  freqEnd?: number;
  /** Glide shape; default exponential. */
  sweep?: 'exp' | 'lin';
  /** Cents. Non-zero runs a second oscillator this far off the first so the pair beats. */
  detune?: number;
  /** Peak level before the sound's own gain and the bus gains. */
  gain: number;
  /** Seconds to peak. Near-0 = click transient. */
  attack: number;
  /** Seconds held at peak before decaying. */
  hold?: number;
  /** Seconds to fall back to silence. */
  decay: number;
  /** Seconds before this voice starts. */
  delay?: number;
  filter?: FilterSpec;
}

export interface SoundSpec {
  voices: VoiceSpec[];
  /** Overall level, on top of each voice's own gain. */
  gain?: number;
  /** Random pitch spread per play, as a fraction (0.06 = ±6%). */
  jitter?: number;
}
