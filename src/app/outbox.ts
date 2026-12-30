// Rows waiting for the server, oldest first: one leaves only once it is taken, so offline play sends later.
// Storage and the network are handed in, so the tests run it bare.

export type Row = Record<string, unknown>;

export interface Store {
  read: <T>(key: string) => T | null;
  write: (key: string, value: unknown) => void;
}

export interface Outbox {
  add: (row: Row) => void;
  flush: () => Promise<void>;
}

interface OutboxOptions {
  key: string;
  /** Rows held at most; past it the oldest go. */
  cap: number;
  /** Rows sent together. */
  batch: number;
  /** The server's status, or null when it was not reached. */
  send: (rows: Row[]) => Promise<number | null>;
}

const taken = (status: number) => status >= 200 && status < 300;
/** 409: already in, its reply lost. 400/422: malformed. Neither will ever be taken by sending it again. */
const refused = (status: number) => status === 409 || status === 400 || status === 422;

export function createOutbox(store: Store, { key, cap, batch, send }: OutboxOptions): Outbox {
  const held = () => store.read<Row[]>(key) ?? [];
  // By content, not by count: rows added while a send was out may have pushed the oldest off the cap.
  const drop = (rows: Row[]) => {
    const gone = new Set(rows.map((row) => JSON.stringify(row)));
    store.write(key, held().filter((row) => !gone.has(JSON.stringify(row))));
  };
  let flushing = false;

  return {
    add: (row) => store.write(key, [...held(), row].slice(-cap)),
    async flush() {
      if (flushing) return;
      flushing = true;
      try {
        // One bad row refuses its whole batch, so that batch goes again a row at a time.
        let singles = 0;
        for (;;) {
          const rows = held().slice(0, singles > 0 ? 1 : batch);
          if (rows.length === 0) return;
          const status = await send(rows);
          if (status === null || !(taken(status) || refused(status))) return;
          if (refused(status) && rows.length > 1) {
            singles = rows.length;
            continue;
          }
          drop(rows);
          if (singles > 0) singles--;
        }
      } finally {
        flushing = false;
      }
    },
  };
}
