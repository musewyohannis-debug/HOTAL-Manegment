import type { User } from 'firebase/auth';
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { FIRST_ADMIN_BOOTSTRAP_ENABLED } from '../config/adminConfig';
import { defaultUiText } from '../config/defaultUiText';
import { db } from '../config/firebase';
import { DEFAULT_AI_SETTINGS, DEFAULT_DISH_SUGGESTIONS } from '../data/sampleData';
import {
  DISH_BADGE_VALUES,
  type AdminRecord,
  type AiSettings,
  type BrandingSettings,
  type Category,
  type Dish,
  type DishAvoidWith,
  type DishBadge,
  type DishBundle,
  type DishExtraPhoto,
  type DishHealthAspect,
  type DishIngredient,
  type DishSuggestionsSettings,
  type HealthAspectLevel,
  type HotelInfoSettings,
  type L,
  type MediaSettings,
  type UiTextMap,
  type UserProfile,
} from '../types';
import {
  adminBatchDelete,
  adminBatchSave,
  appendActivityToBatch,
  assertAdminOnline,
  logActivity,
} from './activityLogger';
import {
  OperationType,
  buildFirestoreError,
  handleFirestoreError,
} from './firestoreErrors';
import {
  deleteStoredImage,
  duplicateStoredImage,
  extractDataUrlFromDoc,
  isFirestoreImageRef,
  listFirebaseStorageAssets,
  replaceStoredImage,
} from './storageService';

export function cleanL(value: L | undefined | null, fallbackEn = ''): L {
  const en = typeof value?.en === 'string' ? value.en.trim() : fallbackEn;
  const am = typeof value?.am === 'string' ? value.am.trim() : '';
  const om = typeof value?.om === 'string' ? value.om.trim() : '';
  return {
    en,
    ...(am ? { am } : {}),
    ...(om ? { om } : {}),
  };
}

function lEquals(a: L | undefined, b: L | undefined): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    (a.en ?? '').trim() === (b.en ?? '').trim() &&
    (a.am ?? '').trim() === (b.am ?? '').trim() &&
    (a.om ?? '').trim() === (b.om ?? '').trim()
  );
}

function toEpochMs(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value instanceof Timestamp) return value.toMillis();
  return Date.now();
}

export async function isBootstrapAvailable(): Promise<boolean> {
  if (!FIRST_ADMIN_BOOTSTRAP_ENABLED) {
    return false;
  }

  try {
    const setupSnap = await getDoc(doc(db, 'settings', 'adminSetup'));
    return !setupSnap.exists();
  } catch {
    // Treat any permission or read failure as setup locked
    return false;
  }
}

export async function ensureAdminSetupLocked(): Promise<void> {
  // Client writes to settings/adminSetup are disallowed by production rules.
}

export async function claimFirstAdmin(_user: User): Promise<void> {
  if (!FIRST_ADMIN_BOOTSTRAP_ENABLED) {
    throw new Error('First-admin setup is permanently locked.');
  }
  throw new Error('First-admin setup is permanently locked.');
}

export function subscribeToAdmins(
  onData: (admins: AdminRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'admins';
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: AdminRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          uid: docSnap.id,
          email: typeof data.email === 'string' ? data.email : '',
          displayName:
            typeof data.displayName === 'string' ? data.displayName : undefined,
          addedAt:
            typeof data.addedAt === 'number' ? data.addedAt : undefined,
          addedBy: typeof data.addedBy === 'string' ? data.addedBy : undefined,
        };
      });
      list.sort(
        (a, b) => (a.addedAt ?? 0) - (b.addedAt ?? 0) || a.email.localeCompare(b.email)
      );
      onData(list);
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );
}

export async function addAdminByEmail(
  rawEmail: string,
  actorUid: string
): Promise<AdminRecord> {
  assertAdminOnline();
  const normalizedEmail = rawEmail.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error('Please enter an email address.');
  }

  let matchedDoc: { uid: string; email: string; displayName: string } | null = null;

  const exactSnap = await getDocs(
    query(collection(db, 'users'), where('email', '==', rawEmail.trim()), limit(1))
  );
  if (!exactSnap.empty) {
    const docSnap = exactSnap.docs[0];
    const d = docSnap.data();
    matchedDoc = {
      uid: docSnap.id,
      email: typeof d.email === 'string' ? d.email : rawEmail.trim(),
      displayName: typeof d.displayName === 'string' ? d.displayName : '',
    };
  } else {
    const allUsersSnap = await getDocs(query(collection(db, 'users'), limit(300)));
    for (const docSnap of allUsersSnap.docs) {
      const d = docSnap.data();
      const docEmail =
        typeof d.email === 'string' ? d.email.trim().toLowerCase() : '';
      if (docEmail === normalizedEmail) {
        matchedDoc = {
          uid: docSnap.id,
          email: typeof d.email === 'string' ? d.email : rawEmail.trim(),
          displayName: typeof d.displayName === 'string' ? d.displayName : '',
        };
        break;
      }
    }
  }

  if (!matchedDoc) {
    throw new Error(
      'No registered account found for that email. Ask the user to sign up once first, then add them here.'
    );
  }

  if (matchedDoc.uid === actorUid) {
    throw new Error('You are already an active administrator.');
  }

  const existingAdminSnap = await getDoc(doc(db, 'admins', matchedDoc.uid));
  if (existingAdminSnap.exists()) {
    throw new Error(`${matchedDoc.email} is already an administrator.`);
  }

  const now = Date.now();
  const newAdmin: AdminRecord = {
    uid: matchedDoc.uid,
    email: matchedDoc.email,
    displayName: matchedDoc.displayName || matchedDoc.email.split('@')[0],
    addedAt: now,
    addedBy: actorUid,
  };

  await adminBatchSave(
    (batch) => {
      batch.set(doc(db, 'admins', matchedDoc.uid), {
        email: newAdmin.email,
        displayName: newAdmin.displayName ?? '',
        addedAt: now,
        addedBy: actorUid,
      });
    },
    {
      action: 'create',
      entityType: 'admin',
      entityId: matchedDoc.uid,
      summary: `Granted admin access to ${newAdmin.email}`,
    },
    `admins/${matchedDoc.uid}`
  );

  return newAdmin;
}

export async function removeAdmin(
  targetAdmin: AdminRecord,
  currentAdminUid: string,
  totalAdminsCount: number
): Promise<void> {
  assertAdminOnline();

  if (targetAdmin.uid === currentAdminUid) {
    throw new Error('You cannot remove your own active administrator account.');
  }
  if (totalAdminsCount <= 1) {
    throw new Error('At least one administrator account must remain.');
  }

  await adminBatchDelete(
    (batch) => {
      batch.delete(doc(db, 'admins', targetAdmin.uid));
    },
    {
      action: 'delete',
      entityType: 'admin',
      entityId: targetAdmin.uid,
      summary: `Removed admin access for ${targetAdmin.email || targetAdmin.uid}`,
    },
    `admins/${targetAdmin.uid}`
  );
}

// ============================================================================
// PART 7B: SITE-WIDE CONTENT SAVES
// ============================================================================

