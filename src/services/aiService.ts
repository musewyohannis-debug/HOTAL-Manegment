import { auth } from '../config/firebase';
import type {
  Category,
  Dish,
  DishAvoidWith,
  DishHealthAspect,
  DishIngredient,
  Language,
} from '../types';
import { formatDishPrice } from './dishesService';

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface RouteContextPayload {
  page: 'menu' | 'dish-choice' | 'dish-ingredients' | 'dish-benefits';
  path: string;
  currentDishId?: string;
}

export interface MenuContextCategory {
  id: string;
  name: string;
  localizedName?: string;
  description?: string;
  localizedDescription?: string;
}

export interface MenuContextDish {
  id: string;
  name: string;
  localizedName?: string;
  description: string;
  localizedDescription?: string;
  category?: string;
  price?: string;
  badges?: string[];
  isTodaysSpecial?: boolean;
  allergenTags?: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  servingSize: string;
  benefitsSummary: string;
}

export interface CurrentDishDetailContext {
  id: string;
  name: string;
  localizedName?: string;
  description: string;
  localizedDescription?: string;
  category?: string;
  price?: string;
  badges?: string[];
  isTodaysSpecial?: boolean;
  allergenTags?: string[];
  nutrition: Dish['nutrition'] | null;
  benefitsSummary: string;
  localizedBenefitsSummary?: string;
  ingredients: { name: string; localizedName?: string; description: string }[];
  healthAspects: {
    aspect: string;
    localizedAspect?: string;
    level: number;
    explanation: string;
  }[];
  avoidWith: {
    condition: string;
    localizedCondition?: string;
    reason: string;
  }[];
}

export interface CompactMenuContext {
  categories: MenuContextCategory[];
  availableDishes: MenuContextDish[];
  currentDish: CurrentDishDetailContext | null;
}

function localizedDiff(
  field: { en?: string; am?: string; om?: string } | undefined | null,
  language: Language
): string | undefined {
  if (!field || language === 'en') return undefined;
  const val = field[language]?.trim();
  const en = field.en?.trim();
  if (!val || val === en) return undefined;
  return val;
}

