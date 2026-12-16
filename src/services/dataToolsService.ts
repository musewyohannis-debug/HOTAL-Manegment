import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import { defaultUiText } from '../config/defaultUiText';
import { db } from '../config/firebase';
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_BRANDING,
  DEFAULT_DISH_SUGGESTIONS,
  DEFAULT_HOTEL_INFO,
  DEFAULT_MEDIA,
  SAMPLE_DISH_BUNDLES,
} from '../data/sampleData';
import {
  DISH_BADGE_VALUES,
  type AiSettings,
  type BrandingSettings,
  type Category,
  type Dish,
  type DishAvoidWith,
  type DishBadge,
  type DishBundle,
  type DishHealthAspect,
  type DishIngredient,
  type DishSuggestionsSettings,
  type HealthAspectLevel,
  type HotelInfoSettings,
  type L,
  type MediaSettings,
  type UiTextMap,
} from '../types';
import {
  appendActivityToBatch,
  assertAdminOnline,
} from './activityLogger';
import { cleanL, fetchDishBundle } from './adminService';
import { OperationType, handleFirestoreError } from './firestoreErrors';

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_BADGE_SET = new Set<string>(DISH_BADGE_VALUES);

function sanitizeId(raw: unknown, prefix: string, index: number): string {
  if (typeof raw === 'string' && VALID_ID_RE.test(raw.trim())) {
    return raw.trim();
  }
  return `${prefix}-${Date.now()}-${index + 1}`;
}

function clampLevel(val: unknown): HealthAspectLevel {
  const num = typeof val === 'number' ? Math.round(val) : 3;
  if (num <= 1) return 1;
  if (num === 2) return 2;
  if (num === 3) return 3;
  if (num === 4) return 4;
  return 5;
}

function clampMetric(value: unknown, max: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.round(n * 10) / 10);
}

// ============================================================================
// 1. SAMPLE DATA IMPORTER (non-destructive, adds hidden copies)
// ============================================================================

export async function importSampleDishesAsHidden(): Promise<{
  importedCount: number;
}> {
  assertAdminOnline();

  const existingSnap = await getDocs(query(collection(db, 'dishes'), limit(200)));
  let maxOrder = 0;
  existingSnap.docs.forEach((d) => {
    const ord = d.data().order;
    if (typeof ord === 'number' && ord > maxOrder) {
      maxOrder = ord;
    }
  });

  const now = Date.now();
  const operations: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  SAMPLE_DISH_BUNDLES.forEach((sample, idx) => {
    const newDishRef = doc(collection(db, 'dishes'));
    const order = maxOrder + idx + 1;

    const dishPayload: Record<string, unknown> = {
      name: cleanL(sample.dish.name, 'Sample Dish'),
      description: cleanL(sample.dish.description),
      photoUrl: (sample.dish.photoUrl ?? '').slice(0, 2048),
      available: false, // Added as hidden copies so live menu is never disturbed
      order,
      createdAt: now,
      updatedAt: now,
      nutrition: {
        calories: clampMetric(sample.dish.nutrition.calories, 10000),
        protein: clampMetric(sample.dish.nutrition.protein, 1000),
        carbs: clampMetric(sample.dish.nutrition.carbs, 1000),
        fat: clampMetric(sample.dish.nutrition.fat, 1000),
        fiber: clampMetric(sample.dish.nutrition.fiber, 1000),
        servingSize: cleanL(sample.dish.nutrition.servingSize),
      },
      benefitsSummary: cleanL(sample.dish.benefitsSummary),
      benefitsPhotoUrl: (sample.dish.benefitsPhotoUrl ?? '').slice(0, 2048),
      showPrice: false,
      isTodaysSpecial: false,
    };

    operations.push((batch) => batch.set(newDishRef, dishPayload));

    sample.ingredients.forEach((ing, iIdx) => {
      const refDoc = doc(collection(db, 'dishes', newDishRef.id, 'ingredients'));
      operations.push((batch) =>
        batch.set(refDoc, {
          name: cleanL(ing.name, 'Ingredient'),
          description: cleanL(ing.description),
          photoUrl: (ing.photoUrl ?? '').slice(0, 2048),
          order: iIdx + 1,
        })
      );
    });

    sample.healthAspects.forEach((ha, hIdx) => {
      const refDoc = doc(collection(db, 'dishes', newDishRef.id, 'healthAspects'));
      operations.push((batch) =>
        batch.set(refDoc, {
          aspect: cleanL(ha.aspect, 'Health benefit'),
          level: clampLevel(ha.level),
          explanation: cleanL(ha.explanation),
          photoUrl: (ha.photoUrl ?? '').slice(0, 2048),
          order: hIdx + 1,
        })
      );
    });

    sample.avoidWith.forEach((aw, aIdx) => {
      const refDoc = doc(collection(db, 'dishes', newDishRef.id, 'avoidWith'));
      operations.push((batch) =>
        batch.set(refDoc, {
          condition: cleanL(aw.condition, 'Condition'),
          reason: cleanL(aw.reason),
          photoUrl: (aw.photoUrl ?? '').slice(0, 2048),
          order: aIdx + 1,
        })
      );
    });
  });

  const CHUNK_SIZE = 400;
  for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
    const chunk = operations.slice(i, i + CHUNK_SIZE);
    const isLast = i + CHUNK_SIZE >= operations.length;
    const batch = writeBatch(db);
    chunk.forEach((fn) => fn(batch));
    if (isLast) {
      appendActivityToBatch(batch, {
        action: 'import',
        entityType: 'data',
        entityId: 'sample-dishes',
        summary: `Imported ${SAMPLE_DISH_BUNDLES.length} sample dishes as hidden drafts`,
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'dishes');
    }
  }

  return { importedCount: SAMPLE_DISH_BUNDLES.length };
}

// ============================================================================
// 2. BACKUP EXPORT & IMPORT (NO customer personal data; URLs preserved)
// ============================================================================

export interface CatalogBackupSettings {
  branding?: BrandingSettings;
  hotelInfo?: HotelInfoSettings;
  uiText?: { entries: UiTextMap };
  media?: MediaSettings;
  ai?: AiSettings;
  dishSuggestions?: DishSuggestionsSettings;
}

export interface CatalogBackupPayload {
  version: 1;
  app: 'hotel-digital-menu';
  exportedAt: string;
  exportedAtMs: number;
  settings: CatalogBackupSettings;
  categories: Category[];
  dishes: DishBundle[];
}