export async function saveBrandingSettings(
  data: BrandingSettings
): Promise<void> {
  const prevSnap = await getDoc(doc(db, 'settings', 'branding')).catch(() => null);
  const prevData = prevSnap?.exists() ? prevSnap.data() : null;
  const prevUrls = [
    typeof prevData?.logoUrl === 'string' ? prevData.logoUrl : '',
    typeof prevData?.welcomeBackgroundUrl === 'string'
      ? prevData.welcomeBackgroundUrl
      : '',
  ].filter(Boolean);

  const nextLogoUrl = data.logoUrl.trim();
  const nextWelcomeBgUrl = data.welcomeBackgroundUrl.trim();
  const defaultCurrency = (data.defaultCurrency ?? 'ETB').trim().slice(0, 12) || 'ETB';
  await adminBatchSave(
    (batch) => {
      batch.set(doc(db, 'settings', 'branding'), {
        hotelName: cleanL(data.hotelName),
        tagline: cleanL(data.tagline),
        welcomeMessage: cleanL(data.welcomeMessage),
        logoUrl: nextLogoUrl,
        welcomeBackgroundUrl: nextWelcomeBgUrl,
        regularVisitThreshold: Math.max(
          1,
          Math.min(100, Math.round(Number(data.regularVisitThreshold) || 3))
        ),
        showGuestAuth: data.showGuestAuth !== false,
        defaultCurrency,
      });
    },
    {
      action: 'update',
      entityType: 'branding',
      entityId: 'branding',
      summary: `Updated branding & welcome settings for ${data.hotelName.en.trim() || 'hotel'}`,
    },
    'settings/branding'
  );

  const kept = new Set([nextLogoUrl, nextWelcomeBgUrl].filter(Boolean));
  const removed = prevUrls.filter((u) => !kept.has(u));
  if (removed.length > 0) {
    await cleanupOrphanedImages(removed);
  }
}

export async function saveHotelInfoSettings(
  data: HotelInfoSettings
): Promise<void> {
  const prevSnap = await getDoc(doc(db, 'settings', 'hotelInfo')).catch(() => null);
  const prevData = prevSnap?.exists() ? prevSnap.data() : null;
  const prevGalleryUrls = Array.isArray(prevData?.gallery)
    ? prevData.gallery
        .map((item: Record<string, unknown>) =>
          typeof item?.photoUrl === 'string' ? item.photoUrl : ''
        )
        .filter(Boolean)
    : [];

  const payload: HotelInfoSettings = {
    showOnCustomerSite: Boolean(data.showOnCustomerSite),
    address: cleanL(data.address),
    phone: data.phone.trim(),
    email: data.email.trim(),
    website: data.website.trim(),
    openingHours: cleanL(data.openingHours),
    googleMapsUrl: data.googleMapsUrl.trim(),
    socialLinks: {
      facebook: data.socialLinks.facebook.trim(),
      instagram: data.socialLinks.instagram.trim(),
      tiktok: data.socialLinks.tiktok.trim(),
      telegram: data.socialLinks.telegram.trim(),
      whatsapp: data.socialLinks.whatsapp.trim(),
    },
    customLinks: data.customLinks
      .filter((link) => link.url.trim().length > 0 || link.label.en.trim().length > 0)
      .map((link, idx) => ({
        id: link.id || `link-${idx + 1}`,
        label: cleanL(link.label),
        url: link.url.trim(),
      })),
    footerText: cleanL(data.footerText),
    gallery: data.gallery
      .filter((item) => item.photoUrl.trim().length > 0)
      .map((item, idx) => ({
        id: item.id || `photo-${idx + 1}`,
        photoUrl: item.photoUrl.trim(),
        caption: cleanL(item.caption),
        order: idx + 1,
      })),
  };

  await adminBatchSave(
    (batch) => {
      batch.set(doc(db, 'settings', 'hotelInfo'), payload);
    },
    {
      action: 'update',
      entityType: 'hotelInfo',
      entityId: 'hotelInfo',
      summary: 'Updated hotel contact details, links, footer, and photo gallery',
    },
    'settings/hotelInfo'
  );

  const kept = new Set(payload.gallery.map((g) => g.photoUrl));
  const removed = prevGalleryUrls.filter((u) => !kept.has(u));
  if (removed.length > 0) {
    await cleanupOrphanedImages(removed);
  }
}

export async function saveUiTextSettings(allEntries: UiTextMap): Promise<void> {
  const overrides: UiTextMap = {};

  for (const [key, entry] of Object.entries(allEntries)) {
    const cleaned = cleanL(entry, defaultUiText[key]?.en ?? key);
    const def = defaultUiText[key];
    if (!def || !lEquals(cleaned, def)) {
      overrides[key] = cleaned;
    }
  }

  await adminBatchSave(
    (batch) => {
      batch.set(doc(db, 'settings', 'uiText'), { entries: overrides });
    },
    {
      action: 'update',
      entityType: 'uiText',
      entityId: 'uiText',
      summary: `Saved interface text overrides (${Object.keys(overrides).length} customized keys)`,
    },
    'settings/uiText'
  );
}

export async function saveMediaSettings(data: MediaSettings): Promise<void> {
  const prevSnap = await getDoc(doc(db, 'settings', 'media')).catch(() => null);
  const prevData = prevSnap?.exists() ? prevSnap.data() : null;
  const prevUrls = [
    typeof prevData?.choiceIngredientsImageUrl === 'string'
      ? prevData.choiceIngredientsImageUrl
      : '',
    typeof prevData?.choiceBenefitsImageUrl === 'string'
      ? prevData.choiceBenefitsImageUrl
      : '',
  ].filter(Boolean);

  const nextIng = data.choiceIngredientsImageUrl.trim();
  const nextBen = data.choiceBenefitsImageUrl.trim();

  await adminBatchSave(
    (batch) => {
      batch.set(doc(db, 'settings', 'media'), {
        choiceIngredientsImageUrl: nextIng,
        choiceBenefitsImageUrl: nextBen,
      });
    },
    {
      action: 'update',
      entityType: 'media',
      entityId: 'media',
      summary: 'Updated decorative customer media slots',
    },
    'settings/media'
  );

  const kept = new Set([nextIng, nextBen].filter(Boolean));
  const removed = prevUrls.filter((u) => !kept.has(u));
  if (removed.length > 0) {
    await cleanupOrphanedImages(removed);
  }
}

export async function saveAiSettings(data: AiSettings): Promise<void> {
  const defaultLanguage =
    data.defaultLanguage === 'en' ||
    data.defaultLanguage === 'am' ||
    data.defaultLanguage === 'om'
      ? data.defaultLanguage
      : DEFAULT_AI_SETTINGS.defaultLanguage ?? 'en';

  const rawMaxLen = Number(data.maxMessageLength);
  const maxMessageLength = Number.isFinite(rawMaxLen)
    ? Math.max(50, Math.min(2000, Math.round(rawMaxLen)))
    : DEFAULT_AI_SETTINGS.maxMessageLength ?? 600;

  const payload: AiSettings = {
    enabled: Boolean(data.enabled),
    assistantName: cleanL(
      data.assistantName,
      DEFAULT_AI_SETTINGS.assistantName.en
    ),
    greeting: cleanL(data.greeting),
    extraInstructions: (data.extraInstructions ?? '').trim().slice(0, 4000),
    allowVoiceInput: data.allowVoiceInput !== false,
    allowSpokenReplies: data.allowSpokenReplies !== false,
    defaultLanguage,
    maxMessageLength,
  };

  await adminBatchSave(
    (batch) => {
      batch.set(doc(db, 'settings', 'ai'), payload);
    },
    {
      action: 'update',
      entityType: 'ai',
      entityId: 'ai',
      summary: `Updated AI assistant settings (${payload.enabled ? 'Enabled' : 'Disabled'}, "${payload.assistantName.en}")`,
    },
    'settings/ai'
  );
}

