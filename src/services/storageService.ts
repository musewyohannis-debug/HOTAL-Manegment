import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { OperationType, handleFirestoreError } from './firestoreErrors';

const FIRESTORE_IMAGE_PREFIX = 'firestore-image://';
const MAX_DIMENSION_PX = 1200;
const TARGET_SIZE_BYTES = 200 * 1024; // 200 KB target
const HARD_LIMIT_BYTES = 700 * 1024; // 700 KB hard limit (safely below Firestore 1 MiB doc limit)

const IDB_NAME = 'hotel_menu_image_cache';
const IDB_STORE = 'images';

// Fast synchronous in-memory cache + in-flight dedup for active session
const resolvedImageCache = new Map<string, string>();
const inFlightResolutions = new Map<string, Promise<string>>();

interface CompressedImageResult {
  data: string; // Pure base64 payload (without data:... prefix)
  dataUrl: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
}

export interface StorageAssetMetadata {
  url: string;
  path: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: number;
}

// -----------------------------------------------------------------------------
// Persistent Browser Image Cache (IndexedDB) for fast offline loads
// -----------------------------------------------------------------------------

let idbPromise: Promise<IDBDatabase | null> | null = null;

function openImageCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (idbPromise) return idbPromise;

  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(IDB_STORE)) {
          database.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return idbPromise;
}