export async function exportCatalogBackup(): Promise<CatalogBackupPayload> {
  assertAdminOnline();

  const [
    brandingSnap,
    hotelInfoSnap,
    uiTextSnap,
    mediaSnap,
    aiSnap,
    suggestionsSnap,
    categoriesSnap,
    dishesSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'settings', 'branding')),
    getDoc(doc(db, 'settings', 'hotelInfo')),
    getDoc(doc(db, 'settings', 'uiText')),
    getDoc(doc(db, 'settings', 'media')),
    getDoc(doc(db, 'settings', 'ai')),
    getDoc(doc(db, 'settings', 'dishSuggestions')),
    getDocs(query(collection(db, 'categories'), orderBy('order', 'asc'), limit(100))),
    getDocs(query(collection(db, 'dishes'), orderBy('order', 'asc'), limit(200))),
  ]);

  const settings: CatalogBackupSettings = {};
  if (brandingSnap.exists()) {
    settings.branding = brandingSnap.data() as BrandingSettings;
  }
  if (hotelInfoSnap.exists()) {
    settings.hotelInfo = hotelInfoSnap.data() as HotelInfoSettings;
  }
  if (uiTextSnap.exists()) {
    const raw = uiTextSnap.data();
    settings.uiText = {
      entries:
        raw.entries && typeof raw.entries === 'object'
          ? (raw.entries as UiTextMap)
          : {},
    };
  }
  if (mediaSnap.exists()) {
    settings.media = mediaSnap.data() as MediaSettings;
  }
  if (aiSnap.exists()) {
    settings.ai = aiSnap.data() as AiSettings;
  }
  if (suggestionsSnap.exists()) {
    settings.dishSuggestions = suggestionsSnap.data() as DishSuggestionsSettings;
  }

  const categories: Category[] = categoriesSnap.docs.map((snap, idx) => {
    const d = snap.data();
    return {
      id: snap.id,
      name: cleanL(d.name as L, 'Category'),
      ...(d.description ? { description: cleanL(d.description as L) } : {}),
      ...(typeof d.iconOrEmoji === 'string' && d.iconOrEmoji
        ? { iconOrEmoji: d.iconOrEmoji }
        : {}),
      ...(typeof d.imageUrl === 'string' && d.imageUrl ? { imageUrl: d.imageUrl } : {}),
      order: typeof d.order === 'number' ? d.order : idx + 1,
      visible: typeof d.visible === 'boolean' ? d.visible : true,
      ...(typeof d.createdAt === 'number' ? { createdAt: d.createdAt } : {}),
      ...(typeof d.updatedAt === 'number' ? { updatedAt: d.updatedAt } : {}),
    };
  });

  const bundleResults = await Promise.all(
    dishesSnap.docs.map((dishDoc) => fetchDishBundle(dishDoc.id))
  );
  const dishes = bundleResults.filter((b): b is DishBundle => b !== null);

  const now = Date.now();
  return {
    version: 1,
    app: 'hotel-digital-menu',
    exportedAt: new Date(now).toISOString(),
    exportedAtMs: now,
    settings,
    categories,
    dishes,
  };
}

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  payload?: CatalogBackupPayload;
}

function isValidLocalizedObject(raw: unknown): raw is L {
  return (
    Boolean(raw) &&
    typeof raw === 'object' &&
    typeof (raw as Partial<L>).en === 'string'
  );
}

function clampL(raw: L, maxLen: number, fallbackEn = ''): L {
  const cleaned = cleanL(raw, fallbackEn);
  return {
    en: cleaned.en.slice(0, maxLen),
    ...(cleaned.am ? { am: cleaned.am.slice(0, maxLen) } : {}),
    ...(cleaned.om ? { om: cleaned.om.slice(0, maxLen) } : {}),
  };
}