// ============================================================================
// PART 7B: MEDIA LIBRARY INVENTORY, USAGE SCAN, REPLACE & DELETE
// ============================================================================

export interface MediaUsageRef {
  section: 'Branding' | 'Media Slots' | 'Hotel Info' | 'Categories' | 'Dishes';
  label: string;
}

export interface MediaLibraryItem {
  id: string;
  source: 'firestore' | 'storage';
  url: string;
  previewSrc: string;
  path: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  usedIn: MediaUsageRef[];
}

function addUsage(
  map: Map<string, MediaUsageRef[]>,
  rawUrl: unknown,
  refItem: MediaUsageRef
): void {
  if (typeof rawUrl !== 'string') return;
  const url = rawUrl.trim();
  if (!url) return;
  const list = map.get(url) ?? [];
  list.push(refItem);
  map.set(url, list);
}

async function scanImageUsageMap(): Promise<Map<string, MediaUsageRef[]>> {
  const usageMap = new Map<string, MediaUsageRef[]>();

  const [brandingSnap, mediaSnap, hotelInfoSnap, categoriesSnap, dishesSnap] =
    await Promise.all([
      getDoc(doc(db, 'settings', 'branding')),
      getDoc(doc(db, 'settings', 'media')),
      getDoc(doc(db, 'settings', 'hotelInfo')),
      getDocs(query(collection(db, 'categories'), limit(100))),
      getDocs(query(collection(db, 'dishes'), limit(200))),
    ]);

  if (brandingSnap.exists()) {
    const b = brandingSnap.data();
    addUsage(usageMap, b.logoUrl, {
      section: 'Branding',
      label: 'Branding: Hotel Logo',
    });
    addUsage(usageMap, b.welcomeBackgroundUrl, {
      section: 'Branding',
      label: 'Branding: Welcome Background',
    });
  }

  if (mediaSnap.exists()) {
    const m = mediaSnap.data();
    addUsage(usageMap, m.choiceIngredientsImageUrl, {
      section: 'Media Slots',
      label: 'Media Slot: Choice Screen (Ingredients Card)',
    });
    addUsage(usageMap, m.choiceBenefitsImageUrl, {
      section: 'Media Slots',
      label: 'Media Slot: Choice Screen (Benefits Card)',
    });
  }

  if (hotelInfoSnap.exists()) {
    const h = hotelInfoSnap.data();
    if (Array.isArray(h.gallery)) {
      h.gallery.forEach((item: Record<string, unknown>, idx: number) => {
        addUsage(usageMap, item?.photoUrl, {
          section: 'Hotel Info',
          label: `Hotel Gallery #${idx + 1}`,
        });
      });
    }
  }

  categoriesSnap.docs.forEach((catDoc) => {
    const c = catDoc.data();
    const catTitle =
      typeof (c.name as L | undefined)?.en === 'string' && c.name.en.trim()
        ? c.name.en.trim()
        : catDoc.id;
    addUsage(usageMap, c.imageUrl, {
      section: 'Categories',
      label: `Category: ${catTitle}`,
    });
  });

  await Promise.all(
    dishesSnap.docs.map(async (dishDoc) => {
      const d = dishDoc.data();
      const dishTitle =
        typeof (d.name as L | undefined)?.en === 'string' && d.name.en.trim()
          ? d.name.en.trim()
          : dishDoc.id;

      addUsage(usageMap, d.photoUrl, {
        section: 'Dishes',
        label: `Dish: ${dishTitle} (Main Photo)`,
      });
      addUsage(usageMap, d.benefitsPhotoUrl, {
        section: 'Dishes',
        label: `Dish: ${dishTitle} (Benefits Photo)`,
      });

      if (Array.isArray(d.extraPhotos)) {
        d.extraPhotos.forEach((ep: Record<string, unknown>, idx: number) => {
          addUsage(usageMap, ep?.url, {
            section: 'Dishes',
            label: `Dish: ${dishTitle} (Extra Photo #${idx + 1})`,
          });
        });
      }

      const [ingSnap, aspSnap, avoSnap] = await Promise.all([
        getDocs(collection(db, 'dishes', dishDoc.id, 'ingredients')),
        getDocs(collection(db, 'dishes', dishDoc.id, 'healthAspects')),
        getDocs(collection(db, 'dishes', dishDoc.id, 'avoidWith')),
      ]);

      ingSnap.docs.forEach((snap) => {
        const item = snap.data();
        addUsage(usageMap, item.photoUrl, {
          section: 'Dishes',
          label: `Dish: ${dishTitle} -> Ingredient: ${(item.name as L)?.en || snap.id}`,
        });
      });

      aspSnap.docs.forEach((snap) => {
        const item = snap.data();
        addUsage(usageMap, item.photoUrl, {
          section: 'Dishes',
          label: `Dish: ${dishTitle} -> Health Aspect: ${(item.aspect as L)?.en || snap.id}`,
        });
      });

      avoSnap.docs.forEach((snap) => {
        const item = snap.data();
        addUsage(usageMap, item.photoUrl, {
          section: 'Dishes',
          label: `Dish: ${dishTitle} -> Caution: ${(item.condition as L)?.en || snap.id}`,
        });
      });
    })
  );

  return usageMap;
}

export async function fetchMediaLibrary(): Promise<MediaLibraryItem[]> {
  try {
    const [imagesSnap, storageAssets, usageMap] = await Promise.all([
      getDocs(query(collection(db, 'images'), orderBy('createdAt', 'desc'), limit(250))),
      listFirebaseStorageAssets(),
      scanImageUsageMap(),
    ]);

    const items: MediaLibraryItem[] = [];

    imagesSnap.docs.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const refUrl = `firestore-image://${docSnap.id}`;
      const previewSrc = extractDataUrlFromDoc(data) || refUrl;
      const sizeBytes =
        typeof data.size === 'number'
          ? data.size
          : typeof data.sizeBytes === 'number'
            ? data.sizeBytes
            : 0;
      items.push({
        id: docSnap.id,
        source: 'firestore',
        url: refUrl,
        previewSrc,
        path: typeof data.path === 'string' ? data.path : `images/${docSnap.id}`,
        mimeType: typeof data.mimeType === 'string' ? data.mimeType : 'image/webp',
        sizeBytes,
        createdAt: toEpochMs(data.createdAt),
        usedIn: usageMap.get(refUrl) ?? [],
      });
    });

    storageAssets.forEach((asset) => {
      items.push({
        id: `storage:${asset.path}`,
        source: 'storage',
        url: asset.url,
        previewSrc: asset.url,
        path: asset.path,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        createdAt: asset.createdAt,
        usedIn: usageMap.get(asset.url) ?? [],
      });
    });

    items.sort((a, b) => b.createdAt - a.createdAt);
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'images');
  }
}

