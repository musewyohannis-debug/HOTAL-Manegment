import { doc, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';
import { defaultUiText } from '../config/defaultUiText';
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_BRANDING,
  DEFAULT_HOTEL_INFO,
  DEFAULT_MEDIA,
} from '../data/sampleData';
import type {
  AiSettings,
  BrandingSettings,
  HotelCustomLink,
  HotelGalleryItem,
  HotelInfoSettings,
  L,
  Language,
  MediaSettings,
  UiTextMap,
} from '../types';
import { OperationType, buildFirestoreError } from './firestoreErrors';

/**
 * Resolves a localized text object `{ en, am?, om? }` into a single string,
 * always falling back to English when the requested language is missing/blank.
 */
export function localize(value: L | undefined | null, language: Language): string {
  if (!value) return '';
  const localized = value[language];
  if (typeof localized === 'string' && localized.trim().length > 0) {
    return localized;
  }
  return value.en ?? '';
}

function normalizeL(raw: unknown, fallback: L): L {
  if (!raw || typeof raw !== 'object') return fallback;
  const candidate = raw as Partial<L>;
  const en = typeof candidate.en === 'string' && candidate.en.trim().length > 0
    ? candidate.en
    : fallback.en;
  return {
    en,
    ...(typeof candidate.am === 'string' && candidate.am.trim().length > 0
      ? { am: candidate.am }
      : fallback.am
        ? { am: fallback.am }
        : {}),
    ...(typeof candidate.om === 'string' && candidate.om.trim().length > 0
      ? { om: candidate.om }
      : fallback.om
        ? { om: fallback.om }
        : {}),
  };
}