export function parseAndValidateBackup(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, errors: ['The uploaded file is not valid JSON.'] };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, errors: ['Backup root must be a JSON object.'] };
  }

  const root = parsed as Record<string, unknown>;
  const errors: string[] = [];

  if (root.version !== 1) {
    errors.push('Unsupported or missing backup "version" (expected 1).');
  }

  if (!root.settings || typeof root.settings !== 'object' || Array.isArray(root.settings)) {
    errors.push('Missing or invalid "settings" object.');
  }

  if (!Array.isArray(root.categories)) {
    errors.push('Missing or invalid "categories" array.');
  }

  if (!Array.isArray(root.dishes)) {
    errors.push('Missing or invalid "dishes" array.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const rawSettings = root.settings as Record<string, unknown>;
  const settings: CatalogBackupSettings = {};

  if (rawSettings.branding !== undefined) {
    const b = rawSettings.branding as Record<string, unknown>;
    if (!b || typeof b !== 'object' || !isValidLocalizedObject(b.hotelName) || !b.hotelName.en.trim()) {
      errors.push('settings.branding is invalid (missing hotelName.en).');
    } else {
      settings.branding = {
        hotelName: clampL(b.hotelName as L, 160, DEFAULT_BRANDING.hotelName.en),
        tagline: clampL(b.tagline as L, 300),
        welcomeMessage: clampL(b.welcomeMessage as L, 1500),
        logoUrl: typeof b.logoUrl === 'string' ? b.logoUrl.slice(0, 2048) : '',
        welcomeBackgroundUrl:
          typeof b.welcomeBackgroundUrl === 'string'
            ? b.welcomeBackgroundUrl.slice(0, 2048)
            : '',
        regularVisitThreshold: Math.max(
          1,
          Math.min(100, Math.round(Number(b.regularVisitThreshold) || 3))
        ),
        showGuestAuth: typeof b.showGuestAuth === 'boolean' ? b.showGuestAuth : true,
        defaultCurrency:
          typeof b.defaultCurrency === 'string' && b.defaultCurrency.trim()
            ? b.defaultCurrency.trim().slice(0, 12)
            : 'ETB',
      };
    }
  }

  if (rawSettings.hotelInfo !== undefined) {
    const h = rawSettings.hotelInfo as Record<string, unknown>;
    if (!h || typeof h !== 'object') {
      errors.push('settings.hotelInfo must be an object.');
    } else {
      const social =
        h.socialLinks && typeof h.socialLinks === 'object'
          ? (h.socialLinks as Record<string, unknown>)
          : {};
      settings.hotelInfo = {
        showOnCustomerSite: Boolean(h.showOnCustomerSite),
        address: clampL(h.address as L, 400),
        phone: typeof h.phone === 'string' ? h.phone.slice(0, 80) : '',
        email: typeof h.email === 'string' ? h.email.slice(0, 254) : '',
        website: typeof h.website === 'string' ? h.website.slice(0, 2048) : '',
        openingHours: clampL(h.openingHours as L, 1000),
        googleMapsUrl:
          typeof h.googleMapsUrl === 'string' ? h.googleMapsUrl.slice(0, 2048) : '',
        socialLinks: {
          facebook: typeof social.facebook === 'string' ? social.facebook.slice(0, 2048) : '',
          instagram: typeof social.instagram === 'string' ? social.instagram.slice(0, 2048) : '',
          tiktok: typeof social.tiktok === 'string' ? social.tiktok.slice(0, 2048) : '',
          telegram: typeof social.telegram === 'string' ? social.telegram.slice(0, 2048) : '',
          whatsapp: typeof social.whatsapp === 'string' ? social.whatsapp.slice(0, 2048) : '',
        },
        customLinks: Array.isArray(h.customLinks)
          ? h.customLinks
              .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
              .slice(0, 20)
              .map((item, idx) => ({
                id: sanitizeId(item.id, 'link', idx),
                label: clampL(item.label as L, 120),
                url: typeof item.url === 'string' ? item.url.slice(0, 2048) : '',
              }))
          : [],
        footerText: clampL(h.footerText as L, 1000),
        gallery: Array.isArray(h.gallery)
          ? h.gallery
              .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
              .slice(0, 30)
              .map((item, idx) => ({
                id: sanitizeId(item.id, 'photo', idx),
                photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl.slice(0, 2048) : '',
                caption: clampL(item.caption as L, 400),
                order: typeof item.order === 'number' ? item.order : idx + 1,
              }))
          : [],
      };
    }
  }

  if (rawSettings.uiText !== undefined) {
    const u = rawSettings.uiText as Record<string, unknown>;
    const rawEntries =
      u && typeof u === 'object' && u.entries && typeof u.entries === 'object'
        ? (u.entries as Record<string, unknown>)
        : null;
    if (!rawEntries) {
      errors.push('settings.uiText must contain an "entries" map.');
    } else {
      const cleanedEntries: UiTextMap = {};
      Object.entries(rawEntries)
        .slice(0, 300)
        .forEach(([key, val]) => {
          if (isValidLocalizedObject(val) && val.en.trim()) {
            cleanedEntries[key] = clampL(val, 2000);
          }
        });
      settings.uiText = { entries: cleanedEntries };
    }
  }

  if (rawSettings.media !== undefined) {
    const m = rawSettings.media as Record<string, unknown>;
    if (!m || typeof m !== 'object') {
      errors.push('settings.media must be an object.');
    } else {
      settings.media = {
        choiceIngredientsImageUrl:
          typeof m.choiceIngredientsImageUrl === 'string'
            ? m.choiceIngredientsImageUrl.slice(0, 2048)
            : DEFAULT_MEDIA.choiceIngredientsImageUrl,
        choiceBenefitsImageUrl:
          typeof m.choiceBenefitsImageUrl === 'string'
            ? m.choiceBenefitsImageUrl.slice(0, 2048)
            : DEFAULT_MEDIA.choiceBenefitsImageUrl,
      };
    }
  }

  if (rawSettings.ai !== undefined) {
    const a = rawSettings.ai as Record<string, unknown>;
    if (!a || typeof a !== 'object' || !isValidLocalizedObject(a.assistantName) || !a.assistantName.en.trim()) {
      errors.push('settings.ai is invalid (missing assistantName.en).');
    } else {
      const rawLang = a.defaultLanguage;
      const defaultLanguage =
        rawLang === 'en' || rawLang === 'am' || rawLang === 'om' ? rawLang : 'en';
      settings.ai = {
        enabled: typeof a.enabled === 'boolean' ? a.enabled : true,
        assistantName: clampL(a.assistantName as L, 100, DEFAULT_AI_SETTINGS.assistantName.en),
        greeting: clampL(a.greeting as L, 1000),
        extraInstructions:
          typeof a.extraInstructions === 'string'
            ? a.extraInstructions.slice(0, 4000)
            : '',
        allowVoiceInput:
          typeof a.allowVoiceInput === 'boolean' ? a.allowVoiceInput : true,
        allowSpokenReplies:
          typeof a.allowSpokenReplies === 'boolean' ? a.allowSpokenReplies : true,
        defaultLanguage,
        maxMessageLength: Math.max(
          50,
          Math.min(2000, Math.round(Number(a.maxMessageLength) || 600))
        ),
      };
    }
  }

  if (rawSettings.dishSuggestions !== undefined) {
    const ds = rawSettings.dishSuggestions as Record<string, unknown>;
    if (!ds || typeof ds !== 'object' || !Array.isArray(ds.healthAspects) || !Array.isArray(ds.avoidConditions)) {
      errors.push('settings.dishSuggestions must contain healthAspects and avoidConditions arrays.');
    } else {
      settings.dishSuggestions = {
        healthAspects: ds.healthAspects
          .filter((item): item is L => isValidLocalizedObject(item) && item.en.trim().length > 0)
          .slice(0, 40)
          .map((item) => clampL(item, 200)),
        avoidConditions: ds.avoidConditions
          .filter((item): item is L => isValidLocalizedObject(item) && item.en.trim().length > 0)
          .slice(0, 40)
          .map((item) => clampL(item, 200)),
      };
    }
  }

  const rawCategories = root.categories as unknown[];
  const categories: Category[] = [];
  rawCategories.slice(0, 100).forEach((rawCat, idx) => {
    if (!rawCat || typeof rawCat !== 'object') {
      errors.push(`Category #${idx + 1} is not an object.`);
      return;
    }
    const c = rawCat as Record<string, unknown>;
    if (!isValidLocalizedObject(c.name) || !c.name.en.trim()) {
      errors.push(`Category #${idx + 1} is missing name.en.`);
      return;
    }
    categories.push({
      id: sanitizeId(c.id, 'cat', idx),
      name: clampL(c.name as L, 160),
      ...(isValidLocalizedObject(c.description)
        ? { description: clampL(c.description as L, 600) }
        : {}),
      ...(typeof c.iconOrEmoji === 'string' && c.iconOrEmoji
        ? { iconOrEmoji: c.iconOrEmoji.slice(0, 32) }
        : {}),
      ...(typeof c.imageUrl === 'string' && c.imageUrl
        ? { imageUrl: c.imageUrl.slice(0, 2048) }
        : {}),
      order: typeof c.order === 'number' && c.order >= 0 ? Math.min(10000, c.order) : idx + 1,
      visible: typeof c.visible === 'boolean' ? c.visible : true,
      ...(typeof c.createdAt === 'number' && c.createdAt > 0
        ? { createdAt: c.createdAt }
        : {}),
      ...(typeof c.updatedAt === 'number' && c.updatedAt > 0
        ? { updatedAt: c.updatedAt }
        : {}),
    });
  });

  const rawDishes = root.dishes as unknown[];
  const dishes: DishBundle[] = [];
  rawDishes.slice(0, 200).forEach((rawBundle, idx) => {
    if (!rawBundle || typeof rawBundle !== 'object') {
      errors.push(`Dish #${idx + 1} must be a DishBundle object.`);
      return;
    }
    const b = rawBundle as Record<string, unknown>;
    const rawDish = (b.dish && typeof b.dish === 'object' ? b.dish : b) as Record<
      string,
      unknown
    >;

    if (!isValidLocalizedObject(rawDish.name) || !rawDish.name.en.trim()) {
      errors.push(`Dish #${idx + 1} is missing dish.name.en.`);
      return;
    }

    const dishId = sanitizeId(rawDish.id, 'dish', idx);
    const now = Date.now();
    const rawNutr =
      rawDish.nutrition && typeof rawDish.nutrition === 'object'
        ? (rawDish.nutrition as Record<string, unknown>)
        : {};

    const dish: Dish = {
      id: dishId,
      name: clampL(rawDish.name as L, 200),
      description: clampL(rawDish.description as L, 1500),
      photoUrl: typeof rawDish.photoUrl === 'string' ? rawDish.photoUrl.slice(0, 2048) : '',
      available: typeof rawDish.available === 'boolean' ? rawDish.available : false,
      order: typeof rawDish.order === 'number' && rawDish.order >= 0 ? Math.min(10000, rawDish.order) : idx + 1,
      createdAt:
        typeof rawDish.createdAt === 'number' && rawDish.createdAt > 0
          ? rawDish.createdAt
          : now,
      updatedAt:
        typeof rawDish.updatedAt === 'number' && rawDish.updatedAt > 0
          ? rawDish.updatedAt
          : now,
      nutrition: {
        calories: clampMetric(rawNutr.calories, 10000),
        protein: clampMetric(rawNutr.protein, 1000),
        carbs: clampMetric(rawNutr.carbs, 1000),
        fat: clampMetric(rawNutr.fat, 1000),
        fiber: clampMetric(rawNutr.fiber, 1000),
        servingSize: clampL(rawNutr.servingSize as L, 120),
      },
      benefitsSummary: clampL(rawDish.benefitsSummary as L, 2500),
      benefitsPhotoUrl:
        typeof rawDish.benefitsPhotoUrl === 'string'
          ? rawDish.benefitsPhotoUrl.slice(0, 2048)
          : '',
      ...(typeof rawDish.categoryId === 'string' && rawDish.categoryId.trim()
        ? { categoryId: rawDish.categoryId.trim().slice(0, 128) }
        : {}),
      ...(typeof rawDish.price === 'number' && Number.isFinite(rawDish.price) && rawDish.price >= 0
        ? { price: Math.min(1000000, Math.round(rawDish.price * 100) / 100) }
        : {}),
      ...(typeof rawDish.currency === 'string' && rawDish.currency.trim()
        ? { currency: rawDish.currency.trim().slice(0, 12) }
        : {}),
      ...(typeof rawDish.showPrice === 'boolean' ? { showPrice: rawDish.showPrice } : {}),
      ...(Array.isArray(rawDish.badges)
        ? {
            badges: rawDish.badges.filter(
              (badge): badge is DishBadge =>
                typeof badge === 'string' && VALID_BADGE_SET.has(badge)
            ).slice(0, 5),
          }
        : {}),
      ...(typeof rawDish.isTodaysSpecial === 'boolean'
        ? { isTodaysSpecial: rawDish.isTodaysSpecial }
        : {}),
      ...(Array.isArray(rawDish.extraPhotos)
        ? {
            extraPhotos: rawDish.extraPhotos
              .filter(
                (ep): ep is Record<string, unknown> =>
                  Boolean(ep && typeof ep === 'object' && typeof (ep as Record<string, unknown>).url === 'string')
              )
              .slice(0, 20)
              .map((ep) => ({
                url: String(ep.url).slice(0, 2048),
                caption: clampL(ep.caption as L, 1000),
              })),
          }
        : {}),
      ...(Array.isArray(rawDish.allergenTags)
        ? {
            allergenTags: rawDish.allergenTags
              .filter((t): t is L => isValidLocalizedObject(t) && t.en.trim().length > 0)
              .slice(0, 30)
              .map((t) => clampL(t, 120)),
          }
        : {}),
    };

    const ingredients: DishIngredient[] = Array.isArray(b.ingredients)
      ? b.ingredients
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item && typeof item === 'object' && isValidLocalizedObject((item as Record<string, unknown>).name) && ((item as Record<string, unknown>).name as L).en.trim().length > 0)
          )
          .slice(0, 100)
          .map((item, iIdx) => ({
            id: sanitizeId(item.id, 'ing', iIdx),
            name: clampL(item.name as L, 200),
            description: clampL(item.description as L, 1200),
            photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl.slice(0, 2048) : '',
            order: typeof item.order === 'number' ? item.order : iIdx + 1,
          }))
      : [];

    const healthAspects: DishHealthAspect[] = Array.isArray(b.healthAspects)
      ? b.healthAspects
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item && typeof item === 'object' && isValidLocalizedObject((item as Record<string, unknown>).aspect) && ((item as Record<string, unknown>).aspect as L).en.trim().length > 0)
          )
          .slice(0, 100)
          .map((item, hIdx) => ({
            id: sanitizeId(item.id, 'ha', hIdx),
            aspect: clampL(item.aspect as L, 200),
            level: clampLevel(item.level),
            explanation: clampL(item.explanation as L, 1500),
            photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl.slice(0, 2048) : '',
            order: typeof item.order === 'number' ? item.order : hIdx + 1,
          }))
      : [];

    const avoidWith: DishAvoidWith[] = Array.isArray(b.avoidWith)
      ? b.avoidWith
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item && typeof item === 'object' && isValidLocalizedObject((item as Record<string, unknown>).condition) && ((item as Record<string, unknown>).condition as L).en.trim().length > 0)
          )
          .slice(0, 100)
          .map((item, aIdx) => ({
            id: sanitizeId(item.id, 'aw', aIdx),
            condition: clampL(item.condition as L, 200),
            reason: clampL(item.reason as L, 1500),
            photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl.slice(0, 2048) : '',
            order: typeof item.order === 'number' ? item.order : aIdx + 1,
          }))
      : [];

    dishes.push({ dish, ingredients, healthAspects, avoidWith });
  });

  if (errors.length > 0) {
    return { valid: false, errors: errors.slice(0, 10) };
  }

  return {
    valid: true,
    errors: [],
    payload: {
      version: 1,
      app: 'hotel-digital-menu',
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : new Date().toISOString(),
      exportedAtMs: typeof root.exportedAtMs === 'number' ? root.exportedAtMs : Date.now(),
      settings,
      categories,
      dishes,
    },
  };
}

