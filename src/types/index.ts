/**
 * ============================================================================
 * FIRESTORE & DOMAIN DATA SCHEMA
 * ============================================================================
 *
 * Localization primitive:
 *   L = { en: string; am?: string; om?: string }
 *   - "en" (English) is required.
 *   - "am" (Amharic) and "om" (Afaan Oromo) are optional; whenever missing or
 *     blank, the UI and services fall back to "en".
 *
 * Collections & Documents:
 *
 * 1. settings/branding
 *    - hotelName: L
 *    - tagline: L
 *    - welcomeMessage: L
 *    - logoUrl: string
 *    - welcomeBackgroundUrl: string
 *    - regularVisitThreshold: number (default: 3)
 *    - showGuestAuth?: boolean (default: true)
 *    - defaultCurrency?: string (default: "ETB")
 *
 * 1b. settings/hotelInfo
 *    - showOnCustomerSite: boolean
 *    - address: L
 *    - phone: string
 *    - email: string
 *    - website: string
 *    - openingHours: L
 *    - googleMapsUrl: string
 *    - socialLinks: { facebook, instagram, tiktok, telegram, whatsapp }
 *    - customLinks: Array<{ id, label: L, url }>
 *    - footerText: L
 *    - gallery: Array<{ id, photoUrl, caption: L, order }>
 *
 * 2. settings/uiText
 *    - entries: Record<string, L> (or top-level key -> L map)
 *      Overrides static UI labels, headings, buttons, placeholders, and
 *      disclaimers defined in `defaultUiText`.
 *
 * 3. settings/media
 *    - choiceIngredientsImageUrl: string
 *    - choiceBenefitsImageUrl: string
 *    (Additional decorative media slots are added in later parts.)
 *
 * 4. settings/ai
 *    - enabled: boolean (default: true)
 *    - assistantName: L
 *    - greeting: L
 *    - extraInstructions: string (hotel-specific guidance for the AI)
 *    - allowVoiceInput?: boolean (default: true)
 *    - allowSpokenReplies?: boolean (default: true)
 *    - defaultLanguage?: 'en' | 'am' | 'om' (default: 'en')
 *    - maxMessageLength?: number (default: 600)
 *
 * 4b. settings/dishSuggestions
 *    - healthAspects: L[] (editable quick-pick list for dish health aspects)
 *    - avoidConditions: L[] (editable quick-pick list for avoid-with conditions)
 *
 * 5. dishes/{dishId}
 *    - name: L
 *    - description: L
 *    - photoUrl: string
 *    - available: boolean
 *    - order: number
 *    - createdAt: number (epoch ms; normalized from Firestore Timestamp)
 *    - updatedAt: number (epoch ms; normalized from Firestore Timestamp)
 *    - nutrition: {
 *        calories: number,
 *        protein: number,
 *        carbs: number,
 *        fat: number,
 *        fiber: number,
 *        servingSize: L
 *      }
 *    - benefitsSummary: L
 *    - benefitsPhotoUrl: string
 *    - categoryId?: string
 *    - price?: number
 *    - currency?: string
 *    - showPrice?: boolean
 *    - badges?: Array<"new" | "chefsPick" | "fasting" | "spicy" | "vegetarian">
 *    - isTodaysSpecial?: boolean
 *    - extraPhotos?: Array<{ url: string; caption: L }>
 *    - allergenTags?: L[]
 *
 * 5b. categories/{categoryId}
 *    - name: L
 *    - description?: L
 *    - iconOrEmoji?: string
 *    - imageUrl?: string
 *    - order: number
 *    - visible: boolean
 *    - createdAt?: number
 *    - updatedAt?: number
 *
 * 6. dishes/{dishId}/ingredients/{id}
 *    - name: L
 *    - description: L
 *    - photoUrl: string
 *    - order: number
 *
 * 7. dishes/{dishId}/healthAspects/{id}
 *    - aspect: L (e.g. "Heart health")
 *    - level: number (1..5)
 *    - explanation: L
 *    - photoUrl: string
 *    - order: number
 *
 * 8. dishes/{dishId}/avoidWith/{id}
 *    - condition: L (e.g. "Diabetes")
 *    - reason: L
 *    - photoUrl: string
 *    - order: number
 *
 * 9. users/{uid}
 *    - displayName: string
 *    - email: string
 *    - createdAt: number (epoch ms)
 *    - lastVisitAt: number (epoch ms)
 *    - visitCount: number
 *    - isRegular: boolean
 *
 * 10. admins/{uid}
 *    - email: string
 *
 * 11. images/{imageId} (Firestore WebP image collection)
 *    - data: string (raw base64 WebP string)
 *    - mimeType: string
 *    - size: number (bytes)
 *    - width: number (px)
 *    - height: number (px)
 *    - path: string
 *    - createdAt: number (epoch ms)
 *
 * 12. activityLog/{logId} (Immutable admin audit log; admin read & create only)
 *    - actorUid: string
 *    - actorEmail: string
 *    - action: 'create' | 'update' | 'delete' | 'reorder' | 'toggle' | 'import' | 'auth'
 *    - entityType: 'dish' | 'category' | 'branding' | 'hotelInfo' | 'uiText' | 'media' | 'ai' | 'admin' | 'data'
 *    - entityId: string
 *    - summary: string
 *    - createdAt: number (epoch ms)
 *
 * 13. settings/adminSetup (One-time first-admin bootstrap lock sentinel)
 *    - initialized: true
 *    - initializedAt: number (epoch ms)
 * ============================================================================
 */