export function buildCompactMenuContext(params: {
  dishes: Dish[];
  categories?: Category[];
  defaultCurrency?: string;
  language?: Language;
  currentDish: Dish | null;
  ingredients: DishIngredient[];
  healthAspects: DishHealthAspect[];
  avoidWith: DishAvoidWith[];
}): CompactMenuContext {
  const defaultCurrency = params.defaultCurrency || 'ETB';
  const language: Language = params.language ?? 'en';
  const categoryList = (params.categories ?? [])
    .filter((cat) => cat.visible !== false)
    .sort((a, b) => a.order - b.order);

  const categoryNameById = new Map<string, string>();
  const categories: MenuContextCategory[] = categoryList.map((cat) => {
    categoryNameById.set(cat.id, cat.name.en);
    const localizedName = localizedDiff(cat.name, language);
    const localizedDescription = localizedDiff(cat.description, language);
    return {
      id: cat.id,
      name: cat.name.en,
      ...(localizedName ? { localizedName } : {}),
      ...(cat.description?.en ? { description: cat.description.en } : {}),
      ...(localizedDescription ? { localizedDescription } : {}),
    };
  });

  const mapAllergens = (d: Dish): string[] | undefined => {
    if (!d.allergenTags || d.allergenTags.length === 0) return undefined;
    const tags = d.allergenTags
      .map((tag) => localizedDiff(tag, language) || tag.en.trim())
      .filter(Boolean);
    return tags.length > 0 ? tags : undefined;
  };

  const availableDishes: MenuContextDish[] = params.dishes
    .filter((d) => d.available === true)
    .sort((a, b) => a.order - b.order)
    .slice(0, 40)
    .map((d) => {
      const categoryName = d.categoryId
        ? categoryNameById.get(d.categoryId)
        : undefined;
      const priceLabel = formatDishPrice(d, defaultCurrency) ?? undefined;
      const allergens = mapAllergens(d);
      const localizedName = localizedDiff(d.name, language);
      const localizedDescription = localizedDiff(d.description, language);

      return {
        id: d.id,
        name: d.name.en,
        ...(localizedName ? { localizedName } : {}),
        description: d.description.en,
        ...(localizedDescription ? { localizedDescription } : {}),
        ...(categoryName ? { category: categoryName } : {}),
        ...(priceLabel ? { price: priceLabel } : {}),
        ...(d.badges && d.badges.length > 0 ? { badges: d.badges } : {}),
        ...(d.isTodaysSpecial ? { isTodaysSpecial: true } : {}),
        ...(allergens ? { allergenTags: allergens } : {}),
        calories: d.nutrition.calories,
        protein: d.nutrition.protein,
        carbs: d.nutrition.carbs,
        fat: d.nutrition.fat,
        fiber: d.nutrition.fiber,
        servingSize: d.nutrition.servingSize.en,
        benefitsSummary:
          localizedDiff(d.benefitsSummary, language) || d.benefitsSummary.en,
      };
    });

  const d = params.currentDish;
  const currentDish: CurrentDishDetailContext | null =
    d && d.available !== false
      ? (() => {
          const categoryName = d.categoryId
            ? categoryNameById.get(d.categoryId)
            : undefined;
          const priceLabel = formatDishPrice(d, defaultCurrency) ?? undefined;
          const allergens = mapAllergens(d);
          const localizedName = localizedDiff(d.name, language);
          const localizedDescription = localizedDiff(d.description, language);
          const localizedBenefitsSummary = localizedDiff(
            d.benefitsSummary,
            language
          );

          return {
            id: d.id,
            name: d.name.en,
            ...(localizedName ? { localizedName } : {}),
            description: d.description.en,
            ...(localizedDescription ? { localizedDescription } : {}),
            ...(categoryName ? { category: categoryName } : {}),
            ...(priceLabel ? { price: priceLabel } : {}),
            ...(d.badges && d.badges.length > 0 ? { badges: d.badges } : {}),
            ...(d.isTodaysSpecial ? { isTodaysSpecial: true } : {}),
            ...(allergens ? { allergenTags: allergens } : {}),
            nutrition: d.nutrition,
            benefitsSummary: d.benefitsSummary.en,
            ...(localizedBenefitsSummary ? { localizedBenefitsSummary } : {}),
            ingredients: [...params.ingredients]
              .sort((a, b) => a.order - b.order)
              .map((i) => {
                const locName = localizedDiff(i.name, language);
                return {
                  name: i.name.en,
                  ...(locName ? { localizedName: locName } : {}),
                  description:
                    localizedDiff(i.description, language) || i.description.en,
                };
              }),
            healthAspects: [...params.healthAspects]
              .sort((a, b) => a.order - b.order)
              .map((h) => {
                const locAspect = localizedDiff(h.aspect, language);
                return {
                  aspect: h.aspect.en,
                  ...(locAspect ? { localizedAspect: locAspect } : {}),
                  level: h.level,
                  explanation:
                    localizedDiff(h.explanation, language) || h.explanation.en,
                };
              }),
            avoidWith: [...params.avoidWith]
              .sort((a, b) => a.order - b.order)
              .map((a) => {
                const locCondition = localizedDiff(a.condition, language);
                return {
                  condition: a.condition.en,
                  ...(locCondition ? { localizedCondition: locCondition } : {}),
                  reason: localizedDiff(a.reason, language) || a.reason.en,
                };
              }),
          };
        })()
      : null;

  return { categories, availableDishes, currentDish };
}