export interface BackupImportSummary {
  settingsKeys: string[];
  categoriesAdded: number;
  categoriesUpdated: number;
  categoriesRemovedInReplace: number;
  dishesAdded: number;
  dishesUpdated: number;
  dishesRemovedInReplace: number;
  subItemsCount: number;
}

export async function computeBackupImportSummary(
  payload: CatalogBackupPayload
): Promise<BackupImportSummary> {
  const [catsSnap, dishesSnap] = await Promise.all([
    getDocs(query(collection(db, 'categories'), limit(100))),
    getDocs(query(collection(db, 'dishes'), limit(200))),
  ]);

  const existingCatIds = new Set(catsSnap.docs.map((d) => d.id));
  const existingDishIds = new Set(dishesSnap.docs.map((d) => d.id));

  const backupCatIds = new Set(payload.categories.map((c) => c.id));
  const backupDishIds = new Set(payload.dishes.map((b) => b.dish.id));

  let categoriesAdded = 0;
  let categoriesUpdated = 0;
  payload.categories.forEach((c) => {
    if (existingCatIds.has(c.id)) categoriesUpdated += 1;
    else categoriesAdded += 1;
  });

  let dishesAdded = 0;
  let dishesUpdated = 0;
  let subItemsCount = 0;
  payload.dishes.forEach((b) => {
    if (existingDishIds.has(b.dish.id)) dishesUpdated += 1;
    else dishesAdded += 1;
    subItemsCount +=
      b.ingredients.length + b.healthAspects.length + b.avoidWith.length;
  });

  let categoriesRemovedInReplace = 0;
  existingCatIds.forEach((id) => {
    if (!backupCatIds.has(id)) categoriesRemovedInReplace += 1;
  });

  let dishesRemovedInReplace = 0;
  existingDishIds.forEach((id) => {
    if (!backupDishIds.has(id)) dishesRemovedInReplace += 1;
  });

  const settingsKeys = Object.keys(payload.settings).filter(
    (k) => payload.settings[k as keyof CatalogBackupSettings] !== undefined
  );

  return {
    settingsKeys,
    categoriesAdded,
    categoriesUpdated,
    categoriesRemovedInReplace,
    dishesAdded,
    dishesUpdated,
    dishesRemovedInReplace,
    subItemsCount,
  };
}