export async function replaceMediaLibraryAsset(
  item: MediaLibraryItem,
  newFile: File
): Promise<{ nextUrl: string }> {
  assertAdminOnline();
  const nextUrl = await replaceStoredImage(item.url, newFile, item.path);

  await logActivity({
    action: 'update',
    entityType: 'media',
    entityId: item.id.slice(0, 128),
    summary: `Replaced uploaded image (${item.path})`,
  });

  return { nextUrl };
}

export async function deleteMediaLibraryAsset(
  item: MediaLibraryItem
): Promise<void> {
  assertAdminOnline();
  await deleteStoredImage(item.url);
  await logActivity({
    action: 'delete',
    entityType: 'media',
    entityId: item.id.slice(0, 128),
    summary: `Deleted uploaded image (${item.path})${
      item.usedIn.length > 0 ? ` — previously used in ${item.usedIn.length} place(s)` : ''
    }`,
  });
}

// ============================================================================
// PART 7A DASHBOARD REAL-TIME SUBSCRIPTIONS
// ============================================================================

const VALID_DISH_BADGE_SET = new Set<string>(DISH_BADGE_VALUES);

function parseDishExtraPhotos(raw: unknown): DishExtraPhoto[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: DishExtraPhoto[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';
    if (!url) continue;
    out.push({
      url,
      caption: cleanL(obj.caption as L, ''),
    });
  }
  return out.length > 0 ? out : undefined;
}

function parseDishAllergenTags(raw: unknown): L[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: L[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push({ en: item.trim() });
    } else if (item && typeof item === 'object') {
      const cleaned = cleanL(item as L, '');
      if (cleaned.en.length > 0) {
        out.push(cleaned);
      }
    }
  }
  return out.length > 0 ? out : undefined;
}

function mapAdminDishDoc(id: string, data: Record<string, unknown>): Dish {
  const nutritionRaw =
    data.nutrition && typeof data.nutrition === 'object'
      ? (data.nutrition as Record<string, unknown>)
      : {};
  const categoryId =
    typeof data.categoryId === 'string' && data.categoryId.trim().length > 0
      ? data.categoryId.trim()
      : undefined;
  const price =
    typeof data.price === 'number' && Number.isFinite(data.price) && data.price >= 0
      ? data.price
      : undefined;
  const currency =
    typeof data.currency === 'string' && data.currency.trim().length > 0
      ? data.currency.trim()
      : undefined;
  const showPrice =
    typeof data.showPrice === 'boolean' ? data.showPrice : undefined;
  const badges = Array.isArray(data.badges)
    ? data.badges.filter(
        (b): b is DishBadge => typeof b === 'string' && VALID_DISH_BADGE_SET.has(b)
      )
    : undefined;
  const isTodaysSpecial =
    typeof data.isTodaysSpecial === 'boolean' ? data.isTodaysSpecial : undefined;
  const extraPhotos = parseDishExtraPhotos(data.extraPhotos);
  const allergenTags = parseDishAllergenTags(data.allergenTags);

  return {
    id,
    name: cleanL(data.name as L, 'Untitled Dish'),
    description: cleanL(data.description as L, ''),
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    available: typeof data.available === 'boolean' ? data.available : true,
    order: typeof data.order === 'number' ? data.order : 0,
    createdAt: toEpochMs(data.createdAt),
    updatedAt: toEpochMs(data.updatedAt),
    nutrition: {
      calories: typeof nutritionRaw.calories === 'number' ? nutritionRaw.calories : 0,
      protein: typeof nutritionRaw.protein === 'number' ? nutritionRaw.protein : 0,
      carbs: typeof nutritionRaw.carbs === 'number' ? nutritionRaw.carbs : 0,
      fat: typeof nutritionRaw.fat === 'number' ? nutritionRaw.fat : 0,
      fiber: typeof nutritionRaw.fiber === 'number' ? nutritionRaw.fiber : 0,
      servingSize: cleanL(nutritionRaw.servingSize as L, ''),
    },
    benefitsSummary: cleanL(data.benefitsSummary as L, ''),
    benefitsPhotoUrl:
      typeof data.benefitsPhotoUrl === 'string' ? data.benefitsPhotoUrl : '',
    ...(categoryId !== undefined ? { categoryId } : {}),
    ...(price !== undefined ? { price } : {}),
    ...(currency !== undefined ? { currency } : {}),
    ...(showPrice !== undefined ? { showPrice } : {}),
    ...(badges && badges.length > 0 ? { badges } : {}),
    ...(isTodaysSpecial !== undefined ? { isTodaysSpecial } : {}),
    ...(extraPhotos !== undefined ? { extraPhotos } : {}),
    ...(allergenTags !== undefined ? { allergenTags } : {}),
  };
}

