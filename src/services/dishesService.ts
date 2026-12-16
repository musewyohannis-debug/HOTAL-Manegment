import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { SAMPLE_DISH_BUNDLES } from '../data/sampleData';
import {
  DISH_BADGE_VALUES,
  type Category,
  type Dish,
  type DishAvoidWith,
  type DishBadge,
  type DishExtraPhoto,
  type DishHealthAspect,
  type DishIngredient,
  type HealthAspectLevel,
  type L,
} from '../types';
import { OperationType, buildFirestoreError } from './firestoreErrors';

const DISH_QUERY_LIMIT = 100;
const SUBCOLLECTION_LIMIT = 100;

function toEpochMs(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof value === 'object' && 'toMillis' in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return Date.now();
}

function toL(value: unknown, fallbackEn = ''): L {
  if (!value || typeof value !== 'object') return { en: fallbackEn };
  const raw = value as Partial<L>;
  return {
    en: typeof raw.en === 'string' ? raw.en : fallbackEn,
    ...(typeof raw.am === 'string' && raw.am.trim() ? { am: raw.am } : {}),
    ...(typeof raw.om === 'string' && raw.om.trim() ? { om: raw.om } : {}),
  };
}

const VALID_BADGE_SET = new Set<string>(DISH_BADGE_VALUES);

function parseExtraPhotos(raw: unknown): DishExtraPhoto[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const photos: DishExtraPhoto[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';
    if (!url) continue;
    photos.push({
      url,
      caption: toL(obj.caption, ''),
    });
  }
  return photos.length > 0 ? photos : undefined;
}

function parseAllergenTags(raw: unknown): L[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const tags: L[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      tags.push({ en: item.trim() });
    } else if (item && typeof item === 'object') {
      const parsed = toL(item, '');
      if (parsed.en.trim()) {
        tags.push(parsed);
      }
    }
  }
  return tags.length > 0 ? tags : undefined;
}

function mapDishDoc(id: string, data: Record<string, unknown>): Dish {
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
        (b): b is DishBadge => typeof b === 'string' && VALID_BADGE_SET.has(b)
      )
    : undefined;
  const isTodaysSpecial =
    typeof data.isTodaysSpecial === 'boolean' ? data.isTodaysSpecial : undefined;
  const extraPhotos = parseExtraPhotos(data.extraPhotos);
  const allergenTags = parseAllergenTags(data.allergenTags);

  return {
    id,
    name: toL(data.name, ''),
    description: toL(data.description, ''),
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
      servingSize: toL(nutritionRaw.servingSize, ''),
    },
    benefitsSummary: toL(data.benefitsSummary, ''),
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

export function formatDishPrice(
  dish: Pick<Dish, 'price' | 'currency' | 'showPrice'>,
  defaultCurrency = 'ETB'
): string | null {
  if (dish.showPrice !== true || typeof dish.price !== 'number' || !Number.isFinite(dish.price)) {
    return null;
  }
  const currency = (dish.currency || defaultCurrency || 'ETB').trim();
  const formattedNumber = Number.isInteger(dish.price)
    ? dish.price.toLocaleString()
    : dish.price.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `${formattedNumber} ${currency}`;
}