export async function executeBackupImport(params: {
  payload: CatalogBackupPayload;
  mode: 'merge' | 'replace';
}): Promise<void> {
  assertAdminOnline();
  const { payload, mode } = params;
  const now = Date.now();

  const existingDishesSnap = await getDocs(query(collection(db, 'dishes'), limit(200)));
  const existingDishCreatedAt = new Map<string, unknown>();
  existingDishesSnap.docs.forEach((d) => {
    const cAt = d.data().createdAt;
    if (cAt !== undefined && cAt !== null) {
      existingDishCreatedAt.set(d.id, cAt);
    }
  });

  const existingCatsSnap = await getDocs(query(collection(db, 'categories'), limit(100)));

  const CHUNK_SIZE = 400;
  const deleteRefs: DocumentReference[] = [];

  // Phase 1: Collect & commit all deletions BEFORE writes so same-ID docs never collide in one batch
  if (mode === 'replace') {
    await Promise.all(
      existingDishesSnap.docs.map(async (dishDoc) => {
        const [ingSnap, aspSnap, avoSnap] = await Promise.all([
          getDocs(collection(db, 'dishes', dishDoc.id, 'ingredients')),
          getDocs(collection(db, 'dishes', dishDoc.id, 'healthAspects')),
          getDocs(collection(db, 'dishes', dishDoc.id, 'avoidWith')),
        ]);
        ingSnap.docs.forEach((s) => deleteRefs.push(s.ref));
        aspSnap.docs.forEach((s) => deleteRefs.push(s.ref));
        avoSnap.docs.forEach((s) => deleteRefs.push(s.ref));
        deleteRefs.push(dishDoc.ref);
      })
    );
    existingCatsSnap.docs.forEach((catDoc) => {
      deleteRefs.push(catDoc.ref);
    });
  } else {
    // In merge mode, clear existing sub-items for dishes being updated so subcollections match backup cleanly
    const incomingDishIds = new Set(payload.dishes.map((b) => b.dish.id));
    await Promise.all(
      existingDishesSnap.docs
        .filter((d) => incomingDishIds.has(d.id))
        .map(async (dishDoc) => {
          const [ingSnap, aspSnap, avoSnap] = await Promise.all([
            getDocs(collection(db, 'dishes', dishDoc.id, 'ingredients')),
            getDocs(collection(db, 'dishes', dishDoc.id, 'healthAspects')),
            getDocs(collection(db, 'dishes', dishDoc.id, 'avoidWith')),
          ]);
          ingSnap.docs.forEach((s) => deleteRefs.push(s.ref));
          aspSnap.docs.forEach((s) => deleteRefs.push(s.ref));
          avoSnap.docs.forEach((s) => deleteRefs.push(s.ref));
        })
    );
  }

  for (let i = 0; i < deleteRefs.length; i += CHUNK_SIZE) {
    const chunk = deleteRefs.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((refDoc) => batch.delete(refDoc));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'backup-import');
    }
  }

  // Phase 2: Build write batches where each dish and its subcollections stay atomic together
  type BatchOp = (batch: ReturnType<typeof writeBatch>) => void;
  const writeUnits: BatchOp[][] = [];

  if (payload.settings.branding) {
    writeUnits.push([
      (batch) => batch.set(doc(db, 'settings', 'branding'), payload.settings.branding!),
    ]);
  }
  if (payload.settings.hotelInfo) {
    writeUnits.push([
      (batch) => batch.set(doc(db, 'settings', 'hotelInfo'), payload.settings.hotelInfo!),
    ]);
  }
  if (payload.settings.uiText) {
    writeUnits.push([
      (batch) => batch.set(doc(db, 'settings', 'uiText'), payload.settings.uiText!),
    ]);
  }
  if (payload.settings.media) {
    writeUnits.push([
      (batch) => batch.set(doc(db, 'settings', 'media'), payload.settings.media!),
    ]);
  }
  if (payload.settings.ai) {
    writeUnits.push([
      (batch) => batch.set(doc(db, 'settings', 'ai'), payload.settings.ai!),
    ]);
  }
  if (payload.settings.dishSuggestions) {
    writeUnits.push([
      (batch) =>
        batch.set(
          doc(db, 'settings', 'dishSuggestions'),
          payload.settings.dishSuggestions!
        ),
    ]);
  }

  // Categories
  payload.categories.forEach((cat) => {
    const catPayload: Record<string, unknown> = {
      name: clampL(cat.name, 160),
      ...(cat.description ? { description: clampL(cat.description, 600) } : {}),
      iconOrEmoji: (cat.iconOrEmoji ?? '').slice(0, 32),
      imageUrl: (cat.imageUrl ?? '').slice(0, 2048),
      order: Math.max(0, Math.min(10000, Math.round(cat.order))),
      visible: cat.visible,
      createdAt: cat.createdAt ?? now,
      updatedAt: now,
    };
    writeUnits.push([(batch) => batch.set(doc(db, 'categories', cat.id), catPayload)]);
  });

  // Dishes + their subcollections grouped together
  payload.dishes.forEach((bundle) => {
    const d = bundle.dish;
    const preservedCreatedAt: unknown =
      mode === 'merge'
        ? existingDishCreatedAt.get(d.id) ?? (d.createdAt > 0 ? d.createdAt : now)
        : d.createdAt > 0
          ? d.createdAt
          : now;

    const dishPayload: Record<string, unknown> = {
      name: clampL(d.name, 200),
      description: clampL(d.description, 1500),
      photoUrl: (d.photoUrl ?? '').slice(0, 2048),
      available: Boolean(d.available),
      order: Math.max(0, Math.min(10000, Math.round(d.order))),
      createdAt: preservedCreatedAt,
      updatedAt: now,
      nutrition: {
        calories: clampMetric(d.nutrition.calories, 10000),
        protein: clampMetric(d.nutrition.protein, 1000),
        carbs: clampMetric(d.nutrition.carbs, 1000),
        fat: clampMetric(d.nutrition.fat, 1000),
        fiber: clampMetric(d.nutrition.fiber, 1000),
        servingSize: clampL(d.nutrition.servingSize, 120),
      },
      benefitsSummary: clampL(d.benefitsSummary, 2500),
      benefitsPhotoUrl: (d.benefitsPhotoUrl ?? '').slice(0, 2048),
      showPrice: Boolean(d.showPrice),
      isTodaysSpecial: Boolean(d.isTodaysSpecial),
      ...(d.categoryId ? { categoryId: d.categoryId } : {}),
      ...(typeof d.price === 'number' ? { price: d.price } : {}),
      ...(d.currency ? { currency: d.currency } : {}),
      ...(d.badges && d.badges.length > 0 ? { badges: d.badges } : {}),
      ...(d.extraPhotos && d.extraPhotos.length > 0
        ? { extraPhotos: d.extraPhotos }
        : {}),
      ...(d.allergenTags && d.allergenTags.length > 0
        ? { allergenTags: d.allergenTags }
        : {}),
    };

    const dishOps: BatchOp[] = [
      (batch) => batch.set(doc(db, 'dishes', d.id), dishPayload),
    ];

    bundle.ingredients.forEach((ing, idx) => {
      dishOps.push((batch) =>
        batch.set(doc(db, 'dishes', d.id, 'ingredients', ing.id), {
          name: clampL(ing.name, 200),
          description: clampL(ing.description, 1200),
          photoUrl: (ing.photoUrl ?? '').slice(0, 2048),
          order: idx + 1,
        })
      );
    });

    bundle.healthAspects.forEach((ha, idx) => {
      dishOps.push((batch) =>
        batch.set(doc(db, 'dishes', d.id, 'healthAspects', ha.id), {
          aspect: clampL(ha.aspect, 200),
          level: clampLevel(ha.level),
          explanation: clampL(ha.explanation, 1500),
          photoUrl: (ha.photoUrl ?? '').slice(0, 2048),
          order: idx + 1,
        })
      );
    });

    bundle.avoidWith.forEach((aw, idx) => {
      dishOps.push((batch) =>
        batch.set(doc(db, 'dishes', d.id, 'avoidWith', aw.id), {
          condition: clampL(aw.condition, 200),
          reason: clampL(aw.reason, 1500),
          photoUrl: (aw.photoUrl ?? '').slice(0, 2048),
          order: idx + 1,
        })
      );
    });

    if (dishOps.length <= CHUNK_SIZE) {
      writeUnits.push(dishOps);
    } else {
      // Oversized dish fallback: commit dish parent doc first, then sub-items in chunks
      writeUnits.push([dishOps[0]]);
      for (let k = 1; k < dishOps.length; k += CHUNK_SIZE) {
        writeUnits.push(dishOps.slice(k, k + CHUNK_SIZE));
      }
    }
  });

  const packedChunks: BatchOp[][] = [];
  let currentChunk: BatchOp[] = [];
  for (const unit of writeUnits) {
    if (currentChunk.length > 0 && currentChunk.length + unit.length > CHUNK_SIZE) {
      packedChunks.push(currentChunk);
      currentChunk = [];
    }
    currentChunk.push(...unit);
  }
  if (currentChunk.length > 0) {
    packedChunks.push(currentChunk);
  }

  if (packedChunks.length === 0) {
    const batch = writeBatch(db);
    appendActivityToBatch(batch, {
      action: 'import',
      entityType: 'data',
      entityId: 'backup-import',
      summary: `Ran empty backup import (${mode} mode)`,
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'backup-import');
    }
    return;
  }

  for (let i = 0; i < packedChunks.length; i += 1) {
    const chunk = packedChunks[i];
    const isLast = i === packedChunks.length - 1;
    const batch = writeBatch(db);
    chunk.forEach((fn) => fn(batch));
    if (isLast) {
      appendActivityToBatch(batch, {
        action: 'import',
        entityType: 'data',
        entityId: 'backup-import',
        summary: `Imported JSON backup (${mode} mode): ${payload.dishes.length} dish(es), ${payload.categories.length} category(ies)`,
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'backup-import');
    }
  }
}