export type Language = 'en' | 'am' | 'om';

export type ThemeMode = 'light' | 'dark';

export interface L {
  en: string;
  am?: string;
  om?: string;
}

export interface BrandingSettings {
  hotelName: L;
  tagline: L;
  welcomeMessage: L;
  logoUrl: string;
  welcomeBackgroundUrl: string;
  regularVisitThreshold: number;
  showGuestAuth?: boolean;
  defaultCurrency?: string;
}

export interface HotelSocialLinks {
  facebook: string;
  instagram: string;
  tiktok: string;
  telegram: string;
  whatsapp: string;
}

export interface HotelCustomLink {
  id: string;
  label: L;
  url: string;
}

export interface HotelGalleryItem {
  id: string;
  photoUrl: string;
  caption: L;
  order: number;
}

export interface HotelInfoSettings {
  showOnCustomerSite: boolean;
  address: L;
  phone: string;
  email: string;
  website: string;
  openingHours: L;
  googleMapsUrl: string;
  socialLinks: HotelSocialLinks;
  customLinks: HotelCustomLink[];
  footerText: L;
  gallery: HotelGalleryItem[];
}

export type UiTextMap = Record<string, L>;

export interface MediaSettings {
  choiceIngredientsImageUrl: string;
  choiceBenefitsImageUrl: string;
}

export interface AiSettings {
  enabled: boolean;
  assistantName: L;
  greeting: L;
  extraInstructions: string;
  allowVoiceInput?: boolean;
  allowSpokenReplies?: boolean;
  defaultLanguage?: Language;
  maxMessageLength?: number;
}

export interface DishSuggestionsSettings {
  healthAspects: L[];
  avoidConditions: L[];
}

export interface DishNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  servingSize: L;
}

export type DishBadge =
  | 'new'
  | 'chefsPick'
  | 'fasting'
  | 'spicy'
  | 'vegetarian';

export const DISH_BADGE_VALUES: readonly DishBadge[] = [
  'new',
  'chefsPick',
  'fasting',
  'spicy',
  'vegetarian',
];

export interface DishExtraPhoto {
  url: string;
  caption: L;
}

export interface Dish {
  id: string;
  name: L;
  description: L;
  photoUrl: string;
  available: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
  nutrition: DishNutrition;
  benefitsSummary: L;
  benefitsPhotoUrl: string;
  categoryId?: string;
  price?: number;
  currency?: string;
  showPrice?: boolean;
  badges?: DishBadge[];
  isTodaysSpecial?: boolean;
  extraPhotos?: DishExtraPhoto[];
  allergenTags?: L[];
}

export interface DishIngredient {
  id: string;
  name: L;
  description: L;
  photoUrl: string;
  order: number;
}

export type HealthAspectLevel = 1 | 2 | 3 | 4 | 5;

export interface DishHealthAspect {
  id: string;
  aspect: L;
  level: HealthAspectLevel;
  explanation: L;
  photoUrl: string;
  order: number;
}

export interface DishAvoidWith {
  id: string;
  condition: L;
  reason: L;
  photoUrl: string;
  order: number;
}

export interface DishBundle {
  dish: Dish;
  ingredients: DishIngredient[];
  healthAspects: DishHealthAspect[];
  avoidWith: DishAvoidWith[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  createdAt: number;
  lastVisitAt: number;
  visitCount: number;
  isRegular: boolean;
}

export interface AdminRecord {
  uid: string;
  email: string;
  displayName?: string;
  addedAt?: number;
  addedBy?: string;
}

export interface AdminSetupStatus {
  initialized: boolean;
  initializedAt: number;
}

export interface Category {
  id: string;
  name: L;
  description?: L;
  iconOrEmoji?: string;
  imageUrl?: string;
  order: number;
  visible: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export type ActivityAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'reorder'
  | 'toggle'
  | 'import'
  | 'auth';

export type ActivityEntityType =
  | 'dish'
  | 'category'
  | 'branding'
  | 'hotelInfo'
  | 'uiText'
  | 'media'
  | 'ai'
  | 'admin'
  | 'data';

export interface ActivityLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  summary: string;
  createdAt: number;
}

export interface StoredImageDoc {
  id: string;
  data: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  path: string;
  createdAt: number;
  dataUrl?: string;
  sizeBytes?: number;
}