export function subscribeToVisibleCategories(
  onData: (categories: Category[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'categories';
  const categoriesQuery = query(
    collection(db, path),
    orderBy('order', 'asc'),
    limit(100)
  );

  return onSnapshot(
    categoriesQuery,
    (snapshot) => {
      const categories: Category[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: toL(data.name, ''),
          ...(data.description ? { description: toL(data.description, '') } : {}),
          ...(typeof data.iconOrEmoji === 'string' && data.iconOrEmoji.trim()
            ? { iconOrEmoji: data.iconOrEmoji.trim() }
            : {}),
          ...(typeof data.imageUrl === 'string' && data.imageUrl.trim()
            ? { imageUrl: data.imageUrl.trim() }
            : {}),
          order: typeof data.order === 'number' ? data.order : 0,
          visible: typeof data.visible === 'boolean' ? data.visible : true,
          ...(typeof data.createdAt === 'number' ? { createdAt: data.createdAt } : {}),
          ...(typeof data.updatedAt === 'number' ? { updatedAt: data.updatedAt } : {}),
        };
      });
      onData(categories);
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );
}

function clampHealthLevel(value: unknown): HealthAspectLevel {
  const num = typeof value === 'number' ? Math.round(value) : 3;
  if (num <= 1) return 1;
  if (num === 2) return 2;
  if (num === 3) return 3;
  if (num === 4) return 4;
  return 5;
}

export interface DishesSubscriptionResult {
  dishes: Dish[];
  isFallback: boolean;
}

export function subscribeToDishes(
  onData: (result: DishesSubscriptionResult) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'dishes';
  const dishesQuery = query(
    collection(db, path),
    orderBy('order', 'asc'),
    limit(DISH_QUERY_LIMIT)
  );

  return onSnapshot(
    dishesQuery,
    (snapshot) => {
      if (snapshot.empty) {
        onData({
          dishes: SAMPLE_DISH_BUNDLES.map((bundle) => bundle.dish),
          isFallback: true,
        });
        return;
      }
      const dishes = snapshot.docs.map((docSnap) =>
        mapDishDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onData({ dishes, isFallback: false });
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );
}

export function subscribeToDish(
  dishId: string,
  onData: (result: { dish: Dish | null; isFallback: boolean }) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `dishes/${dishId}`;
  let active = true;

  const unsubscribe = onSnapshot(
    doc(db, 'dishes', dishId),
    (snapshot) => {
      if (!active) return;
      if (!snapshot.exists()) {
        const sample = SAMPLE_DISH_BUNDLES.find((b) => b.dish.id === dishId);
        if (!sample) {
          onData({ dish: null, isFallback: false });
          return;
        }
        // Only serve sample fallback if the dishes collection itself is still unseeded
        void getDocs(query(collection(db, 'dishes'), limit(1)))
          .then((catalogSnap) => {
            if (!active) return;
            if (catalogSnap.empty) {
              onData({ dish: sample.dish, isFallback: true });
            } else {
              onData({ dish: null, isFallback: false });
            }
          })
          .catch(() => {
            if (!active) return;
            onData({ dish: null, isFallback: false });
          });
        return;
      }
      onData({
        dish: mapDishDoc(snapshot.id, snapshot.data() as Record<string, unknown>),
        isFallback: false,
      });
    },
    (error) => {
      if (!active) return;
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

export function subscribeToDishIngredients(
  dishId: string,
  onData: (items: DishIngredient[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `dishes/${dishId}/ingredients`;
  const q = query(
    collection(db, 'dishes', dishId, 'ingredients'),
    orderBy('order', 'asc'),
    limit(SUBCOLLECTION_LIMIT)
  );
  let active = true;

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      if (!active) return;
      if (snapshot.empty) {
        const sample = SAMPLE_DISH_BUNDLES.find((b) => b.dish.id === dishId);
        if (!sample) {
          onData([]);
          return;
        }
        void getDocs(query(collection(db, 'dishes'), limit(1)))
          .then((catalogSnap) => {
            if (!active) return;
            onData(catalogSnap.empty ? sample.ingredients : []);
          })
          .catch(() => {
            if (!active) return;
            onData([]);
          });
        return;
      }
      onData(
        snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            name: toL(data.name, ''),
            description: toL(data.description, ''),
            photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
            order: typeof data.order === 'number' ? data.order : 0,
          };
        })
      );
    },
    (error) => {
      if (!active) return;
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

export function subscribeToDishHealthAspects(
  dishId: string,
  onData: (items: DishHealthAspect[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `dishes/${dishId}/healthAspects`;
  const q = query(
    collection(db, 'dishes', dishId, 'healthAspects'),
    orderBy('order', 'asc'),
    limit(SUBCOLLECTION_LIMIT)
  );
  let active = true;

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      if (!active) return;
      if (snapshot.empty) {
        const sample = SAMPLE_DISH_BUNDLES.find((b) => b.dish.id === dishId);
        if (!sample) {
          onData([]);
          return;
        }
        void getDocs(query(collection(db, 'dishes'), limit(1)))
          .then((catalogSnap) => {
            if (!active) return;
            onData(catalogSnap.empty ? sample.healthAspects : []);
          })
          .catch(() => {
            if (!active) return;
            onData([]);
          });
        return;
      }
      onData(
        snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            aspect: toL(data.aspect, ''),
            level: clampHealthLevel(data.level),
            explanation: toL(data.explanation, ''),
            photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
            order: typeof data.order === 'number' ? data.order : 0,
          };
        })
      );
    },
    (error) => {
      if (!active) return;
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

export function subscribeToDishAvoidWith(
  dishId: string,
  onData: (items: DishAvoidWith[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `dishes/${dishId}/avoidWith`;
  const q = query(
    collection(db, 'dishes', dishId, 'avoidWith'),
    orderBy('order', 'asc'),
    limit(SUBCOLLECTION_LIMIT)
  );
  let active = true;

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      if (!active) return;
      if (snapshot.empty) {
        const sample = SAMPLE_DISH_BUNDLES.find((b) => b.dish.id === dishId);
        if (!sample) {
          onData([]);
          return;
        }
        void getDocs(query(collection(db, 'dishes'), limit(1)))
          .then((catalogSnap) => {
            if (!active) return;
            onData(catalogSnap.empty ? sample.avoidWith : []);
          })
          .catch(() => {
            if (!active) return;
            onData([]);
          });
        return;
      }
      onData(
        snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            condition: toL(data.condition, ''),
            reason: toL(data.reason, ''),
            photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
            order: typeof data.order === 'number' ? data.order : 0,
          };
        })
      );
    },
    (error) => {
      if (!active) return;
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );

  return () => {
    active = false;
    unsubscribe();
  };
}
