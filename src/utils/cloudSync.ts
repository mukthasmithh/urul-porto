import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  createDefaultSiteContent,
  mergeSiteContent,
  type SiteContentState,
} from '../types/siteContentTypes';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export const MAIN_PORTFOLIO_ID = 'main';
export const PUBLIC_SITE_ID = 'main';
export const CLOUD_MEDIA_PREFIX = 'cloud-media://';
const MAX_MEDIA_DATA_URL_LENGTH = 720_000;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

interface MediaUploadEntry {
  mediaId: string;
  mimeType: string;
  dataUrl: string;
}

const mediaDataCache = new Map<string, string>();
const uploadedMediaIdsByUser = new Map<string, Set<string>>();
const uploadedPublicMediaIds = new Set<string>();

function getUploadedSet(uid: string): Set<string> {
  let set = uploadedMediaIdsByUser.get(uid);
  if (!set) {
    set = new Set<string>();
    uploadedMediaIdsByUser.set(uid, set);
  }
  return set;
}

function hashStringToMediaId(input: string): string {
  // Fast deterministic 64-bit dual FNV-1a hash safe for Firestore doc IDs
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const lenHex = (input.length >>> 0).toString(16);
  return `m_${part1}${part2}_${lenHex}`;
}

function parseMimeTypeFromDataUrl(dataUrl: string): string {
  const match = dataUrl.match(/^data:([^;,]+)/i);
  const raw = (match?.[1] || 'image/jpeg').toLowerCase();
  const normalized = raw === 'image/jpg' ? 'image/jpeg' : raw;
  return ALLOWED_MIME_TYPES.has(normalized) ? normalized : 'image/jpeg';
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk sinkronisasi.'));
    img.src = src;
  });
}

async function ensureCloudSafeDataUrl(dataUrl: string): Promise<string> {
  if (!dataUrl.startsWith('data:image/')) return dataUrl;
  if (dataUrl.length <= MAX_MEDIA_DATA_URL_LENGTH) return dataUrl;
  if (dataUrl.startsWith('data:image/svg+xml')) {
    throw new Error('File SVG terlalu besar untuk sinkronisasi cloud.');
  }

  const img = await loadImage(dataUrl);
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) {
    throw new Error('Dimensi gambar tidak valid.');
  }

  const attempts = [
    { maxDim: 1400, quality: 0.78 },
    { maxDim: 1200, quality: 0.72 },
    { maxDim: 1000, quality: 0.66 },
    { maxDim: 840, quality: 0.6 },
    { maxDim: 720, quality: 0.55 },
  ];

  for (const { maxDim, quality } of attempts) {
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const out = canvas.toDataURL('image/jpeg', quality);
    if (out.startsWith('data:image/') && out.length <= MAX_MEDIA_DATA_URL_LENGTH) {
      return out;
    }
  }

  throw new Error('Ukuran foto terlalu besar untuk disinkronkan ke cloud.');
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

async function dehydrateValue(
  value: unknown,
  mediaMap: Map<string, MediaUploadEntry>
): Promise<unknown> {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) {
      const safeDataUrl = await ensureCloudSafeDataUrl(value);
      const mediaId = hashStringToMediaId(safeDataUrl);
      const mimeType = parseMimeTypeFromDataUrl(safeDataUrl);
      if (!mediaMap.has(mediaId)) {
        mediaMap.set(mediaId, { mediaId, mimeType, dataUrl: safeDataUrl });
      }
      mediaDataCache.set(mediaId, safeDataUrl);
      return `${CLOUD_MEDIA_PREFIX}${mediaId}`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (const item of value) {
      out.push(await dehydrateValue(item, mediaMap));
    }
    return out;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = await dehydrateValue(v, mediaMap);
      }
    }
    return out;
  }
  return value;
}

