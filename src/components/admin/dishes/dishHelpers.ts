import type {
  Dish,
  DishAvoidWith,
  DishBadge,
  DishHealthAspect,
  DishIngredient,
  L,
} from '../../../types';

export const ADMIN_BADGE_META: Record<
  DishBadge,
  { label: string; styleClass: string }
> = {
  new: {
    label: 'New',
    styleClass:
      'border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] text-[var(--accent-primary)]',
  },
  chefsPick: {
    label: "Chef's Pick",
    styleClass:
      'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
  fasting: {
    label: 'Fasting',
    styleClass:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  spicy: {
    label: 'Spicy',
    styleClass:
      'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  vegetarian: {
    label: 'Vegetarian',
    styleClass:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
};

export function hasDishMissingTranslations(
  dish: Pick<Dish, 'name' | 'description'>
): boolean {
  if (!dish.name.am?.trim() || !dish.name.om?.trim()) {
    return true;
  }
  if (dish.description.en?.trim()) {
    if (!dish.description.am?.trim() || !dish.description.om?.trim()) {
      return true;
    }
  }
  return false;
}

export function getDishMissingTranslationFields(
  dish: Pick<Dish, 'name' | 'description'>
): string[] {
  const missing: string[] = [];
  if (!dish.name.am?.trim()) missing.push('Name (AM)');
  if (!dish.name.om?.trim()) missing.push('Name (OM)');
  if (dish.description.en?.trim()) {
    if (!dish.description.am?.trim()) missing.push('Description (AM)');
    if (!dish.description.om?.trim()) missing.push('Description (OM)');
  }
  return missing;
}

export function hasDishMissingPhoto(dish: Pick<Dish, 'photoUrl'>): boolean {
  return !dish.photoUrl || dish.photoUrl.trim().length === 0;
}

export interface PublishChecklistItem {
  key: 'photo' | 'translations' | 'ingredients' | 'nutrition';
  label: string;
  passed: boolean;
  warningText: string;
}

export function getDishPublishChecklist(params: {
  dish: Pick<Dish, 'photoUrl' | 'name' | 'description' | 'nutrition'>;
  ingredients: DishIngredient[];
}): PublishChecklistItem[] {
  const { dish, ingredients } = params;
  const hasPhoto = !hasDishMissingPhoto(dish);
  const missingTrans = getDishMissingTranslationFields(dish);
  const hasIngredients = ingredients.some((item) => item.name.en.trim().length > 0);
  const n = dish.nutrition;
  const hasNutrition =
    n.calories > 0 ||
    n.protein > 0 ||
    n.carbs > 0 ||
    n.fat > 0 ||
    n.fiber > 0;

  return [
    {
      key: 'photo',
      label: 'Main photo',
      passed: hasPhoto,
      warningText: hasPhoto
        ? 'Primary dish photo uploaded'
        : 'No primary dish photo uploaded yet',
    },
    {
      key: 'translations',
      label: 'Translations',
      passed: missingTrans.length === 0,
      warningText:
        missingTrans.length > 0
          ? `Missing ${missingTrans.join(', ')}`
          : 'All languages filled',
    },
    {
      key: 'ingredients',
      label: 'Ingredients',
      passed: hasIngredients,
      warningText: hasIngredients
        ? `${ingredients.length} ingredient${ingredients.length === 1 ? '' : 's'} added`
        : 'No ingredients added yet',
    },
    {
      key: 'nutrition',
      label: 'Nutrition',
      passed: hasNutrition,
      warningText: hasNutrition
        ? `${Math.round(n.calories)} kcal / macros set`
        : 'Calories & macros are all set to 0',
    },
  ];
}

export interface DishDraftData {
  name: L;
  description: L;
  photoUrl: string;
  available: boolean;
  order: number;
  createdAt?: number;
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    servingSize: L;
  };
  benefitsSummary: L;
  benefitsPhotoUrl: string;
  categoryId: string;
  price: string; // string in form for easy clearing / typing
  currency: string;
  showPrice: boolean;
  badges: DishBadge[];
  isTodaysSpecial: boolean;
  extraPhotos: Array<{ id: string; url: string; caption: L }>;
  allergenTags: Array<{ id: string; label: L }>;
}

export function createEmptyDishDraft(
  nextOrder: number,
  defaultCurrency = 'ETB'
): DishDraftData {
  return {
    name: { en: '', am: '', om: '' },
    description: { en: '', am: '', om: '' },
    photoUrl: '',
    available: false, // New dishes start hidden until explicitly published
    order: nextOrder,
    nutrition: {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      servingSize: { en: '', am: '', om: '' },
    },
    benefitsSummary: { en: '', am: '', om: '' },
    benefitsPhotoUrl: '',
    categoryId: '',
    price: '',
    currency: defaultCurrency || 'ETB',
    showPrice: false,
    badges: [],
    isTodaysSpecial: false,
    extraPhotos: [],
    allergenTags: [],
  };
}

export function dishToDraft(dish: Dish, defaultCurrency = 'ETB'): DishDraftData {
  return {
    name: { ...dish.name },
    description: { ...dish.description },
    photoUrl: dish.photoUrl ?? '',
    available: dish.available,
    order: dish.order,
    createdAt: dish.createdAt,
    nutrition: {
      calories: dish.nutrition.calories ?? 0,
      protein: dish.nutrition.protein ?? 0,
      carbs: dish.nutrition.carbs ?? 0,
      fat: dish.nutrition.fat ?? 0,
      fiber: dish.nutrition.fiber ?? 0,
      servingSize: { ...dish.nutrition.servingSize },
    },
    benefitsSummary: { ...dish.benefitsSummary },
    benefitsPhotoUrl: dish.benefitsPhotoUrl ?? '',
    categoryId: dish.categoryId ?? '',
    price:
      typeof dish.price === 'number' && Number.isFinite(dish.price)
        ? String(dish.price)
        : '',
    currency: dish.currency?.trim() || defaultCurrency || 'ETB',
    showPrice: dish.showPrice === true,
    badges: dish.badges ? [...dish.badges] : [],
    isTodaysSpecial: dish.isTodaysSpecial === true,
    extraPhotos: (dish.extraPhotos ?? []).map((ep, idx) => ({
      id: `ep-${idx}-${ep.url.slice(-8)}`,
      url: ep.url,
      caption: { ...ep.caption },
    })),
    allergenTags: (dish.allergenTags ?? []).map((tag, idx) => ({
      id: `tag-${idx}-${tag.en.slice(0, 8)}`,
      label: { ...tag },
    })),
  };
}

export function serializeDishEditorState(params: {
  dish: DishDraftData;
  ingredients: DishIngredient[];
  healthAspects: DishHealthAspect[];
  avoidWith: DishAvoidWith[];
}): string {
  return JSON.stringify(params);
}