export function subscribeToAdminDishes(
  onData: (dishes: Dish[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'dishes';
  const q = query(collection(db, path), orderBy('order', 'asc'), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const dishes: Dish[] = snapshot.docs.map((docSnap) =>
        mapAdminDishDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onData(dishes);
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );
}

export function subscribeToCategories(
  onData: (categories: Category[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'categories';
  const q = query(collection(db, path), orderBy('order', 'asc'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const categories: Category[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: cleanL(data.name as L, 'Untitled Category'),
          description: data.description ? cleanL(data.description as L, '') : undefined,
          iconOrEmoji:
            typeof data.iconOrEmoji === 'string' ? data.iconOrEmoji : undefined,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          order: typeof data.order === 'number' ? data.order : 0,
          visible: typeof data.visible === 'boolean' ? data.visible : true,
          createdAt:
            typeof data.createdAt === 'number' ? data.createdAt : undefined,
          updatedAt:
            typeof data.updatedAt === 'number' ? data.updatedAt : undefined,
        };
      });
      onData(categories);
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );
}

// ============================================================================
// PART 7C: CATEGORIES MANAGER CRUD & SAFE DISH RESOLUTION
// ============================================================================

export async function saveCategory(params: {
  id?: string;
  name: L;
  description?: L;
  iconOrEmoji?: string;
  imageUrl?: string;
  visible: boolean;
  order: number;
  createdAt?: number;
}): Promise<string> {
  const now = Date.now();
  const isNew = !params.id;
  const catRef = params.id
    ? doc(db, 'categories', params.id)
    : doc(collection(db, 'categories'));
  const prevCatSnap = !isNew ? await getDoc(catRef).catch(() => null) : null;
  const prevImageUrl =
    prevCatSnap?.exists() && typeof prevCatSnap.data()?.imageUrl === 'string'
      ? prevCatSnap.data().imageUrl
      : '';

  const cleanedName = cleanL(params.name);
  const cleanedDesc = params.description ? cleanL(params.description) : undefined;
  const hasDesc =
    cleanedDesc &&
    (cleanedDesc.en.length > 0 ||
      Boolean(cleanedDesc.am) ||
      Boolean(cleanedDesc.om));
  const nextImageUrl = (params.imageUrl ?? '').trim();

  const payload: Record<string, unknown> = {
    name: cleanedName,
    ...(hasDesc ? { description: cleanedDesc } : {}),
    iconOrEmoji: (params.iconOrEmoji ?? '').trim().slice(0, 32),
    imageUrl: nextImageUrl,
    order: params.order,
    visible: Boolean(params.visible),
    createdAt: params.createdAt ?? now,
    updatedAt: now,
  };

  await adminBatchSave(
    (batch) => {
      batch.set(catRef, payload);
    },
    {
      action: isNew ? 'create' : 'update',
      entityType: 'category',
      entityId: catRef.id,
      summary: `${isNew ? 'Created' : 'Updated'} category "${cleanedName.en}"`,
    },
    `categories/${catRef.id}`
  );

  if (prevImageUrl && prevImageUrl !== nextImageUrl) {
    await cleanupOrphanedImages([prevImageUrl]);
  }

  return catRef.id;
}

export async function toggleCategoryVisibility(
  category: Category,
  visible: boolean
): Promise<void> {
  const now = Date.now();
  await adminBatchSave(
    (batch) => {
      batch.update(doc(db, 'categories', category.id), {
        visible,
        updatedAt: now,
      });
    },
    {
      action: 'toggle',
      entityType: 'category',
      entityId: category.id,
      summary: `${visible ? 'Showed' : 'Hid'} category "${category.name.en}" on customer menu`,
    },
    `categories/${category.id}`
  );
}

export async function reorderCategories(ordered: Category[]): Promise<void> {
  if (ordered.length === 0) return;
  const now = Date.now();
  await adminBatchSave(
    (batch) => {
      ordered.forEach((cat, idx) => {
        batch.update(doc(db, 'categories', cat.id), {
          order: idx + 1,
          updatedAt: now,
        });
      });
    },
    {
      action: 'reorder',
      entityType: 'category',
      entityId: 'categories',
      summary: `Reordered ${ordered.length} menu categories`,
    },
    'categories'
  );
}

export async function deleteCategoryWithResolution(params: {
  category: Category;
  resolution: 'move' | 'uncategorize';
  targetCategoryId?: string;
}): Promise<number> {
  assertAdminOnline();
  const { category, resolution, targetCategoryId } = params;

  if (resolution === 'move' && (!targetCategoryId || targetCategoryId === category.id)) {
    throw new Error('Please choose a valid target category to move dishes to.');
  }

  const dishesSnap = await getDocs(
    query(collection(db, 'dishes'), where('categoryId', '==', category.id), limit(200))
  );

  const now = Date.now();
  const affectedCount = dishesSnap.size;

  await adminBatchDelete(
    (batch) => {
      dishesSnap.docs.forEach((dishDoc) => {
        batch.update(doc(db, 'dishes', dishDoc.id), {
          categoryId:
            resolution === 'move' ? targetCategoryId! : deleteField(),
          updatedAt: now,
        });
      });
      batch.delete(doc(db, 'categories', category.id));
    },
    {
      action: 'delete',
      entityType: 'category',
      entityId: category.id,
      summary:
        affectedCount > 0
          ? `Deleted category "${category.name.en}" (${
              resolution === 'move'
                ? `moved ${affectedCount} dish(es) to another category`
                : `left ${affectedCount} dish(es) uncategorized`
            })`
          : `Deleted empty category "${category.name.en}"`,
    },
    `categories/${category.id}`
  );

  if (category.imageUrl) {
    await cleanupOrphanedImages([category.imageUrl]);
  }

  return affectedCount;
}

export function subscribeToCustomers(
  onData: (customers: UserProfile[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'users';
  const q = query(
    collection(db, path),
    orderBy('lastVisitAt', 'desc'),
    limit(300)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const customers: UserProfile[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          uid: docSnap.id,
          displayName: typeof data.displayName === 'string' ? data.displayName : '',
          email: typeof data.email === 'string' ? data.email : '',
          createdAt: toEpochMs(data.createdAt),
          lastVisitAt: toEpochMs(data.lastVisitAt),
          visitCount: typeof data.visitCount === 'number' ? data.visitCount : 0,
          isRegular: Boolean(data.isRegular),
        };
      });
      onData(customers);
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );
}

// ============================================================================
// PART 7D: DISH SUGGESTIONS, DISH BUNDLE EDITOR, DUPLICATE, BULK & DELETE
// ============================================================================

function clampLevel(val: unknown): HealthAspectLevel {
  const num = typeof val === 'number' ? Math.round(val) : 3;
  if (num <= 1) return 1;
  if (num === 2) return 2;
  if (num === 3) return 3;
  if (num === 4) return 4;
  return 5;
}

function normalizeSuggestionList(raw: unknown, fallback: L[]): L[] {
  if (!Array.isArray(raw)) return fallback;
  const cleaned = raw
    .filter((item): item is L => Boolean(item && typeof item === 'object'))
    .map((item) => cleanL(item))
    .filter((item) => item.en.length > 0);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function subscribeToDishSuggestions(
  onData: (suggestions: DishSuggestionsSettings) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'settings/dishSuggestions';
  return onSnapshot(
    doc(db, 'settings', 'dishSuggestions'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_DISH_SUGGESTIONS);
        return;
      }
      const data = snapshot.data();
      onData({
        healthAspects: normalizeSuggestionList(
          data.healthAspects,
          DEFAULT_DISH_SUGGESTIONS.healthAspects
        ),
        avoidConditions: normalizeSuggestionList(
          data.avoidConditions,
          DEFAULT_DISH_SUGGESTIONS.avoidConditions
        ),
      });
    },
    (error) => {
      onError?.(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

export async function saveDishSuggestions(
  data: DishSuggestionsSettings
): Promise<void> {
  const payload: DishSuggestionsSettings = {
    healthAspects: data.healthAspects
      .map((item) => cleanL(item))
      .filter((item) => item.en.length > 0)
      .slice(0, 40),
    avoidConditions: data.avoidConditions
      .map((item) => cleanL(item))
      .filter((item) => item.en.length > 0)
      .slice(0, 40),
  };

  await adminBatchSave(
    (batch) => {
      batch.set(doc(db, 'settings', 'dishSuggestions'), payload);
    },
    {
      action: 'update',
      entityType: 'dish',
      entityId: 'dishSuggestions',
      summary: `Updated editable dish suggestions (${payload.healthAspects.length} health aspects, ${payload.avoidConditions.length} avoid-with conditions)`,
    },
    'settings/dishSuggestions'
  );
}

export async function fetchDishBundle(dishId: string): Promise<DishBundle | null> {
  const dishPath = `dishes/${dishId}`;
  try {
    const [dishSnap, ingSnap, aspSnap, avoSnap] = await Promise.all([
      getDoc(doc(db, 'dishes', dishId)),
      getDocs(
        query(collection(db, 'dishes', dishId, 'ingredients'), orderBy('order', 'asc'), limit(100))
      ),
      getDocs(
        query(collection(db, 'dishes', dishId, 'healthAspects'), orderBy('order', 'asc'), limit(100))
      ),
      getDocs(
        query(collection(db, 'dishes', dishId, 'avoidWith'), orderBy('order', 'asc'), limit(100))
      ),
    ]);

    if (!dishSnap.exists()) {
      return null;
    }

    const dish = mapAdminDishDoc(dishSnap.id, dishSnap.data() as Record<string, unknown>);

    const ingredients: DishIngredient[] = ingSnap.docs.map((snap, idx) => {
      const d = snap.data();
      return {
        id: snap.id,
        name: cleanL(d.name as L, ''),
        description: cleanL(d.description as L, ''),
        photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : '',
        order: typeof d.order === 'number' ? d.order : idx + 1,
      };
    });

    const healthAspects: DishHealthAspect[] = aspSnap.docs.map((snap, idx) => {
      const d = snap.data();
      return {
        id: snap.id,
        aspect: cleanL(d.aspect as L, ''),
        level: clampLevel(d.level),
        explanation: cleanL(d.explanation as L, ''),
        photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : '',
        order: typeof d.order === 'number' ? d.order : idx + 1,
      };
    });

    const avoidWith: DishAvoidWith[] = avoSnap.docs.map((snap, idx) => {
      const d = snap.data();
      return {
        id: snap.id,
        condition: cleanL(d.condition as L, ''),
        reason: cleanL(d.reason as L, ''),
        photoUrl: typeof d.photoUrl === 'string' ? d.photoUrl : '',
        order: typeof d.order === 'number' ? d.order : idx + 1,
      };
    });

    return { dish, ingredients, healthAspects, avoidWith };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, dishPath);
  }
}

export function collectBundleImageUrls(bundle: {
  dish: Pick<Dish, 'photoUrl' | 'benefitsPhotoUrl' | 'extraPhotos'>;
  ingredients: Pick<DishIngredient, 'photoUrl'>[];
  healthAspects: Pick<DishHealthAspect, 'photoUrl'>[];
  avoidWith: Pick<DishAvoidWith, 'photoUrl'>[];
}): string[] {
  const urls = new Set<string>();
  const add = (raw?: string) => {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (trimmed) urls.add(trimmed);
  };
  add(bundle.dish.photoUrl);
  add(bundle.dish.benefitsPhotoUrl);
  (bundle.dish.extraPhotos ?? []).forEach((ep) => add(ep.url));
  bundle.ingredients.forEach((item) => add(item.photoUrl));
  bundle.healthAspects.forEach((item) => add(item.photoUrl));
  bundle.avoidWith.forEach((item) => add(item.photoUrl));
  return Array.from(urls);
}

function isManagedStoredAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    Boolean(trimmed) &&
    (isFirestoreImageRef(trimmed) || trimmed.includes('firebasestorage.googleapis.com'))
  );
}

async function cleanupOrphanedImages(candidateUrls: string[]): Promise<void> {
  const managed = Array.from(new Set(candidateUrls.filter(isManagedStoredAssetUrl)));
  if (managed.length === 0) return;

  try {
    const usageMap = await scanImageUsageMap();
    await Promise.all(
      managed.map(async (url) => {
        if (!usageMap.has(url)) {
          await deleteStoredImage(url);
        }
      })
    );
  } catch (err) {
    console.warn('Image cleanup check failed:', err);
  }
}

function clampMetric(value: number, max: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, Math.round(value * 10) / 10);
}

function buildDishFirestorePayload(
  dish: Omit<Dish, 'id' | 'createdAt' | 'updatedAt'> & { createdAt?: number },
  createdAt: number,
  updatedAt: number
): Record<string, unknown> {
  const cleanedExtraPhotos = (dish.extraPhotos ?? [])
    .filter((ep) => typeof ep.url === 'string' && ep.url.trim().length > 0)
    .slice(0, 20)
    .map((ep) => ({
      url: ep.url.trim(),
      caption: cleanL(ep.caption),
    }));

  const cleanedAllergens = (dish.allergenTags ?? [])
    .map((tag) => cleanL(tag))
    .filter((tag) => tag.en.length > 0)
    .slice(0, 30);

  const cleanedBadges = (dish.badges ?? []).filter((b) =>
    VALID_DISH_BADGE_SET.has(b)
  );

  const payload: Record<string, unknown> = {
    name: cleanL(dish.name),
    description: cleanL(dish.description),
    photoUrl: (dish.photoUrl ?? '').trim(),
    available: Boolean(dish.available),
    order: Math.max(0, Math.min(10000, Math.round(Number(dish.order) || 0))),
    createdAt,
    updatedAt,
    nutrition: {
      calories: clampMetric(dish.nutrition.calories, 10000),
      protein: clampMetric(dish.nutrition.protein, 1000),
      carbs: clampMetric(dish.nutrition.carbs, 1000),
      fat: clampMetric(dish.nutrition.fat, 1000),
      fiber: clampMetric(dish.nutrition.fiber, 1000),
      servingSize: cleanL(dish.nutrition.servingSize),
    },
    benefitsSummary: cleanL(dish.benefitsSummary),
    benefitsPhotoUrl: (dish.benefitsPhotoUrl ?? '').trim(),
    showPrice: Boolean(dish.showPrice),
    isTodaysSpecial: Boolean(dish.isTodaysSpecial),
  };

  if (typeof dish.categoryId === 'string' && dish.categoryId.trim()) {
    payload.categoryId = dish.categoryId.trim().slice(0, 128);
  }
  if (typeof dish.price === 'number' && Number.isFinite(dish.price) && dish.price >= 0) {
    payload.price = Math.min(1000000, Math.round(dish.price * 100) / 100);
  }
  if (typeof dish.currency === 'string' && dish.currency.trim()) {
    payload.currency = dish.currency.trim().slice(0, 12);
  }
  if (cleanedBadges.length > 0) {
    payload.badges = cleanedBadges.slice(0, 5);
  }
  if (cleanedExtraPhotos.length > 0) {
    payload.extraPhotos = cleanedExtraPhotos;
  }
  if (cleanedAllergens.length > 0) {
    payload.allergenTags = cleanedAllergens;
  }

  return payload;
}

const VALID_DOC_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function resolveSubDocRef(dishId: string, subcollection: string, rawId?: string) {
  if (rawId && VALID_DOC_ID_RE.test(rawId) && !rawId.startsWith('tmp-')) {
    return doc(db, 'dishes', dishId, subcollection, rawId);
  }
  return doc(collection(db, 'dishes', dishId, subcollection));
}

export interface SaveDishBundleParams {
  dishId?: string;
  dish: Omit<Dish, 'id' | 'createdAt' | 'updatedAt'> & { createdAt?: number };
  ingredients: DishIngredient[];
  healthAspects: DishHealthAspect[];
  avoidWith: DishAvoidWith[];
  deletedIngredientIds: string[];
  deletedHealthAspectIds: string[];
  deletedAvoidWithIds: string[];
  previousImageUrls: string[];
}

export async function saveDishBundle(params: SaveDishBundleParams): Promise<string> {
  assertAdminOnline();
  const isNew = !params.dishId;
  const dishRef = params.dishId
    ? doc(db, 'dishes', params.dishId)
    : doc(collection(db, 'dishes'));

  const now = Date.now();
  const createdAt = params.dish.createdAt && params.dish.createdAt > 0
    ? params.dish.createdAt
    : now;

  const dishPayload = buildDishFirestorePayload(params.dish, createdAt, now);

  const cleanIngredients = params.ingredients
    .map((item) => ({
      ...item,
      name: cleanL(item.name),
      description: cleanL(item.description),
      photoUrl: (item.photoUrl ?? '').trim(),
    }))
    .filter((item) => item.name.en.length > 0);

  const cleanAspects = params.healthAspects
    .map((item) => ({
      ...item,
      aspect: cleanL(item.aspect),
      explanation: cleanL(item.explanation),
      photoUrl: (item.photoUrl ?? '').trim(),
      level: clampLevel(item.level),
    }))
    .filter((item) => item.aspect.en.length > 0);

  const cleanAvoid = params.avoidWith
    .map((item) => ({
      ...item,
      condition: cleanL(item.condition),
      reason: cleanL(item.reason),
      photoUrl: (item.photoUrl ?? '').trim(),
    }))
    .filter((item) => item.condition.en.length > 0);

  await adminBatchSave(
    (batch) => {
      batch.set(dishRef, dishPayload);

      cleanIngredients.forEach((item, idx) => {
        const refDoc = resolveSubDocRef(dishRef.id, 'ingredients', item.id);
        batch.set(refDoc, {
          name: item.name,
          description: item.description,
          photoUrl: item.photoUrl,
          order: idx + 1,
        });
      });

      cleanAspects.forEach((item, idx) => {
        const refDoc = resolveSubDocRef(dishRef.id, 'healthAspects', item.id);
        batch.set(refDoc, {
          aspect: item.aspect,
          level: item.level,
          explanation: item.explanation,
          photoUrl: item.photoUrl,
          order: idx + 1,
        });
      });

      cleanAvoid.forEach((item, idx) => {
        const refDoc = resolveSubDocRef(dishRef.id, 'avoidWith', item.id);
        batch.set(refDoc, {
          condition: item.condition,
          reason: item.reason,
          photoUrl: item.photoUrl,
          order: idx + 1,
        });
      });

      params.deletedIngredientIds
        .filter((id) => VALID_DOC_ID_RE.test(id))
        .forEach((id) => {
          batch.delete(doc(db, 'dishes', dishRef.id, 'ingredients', id));
        });

      params.deletedHealthAspectIds
        .filter((id) => VALID_DOC_ID_RE.test(id))
        .forEach((id) => {
          batch.delete(doc(db, 'dishes', dishRef.id, 'healthAspects', id));
        });

      params.deletedAvoidWithIds
        .filter((id) => VALID_DOC_ID_RE.test(id))
        .forEach((id) => {
          batch.delete(doc(db, 'dishes', dishRef.id, 'avoidWith', id));
        });
    },
    {
      action: isNew ? 'create' : 'update',
      entityType: 'dish',
      entityId: dishRef.id,
      summary: `${isNew ? 'Created' : 'Updated'} dish "${cleanL(params.dish.name).en}" (${
        params.dish.available ? 'Available' : 'Hidden draft'
      })`,
    },
    `dishes/${dishRef.id}`
  );

  // Remove any previously saved images that were replaced or deleted
  const keptUrls = new Set(
    collectBundleImageUrls({
      dish: {
        photoUrl: String(dishPayload.photoUrl ?? ''),
        benefitsPhotoUrl: String(dishPayload.benefitsPhotoUrl ?? ''),
        extraPhotos: (dishPayload.extraPhotos as DishExtraPhoto[] | undefined) ?? [],
      },
      ingredients: cleanIngredients,
      healthAspects: cleanAspects,
      avoidWith: cleanAvoid,
    })
  );

  const removedUrls = params.previousImageUrls.filter((url) => !keptUrls.has(url));
  if (removedUrls.length > 0) {
    await cleanupOrphanedImages(removedUrls);
  }

  return dishRef.id;
}

export async function toggleDishAvailability(
  dish: Dish,
  available: boolean
): Promise<void> {
  const now = Date.now();
  await adminBatchSave(
    (batch) => {
      batch.update(doc(db, 'dishes', dish.id), {
        available,
        updatedAt: now,
      });
    },
    {
      action: 'toggle',
      entityType: 'dish',
      entityId: dish.id,
      summary: `${available ? 'Published' : 'Hid'} dish "${dish.name.en}" on customer menu`,
    },
    `dishes/${dish.id}`
  );
}

export async function reorderDishes(ordered: Dish[]): Promise<void> {
  if (ordered.length === 0) return;
  const now = Date.now();
  await adminBatchSave(
    (batch) => {
      ordered.forEach((dish, idx) => {
        batch.update(doc(db, 'dishes', dish.id), {
          order: idx + 1,
          updatedAt: now,
        });
      });
    },
    {
      action: 'reorder',
      entityType: 'dish',
      entityId: 'dishes',
      summary: `Reordered ${ordered.length} dishes`,
    },
    'dishes'
  );
}

export async function duplicateDish(
  sourceDishId: string,
  nextOrder: number
): Promise<string> {
  assertAdminOnline();
  const source = await fetchDishBundle(sourceDishId);
  if (!source) {
    throw new Error('Could not find the source dish to duplicate.');
  }

  const newDishRef = doc(collection(db, 'dishes'));
  const newDishId = newDishRef.id;
  const now = Date.now();
  const copySuffix = ' (Copy)';
  const baseNameEn = source.dish.name.en.trim() || 'Untitled Dish';
  const nextNameEn = `${baseNameEn.slice(0, 200 - copySuffix.length)}${copySuffix}`;

  // Re-upload every stored image under the duplicated dish's own path prefix
  const [newPhotoUrl, newBenefitsPhotoUrl, newExtraPhotos, newIngredients, newAspects, newAvoid] =
    await Promise.all([
      duplicateStoredImage(source.dish.photoUrl, `dishes/${newDishId}/main-${now}.webp`),
      duplicateStoredImage(
        source.dish.benefitsPhotoUrl,
        `dishes/${newDishId}/benefits-${now}.webp`
      ),
      Promise.all(
        (source.dish.extraPhotos ?? []).map(async (ep, idx) => ({
          url: await duplicateStoredImage(
            ep.url,
            `dishes/${newDishId}/extra-${idx + 1}-${now}.webp`
          ),
          caption: cleanL(ep.caption),
        }))
      ),
      Promise.all(
        source.ingredients.map(async (item, idx) => ({
          ...item,
          photoUrl: await duplicateStoredImage(
            item.photoUrl,
            `dishes/${newDishId}/ingredient-${idx + 1}-${now}.webp`
          ),
        }))
      ),
      Promise.all(
        source.healthAspects.map(async (item, idx) => ({
          ...item,
          photoUrl: await duplicateStoredImage(
            item.photoUrl,
            `dishes/${newDishId}/aspect-${idx + 1}-${now}.webp`
          ),
        }))
      ),
      Promise.all(
        source.avoidWith.map(async (item, idx) => ({
          ...item,
          photoUrl: await duplicateStoredImage(
            item.photoUrl,
            `dishes/${newDishId}/avoid-${idx + 1}-${now}.webp`
          ),
        }))
      ),
    ]);

  const clonedDishPayload = buildDishFirestorePayload(
    {
      ...source.dish,
      name: {
        ...source.dish.name,
        en: nextNameEn,
      },
      photoUrl: newPhotoUrl,
      benefitsPhotoUrl: newBenefitsPhotoUrl,
      extraPhotos: newExtraPhotos.filter((ep) => ep.url.length > 0),
      available: false, // Duplicate starts hidden until reviewed
      order: nextOrder,
    },
    now,
    now
  );

  await adminBatchSave(
    (batch) => {
      batch.set(newDishRef, clonedDishPayload);

      newIngredients.forEach((item, idx) => {
        const refDoc = doc(collection(db, 'dishes', newDishId, 'ingredients'));
        batch.set(refDoc, {
          name: cleanL(item.name, 'Ingredient'),
          description: cleanL(item.description),
          photoUrl: item.photoUrl,
          order: idx + 1,
        });
      });

      newAspects.forEach((item, idx) => {
        const refDoc = doc(collection(db, 'dishes', newDishId, 'healthAspects'));
        batch.set(refDoc, {
          aspect: cleanL(item.aspect, 'Health benefit'),
          level: clampLevel(item.level),
          explanation: cleanL(item.explanation),
          photoUrl: item.photoUrl,
          order: idx + 1,
        });
      });

      newAvoid.forEach((item, idx) => {
        const refDoc = doc(collection(db, 'dishes', newDishId, 'avoidWith'));
        batch.set(refDoc, {
          condition: cleanL(item.condition, 'Condition'),
          reason: cleanL(item.reason),
          photoUrl: item.photoUrl,
          order: idx + 1,
        });
      });
    },
    {
      action: 'create',
      entityType: 'dish',
      entityId: newDishId,
      summary: `Duplicated dish "${source.dish.name.en}" as "${nextNameEn}"`,
    },
    `dishes/${newDishId}`
  );

  return newDishId;
}

export interface DishDeletionSummary {
  dishCount: number;
  ingredientsCount: number;
  healthAspectsCount: number;
  avoidWithCount: number;
  extraPhotosCount: number;
  storedImagesCount: number;
}

export async function fetchDishDeletionSummary(
  dishes: Dish[]
): Promise<DishDeletionSummary> {
  const bundles = await Promise.all(dishes.map((d) => fetchDishBundle(d.id)));
  let ingredientsCount = 0;
  let healthAspectsCount = 0;
  let avoidWithCount = 0;
  let extraPhotosCount = 0;
  const imageUrls = new Set<string>();

  bundles.forEach((bundle, idx) => {
    const targetDish = bundle?.dish ?? dishes[idx];
    if (bundle) {
      ingredientsCount += bundle.ingredients.length;
      healthAspectsCount += bundle.healthAspects.length;
      avoidWithCount += bundle.avoidWith.length;
      collectBundleImageUrls(bundle).forEach((u) => {
        if (isManagedStoredAssetUrl(u)) imageUrls.add(u);
      });
    } else {
      if (isManagedStoredAssetUrl(targetDish.photoUrl)) imageUrls.add(targetDish.photoUrl);
      if (isManagedStoredAssetUrl(targetDish.benefitsPhotoUrl)) {
        imageUrls.add(targetDish.benefitsPhotoUrl);
      }
      (targetDish.extraPhotos ?? []).forEach((ep) => {
        if (isManagedStoredAssetUrl(ep.url)) imageUrls.add(ep.url);
      });
    }
    extraPhotosCount += (targetDish.extraPhotos ?? []).length;
  });

  return {
    dishCount: dishes.length,
    ingredientsCount,
    healthAspectsCount,
    avoidWithCount,
    extraPhotosCount,
    storedImagesCount: imageUrls.size,
  };
}

export async function deleteDishesWithSubItems(dishes: Dish[]): Promise<void> {
  assertAdminOnline();
  if (dishes.length === 0) return;

  const docRefsToDelete: ReturnType<typeof doc>[] = [];
  const imageUrlsToCheck = new Set<string>();

  await Promise.all(
    dishes.map(async (dish) => {
      const [ingSnap, aspSnap, avoSnap] = await Promise.all([
        getDocs(collection(db, 'dishes', dish.id, 'ingredients')),
        getDocs(collection(db, 'dishes', dish.id, 'healthAspects')),
        getDocs(collection(db, 'dishes', dish.id, 'avoidWith')),
      ]);

      if (dish.photoUrl) imageUrlsToCheck.add(dish.photoUrl);
      if (dish.benefitsPhotoUrl) imageUrlsToCheck.add(dish.benefitsPhotoUrl);
      (dish.extraPhotos ?? []).forEach((ep) => {
        if (ep.url) imageUrlsToCheck.add(ep.url);
      });

      ingSnap.docs.forEach((snap) => {
        const p = snap.data().photoUrl;
        if (typeof p === 'string' && p) imageUrlsToCheck.add(p);
        docRefsToDelete.push(snap.ref);
      });
      aspSnap.docs.forEach((snap) => {
        const p = snap.data().photoUrl;
        if (typeof p === 'string' && p) imageUrlsToCheck.add(p);
        docRefsToDelete.push(snap.ref);
      });
      avoSnap.docs.forEach((snap) => {
        const p = snap.data().photoUrl;
        if (typeof p === 'string' && p) imageUrlsToCheck.add(p);
        docRefsToDelete.push(snap.ref);
      });

      docRefsToDelete.push(doc(db, 'dishes', dish.id));
    })
  );

  // Commit in chunks safely under Firestore's 500-op batch limit
  const CHUNK_SIZE = 420;
  const summaryText =
    dishes.length === 1
      ? `Deleted dish "${dishes[0].name.en}" and all sub-items`
      : `Bulk deleted ${dishes.length} dishes and all sub-items`;

  for (let i = 0; i < docRefsToDelete.length; i += CHUNK_SIZE) {
    const chunk = docRefsToDelete.slice(i, i + CHUNK_SIZE);
    const isLastChunk = i + CHUNK_SIZE >= docRefsToDelete.length;
    const batch = writeBatch(db);
    chunk.forEach((refDoc) => batch.delete(refDoc));
    if (isLastChunk) {
      appendActivityToBatch(batch, {
        action: 'delete',
        entityType: 'dish',
        entityId: dishes.length === 1 ? dishes[0].id : 'bulk',
        summary: summaryText,
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        dishes.length === 1 ? `dishes/${dishes[0].id}` : 'dishes'
      );
    }
  }

  await cleanupOrphanedImages(Array.from(imageUrlsToCheck));
}

export async function bulkUpdateDishAvailability(
  dishes: Dish[],
  available: boolean
): Promise<void> {
  if (dishes.length === 0) return;
  const now = Date.now();
  await adminBatchSave(
    (batch) => {
      dishes.forEach((dish) => {
        batch.update(doc(db, 'dishes', dish.id), {
          available,
          updatedAt: now,
        });
      });
    },
    {
      action: 'toggle',
      entityType: 'dish',
      entityId: 'bulk',
      summary: `Bulk ${available ? 'showed' : 'hid'} ${dishes.length} dish(es) on customer menu`,
    },
    'dishes'
  );
}

export async function bulkUpdateDishCategory(
  dishes: Dish[],
  categoryId: string | null,
  categoryLabel: string
): Promise<void> {
  if (dishes.length === 0) return;
  const now = Date.now();
  await adminBatchSave(
    (batch) => {
      dishes.forEach((dish) => {
        batch.update(doc(db, 'dishes', dish.id), {
          categoryId: categoryId ? categoryId.slice(0, 128) : deleteField(),
          updatedAt: now,
        });
      });
    },
    {
      action: 'update',
      entityType: 'dish',
      entityId: 'bulk',
      summary: `Moved ${dishes.length} dish(es) to ${categoryLabel}`,
    },
    'dishes'
  );
}
