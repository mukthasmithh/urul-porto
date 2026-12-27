import {
  SITE_CONTENT_STORAGE_KEY,
  createDefaultSiteContent,
  mergeSiteContent,
  type SiteContentState,
} from '../types/siteContentTypes';

const DB_NAME = 'lanyard_portfolio_storage_v1';
const STORE_NAME = 'kv_store';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openStorageDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB tidak tersedia di browser ini.'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Gagal membuka penyimpanan browser.'));
    };
  });
  return dbPromise;
}

export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openStorageDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openStorageDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan data ke IndexedDB.'));
    tx.onabort = () => reject(tx.error || new Error('Penyimpanan dibatalkan.'));
  });
}

export async function idbDelete(key: string): Promise<void> {
  try {
    const db = await openStorageDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore deletion failure
  }
}

export async function loadPersistedSiteContent(): Promise<SiteContentState> {
  const fallback = createDefaultSiteContent();

  // 1. Primary persistent store: IndexedDB (supports large uploaded photos!)
  const storedIdb = await idbGet<unknown>(SITE_CONTENT_STORAGE_KEY);
  if (storedIdb && typeof storedIdb === 'object') {
    return mergeSiteContent(storedIdb, fallback);
  }

  // 2. Seamless migration from legacy localStorage
  try {
    const raw = localStorage.getItem(SITE_CONTENT_STORAGE_KEY);
    if (raw) {
      const merged = mergeSiteContent(JSON.parse(raw), fallback);
      await idbSet(SITE_CONTENT_STORAGE_KEY, merged).catch(() => {});
      return merged;
    }
  } catch {
    // ignore corrupted localStorage
  }

  return fallback;
}

let persistRequested = false;

function requestPersistentStorageOnce(): void {
  if (persistRequested) return;
  persistRequested = true;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // ignore unsupported environments
  }
}

export async function savePersistedSiteContent(
  content: SiteContentState
): Promise<{ ok: true; engine: 'indexeddb' | 'localstorage' } | { ok: false; error: string }> {
  requestPersistentStorageOnce();
  // Always save full payload (including all uploaded photos) to IndexedDB
  try {
    await idbSet(SITE_CONTENT_STORAGE_KEY, content);
    // Optional best-effort lightweight mirror to localStorage when it fits
    try {
      const serialized = JSON.stringify(content);
      if (serialized.length < 3_800_000) {
        localStorage.setItem(SITE_CONTENT_STORAGE_KEY, serialized);
      }
    } catch {
      // ignore localStorage quota; IndexedDB already has the full saved data
    }
    return { ok: true, engine: 'indexeddb' };
  } catch {
    // Fallback to localStorage if IndexedDB is blocked
    try {
      localStorage.setItem(SITE_CONTENT_STORAGE_KEY, JSON.stringify(content));
      return { ok: true, engine: 'localstorage' };
    } catch {
      return {
        ok: false,
        error: 'Penyimpanan browser penuh atau dibatasi (misal mode privat/incognito). Hapus sebagian foto besar atau gunakan tombol Export JSON.',
      };
    }
  }
}

export async function clearPersistedSiteContent(): Promise<void> {
  await idbDelete(SITE_CONTENT_STORAGE_KEY);
  try {
    localStorage.removeItem(SITE_CONTENT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar.'));
    img.src = src;
  });
}

/**
 * Compresses large uploaded photos so they stay razor-sharp, load fast,
 * and persist reliably across page reloads without hitting browser quotas.
 */
export async function compressImageFile(
  file: File,
  opts?: { maxDim?: number; quality?: number }
): Promise<string> {
  const maxDim = opts?.maxDim ?? 1600;
  const quality = opts?.quality ?? 0.84;

  // Keep SVG / animated GIF untouched
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return readFileAsDataUrl(file);
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  // Small files (< 350KB) don't need re-encoding
  if (file.size < 350 * 1024) {
    return rawDataUrl;
  }

  try {
    const img = await loadImageElement(rawDataUrl);
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return rawDataUrl;

    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Keep PNG transparency if PNG and reasonably sized; otherwise use JPEG
    if (file.type === 'image/png' && scale === 1 && file.size < 1_500_000) {
      return rawDataUrl;
    }

    const mime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const compressed = canvas.toDataURL(mime, quality);
    // Guard against mobile canvas memory limits returning invalid "data:,"
    const isValidImage = compressed.startsWith('data:image/') && compressed.length > 64;
    return isValidImage && compressed.length < rawDataUrl.length ? compressed : rawDataUrl;
  } catch {
    return rawDataUrl;
  }
}
