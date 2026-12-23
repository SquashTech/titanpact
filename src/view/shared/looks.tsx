import { useEffect, useSyncExternalStore } from 'react';
import { INKED_LOOK, looks, LOOKS } from '../../data/looks';
import { encodePng, paintSprite, readSprite, type Pixels, type SpriteRead } from './bakeLook';

/** The look each hero wears, by hero id, set by the screen that owns them; every HeroPortrait draws its hero in it. */
let worn: Record<string, string> = {};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useWornLook(heroId: string): string | undefined {
  return useSyncExternalStore(subscribe, () => worn[heroId]);
}

/** Puts the looks on while the calling screen is up, and takes them off when it goes. */
export function useWearLooks(wearing: Record<string, string> | undefined): void {
  useEffect(() => {
    worn = wearing ?? {};
    listeners.forEach((l) => l());
    return () => {
      worn = {};
      listeners.forEach((l) => l());
    };
  }, [wearing]);
}

const loaded = new Map<string, Promise<Pixels>>();
function pixelsOf(src: string): Promise<Pixels> {
  let job = loaded.get(src);
  if (!job) {
    job = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0);
        resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
      };
      img.onerror = reject;
      img.src = src;
    });
    loaded.set(src, job);
  }
  return job;
}

const reads = new Map<string, SpriteRead>();
/** Sprites painted so far, by look and source; an empty string is one still being painted, or that could not be. */
const baked = new Map<string, string>();
const bakeListeners = new Set<() => void>();
const onBaked = (listener: () => void) => {
  bakeListeners.add(listener);
  return () => bakeListeners.delete(listener);
};

function bake(src: string, idle: string, lookId: string): void {
  const key = `${lookId}|${src}`;
  if (baked.has(key) || !looks[lookId]) return;
  baked.set(key, '');
  void Promise.all([pixelsOf(src), pixelsOf(idle)])
    .then(([sprite, idlePixels]) => {
      const read = reads.get(idle) ?? readSprite(idlePixels);
      reads.set(idle, read);
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const png = encodePng(paintSprite(sprite, looks[lookId], read, still), sprite.width, sprite.height);
      baked.set(key, URL.createObjectURL(new Blob([png as BlobPart], { type: 'image/png' })));
      bakeListeners.forEach((l) => l());
    })
    .catch(() => undefined);
}

/** `src` painted in the look, or null until it is; every pose is painted ahead, so a swing never flashes the old colours. */
export function useBaked(src: string | undefined, poses: readonly (string | undefined)[], lookId: string | null | undefined): string | null {
  const url = useSyncExternalStore(onBaked, () => (lookId && src ? baked.get(`${lookId}|${src}`) || null : null));
  const all = lookId ? poses.filter((p) => !!p).join('|') : '';
  useEffect(() => {
    if (lookId && all) for (const pose of all.split('|')) bake(pose, all.split('|')[0], lookId);
  }, [all, lookId]);
  return url;
}

export const lookFilter = (lookId: string) => `url(#look-${lookId})`;

const channel = (hex: string, i: number) => (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255).toFixed(3);

/** Every look's main ramp as an SVG gradient map: all of the Inked one, and what a Palette shows until its sprite is painted. */
export function LookFilters() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      {[...LOOKS, INKED_LOOK].map((look) => (
        <filter key={look.id} id={`look-${look.id}`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={look.stops.map((s) => channel(s, 0)).join(' ')} />
            <feFuncG type="table" tableValues={look.stops.map((s) => channel(s, 1)).join(' ')} />
            <feFuncB type="table" tableValues={look.stops.map((s) => channel(s, 2)).join(' ')} />
          </feComponentTransfer>
        </filter>
      ))}
    </svg>
  );
}