async function idbGetImage(imageId: string): Promise<string | null> {
  const database = await openImageCacheDb();
  if (!database) return null;
  return new Promise((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(imageId);
      req.onsuccess = () =>
        resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSetImage(imageId: string, dataUrl: string): Promise<void> {
  const database = await openImageCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, imageId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDeleteImage(imageId: string): Promise<void> {
  const database = await openImageCacheDb();
  if (!database) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = database.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(imageId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// -----------------------------------------------------------------------------
// Client-side WebP Resize & Adaptive Compression (<= 1200px, ~200KB, max 700KB)
// -----------------------------------------------------------------------------

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err instanceof Error ? err : new Error('Failed to decode image file.'));
    };
    img.src = objectUrl;
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read compressed image data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image blob.'));
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Canvas encoding failed for ${mimeType}.`));
        }
      },
      mimeType,
      quality
    );
  });
}

async function encodeCandidate(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): Promise<CompressedImageResult> {
  const scale = Math.min(
    1,
    maxDimension / Math.max(img.naturalWidth, img.naturalHeight, 1)
  );
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for image compression.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  let mimeType = 'image/webp';
  let blob: Blob;
  try {
    blob = await canvasToBlob(canvas, mimeType, quality);
  } catch {
    mimeType = 'image/jpeg';
    blob = await canvasToBlob(canvas, mimeType, quality);
  }

  if (blob.type && blob.type !== mimeType) {
    mimeType = blob.type;
  }

  const dataUrl = await blobToDataUrl(blob);
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

  return {
    data: base64,
    dataUrl,
    mimeType,
    size: blob.size,
    width,
    height,
  };
}

/**
 * Resizes and compresses every image to WebP on the client:
 * - Max 1200px on the longest side
 * - Targets <= 200 KB
 * - Enforces a hard limit <= 700 KB (including base64 size) for Firestore safety
 */
async function compressImageToWebP(file: File): Promise<CompressedImageResult> {
  const img = await loadImageElement(file);

  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: MAX_DIMENSION_PX, quality: 0.82 },
    { maxDim: MAX_DIMENSION_PX, quality: 0.7 },
    { maxDim: MAX_DIMENSION_PX, quality: 0.56 },
    { maxDim: 960, quality: 0.58 },
    { maxDim: 800, quality: 0.52 },
    { maxDim: 640, quality: 0.46 },
    { maxDim: 480, quality: 0.4 },
  ];

  let best: CompressedImageResult | null = null;

  for (const step of attempts) {
    const candidate = await encodeCandidate(img, step.maxDim, step.quality);
    if (!best || candidate.data.length < best.data.length) {
      best = candidate;
    }
    if (
      candidate.size <= TARGET_SIZE_BYTES &&
      candidate.data.length <= TARGET_SIZE_BYTES * 1.4
    ) {
      return candidate;
    }
  }

  if (!best) {
    throw new Error('Could not compress image.');
  }

  if (best.size > HARD_LIMIT_BYTES || best.data.length > HARD_LIMIT_BYTES) {
    throw new Error(
      'Compressed image still exceeds the 700 KB limit. Please choose a simpler or smaller photo.'
    );
  }

  return best;
}

// -----------------------------------------------------------------------------
// Public Image Layer API (Firestore `images` collection only; Spark-safe)
// -----------------------------------------------------------------------------

export function extractDataUrlFromDoc(docData: Record<string, unknown>): string {
  const rawData = typeof docData.data === 'string' ? docData.data.trim() : '';
  if (rawData) {
    if (rawData.startsWith('data:')) {
      return rawData;
    }
    const mime =
      typeof docData.mimeType === 'string' && docData.mimeType.trim()
        ? docData.mimeType.trim()
        : 'image/webp';
    return `data:${mime};base64,${rawData}`;
  }
  const legacyUrl = typeof docData.dataUrl === 'string' ? docData.dataUrl.trim() : '';
  return legacyUrl;
}

/**
 * Compresses image to WebP (<=1200px, targeting 200KB, hard limit 700KB),
 * stores it in Firestore collection `images`, and returns `firestore-image://<id>`.
 */
export async function uploadImage(file: File, path: string): Promise<string> {
  const compressed = await compressImageToWebP(file);

  try {
    const docRef = await addDoc(collection(db, 'images'), {
      data: compressed.data,
      mimeType: compressed.mimeType,
      size: compressed.size,
      width: compressed.width,
      height: compressed.height,
      path,
      createdAt: Date.now(),
    });
    const refUrl = `${FIRESTORE_IMAGE_PREFIX}${docRef.id}`;
    resolvedImageCache.set(refUrl, compressed.dataUrl);
    void idbSetImage(docRef.id, compressed.dataUrl);
    return refUrl;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'images');
  }
}

export function isFirestoreImageRef(url: string | undefined | null): boolean {
  return typeof url === 'string' && url.startsWith(FIRESTORE_IMAGE_PREFIX);
}

/**
 * Synchronous browser memory lookup so previously loaded/uploaded images
 * render immediately on navigation with zero skeleton flash.
 */
export function getCachedResolvedImageUrl(url: string | undefined | null): string {
  if (!url) return '';
  if (!isFirestoreImageRef(url)) return url;
  return resolvedImageCache.get(url) ?? '';
}

/**
 * Resolves any image URL (`https://...`, `data:...`, or `firestore-image://<id>`)
 * into a browser-renderable `src` string, backed by in-memory Map + IndexedDB +
 * Firestore offline cache.
 */
export async function resolveImageUrl(url: string | undefined | null): Promise<string> {
  if (!url) return '';
  if (!isFirestoreImageRef(url)) return url;

  const cached = resolvedImageCache.get(url);
  if (cached) return cached;

  const existingPromise = inFlightResolutions.get(url);
  if (existingPromise) return existingPromise;

  const imageId = url.slice(FIRESTORE_IMAGE_PREFIX.length);
  if (!imageId) return '';

  const resolution = (async () => {
    const idbCached = await idbGetImage(imageId);
    if (idbCached) {
      resolvedImageCache.set(url, idbCached);
      return idbCached;
    }

    try {
      const snap = await getDoc(doc(db, 'images', imageId));
      if (!snap.exists()) return '';
      const resolvedDataUrl = extractDataUrlFromDoc(
        snap.data() as Record<string, unknown>
      );
      if (resolvedDataUrl) {
        resolvedImageCache.set(url, resolvedDataUrl);
        void idbSetImage(imageId, resolvedDataUrl);
        return resolvedDataUrl;
      }
      return '';
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `images/${imageId}`);
    }
  })();

  inFlightResolutions.set(url, resolution);
  try {
    return await resolution;
  } finally {
    inFlightResolutions.delete(url);
  }
}

/**
 * Deletes a stored image document from Firestore `images` and clears caches.
 */
export async function deleteStoredImage(url: string | undefined | null): Promise<void> {
  if (!url || typeof url !== 'string') return;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:')) return;

  if (isFirestoreImageRef(trimmed)) {
    const imageId = trimmed.slice(FIRESTORE_IMAGE_PREFIX.length);
    resolvedImageCache.delete(trimmed);
    if (!imageId) return;
    void idbDeleteImage(imageId);
    try {
      await deleteDoc(doc(db, 'images', imageId));
    } catch (error) {
      console.warn('Could not delete Firestore image:', imageId, error);
    }
  }
}

/**
 * Re-uploads an existing image as a fresh independent `images` document so
 * duplicating a dish never shares image references with the source dish.
 */
export async function duplicateStoredImage(
  sourceUrl: string | undefined | null,
  newStoragePath: string
): Promise<string> {
  if (!sourceUrl || typeof sourceUrl !== 'string') return '';
  const trimmed = sourceUrl.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('data:image/svg+xml')) {
    return trimmed;
  }

  try {
    const resolved = isFirestoreImageRef(trimmed)
      ? await resolveImageUrl(trimmed)
      : trimmed;
    if (!resolved) return '';

    const response = await fetch(resolved);
    if (!response.ok) return trimmed;
    const blob = await response.blob();
    const mimeType = blob.type || 'image/webp';
    const file = new File([blob], `copy-${Date.now()}.webp`, { type: mimeType });
    return await uploadImage(file, newStoragePath);
  } catch (err) {
    console.warn('Could not duplicate image, keeping original reference:', err);
    return trimmed;
  }
}

/**
 * Replaces an existing stored image: uploads the new WebP document or updates
 * in-place for Media Library asset swaps, clearing old caches and deleting
 * orphaned documents when appropriate.
 */
export async function replaceStoredImage(
  targetUrl: string,
  newFile: File,
  fallbackPath: string
): Promise<string> {
  const trimmed = targetUrl.trim();
  if (isFirestoreImageRef(trimmed)) {
    const imageId = trimmed.slice(FIRESTORE_IMAGE_PREFIX.length);
    if (!imageId) {
      return uploadImage(newFile, fallbackPath);
    }
    const compressed = await compressImageToWebP(newFile);
    try {
      await setDoc(doc(db, 'images', imageId), {
        data: compressed.data,
        mimeType: compressed.mimeType,
        size: compressed.size,
        width: compressed.width,
        height: compressed.height,
        path: fallbackPath || `replaced/${imageId}.webp`,
        createdAt: Date.now(),
      });
      resolvedImageCache.set(trimmed, compressed.dataUrl);
      void idbSetImage(imageId, compressed.dataUrl);
      return trimmed;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `images/${imageId}`);
    }
  }

  return uploadImage(newFile, fallbackPath);
}

/**
 * Retained behind the storage abstraction for future Firebase Storage support;
 * returns an empty list while Firestore-only image storage is active.
 */
export async function listFirebaseStorageAssets(): Promise<StorageAssetMetadata[]> {
  return [];
}