// ============================================================================
// 3. TRANSLATION HELPER (SCAN MISSING + BATCH SAVE REVIEWED DRAFTS)
// ============================================================================

export type MissingTranslationScope = 'dish' | 'category' | 'uiText' | 'settings';

export type MissingTranslationTarget =
  | {
      kind: 'dishField';
      dishId: string;
      field: 'name' | 'description' | 'benefitsSummary' | 'servingSize';
    }
  | {
      kind: 'dishArrayField';
      dishId: string;
      field: 'allergenTags' | 'extraPhotos';
      index: number;
    }
  | {
      kind: 'dishSubItem';
      dishId: string;
      subcollection: 'ingredients' | 'healthAspects' | 'avoidWith';
      itemId: string;
      field: 'name' | 'description' | 'aspect' | 'explanation' | 'condition' | 'reason';
    }
  | {
      kind: 'categoryField';
      categoryId: string;
      field: 'name' | 'description';
    }
  | {
      kind: 'uiTextKey';
      key: string;
    }
  | {
      kind: 'settingField';
      docId: 'branding' | 'hotelInfo' | 'ai';
      field:
        | 'hotelName'
        | 'tagline'
        | 'welcomeMessage'
        | 'address'
        | 'openingHours'
        | 'footerText'
        | 'assistantName'
        | 'greeting';
    };

export interface MissingTranslationItem {
  id: string;
  scope: MissingTranslationScope;
  label: string;
  context: string;
  en: string;
  am: string;
  om: string;
  missingAm: boolean;
  missingOm: boolean;
  target: MissingTranslationTarget;
}

