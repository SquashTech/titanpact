// How the campaign save is written and read back (docs/save-system.md §9), over any key-value
// storage. The browser half is src/app/campaignStorage.ts.

import type { CampaignState } from './campaign';
import { encodeCampaign, type CampaignRead } from './campaignSave';
import { unwrapEnvelope, wrapEnvelope } from './saveEnvelope';

/** Where a save can live. Any call may throw. */
export interface SaveBackend {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

/** `mirror` is the copy kept outside the backend. */
export type CampaignSource = 'main' | 'next' | 'backup' | 'mirror';

export type CampaignLoad = { kind: 'none' } | { kind: 'loaded'; state: CampaignState; source: CampaignSource } | { kind: 'unreadable'; reason: string };

export interface CampaignWrite {
  envelope: string;
  /** Whether the backend holds it. */
  landed: boolean;
  /** Whether the mirror may be overwritten: false while it holds the only copy of an unreadable save. */
  mirrorFree: boolean;
}

export interface CampaignStore {
  /** The newest copy that reads. Never writes. */
  load(): CampaignLoad;
  write(state: CampaignState): CampaignWrite;
  /** Hands over the mirror's copy, read at boot. */
  setMirror(envelope: string | null): void;
  clear(): void;
}

/** The backup is refreshed this often, so it is never just a moment older than the save it stands in for. */
export const BACKUP_EVERY_MS = 60_000;

export function createCampaignStore(backend: SaveBackend, key: string, decode: (payload: string) => CampaignRead, now: () => number = Date.now): CampaignStore {
  const keys = { main: key, next: `${key}.next`, backup: `${key}.bak` };
  const asideKey = (n: number) => `${key}.unreadable.${n}`;
  let mirror: string | null = null;
  let stamp = 0;
  let backedUpAt = -Infinity;
  let keptAside = false;

  function get(k: string): string | null {
    try {
      return backend.get(k);
    } catch {
      return null;
    }
  }

  function read(raw: string): CampaignRead {
    const payload = unwrapEnvelope(raw);
    return payload === null ? { ok: false, reason: 'the save failed its checksum' } : decode(payload);
  }

  function asideCopies(): string[] {
    const copies: string[] = [];
    for (let n = 1; ; n++) {
      const raw = get(asideKey(n));
      if (raw === null) return copies;
      copies.push(raw);
    }
  }

  /** Copies every unreadable save out of the way of the next write. Throws when there is no room to. */
  function keepAside(): void {
    if (keptAside) return;
    const main = backend.get(keys.main);
    // Anything unreadable beside a main save that reads is older than it, or a write cut short.
    if (!main || !read(main).ok) {
      const copies = asideCopies();
      for (const raw of [main, backend.get(keys.next), backend.get(keys.backup), mirror]) {
        if (!raw || copies.includes(raw) || read(raw).ok) continue;
        backend.set(asideKey(copies.length + 1), raw);
        copies.push(raw);
      }
    }
    keptAside = true;
  }

  function swapIn(envelope: string): void {
    backend.set(keys.next, envelope);
    if (backend.get(keys.next) !== envelope) throw new Error('the save did not read back');
    if (stamp - backedUpAt >= BACKUP_EVERY_MS) {
      const main = backend.get(keys.main);
      if (main && read(main).ok) backend.set(keys.backup, main);
      backedUpAt = stamp;
    }
    backend.set(keys.main, envelope);
    if (backend.get(keys.main) !== envelope) throw new Error('the save did not read back');
    backend.remove(keys.next);
  }

  /** No room for a second copy: the save is replaced in place, giving up the backup only if it must. */
  function squeezeIn(envelope: string): void {
    backend.remove(keys.next);
    try {
      backend.set(keys.main, envelope);
      return;
    } catch {
      /* The backup's room is next. */
    }
    const backup = backend.get(keys.backup);
    backend.remove(keys.backup);
    try {
      backend.set(keys.main, envelope);
    } catch (error) {
      if (backup !== null) backend.set(keys.backup, backup);
      throw error;
    }
  }

  return {
    load() {
      let best: { state: CampaignState; source: CampaignSource; savedAt: number } | null = null;
      let failure: string | null = null;
      const candidates: [CampaignSource, string | null][] = [['main', get(keys.main)], ['next', get(keys.next)], ['backup', get(keys.backup)], ['mirror', mirror]];
      for (const [source, raw] of candidates) {
        if (!raw) continue;
        const result = read(raw);
        if (!result.ok) {
          failure ??= `${source}: ${result.reason}`;
          continue;
        }
        const savedAt = savedAtOf(raw);
        if (!best || savedAt > best.savedAt) best = { state: result.state, source, savedAt };
      }
      if (best) {
        stamp = Math.max(stamp, best.savedAt);
        return { kind: 'loaded', state: best.state, source: best.source };
      }
      return failure === null ? { kind: 'none' } : { kind: 'unreadable', reason: failure };
    },

    write(state) {
      // Never behind the save it follows, whatever the device's clock did.
      stamp = Math.max(now(), stamp + 1);
      const envelope = wrapEnvelope(encodeCampaign(state, stamp));
      let landed = false;
      try {
        keepAside();
        try {
          swapIn(envelope);
        } catch {
          squeezeIn(envelope);
        }
        landed = true;
      } catch {
        /* Refused: the caller has the envelope and the mirror. */
      }
      const mirrorFree = keptAside || !mirror || read(mirror).ok || Object.values(keys).some((k) => get(k) === mirror);
      if (mirrorFree) mirror = envelope;
      return { envelope, landed, mirrorFree };
    },

    setMirror(envelope) {
      mirror = envelope;
    },

    clear() {
      const aside = asideCopies().map((_, i) => asideKey(i + 1));
      mirror = null;
      backedUpAt = -Infinity;
      for (const k of [...Object.values(keys), ...aside]) {
        try {
          backend.remove(k);
        } catch {
          /* Storage is unavailable; nothing is held there. */
        }
      }
    },
  };
}

/** 0 for a save from before the stamp. */
function savedAtOf(raw: string): number {
  const { savedAt } = JSON.parse(unwrapEnvelope(raw)!);
  return typeof savedAt === 'number' && Number.isFinite(savedAt) ? savedAt : 0;
}