function collectMediaRefs(value: unknown, refs: Set<string>): void {
  if (typeof value === 'string') {
    if (value.startsWith(CLOUD_MEDIA_PREFIX)) {
      const mediaId = value.slice(CLOUD_MEDIA_PREFIX.length);
      if (/^[a-zA-Z0-9_-]{1,128}$/.test(mediaId)) {
        refs.add(mediaId);
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectMediaRefs(item, refs);
    return;
  }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectMediaRefs(v, refs);
    }
  }
}

function hydrateValue(value: unknown, lookup: Map<string, string>): unknown {
  if (typeof value === 'string') {
    if (value.startsWith(CLOUD_MEDIA_PREFIX)) {
      const mediaId = value.slice(CLOUD_MEDIA_PREFIX.length);
      return lookup.get(mediaId) || mediaDataCache.get(mediaId) || '';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => hydrateValue(item, lookup));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = hydrateValue(v, lookup);
    }
    return out;
  }
  return value;
}

export async function ensureUserRootDoc(
  uid: string,
  displayName?: string | null
): Promise<void> {
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const safeName = (displayName || '').trim().slice(0, 120);
      await setDoc(ref, {
        ownerId: uid,
        ...(safeName ? { displayName: safeName } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function fetchMissingMedia(
  uid: string,
  neededIds: Set<string>
): Promise<Map<string, string>> {
  const resolved = new Map<string, string>();
  const missingIds: string[] = [];

  for (const id of neededIds) {
    const cached = mediaDataCache.get(id);
    if (cached) {
      resolved.set(id, cached);
    } else {
      missingIds.push(id);
    }
  }

  if (missingIds.length === 0) return resolved;

  const uploadedSet = getUploadedSet(uid);
  const mediaColPath = `users/${uid}/portfolios/${MAIN_PORTFOLIO_ID}/media`;

  try {
    const q = query(
      collection(db, 'users', uid, 'portfolios', MAIN_PORTFOLIO_ID, 'media'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:image/')) {
        mediaDataCache.set(docSnap.id, data.dataUrl);
        resolved.set(docSnap.id, data.dataUrl);
        uploadedSet.add(docSnap.id);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, mediaColPath);
  }

  return resolved;
}

async function fetchMissingPublicMedia(
  neededIds: Set<string>
): Promise<Map<string, string>> {
  const resolved = new Map<string, string>();
  const missingIds: string[] = [];

  for (const id of neededIds) {
    const cached = mediaDataCache.get(id);
    if (cached) {
      resolved.set(id, cached);
    } else {
      missingIds.push(id);
    }
  }

  if (missingIds.length === 0) return resolved;

  const mediaColPath = `publicSite/${PUBLIC_SITE_ID}/media`;
  try {
    const q = query(
      collection(db, 'publicSite', PUBLIC_SITE_ID, 'media'),
      where('isPublic', '==', true),
      where('siteId', '==', PUBLIC_SITE_ID),
      limit(100)
    );
    const snap = await getDocs(q);
    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:image/')) {
        mediaDataCache.set(docSnap.id, data.dataUrl);
        resolved.set(docSnap.id, data.dataUrl);
        uploadedPublicMediaIds.add(docSnap.id);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, mediaColPath);
  }

  return resolved;
}

export async function loadPublicPortfolio(): Promise<SiteContentState | null> {
  const path = `publicSite/${PUBLIC_SITE_ID}`;
  const ref = doc(db, 'publicSite', PUBLIC_SITE_ID);
  const mediaQuery = query(
    collection(db, 'publicSite', PUBLIC_SITE_ID, 'media'),
    where('isPublic', '==', true),
    where('siteId', '==', PUBLIC_SITE_ID),
    limit(100)
  );
  try {
    const [snap, mediaSnap] = await Promise.all([
      getDoc(ref),
      getDocs(mediaQuery).catch(() => null),
    ]);
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawContent = data?.content;
    if (!rawContent || typeof rawContent !== 'object') return null;

    const mediaLookup = new Map<string, string>();
    if (mediaSnap) {
      for (const docSnap of mediaSnap.docs) {
        const mediaData = docSnap.data();
        if (
          typeof mediaData.dataUrl === 'string' &&
          mediaData.dataUrl.startsWith('data:image/')
        ) {
          mediaDataCache.set(docSnap.id, mediaData.dataUrl);
          mediaLookup.set(docSnap.id, mediaData.dataUrl);
          uploadedPublicMediaIds.add(docSnap.id);
        }
      }
    }

    const neededRefs = new Set<string>();
    collectMediaRefs(rawContent, neededRefs);
    const missingAny = Array.from(neededRefs).some((id) => !mediaLookup.has(id) && !mediaDataCache.has(id));
    if (missingAny) {
      const fallbackLookup = await fetchMissingPublicMedia(neededRefs);
      for (const [k, v] of fallbackLookup.entries()) {
        mediaLookup.set(k, v);
      }
    }

    const hydrated = hydrateValue(rawContent, mediaLookup);
    return mergeSiteContent(hydrated, createDefaultSiteContent());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribePublicPortfolio(
  onRemoteContent: (content: SiteContentState) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `publicSite/${PUBLIC_SITE_ID}`;
  const ref = doc(db, 'publicSite', PUBLIC_SITE_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      if (snap.metadata.hasPendingWrites) return;
      const data = snap.data();
      const rawContent = data?.content;
      if (!rawContent || typeof rawContent !== 'object') return;

      const neededRefs = new Set<string>();
      collectMediaRefs(rawContent, neededRefs);
      void fetchMissingPublicMedia(neededRefs)
        .then((mediaLookup) => {
          const hydrated = hydrateValue(rawContent, mediaLookup);
          onRemoteContent(mergeSiteContent(hydrated, createDefaultSiteContent()));
        })
        .catch(onError);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function publishPublicPortfolio(content: SiteContentState): Promise<void> {
  const mediaMap = new Map<string, MediaUploadEntry>();
  const dehydrated = stripUndefined(await dehydrateValue(content, mediaMap)) as Record<
    string,
    unknown
  >;

  const sitePath = `publicSite/${PUBLIC_SITE_ID}`;
  const siteRef = doc(db, 'publicSite', PUBLIC_SITE_ID);

  // Step 1: Ensure parent publicSite doc exists before uploading media (Master Gate)
  let exists = false;
  try {
    const existingSnap = await getDoc(siteRef);
    exists = existingSnap.exists();
    if (!exists) {
      await setDoc(siteRef, {
        siteId: PUBLIC_SITE_ID,
        isPublic: true,
        version: 1,
        mediaCount: 0,
        content: dehydrated,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sitePath);
  }

  // Step 2: Upload only new public media docs
  const entriesToUpload = Array.from(mediaMap.values()).filter(
    (entry) => !uploadedPublicMediaIds.has(entry.mediaId)
  );

  if (entriesToUpload.length > 0) {
    await Promise.all(
      entriesToUpload.map(async (entry) => {
        const mediaPath = `publicSite/${PUBLIC_SITE_ID}/media/${entry.mediaId}`;
        const mediaRef = doc(
          db,
          'publicSite',
          PUBLIC_SITE_ID,
          'media',
          entry.mediaId
        );
        try {
          const existingMedia = await getDoc(mediaRef);
          if (!existingMedia.exists()) {
            await setDoc(mediaRef, {
              siteId: PUBLIC_SITE_ID,
              mediaId: entry.mediaId,
              isPublic: true,
              mimeType: entry.mimeType,
              dataUrl: entry.dataUrl,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          uploadedPublicMediaIds.add(entry.mediaId);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, mediaPath);
        }
      })
    );
  }

  // Step 3: Commit final public content after all media docs exist
  try {
    if (exists) {
      await updateDoc(siteRef, {
        isPublic: true,
        version: 1,
        mediaCount: Math.min(100, mediaMap.size),
        content: dehydrated,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(siteRef, {
        mediaCount: Math.min(100, mediaMap.size),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, sitePath);
  }
}

export async function loadCloudPortfolio(
  uid: string
): Promise<SiteContentState | null> {
  const path = `users/${uid}/portfolios/${MAIN_PORTFOLIO_ID}`;
  const ref = doc(db, 'users', uid, 'portfolios', MAIN_PORTFOLIO_ID);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawContent = data?.content;
    if (!rawContent || typeof rawContent !== 'object') return null;

    const neededRefs = new Set<string>();
    collectMediaRefs(rawContent, neededRefs);
    const mediaLookup = await fetchMissingMedia(uid, neededRefs);
    const hydrated = hydrateValue(rawContent, mediaLookup);
    return mergeSiteContent(hydrated, createDefaultSiteContent());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudPortfolio(
  uid: string,
  content: SiteContentState,
  displayName?: string | null
): Promise<void> {
  await ensureUserRootDoc(uid, displayName);

  const mediaMap = new Map<string, MediaUploadEntry>();
  const dehydrated = stripUndefined(await dehydrateValue(content, mediaMap)) as Record<
    string,
    unknown
  >;

  const portfolioPath = `users/${uid}/portfolios/${MAIN_PORTFOLIO_ID}`;
  const portfolioRef = doc(db, 'users', uid, 'portfolios', MAIN_PORTFOLIO_ID);

  // Step 1: Ensure parent portfolio doc exists before uploading media (required by Master Gate rule)
  let exists = false;
  try {
    const existingSnap = await getDoc(portfolioRef);
    exists = existingSnap.exists();
    if (!exists) {
      await setDoc(portfolioRef, {
        ownerId: uid,
        version: 1,
        mediaCount: 0,
        content: dehydrated,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, portfolioPath);
  }

  // Step 2: Upload only NEW media docs so unchanged photos cost zero writes
  const uploadedSet = getUploadedSet(uid);
  const entriesToUpload = Array.from(mediaMap.values()).filter(
    (entry) => !uploadedSet.has(entry.mediaId)
  );

  if (entriesToUpload.length > 0) {
    await Promise.all(
      entriesToUpload.map(async (entry) => {
        const mediaPath = `users/${uid}/portfolios/${MAIN_PORTFOLIO_ID}/media/${entry.mediaId}`;
        const mediaRef = doc(
          db,
          'users',
          uid,
          'portfolios',
          MAIN_PORTFOLIO_ID,
          'media',
          entry.mediaId
        );
        try {
          const existingMedia = await getDoc(mediaRef);
          if (!existingMedia.exists()) {
            await setDoc(mediaRef, {
              ownerId: uid,
              portfolioId: MAIN_PORTFOLIO_ID,
              mediaId: entry.mediaId,
              mimeType: entry.mimeType,
              dataUrl: entry.dataUrl,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          uploadedSet.add(entry.mediaId);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, mediaPath);
        }
      })
    );
  }

  // Step 3: Commit final dehydrated content after all referenced media docs exist
  try {
    if (exists) {
      await updateDoc(portfolioRef, {
        version: 1,
        mediaCount: Math.min(100, mediaMap.size),
        content: dehydrated,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(portfolioRef, {
        mediaCount: Math.min(100, mediaMap.size),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, portfolioPath);
  }
}

export function subscribeCloudPortfolio(
  uid: string,
  onRemoteContent: (content: SiteContentState, remoteUpdatedMs: number) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/portfolios/${MAIN_PORTFOLIO_ID}`;
  const ref = doc(db, 'users', uid, 'portfolios', MAIN_PORTFOLIO_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      if (snap.metadata.hasPendingWrites) return;
      const data = snap.data();
      const rawContent = data?.content;
      if (!rawContent || typeof rawContent !== 'object') return;

      const updatedMs =
        typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : 0;

      const neededRefs = new Set<string>();
      collectMediaRefs(rawContent, neededRefs);
      void fetchMissingMedia(uid, neededRefs)
        .then((mediaLookup) => {
          const hydrated = hydrateValue(rawContent, mediaLookup);
          onRemoteContent(
            mergeSiteContent(hydrated, createDefaultSiteContent()),
            updatedMs
          );
        })
        .catch(onError);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}