export async function scanMissingTranslations(): Promise<MissingTranslationItem[]> {
  assertAdminOnline();

  const [
    brandingSnap,
    hotelInfoSnap,
    uiTextSnap,
    aiSnap,
    categoriesSnap,
    dishesSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'settings', 'branding')),
    getDoc(doc(db, 'settings', 'hotelInfo')),
    getDoc(doc(db, 'settings', 'uiText')),
    getDoc(doc(db, 'settings', 'ai')),
    getDocs(query(collection(db, 'categories'), orderBy('order', 'asc'), limit(100))),
    getDocs(query(collection(db, 'dishes'), orderBy('order', 'asc'), limit(200))),
  ]);

  const items: MissingTranslationItem[] = [];

  const pushIfMissing = (params: {
    id: string;
    scope: MissingTranslationScope;
    label: string;
    context: string;
    value: L | undefined | null;
    target: MissingTranslationTarget;
  }) => {
    const en = typeof params.value?.en === 'string' ? params.value.en.trim() : '';
    if (!en) return;
    const am = typeof params.value?.am === 'string' ? params.value.am.trim() : '';
    const om = typeof params.value?.om === 'string' ? params.value.om.trim() : '';
    const missingAm = am.length === 0;
    const missingOm = om.length === 0;
    if (!missingAm && !missingOm) return;

    items.push({
      id: params.id,
      scope: params.scope,
      label: params.label,
      context: params.context,
      en,
      am,
      om,
      missingAm,
      missingOm,
      target: params.target,
    });
  };

  // 1. Dishes & subcollections
  const bundles = await Promise.all(
    dishesSnap.docs.map((d) => fetchDishBundle(d.id))
  );
  bundles.forEach((bundle) => {
    if (!bundle) return;
    const { dish, ingredients, healthAspects, avoidWith } = bundle;
    const dishTitle = dish.name.en || dish.id;

    pushIfMissing({
      id: `dish:${dish.id}:name`,
      scope: 'dish',
      label: `${dishTitle} — Dish Name`,
      context: 'Menu dish title',
      value: dish.name,
      target: { kind: 'dishField', dishId: dish.id, field: 'name' },
    });
    pushIfMissing({
      id: `dish:${dish.id}:description`,
      scope: 'dish',
      label: `${dishTitle} — Description`,
      context: 'Menu dish short description',
      value: dish.description,
      target: { kind: 'dishField', dishId: dish.id, field: 'description' },
    });
    pushIfMissing({
      id: `dish:${dish.id}:servingSize`,
      scope: 'dish',
      label: `${dishTitle} — Serving Size`,
      context: 'Nutrition serving size label',
      value: dish.nutrition.servingSize,
      target: { kind: 'dishField', dishId: dish.id, field: 'servingSize' },
    });
    pushIfMissing({
      id: `dish:${dish.id}:benefitsSummary`,
      scope: 'dish',
      label: `${dishTitle} — Benefits Summary`,
      context: 'Health benefits summary paragraph',
      value: dish.benefitsSummary,
      target: { kind: 'dishField', dishId: dish.id, field: 'benefitsSummary' },
    });

    (dish.allergenTags ?? []).forEach((tag, idx) => {
      pushIfMissing({
        id: `dish:${dish.id}:allergen:${idx}`,
        scope: 'dish',
        label: `${dishTitle} — Allergen Tag #${idx + 1}`,
        context: 'Food allergen notice label',
        value: tag,
        target: {
          kind: 'dishArrayField',
          dishId: dish.id,
          field: 'allergenTags',
          index: idx,
        },
      });
    });

    (dish.extraPhotos ?? []).forEach((ep, idx) => {
      pushIfMissing({
        id: `dish:${dish.id}:extraPhoto:${idx}`,
        scope: 'dish',
        label: `${dishTitle} — Extra Photo Caption #${idx + 1}`,
        context: 'Dish photo gallery caption',
        value: ep.caption,
        target: {
          kind: 'dishArrayField',
          dishId: dish.id,
          field: 'extraPhotos',
          index: idx,
        },
      });
    });

    ingredients.forEach((ing) => {
      pushIfMissing({
        id: `ing:${dish.id}:${ing.id}:name`,
        scope: 'dish',
        label: `${dishTitle} → Ingredient "${ing.name.en}" (Name)`,
        context: 'Dish ingredient name',
        value: ing.name,
        target: {
          kind: 'dishSubItem',
          dishId: dish.id,
          subcollection: 'ingredients',
          itemId: ing.id,
          field: 'name',
        },
      });
      pushIfMissing({
        id: `ing:${dish.id}:${ing.id}:description`,
        scope: 'dish',
        label: `${dishTitle} → Ingredient "${ing.name.en}" (Description)`,
        context: 'Dish ingredient description',
        value: ing.description,
        target: {
          kind: 'dishSubItem',
          dishId: dish.id,
          subcollection: 'ingredients',
          itemId: ing.id,
          field: 'description',
        },
      });
    });

    healthAspects.forEach((ha) => {
      pushIfMissing({
        id: `ha:${dish.id}:${ha.id}:aspect`,
        scope: 'dish',
        label: `${dishTitle} → Health Aspect "${ha.aspect.en}" (Title)`,
        context: 'Health benefit category title',
        value: ha.aspect,
        target: {
          kind: 'dishSubItem',
          dishId: dish.id,
          subcollection: 'healthAspects',
          itemId: ha.id,
          field: 'aspect',
        },
      });
      pushIfMissing({
        id: `ha:${dish.id}:${ha.id}:explanation`,
        scope: 'dish',
        label: `${dishTitle} → Health Aspect "${ha.aspect.en}" (Explanation)`,
        context: 'Health benefit explanation',
        value: ha.explanation,
        target: {
          kind: 'dishSubItem',
          dishId: dish.id,
          subcollection: 'healthAspects',
          itemId: ha.id,
          field: 'explanation',
        },
      });
    });

    avoidWith.forEach((aw) => {
      pushIfMissing({
        id: `aw:${dish.id}:${aw.id}:condition`,
        scope: 'dish',
        label: `${dishTitle} → Caution "${aw.condition.en}" (Condition)`,
        context: 'Health condition or allergy caution title',
        value: aw.condition,
        target: {
          kind: 'dishSubItem',
          dishId: dish.id,
          subcollection: 'avoidWith',
          itemId: aw.id,
          field: 'condition',
        },
      });
      pushIfMissing({
        id: `aw:${dish.id}:${aw.id}:reason`,
        scope: 'dish',
        label: `${dishTitle} → Caution "${aw.condition.en}" (Reason)`,
        context: 'Dietary caution explanation',
        value: aw.reason,
        target: {
          kind: 'dishSubItem',
          dishId: dish.id,
          subcollection: 'avoidWith',
          itemId: aw.id,
          field: 'reason',
        },
      });
    });
  });

  // 2. Categories
  categoriesSnap.docs.forEach((catDoc) => {
    const c = catDoc.data();
    const catName = (c.name as L | undefined)?.en || catDoc.id;
    pushIfMissing({
      id: `cat:${catDoc.id}:name`,
      scope: 'category',
      label: `Category "${catName}" — Name`,
      context: 'Menu category name',
      value: c.name as L,
      target: { kind: 'categoryField', categoryId: catDoc.id, field: 'name' },
    });
    pushIfMissing({
      id: `cat:${catDoc.id}:description`,
      scope: 'category',
      label: `Category "${catName}" — Description`,
      context: 'Menu category description',
      value: c.description as L,
      target: {
        kind: 'categoryField',
        categoryId: catDoc.id,
        field: 'description',
      },
    });
  });

  // 3. Settings (Branding, HotelInfo, AI)
  if (brandingSnap.exists()) {
    const b = brandingSnap.data();
    pushIfMissing({
      id: 'settings:branding:hotelName',
      scope: 'settings',
      label: 'Branding — Hotel Name',
      context: 'Hotel name',
      value: b.hotelName as L,
      target: { kind: 'settingField', docId: 'branding', field: 'hotelName' },
    });
    pushIfMissing({
      id: 'settings:branding:tagline',
      scope: 'settings',
      label: 'Branding — Tagline',
      context: 'Hotel menu tagline',
      value: b.tagline as L,
      target: { kind: 'settingField', docId: 'branding', field: 'tagline' },
    });
    pushIfMissing({
      id: 'settings:branding:welcomeMessage',
      scope: 'settings',
      label: 'Branding — Welcome Message',
      context: 'Welcome page greeting message',
      value: b.welcomeMessage as L,
      target: {
        kind: 'settingField',
        docId: 'branding',
        field: 'welcomeMessage',
      },
    });
  }

  if (hotelInfoSnap.exists()) {
    const h = hotelInfoSnap.data();
    pushIfMissing({
      id: 'settings:hotelInfo:address',
      scope: 'settings',
      label: 'Hotel Info — Address',
      context: 'Street address',
      value: h.address as L,
      target: { kind: 'settingField', docId: 'hotelInfo', field: 'address' },
    });
    pushIfMissing({
      id: 'settings:hotelInfo:openingHours',
      scope: 'settings',
      label: 'Hotel Info — Opening Hours',
      context: 'Restaurant opening hours',
      value: h.openingHours as L,
      target: {
        kind: 'settingField',
        docId: 'hotelInfo',
        field: 'openingHours',
      },
    });
    pushIfMissing({
      id: 'settings:hotelInfo:footerText',
      scope: 'settings',
      label: 'Hotel Info — Footer Text',
      context: 'Customer menu footer note',
      value: h.footerText as L,
      target: { kind: 'settingField', docId: 'hotelInfo', field: 'footerText' },
    });
  }

  if (aiSnap.exists()) {
    const a = aiSnap.data();
    pushIfMissing({
      id: 'settings:ai:assistantName',
      scope: 'settings',
      label: 'AI Assistant — Name',
      context: 'Dining assistant display name',
      value: a.assistantName as L,
      target: { kind: 'settingField', docId: 'ai', field: 'assistantName' },
    });
    pushIfMissing({
      id: 'settings:ai:greeting',
      scope: 'settings',
      label: 'AI Assistant — Greeting',
      context: 'Dining assistant welcome message',
      value: a.greeting as L,
      target: { kind: 'settingField', docId: 'ai', field: 'greeting' },
    });
  }

  // 4. Interface texts (`uiText` merged with `defaultUiText`)
  const rawUiText = uiTextSnap.exists() ? uiTextSnap.data() : {};
  const overrideMap: UiTextMap =
    rawUiText.entries && typeof rawUiText.entries === 'object'
      ? (rawUiText.entries as UiTextMap)
      : {};
  const allUiKeys = Array.from(
    new Set([...Object.keys(defaultUiText), ...Object.keys(overrideMap)])
  );

  allUiKeys.forEach((key) => {
    const merged: L = {
      en: overrideMap[key]?.en ?? defaultUiText[key]?.en ?? '',
      am: overrideMap[key]?.am ?? defaultUiText[key]?.am ?? '',
      om: overrideMap[key]?.om ?? defaultUiText[key]?.om ?? '',
    };
    pushIfMissing({
      id: `uiText:${key}`,
      scope: 'uiText',
      label: `Interface Text: ${key}`,
      context: `UI text label (${key})`,
      value: merged,
      target: { kind: 'uiTextKey', key },
    });
  });

  return items;
}

