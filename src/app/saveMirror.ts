// The IndexedDB mirror behind the saves: a second store, with room when localStorage is full.

const IDB_NAME = 'titanpact';
const IDB_STORE = 'saves';

/** The request's result, or null when IndexedDB refuses it. */
function idb<T>(work: (store: IDBObjectStore) => IDBRequest<T>, mode: IDBTransactionMode): Promise<{ result: T } | null> {
  return new Promise((resolve) => {
    try {
      const open = indexedDB.open(IDB_NAME, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(IDB_STORE);
      open.onerror = () => resolve(null);
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction(IDB_STORE, mode);
          const request = work(tx.objectStore(IDB_STORE));
          tx.oncomplete = () => resolve({ result: request.result });
          tx.onabort = () => resolve(null);
        } catch {
          resolve(null);
        } finally {
          db.close();
        }
      };
    } catch {
      resolve(null);
    }
  });
}

export async function readMirror(key: string): Promise<string | null> {
  const read = await idb<unknown>((store) => store.get(key), 'readonly');
  return typeof read?.result === 'string' ? read.result : null;
}

/** Whether it was kept. */
export async function writeMirror(key: string, value: string): Promise<boolean> {
  return (await idb((store) => store.put(value, key), 'readwrite')) !== null;
}

export async function removeMirror(key: string): Promise<void> {
  await idb((store) => store.delete(key), 'readwrite');
}
