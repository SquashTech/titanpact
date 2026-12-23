import { useEffect, useSyncExternalStore } from 'react';
import { INKED_LOOK, LOOKS } from '../../data/looks';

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

export const lookFilter = (lookId: string) => `url(#look-${lookId})`;

const channel = (hex: string, i: number) => (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255).toFixed(3);

/** Every look as an SVG gradient map: brightness first, then each channel read off the ramp. */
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