export async function saveReviewedTranslations(
  editedItems: MissingTranslationItem[]
): Promise<number> {
  assertAdminOnline();

  const itemsToApply = editedItems.filter(
    (item) =>
      (item.missingAm && item.am.trim().length > 0) ||
      (item.missingOm && item.om.trim().length > 0)
  );
  if (itemsToApply.length === 0) return 0;

  // Group edits per target Firestore document so we preserve existing fields & write atomically
  const dishUpdates = new Map<string, MissingTranslationItem[]>();
  const subUpdates = new Map<string, MissingTranslationItem[]>();
  const categoryUpdates = new Map<string, MissingTranslationItem[]>();
  const uiTextUpdates: MissingTranslationItem[] = [];
  const settingUpdates = new Map<'branding' | 'hotelInfo' | 'ai', MissingTranslationItem[]>();

  itemsToApply.forEach((item) => {
    const t = item.target;
    if (t.kind === 'dishField' || t.kind === 'dishArrayField') {
      const list = dishUpdates.get(t.dishId) ?? [];
      list.push(item);
      dishUpdates.set(t.dishId, list);
    } else if (t.kind === 'dishSubItem') {
      const key = `${t.dishId}::${t.subcollection}::${t.itemId}`;
      const list = subUpdates.get(key) ?? [];
      list.push(item);
      subUpdates.set(key, list);
    } else if (t.kind === 'categoryField') {
      const list = categoryUpdates.get(t.categoryId) ?? [];
      list.push(item);
      categoryUpdates.set(t.categoryId, list);
    } else if (t.kind === 'uiTextKey') {
      uiTextUpdates.push(item);
    } else if (t.kind === 'settingField') {
      const list = settingUpdates.get(t.docId) ?? [];
      list.push(item);
      settingUpdates.set(t.docId, list);
    }
  });

  const now = Date.now();
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  const mergeL = (existingRaw: unknown, item: MissingTranslationItem, maxLen = 2500): L => {
    const ex = (existingRaw && typeof existingRaw === 'object'
      ? existingRaw
      : {}) as Partial<L>;
    return clampL(
      {
        en: typeof ex.en === 'string' && ex.en.trim() ? ex.en : item.en,
        am: item.am.trim() || ex.am || '',
        om: item.om.trim() || ex.om || '',
      },
      maxLen
    );
  };

  // 1. Dishes
  await Promise.all(
    Array.from(dishUpdates.entries()).map(async ([dishId, list]) => {
      const snap = await getDoc(doc(db, 'dishes', dishId));
      if (!snap.exists()) return;
      const data = snap.data();
      const nextDish = { ...data, updatedAt: now } as Record<string, unknown>;
      const nextNutr = {
        ...((data.nutrition && typeof data.nutrition === 'object'
          ? data.nutrition
          : {}) as Record<string, unknown>),
      };

      list.forEach((item) => {
        if (item.target.kind === 'dishField') {
          if (item.target.field === 'servingSize') {
            nextNutr.servingSize = mergeL(nextNutr.servingSize, item, 120);
          } else {
            const dishMaxLen =
              item.target.field === 'name'
                ? 200
                : item.target.field === 'description'
                  ? 1500
                  : 2500;
            nextDish[item.target.field] = mergeL(
              nextDish[item.target.field],
              item,
              dishMaxLen
            );
          }
        } else if (item.target.kind === 'dishArrayField') {
          if (
            item.target.field === 'allergenTags' &&
            Array.isArray(nextDish.allergenTags)
          ) {
            const arr = [...(nextDish.allergenTags as unknown[])];
            if (arr[item.target.index] !== undefined) {
              arr[item.target.index] = mergeL(arr[item.target.index], item, 120);
              nextDish.allergenTags = arr;
            }
          } else if (
            item.target.field === 'extraPhotos' &&
            Array.isArray(nextDish.extraPhotos)
          ) {
            const arr = [...(nextDish.extraPhotos as Record<string, unknown>[])];
            const entry = arr[item.target.index];
            if (entry && typeof entry === 'object') {
              arr[item.target.index] = {
                ...entry,
                caption: mergeL(entry.caption, item, 1000),
              };
              nextDish.extraPhotos = arr;
            }
          }
        }
      });
      nextDish.nutrition = nextNutr;
      ops.push((batch) => batch.set(doc(db, 'dishes', dishId), nextDish));
    })
  );

  // 2. Dish sub-items
  await Promise.all(
    Array.from(subUpdates.entries()).map(async ([key, list]) => {
      const [dishId, subcollection, itemId] = key.split('::');
      const refDoc = doc(db, 'dishes', dishId, subcollection, itemId);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) return;
      const data = { ...snap.data() } as Record<string, unknown>;
      list.forEach((item) => {
        if (item.target.kind === 'dishSubItem') {
          const subMaxLen =
            item.target.field === 'name' ||
            item.target.field === 'aspect' ||
            item.target.field === 'condition'
              ? 200
              : item.target.field === 'description'
                ? 1200
                : 1500;
          data[item.target.field] = mergeL(data[item.target.field], item, subMaxLen);
        }
      });
      ops.push((batch) => batch.set(refDoc, data));
    })
  );

  // 3. Categories
  await Promise.all(
    Array.from(categoryUpdates.entries()).map(async ([categoryId, list]) => {
      const refDoc = doc(db, 'categories', categoryId);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) return;
      const data = { ...snap.data(), updatedAt: now } as Record<string, unknown>;
      list.forEach((item) => {
        if (item.target.kind === 'categoryField') {
          const catMaxLen = item.target.field === 'name' ? 160 : 600;
          data[item.target.field] = mergeL(data[item.target.field], item, catMaxLen);
        }
      });
      ops.push((batch) => batch.set(refDoc, data));
    })
  );

  // 4. Settings
  await Promise.all(
    Array.from(settingUpdates.entries()).map(async ([docId, list]) => {
      const refDoc = doc(db, 'settings', docId);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) return;
      const data = { ...snap.data() } as Record<string, unknown>;
      list.forEach((item) => {
        if (item.target.kind === 'settingField') {
          const settingMaxLenMap: Record<string, number> = {
            hotelName: 160,
            tagline: 300,
            welcomeMessage: 1500,
            address: 400,
            openingHours: 1000,
            footerText: 1000,
            assistantName: 100,
            greeting: 1000,
          };
          data[item.target.field] = mergeL(
            data[item.target.field],
            item,
            settingMaxLenMap[item.target.field] ?? 1500
          );
        }
      });
      ops.push((batch) => batch.set(refDoc, data));
    })
  );

  // 5. UiText
  if (uiTextUpdates.length > 0) {
    const uiSnap = await getDoc(doc(db, 'settings', 'uiText'));
    const raw = uiSnap.exists() ? uiSnap.data() : {};
    const entries: UiTextMap =
      raw.entries && typeof raw.entries === 'object'
        ? { ...(raw.entries as UiTextMap) }
        : {};
    uiTextUpdates.forEach((item) => {
      if (item.target.kind === 'uiTextKey') {
        const key = item.target.key;
        const base = entries[key] ?? defaultUiText[key] ?? { en: item.en };
        entries[key] = mergeL(base, item);
      }
    });
    ops.push((batch) => batch.set(doc(db, 'settings', 'uiText'), { entries }));
  }

  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const isLast = i + CHUNK_SIZE >= ops.length;
    const batch = writeBatch(db);
    chunk.forEach((fn) => fn(batch));
    if (isLast) {
      appendActivityToBatch(batch, {
        action: 'update',
        entityType: 'data',
        entityId: 'translations',
        summary: `Saved ${itemsToApply.length} reviewed Amharic/Afaan Oromo translation update(s)`,
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'translations');
    }
  }

  return itemsToApply.length;
}
