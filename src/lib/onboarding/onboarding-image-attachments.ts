const STORAGE_KEY = 'sitebuilder_onboarding_image_attachments_v1';
const MAX_ENTRIES = 48;
const DB_NAME = 'sitebuilder_onboarding_images_v1';
const DB_STORE = 'attachments';

export type OnboardingImageAttachmentKind = 'logo' | 'banner' | 'product';

type AttachmentRow = {
  dataUrl: string;
  kind?: OnboardingImageAttachmentKind;
  createdAt: number;
};

export function isDataImageUrl(text: string): boolean {
  return text.trim().startsWith('data:image/');
}

/**
 * Uploaded and picked logo/banner images are kept in IndexedDB, not localStorage.
 * localStorage is limited to about 5 MB per site: a 4000x3000 photo is about 4.5 MB as base64,
 * so saving it (or a logo plus a banner) failed with a quota error that was ignored, and after a
 * reload the image was gone. The launch then went ahead without the banner.
 *
 * Reads are synchronous from an in-memory copy. The copy is filled by
 * loadOnboardingImageAttachments() before the wizard restores its saved progress.
 */
let memory: Record<string, AttachmentRow> = {};
let loadPromise: Promise<void> | null = null;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
    req.onblocked = () => reject(new Error('IndexedDB open blocked'));
  });
}

function idbRequest<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(DB_STORE, mode);
        const req = run(tx.objectStore(DB_STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('IndexedDB transaction failed'));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error('IndexedDB transaction aborted'));
        };
      })
  );
}

async function readAllFromDb(): Promise<Record<string, AttachmentRow>> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readonly');
    const store = tx.objectStore(DB_STORE);
    const keysReq = store.getAllKeys();
    const valsReq = store.getAll();
    tx.oncomplete = () => {
      db.close();
      const out: Record<string, AttachmentRow> = {};
      keysReq.result.forEach((k, i) => {
        out[String(k)] = valsReq.result[i] as AttachmentRow;
      });
      resolve(out);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB read failed'));
    };
  });
}

/** Images saved by earlier versions in localStorage, moved to IndexedDB once. */
function takeLegacyLocalStorageRows(): Record<string, AttachmentRow> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, AttachmentRow>;
  } catch {
    return {};
  }
}

export function loadOnboardingImageAttachments(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!loadPromise) {
    loadPromise = (async () => {
      const rows = await readAllFromDb();
      const legacy = takeLegacyLocalStorageRows();
      for (const [id, row] of Object.entries(legacy)) {
        if (!rows[id]) {
          await idbRequest('readwrite', (s) => s.put(row, id));
          rows[id] = row;
        }
      }
      if (Object.keys(legacy).length) {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // legacy copy already moved
        }
      }
      memory = { ...rows, ...memory };
    })();
  }
  return loadPromise;
}

function prunedIds(map: Record<string, AttachmentRow>): string[] {
  const keys = Object.keys(map).sort((a, b) => map[b].createdAt - map[a].createdAt);
  return keys.slice(MAX_ENTRIES);
}

/**
 * Store an image. Resolves only after it is written to IndexedDB; rejects (and logs) if it
 * could not be stored, so the caller can tell the user instead of losing the image silently.
 */
export async function stashOnboardingImageAttachment(
  dataUrl: string,
  kind?: OnboardingImageAttachmentKind
): Promise<string> {
  const id = `obimg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const row: AttachmentRow = { dataUrl, kind, createdAt: Date.now() };
  try {
    await idbRequest('readwrite', (s) => s.put(row, id));
  } catch (err) {
    console.error('[onboarding] image_attachment_store_failed', {
      kind,
      bytes: dataUrl.length,
      message: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
  memory[id] = row;
  for (const old of prunedIds(memory)) {
    delete memory[old];
    await idbRequest('readwrite', (s) => s.delete(old));
  }
  return id;
}

export function readOnboardingImageAttachment(id: string): string | undefined {
  return memory[id]?.dataUrl;
}

export function latestOnboardingImageAttachment(
  kind: OnboardingImageAttachmentKind
): string | undefined {
  let best: AttachmentRow | undefined;
  for (const row of Object.values(memory)) {
    if (row.kind !== kind) continue;
    if (!best || row.createdAt > best.createdAt) best = row;
  }
  return best?.dataUrl;
}

export function clearOnboardingImageAttachments(): void {
  memory = {};
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // nothing stored
  }
  void idbRequest('readwrite', (s) => s.clear()).catch((err) => {
    console.error('[onboarding] image_attachment_clear_failed', {
      message: err instanceof Error ? err.message : String(err),
    });
  });
}