export function subscribeToBranding(
  onData: (branding: BrandingSettings) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'settings/branding';
  return onSnapshot(
    doc(db, 'settings', 'branding'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_BRANDING);
        return;
      }
      const data = snapshot.data();
      onData({
        hotelName: normalizeL(data.hotelName, DEFAULT_BRANDING.hotelName),
        tagline: normalizeL(data.tagline, DEFAULT_BRANDING.tagline),
        welcomeMessage: normalizeL(data.welcomeMessage, DEFAULT_BRANDING.welcomeMessage),
        logoUrl:
          typeof data.logoUrl === 'string' && data.logoUrl.length > 0
            ? data.logoUrl
            : DEFAULT_BRANDING.logoUrl,
        welcomeBackgroundUrl:
          typeof data.welcomeBackgroundUrl === 'string'
            ? data.welcomeBackgroundUrl
            : DEFAULT_BRANDING.welcomeBackgroundUrl,
        regularVisitThreshold:
          typeof data.regularVisitThreshold === 'number' && data.regularVisitThreshold > 0
            ? data.regularVisitThreshold
            : DEFAULT_BRANDING.regularVisitThreshold,
        showGuestAuth:
          typeof data.showGuestAuth === 'boolean'
            ? data.showGuestAuth
            : DEFAULT_BRANDING.showGuestAuth ?? true,
        defaultCurrency:
          typeof data.defaultCurrency === 'string' &&
          data.defaultCurrency.trim().length > 0
            ? data.defaultCurrency.trim()
            : DEFAULT_BRANDING.defaultCurrency ?? 'ETB',
      });
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

export function subscribeToHotelInfo(
  onData: (hotelInfo: HotelInfoSettings) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'settings/hotelInfo';
  return onSnapshot(
    doc(db, 'settings', 'hotelInfo'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_HOTEL_INFO);
        return;
      }
      const data = snapshot.data();
      const socialRaw =
        data.socialLinks && typeof data.socialLinks === 'object'
          ? (data.socialLinks as Record<string, unknown>)
          : {};

      const customLinks: HotelCustomLink[] = Array.isArray(data.customLinks)
        ? data.customLinks
            .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
            .map((item, idx) => ({
              id: typeof item.id === 'string' && item.id ? item.id : `link-${idx + 1}`,
              label: normalizeL(item.label, { en: '' }),
              url: typeof item.url === 'string' ? item.url : '',
            }))
        : [];

      const gallery: HotelGalleryItem[] = Array.isArray(data.gallery)
        ? data.gallery
            .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
            .map((item, idx) => ({
              id: typeof item.id === 'string' && item.id ? item.id : `photo-${idx + 1}`,
              photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl : '',
              caption: normalizeL(item.caption, { en: '' }),
              order: typeof item.order === 'number' ? item.order : idx + 1,
            }))
            .sort((a, b) => a.order - b.order)
        : [];

      onData({
        showOnCustomerSite:
          typeof data.showOnCustomerSite === 'boolean'
            ? data.showOnCustomerSite
            : DEFAULT_HOTEL_INFO.showOnCustomerSite,
        address: normalizeL(data.address, DEFAULT_HOTEL_INFO.address),
        phone: typeof data.phone === 'string' ? data.phone : '',
        email: typeof data.email === 'string' ? data.email : '',
        website: typeof data.website === 'string' ? data.website : '',
        openingHours: normalizeL(data.openingHours, DEFAULT_HOTEL_INFO.openingHours),
        googleMapsUrl:
          typeof data.googleMapsUrl === 'string' ? data.googleMapsUrl : '',
        socialLinks: {
          facebook: typeof socialRaw.facebook === 'string' ? socialRaw.facebook : '',
          instagram: typeof socialRaw.instagram === 'string' ? socialRaw.instagram : '',
          tiktok: typeof socialRaw.tiktok === 'string' ? socialRaw.tiktok : '',
          telegram: typeof socialRaw.telegram === 'string' ? socialRaw.telegram : '',
          whatsapp: typeof socialRaw.whatsapp === 'string' ? socialRaw.whatsapp : '',
        },
        customLinks,
        footerText: normalizeL(data.footerText, DEFAULT_HOTEL_INFO.footerText),
        gallery,
      });
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

export function subscribeToUiText(
  onData: (uiText: UiTextMap) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'settings/uiText';
  return onSnapshot(
    doc(db, 'settings', 'uiText'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({});
        return;
      }
      const raw = snapshot.data();
      const source =
        raw.entries && typeof raw.entries === 'object'
          ? (raw.entries as Record<string, unknown>)
          : (raw as Record<string, unknown>);

      const normalized: UiTextMap = {};
      for (const [key, value] of Object.entries(source)) {
        if (value && typeof value === 'object' && 'en' in value) {
          const fallback = defaultUiText[key] ?? { en: String((value as Partial<L>).en ?? key) };
          normalized[key] = normalizeL(value, fallback);
        }
      }
      onData(normalized);
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

export function subscribeToMedia(
  onData: (media: MediaSettings) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'settings/media';
  return onSnapshot(
    doc(db, 'settings', 'media'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_MEDIA);
        return;
      }
      const data = snapshot.data();
      onData({
        choiceIngredientsImageUrl:
          typeof data.choiceIngredientsImageUrl === 'string' &&
          data.choiceIngredientsImageUrl.length > 0
            ? data.choiceIngredientsImageUrl
            : DEFAULT_MEDIA.choiceIngredientsImageUrl,
        choiceBenefitsImageUrl:
          typeof data.choiceBenefitsImageUrl === 'string' &&
          data.choiceBenefitsImageUrl.length > 0
            ? data.choiceBenefitsImageUrl
            : DEFAULT_MEDIA.choiceBenefitsImageUrl,
      });
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

export function subscribeToAiSettings(
  onData: (ai: AiSettings) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'settings/ai';
  return onSnapshot(
    doc(db, 'settings', 'ai'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_AI_SETTINGS);
        return;
      }
      const data = snapshot.data();
      const rawLang = data.defaultLanguage;
      const defaultLanguage =
        rawLang === 'en' || rawLang === 'am' || rawLang === 'om'
          ? rawLang
          : DEFAULT_AI_SETTINGS.defaultLanguage ?? 'en';
      const rawMaxLen = data.maxMessageLength;
      const maxMessageLength =
        typeof rawMaxLen === 'number' &&
        Number.isFinite(rawMaxLen) &&
        rawMaxLen >= 50 &&
        rawMaxLen <= 2000
          ? Math.round(rawMaxLen)
          : DEFAULT_AI_SETTINGS.maxMessageLength ?? 600;

      onData({
        enabled:
          typeof data.enabled === 'boolean' ? data.enabled : DEFAULT_AI_SETTINGS.enabled,
        assistantName: normalizeL(data.assistantName, DEFAULT_AI_SETTINGS.assistantName),
        greeting: normalizeL(data.greeting, DEFAULT_AI_SETTINGS.greeting),
        extraInstructions:
          typeof data.extraInstructions === 'string'
            ? data.extraInstructions
            : DEFAULT_AI_SETTINGS.extraInstructions,
        allowVoiceInput:
          typeof data.allowVoiceInput === 'boolean'
            ? data.allowVoiceInput
            : DEFAULT_AI_SETTINGS.allowVoiceInput ?? true,
        allowSpokenReplies:
          typeof data.allowSpokenReplies === 'boolean'
            ? data.allowSpokenReplies
            : DEFAULT_AI_SETTINGS.allowSpokenReplies ?? true,
        defaultLanguage,
        maxMessageLength,
      });
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

/**
 * Translates a UI text key using Firestore overrides first, then `defaultUiText`.
 */
export function resolveUiText(
  key: string,
  overrides: UiTextMap,
  language: Language
): string {
  const overrideEntry = overrides[key];
  if (overrideEntry) {
    const candidate = localize(overrideEntry, language);
    if (candidate) return candidate;
  }
  const defaultEntry = defaultUiText[key];
  if (defaultEntry) {
    return localize(defaultEntry, language);
  }
  return key;
}