export class AiApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'AI_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function streamChatReply(params: {
  message: string;
  history: ChatTurn[];
  language: Language;
  assistantName: string;
  hotelName: string;
  extraInstructions: string;
  maxMessageLength?: number;
  routeContext: RouteContextPayload;
  menuContext: CompactMenuContext;
  onChunk: (delta: string) => void;
  signal?: AbortSignal;
}): Promise<void> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      message: params.message,
      history: params.history,
      language: params.language,
      assistantName: params.assistantName,
      hotelName: params.hotelName,
      extraInstructions: params.extraInstructions,
      ...(typeof params.maxMessageLength === 'number'
        ? { maxMessageLength: params.maxMessageLength }
        : {}),
      routeContext: params.routeContext,
      menuContext: params.menuContext,
    }),
  });

  if (!response.ok) {
    let errorBody: { error?: string; code?: string } = {};
    try {
      errorBody = (await response.json()) as { error?: string; code?: string };
    } catch {
      // Ignore parse error
    }
    throw new AiApiError(
      errorBody.error || 'Chat request failed.',
      response.status,
      errorBody.code || 'CHAT_FAILED'
    );
  }

  if (!response.body) {
    throw new AiApiError('Streaming response unavailable.', 500, 'NO_STREAM');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;

      let parsed: { text?: string; error?: string; done?: boolean };
      try {
        parsed = JSON.parse(jsonStr) as { text?: string; error?: string; done?: boolean };
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new AiApiError(parsed.error, 502, 'STREAM_ERROR');
      }
      if (parsed.text) {
        params.onChunk(parsed.text);
      }
    }
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Failed to encode audio.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio blob.'));
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudio(params: {
  audioBlob: Blob;
  mimeType: string;
  language: Language;
}): Promise<string> {
  const audioBase64 = await blobToBase64(params.audioBlob);

  const response = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audioBase64,
      mimeType: params.mimeType,
      language: params.language,
    }),
  });

  const data = (await response.json()) as {
    transcript?: string;
    error?: string;
    code?: string;
  };

  if (!response.ok) {
    throw new AiApiError(
      data.error || 'Transcription failed.',
      response.status,
      data.code || 'TRANSCRIBE_FAILED'
    );
  }

  return (data.transcript ?? '').trim();
}

export interface SpeechAudioResult {
  audioBase64?: string;
  mimeType?: string;
  fallbackToBrowser?: boolean;
}

export async function requestSpeechAudio(params: {
  text: string;
  language: Language;
}): Promise<SpeechAudioResult> {
  const response = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json()) as SpeechAudioResult & { error?: string };
  if (!response.ok || data.fallbackToBrowser || !data.audioBase64) {
    return { fallbackToBrowser: true };
  }
  return data;
}

export async function translateMissingLanguages(params: {
  en: string;
  targetLanguages: ('am' | 'om')[];
  context?: string;
}): Promise<{ am?: string; om?: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new AiApiError(
      'You must be signed in as an administrator to auto-translate.',
      401,
      'UNAUTHENTICATED'
    );
  }

  const idToken = await currentUser.getIdToken();
  const response = await fetch('/api/translate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(params),
  });

  const data = (await response.json()) as {
    translations?: { am?: string; om?: string };
    error?: string;
    code?: string;
  };

  if (!response.ok) {
    throw new AiApiError(
      data.error || 'Translation request failed.',
      response.status,
      data.code || 'TRANSLATE_FAILED'
    );
  }

  return data.translations ?? {};
}

export interface BatchTranslationInputItem {
  id: string;
  en: string;
  targetLanguages: ('am' | 'om')[];
  context?: string;
}

export async function translateBatchMissingLanguages(
  items: BatchTranslationInputItem[]
): Promise<Record<string, { am?: string; om?: string }>> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new AiApiError(
      'You must be signed in as an administrator to auto-translate.',
      401,
      'UNAUTHENTICATED'
    );
  }

  const idToken = await currentUser.getIdToken();
  const response = await fetch('/api/translate-batch', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ items }),
  });

  const data = (await response.json()) as {
    translations?: Record<string, { am?: string; om?: string }>;
    error?: string;
    code?: string;
  };

  if (!response.ok) {
    throw new AiApiError(
      data.error || 'Batch translation request failed.',
      response.status,
      data.code || 'TRANSLATE_BATCH_FAILED'
    );
  }

  return data.translations ?? {};
}

