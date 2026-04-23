/**
 * Tiny IndexedDB-backed Blob store.
 *
 * We use this to hand a recorded video from RecordScreen to the /upload page
 * across a hard navigation. A sessionStorage-based handoff can only carry
 * strings, and `blob:` URLs are document-scoped — they die the moment the
 * document is replaced. Stashing the actual Blob in IndexedDB sidesteps both
 * problems: the blob survives any kind of navigation (router.push or
 * window.location.assign) and is readable from the destination page.
 */
const DB_NAME = "capture-store";
const STORE = "blobs";
const VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putBlob(key: string, blob: Blob): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Read a blob without deleting it. Returns null if the key is absent. */
export async function getBlob(key: string): Promise<Blob | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const getReq = tx.objectStore(STORE).get(key);
    getReq.onerror = () => reject(getReq.error);
    tx.oncomplete = () => {
      db.close();
      resolve((getReq.result as Blob | undefined) ?? null);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Delete a stored blob. No-ops silently if the key is absent. */
export async function deleteBlob(key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

/**
 * @deprecated Use getBlob + deleteBlob separately so Strict Mode double-mount
 * doesn't consume the blob before the second mount can attach it.
 */
export async function takeBlob(key: string): Promise<Blob | null> {
  const blob = await getBlob(key);
  if (blob) await deleteBlob(key);
  return blob;
}
