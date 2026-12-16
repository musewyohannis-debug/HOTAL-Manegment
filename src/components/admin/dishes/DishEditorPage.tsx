import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  Flame,
  HeartPulse,
  Image as ImageIcon,
  Layers,
  ListPlus,
  Loader2,
  Plus,
  RefreshCw,
  Salad,
  Save,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { db } from '../../../config/firebase';
import { DEFAULT_DISH_SUGGESTIONS } from '../../../data/sampleData';
import { useSettings } from '../../../hooks/useSettings';
import {
  collectBundleImageUrls,
  fetchDishBundle,
  saveDishBundle,
  subscribeToDishSuggestions,
} from '../../../services/adminService';
import { localize } from '../../../services/settingsService';
import { deleteStoredImage } from '../../../services/storageService';
import {
  DISH_BADGE_VALUES,
  type Category,
  type DishAvoidWith,
  type DishBadge,
  type DishHealthAspect,
  type DishIngredient,
  type DishSuggestionsSettings,
  type HealthAspectLevel,
  type L,
  type Language,
} from '../../../types';
import {
  validateMaxLength,
  validateNumberRange,
  validateRequiredEnglish,
} from '../../../utils/adminValidation';
import { ResolvedImage } from '../../ResolvedImage';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  ConfirmDialog,
  SaveCancelBar,
  useAdminToast,
} from '../AdminFeedback';
import { ImageField } from '../ImageField';
import { LocalizedField } from '../LocalizedField';
import { ReorderList } from '../ReorderList';
import { DishCustomerPreview } from './DishCustomerPreview';
import { DishSuggestionsModal } from './DishSuggestionsModal';
import {
  ADMIN_BADGE_META,
  createEmptyDishDraft,
  dishToDraft,
  getDishPublishChecklist,
  serializeDishEditorState,
  type DishDraftData,
} from './dishHelpers';

type EditorTabId =
  | 'basic'
  | 'nutrition'
  | 'ingredients'
  | 'benefits'
  | 'health-aspects'
  | 'avoid-with'
  | 'media-allergens'
  | 'preview';

const EDITOR_TABS: { id: EditorTabId; label: string }[] = [
  { id: 'basic', label: 'Basic' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'ingredients', label: 'Ingredients' },
  { id: 'benefits', label: 'Benefits' },
  { id: 'health-aspects', label: 'Health Aspects' },
  { id: 'avoid-with', label: 'Avoid-With' },
  { id: 'media-allergens', label: 'Photos & Allergens' },
  { id: 'preview', label: 'Customer Preview' },
];

export interface DishEditorPageProps {
  dishId?: string;
  nextOrder: number;
  categories: Category[];
  previewLang: Language;
  onPreviewLangChange: (lang: Language) => void;
  isOffline?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onBack: () => void;
  onSavedNewDish: (newId: string) => void;
}

export function DishEditorPage({
  dishId,
  nextOrder,
  categories,
  previewLang,
  onPreviewLangChange,
  isOffline = false,
  onDirtyChange,
  onBack,
  onSavedNewDish,
}: DishEditorPageProps) {
  const { labels } = useAdminLanguage();
  const prefersReducedMotion = useReducedMotion();
  const { branding } = useSettings();
  const { showToast } = useAdminToast();
  const defaultCurrency = branding.defaultCurrency || 'ETB';
  const isNew = !dishId;

  const [activeTab, setActiveTab] = useState<EditorTabId>('basic');
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const nextOrderRef = useRef(nextOrder);
  nextOrderRef.current = nextOrder;
  const openedUpdatedAtRef = useRef<number | null>(null);
  const [remoteConflict, setRemoteConflict] = useState<'updated' | 'deleted' | null>(null);
  const [conflictConfirmOpen, setConflictConfirmOpen] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  const [draft, setDraft] = useState<DishDraftData>(() =>
    createEmptyDishDraft(nextOrder, defaultCurrency)
  );
  const [ingredients, setIngredients] = useState<DishIngredient[]>([]);
  const [healthAspects, setHealthAspects] = useState<DishHealthAspect[]>([]);
  const [avoidWith, setAvoidWith] = useState<DishAvoidWith[]>([]);

  const [deletedIngredientIds, setDeletedIngredientIds] = useState<string[]>([]);
  const [deletedHealthAspectIds, setDeletedHealthAspectIds] = useState<string[]>([]);
  const [deletedAvoidWithIds, setDeletedAvoidWithIds] = useState<string[]>([]);

  const [baselineSnapshot, setBaselineSnapshot] = useState<string>(() =>
    serializeDishEditorState({
      dish: createEmptyDishDraft(nextOrder, defaultCurrency),
      ingredients: [],
      healthAspects: [],
      avoidWith: [],
    })
  );
  const baselineImageUrlsRef = useRef<string[]>([]);
  const sessionUploadedUrlsRef = useRef<Set<string>>(new Set());

  // Editable Suggestions from settings/dishSuggestions
  const [suggestions, setSuggestions] = useState<DishSuggestionsSettings>(
    DEFAULT_DISH_SUGGESTIONS
  );
  const [suggestionsModalKind, setSuggestionsModalKind] = useState<
    'healthAspects' | 'avoidConditions' | null
  >(null);

  // Fast "Add Many" Ingredients state
  const [addManyOpen, setAddManyOpen] = useState(false);
  const [addManyText, setAddManyText] = useState('');

  // Sub-item Editor Modals
  const [editingIngredient, setEditingIngredient] =
    useState<DishIngredient | null>(null);
  const [editingAspect, setEditingAspect] = useState<DishHealthAspect | null>(
    null
  );
  const [editingAvoid, setEditingAvoid] = useState<DishAvoidWith | null>(null);
  const [editingExtraPhoto, setEditingExtraPhoto] = useState<{
    id: string;
    url: string;
    caption: L;
    isNew?: boolean;
  } | null>(null);
  const [editingAllergen, setEditingAllergen] = useState<{
    id: string;
    label: L;
    isNew?: boolean;
  } | null>(null);

  useEffect(() => {
    const unsub = subscribeToDishSuggestions((data) => setSuggestions(data));
    return () => unsub();
  }, []);

  // Load dish bundle when editing an existing dish
  useEffect(() => {
    let cancelled = false;
    if (!dishId) {
      const empty = createEmptyDishDraft(nextOrderRef.current, defaultCurrency);
      setDraft(empty);
      setIngredients([]);
      setHealthAspects([]);
      setAvoidWith([]);
      setDeletedIngredientIds([]);
      setDeletedHealthAspectIds([]);
      setDeletedAvoidWithIds([]);
      setBaselineSnapshot(
        serializeDishEditorState({
          dish: empty,
          ingredients: [],
          healthAspects: [],
          avoidWith: [],
        })
      );
      baselineImageUrlsRef.current = [];
      sessionUploadedUrlsRef.current.clear();
      openedUpdatedAtRef.current = null;
      setRemoteConflict(null);
      setLoading(false);
      setNotFound(false);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);
    setNotFound(false);

    void fetchDishBundle(dishId)
      .then((bundle) => {
        if (cancelled) return;
        if (!bundle) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        const initialDraft = dishToDraft(bundle.dish, defaultCurrency);
        setDraft(initialDraft);
        setIngredients(bundle.ingredients);
        setHealthAspects(bundle.healthAspects);
        setAvoidWith(bundle.avoidWith);
        setDeletedIngredientIds([]);
        setDeletedHealthAspectIds([]);
        setDeletedAvoidWithIds([]);
        setBaselineSnapshot(
          serializeDishEditorState({
            dish: initialDraft,
            ingredients: bundle.ingredients,
            healthAspects: bundle.healthAspects,
            avoidWith: bundle.avoidWith,
          })
        );
        baselineImageUrlsRef.current = collectBundleImageUrls(bundle);
        sessionUploadedUrlsRef.current.clear();
        openedUpdatedAtRef.current = bundle.dish.updatedAt;
        setRemoteConflict(null);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load dish.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dishId, retryNonce, defaultCurrency]);

  // Detect live updates/deletions made by another admin while editing
  useEffect(() => {
    if (isNew || !dishId || loading || notFound) return;

    const unsubscribe = onSnapshot(
      doc(db, 'dishes', dishId),
      (snap) => {
        if (savingRef.current) return;
        if (!snap.exists()) {
          setRemoteConflict('deleted');
          return;
        }
        const data = snap.data() as { updatedAt?: unknown };
        const remoteUpdatedAt =
          typeof data.updatedAt === 'number' ? data.updatedAt : null;
        if (
          remoteUpdatedAt !== null &&
          openedUpdatedAtRef.current !== null &&
          remoteUpdatedAt !== openedUpdatedAtRef.current
        ) {
          setRemoteConflict('updated');
        }
      },
      () => {
        // Ignore transient snapshot errors; save-time getDoc check still protects
      }
    );

    return () => unsubscribe();
  }, [isNew, dishId, loading, notFound]);

  const currentSnapshot = useMemo(
    () =>
      serializeDishEditorState({
        dish: draft,
        ingredients,
        healthAspects,
        avoidWith,
      }),
    [draft, ingredients, healthAspects, avoidWith]
  );

  const dirty = !loading && !notFound && currentSnapshot !== baselineSnapshot;

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const trackUploadedImage = (nextUrl: string) => {
    const trimmed = nextUrl.trim();
    if (trimmed && !baselineImageUrlsRef.current.includes(trimmed)) {
      sessionUploadedUrlsRef.current.add(trimmed);
    }
  };

  // Validation (creating a dish only requires English dish name; nutrition numbers must be >= 0)
  const nameError =
    validateRequiredEnglish(draft.name, 'Dish Name') ||
    validateMaxLength(draft.name.en, 200, 'Dish Name');
  const descError = validateMaxLength(draft.description.en, 1500, 'Description');
  const priceNumber = draft.price.trim() ? Number(draft.price) : undefined;
  const priceError =
    draft.price.trim().length > 0
      ? validateNumberRange(draft.price, 0, 1000000, 'Price')
      : null;
  const caloriesError = validateNumberRange(
    draft.nutrition.calories,
    0,
    10000,
    'Calories'
  );
  const proteinError = validateNumberRange(
    draft.nutrition.protein,
    0,
    1000,
    'Protein'
  );
  const carbsError = validateNumberRange(draft.nutrition.carbs, 0, 1000, 'Carbs');
  const fatError = validateNumberRange(draft.nutrition.fat, 0, 1000, 'Fat');
  const fiberError = validateNumberRange(draft.nutrition.fiber, 0, 1000, 'Fiber');

  const hasValidationErrors = Boolean(
    nameError ||
      descError ||
      priceError ||
      caloriesError ||
      proteinError ||
      carbsError ||
      fatError ||
      fiberError
  );

  const publishChecklist = useMemo(
    () =>
      getDishPublishChecklist({
        dish: draft,
        ingredients,
      }),
    [draft, ingredients]
  );

  const handleSave = async (bypassConflictCheck = false) => {
    if (savingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving this dish.', 'error');
      return;
    }
    if (hasValidationErrors) {
      showToast(
        nameError ||
          priceError ||
          caloriesError ||
          proteinError ||
          carbsError ||
          fatError ||
          fiberError ||
          'Fix validation errors before saving.',
        'error'
      );
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      if (!isNew && dishId && !bypassConflictCheck) {
        const freshSnap = await getDoc(doc(db, 'dishes', dishId));
        if (!freshSnap.exists()) {
          setRemoteConflict('deleted');
          setConflictConfirmOpen(true);
          return;
        }
        const freshUpdatedAt =
          typeof (freshSnap.data() as { updatedAt?: unknown }).updatedAt === 'number'
            ? (freshSnap.data() as { updatedAt: number }).updatedAt
            : null;
        if (
          freshUpdatedAt !== null &&
          openedUpdatedAtRef.current !== null &&
          freshUpdatedAt !== openedUpdatedAtRef.current
        ) {
          setRemoteConflict('updated');
          setConflictConfirmOpen(true);
          return;
        }
      }

      const savedId = await saveDishBundle({
        dishId,
        dish: {
          name: draft.name,
          description: draft.description,
          photoUrl: draft.photoUrl,
          available: draft.available,
          order: draft.order,
          createdAt: draft.createdAt,
          nutrition: draft.nutrition,
          benefitsSummary: draft.benefitsSummary,
          benefitsPhotoUrl: draft.benefitsPhotoUrl,
          categoryId: draft.categoryId || undefined,
          price:
            typeof priceNumber === 'number' && Number.isFinite(priceNumber)
              ? priceNumber
              : undefined,
          currency: draft.currency.trim() || defaultCurrency,
          showPrice: draft.showPrice,
          badges: draft.badges,
          isTodaysSpecial: draft.isTodaysSpecial,
          extraPhotos: draft.extraPhotos.map((ep) => ({
            url: ep.url,
            caption: ep.caption,
          })),
          allergenTags: draft.allergenTags.map((t) => t.label),
        },
        ingredients,
        healthAspects,
        avoidWith,
        deletedIngredientIds,
        deletedHealthAspectIds,
        deletedAvoidWithIds,
        previousImageUrls: baselineImageUrlsRef.current,
      });

      // Any session uploads that didn't end up inside the saved dish should be removed
      const finalDraftBundleUrls = new Set(
        collectBundleImageUrls({
          dish: {
            photoUrl: draft.photoUrl,
            benefitsPhotoUrl: draft.benefitsPhotoUrl,
            extraPhotos: draft.extraPhotos.map((ep) => ({
              url: ep.url,
              caption: ep.caption,
            })),
          },
          ingredients,
          healthAspects,
          avoidWith,
        })
      );
      const abandonedUploads = Array.from(sessionUploadedUrlsRef.current).filter(
        (u) => !finalDraftBundleUrls.has(u)
      );
      await Promise.all(abandonedUploads.map((u) => deleteStoredImage(u)));

      sessionUploadedUrlsRef.current.clear();
      baselineImageUrlsRef.current = Array.from(finalDraftBundleUrls);
      setRemoteConflict(null);

      if (isNew) {
        onDirtyChange?.(false);
        showToast('Dish created as hidden draft. Publish when ready!', 'success');
        onSavedNewDish(savedId);
      } else {
        setRetryNonce((n) => n + 1);
        showToast('Dish and all sub-items saved.', 'success');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save dish.',
        'error'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const cleanupSessionOrphans = useCallback(async () => {
    const orphans = Array.from(sessionUploadedUrlsRef.current);
    sessionUploadedUrlsRef.current.clear();
    await Promise.all(orphans.map((u) => deleteStoredImage(u)));
  }, []);

  const handleDiscard = async () => {
    await cleanupSessionOrphans();
    if (isNew) {
      const empty = createEmptyDishDraft(nextOrderRef.current, defaultCurrency);
      setDraft(empty);
      setIngredients([]);
      setHealthAspects([]);
      setAvoidWith([]);
      setDeletedIngredientIds([]);
      setDeletedHealthAspectIds([]);
      setDeletedAvoidWithIds([]);
    } else {
      setRetryNonce((n) => n + 1);
    }
    showToast('Unsaved dish edits discarded.', 'info');
  };

  const handleRequestBack = () => {
    if (dirty) {
      setLeaveConfirmOpen(true);
    } else {
      onBack();
    }
  };

  // Sub-item handlers
  const handleAddManyIngredients = () => {
    const lines = addManyText
      .split(/\r?\n|,/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (lines.length === 0) {
      showToast('Type at least one ingredient name first.', 'info');
      return;
    }

    const baseOrder = ingredients.length;
    const added: DishIngredient[] = lines.map((enName, idx) => ({
      id: `tmp-ing-${Date.now()}-${idx}`,
      name: { en: enName.slice(0, 200) },
      description: { en: '' },
      photoUrl: '',
      order: baseOrder + idx + 1,
    }));

    setIngredients((prev) => [...prev, ...added]);
    setAddManyText('');
    setAddManyOpen(false);
    showToast(`Added ${added.length} ingredient(s). You can add details or photos anytime.`, 'success');
  };

  const handleDeleteIngredient = (item: DishIngredient) => {
    if (!item.id.startsWith('tmp-')) {
      setDeletedIngredientIds((prev) => [...prev, item.id]);
    }
    setIngredients((prev) =>
      prev
        .filter((entry) => entry.id !== item.id)
        .map((entry, idx) => ({ ...entry, order: idx + 1 }))
    );
  };

  const handleDeleteHealthAspect = (item: DishHealthAspect) => {
    if (!item.id.startsWith('tmp-')) {
      setDeletedHealthAspectIds((prev) => [...prev, item.id]);
    }
    setHealthAspects((prev) =>
      prev
        .filter((entry) => entry.id !== item.id)
        .map((entry, idx) => ({ ...entry, order: idx + 1 }))
    );
  };

  const handleDeleteAvoidWith = (item: DishAvoidWith) => {
    if (!item.id.startsWith('tmp-')) {
      setDeletedAvoidWithIds((prev) => [...prev, item.id]);
    }
    setAvoidWith((prev) =>
      prev
        .filter((entry) => entry.id !== item.id)
        .map((entry, idx) => ({ ...entry, order: idx + 1 }))
    );
  };

  const handlePickHealthAspectSuggestion = (suggestion: L) => {
    const exists = healthAspects.some(
      (item) => item.aspect.en.trim().toLowerCase() === suggestion.en.trim().toLowerCase()
    );
    if (exists) {
      showToast(`"${suggestion.en}" is already in this dish's list.`, 'info');
      return;
    }
    const created: DishHealthAspect = {
      id: `tmp-ha-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      aspect: { ...suggestion },
      level: 4,
      explanation: { en: '' },
      photoUrl: '',
      order: healthAspects.length + 1,
    };
    setHealthAspects((prev) => [...prev, created]);
    setEditingAspect(created);
  };

  const handlePickAvoidSuggestion = (suggestion: L) => {
    const exists = avoidWith.some(
      (item) =>
        item.condition.en.trim().toLowerCase() === suggestion.en.trim().toLowerCase()
    );
    if (exists) {
      showToast(`"${suggestion.en}" is already in this dish's list.`, 'info');
      return;
    }
    const created: DishAvoidWith = {
      id: `tmp-aw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      condition: { ...suggestion },
      reason: { en: '' },
      photoUrl: '',
      order: avoidWith.length + 1,
    };
    setAvoidWith((prev) => [...prev, created]);
    setEditingAvoid(created);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dishes</span>
        </button>
        <AdminLoadingState rows={6} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dishes</span>
        </button>
        <AdminErrorState
          message={loadError}
          onRetry={() => setRetryNonce((n) => n + 1)}
        />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dishes</span>
        </button>
        <AdminEmptyState
          icon={UtensilsCrossed}
          title="Dish not found"
          description="This dish may have been deleted or the URL ID does not exist."
          actionLabel="Return to Dishes List"
          onAction={onBack}
        />
      </div>
    );
  }

  // Live nutrition card metrics
  const macroMax = Math.max(
    draft.nutrition.protein,
    draft.nutrition.carbs,
    draft.nutrition.fat,
    draft.nutrition.fiber,
    40
  );
  const ringR = 40;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset =
    ringC * (1 - Math.min(1, Math.max(0.08, (draft.nutrition.calories || 0) / 900)));

  const checklistPassCount = publishChecklist.filter((item) => item.passed).length;

  return (
    <div className="space-y-6">
      {/* Top Editor Header */}
      <header className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRequestBack}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{labels.nav.dishes}</span>
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">
                  {draft.name.en.trim() ||
                    (isNew
                      ? labels.sections.dishes.newDishTitle
                      : labels.sections.dishes.editDishTitle)}
                </h1>
                <span
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                    draft.available
                      ? 'border-[var(--status-success)]/35 bg-[var(--status-success)]/12 text-[var(--status-success)]'
                      : 'border-[var(--status-warning)]/35 bg-[var(--status-warning)]/12 text-[var(--status-warning)]'
                  }`}
                >
                  {draft.available ? 'Published on Menu' : 'Hidden Draft'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {isNew
                  ? 'Enter an English name to create right away—starts hidden until you publish.'
                  : 'Edit any tab below and save the entire dish in one atomic update.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isNew && dishId && (
              <a
                href={`#/dish/${dishId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{labels.sections.dishes.previewCustomerSite}</span>
              </a>
            )}

            <button
              type="button"
              disabled={saving || hasValidationErrors || isOffline}
              onClick={() => void handleSave()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50 sm:text-sm"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? labels.feedback.saving
                  : isNew
                    ? labels.sections.dishes.newDishTitle
                    : labels.feedback.saveChanges}
              </span>
            </button>
          </div>
        </div>

        {/* Publish Checklist (non-blocking warnings) */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Publish Checklist ({checklistPassCount}/4 complete — warnings only, never blocks saving)
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {publishChecklist.map((item) => (
              <div
                key={item.key}
                className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                  item.passed
                    ? 'border-[var(--status-success)]/25 bg-[var(--status-success)]/8 text-[var(--text-primary)]'
                    : 'border-[var(--status-warning)]/30 bg-[var(--status-warning)]/8 text-[var(--text-primary)]'
                }`}
              >
                {item.passed ? (
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-semibold">{item.label}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {item.warningText}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tab Strip */}
        <nav
          aria-label="Dish editor sections"
          className="flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3"
        >
          {EDITOR_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const badgeCount =
              tab.id === 'ingredients'
                ? ingredients.length
                : tab.id === 'health-aspects'
                  ? healthAspects.length
                  : tab.id === 'avoid-with'
                    ? avoidWith.length
                    : tab.id === 'media-allergens'
                      ? draft.extraPhotos.length + draft.allergenTags.length
                      : null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.id === 'preview' && <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{tab.label}</span>
                {badgeCount !== null && badgeCount > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                      isActive
                        ? 'bg-black/20 text-white'
                        : 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Live Multi-Admin Conflict Banner */}
      {remoteConflict && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/12 px-4 py-3 text-xs text-[var(--text-primary)] sm:text-sm"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                {remoteConflict === 'deleted'
                  ? 'This dish was deleted by another administrator while you were editing.'
                  : 'Another administrator updated this dish since you opened it.'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {remoteConflict === 'deleted'
                  ? 'Saving now will recreate the dish using last-write-wins, or return to Dishes.'
                  : 'Reload the latest saved version first, or save to overwrite with last-write-wins.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (remoteConflict === 'deleted') {
                onDirtyChange?.(false);
                onBack();
              } else {
                setRemoteConflict(null);
                setRetryNonce((n) => n + 1);
              }
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--status-warning)]/40 bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--status-warning)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {remoteConflict === 'deleted' ? 'Back to Dishes' : 'Reload latest'}
            </span>
          </button>
        </div>
      )}

      {/* TAB 1: BASIC */}
      {activeTab === 'basic' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <LocalizedField
                label="Dish Name"
                value={draft.name}
                onChange={(name) => setDraft((prev) => ({ ...prev, name }))}
                maxLength={200}
                required
                error={nameError}
                context="Restaurant menu dish title"
              />

              <LocalizedField
                label="Short Description"
                value={draft.description}
                onChange={(description) =>
                  setDraft((prev) => ({ ...prev, description }))
                }
                multiline
                rows={3}
                maxLength={1500}
                required={false}
                error={descError}
                context="Appetizing dish summary shown on the menu card and choice screen"
              />

              {/* Category, Price, Currency */}
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="dish-category-select"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Category
                  </label>
                  <select
                    id="dish-category-select"
                    value={draft.categoryId}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, categoryId: e.target.value }))
                    }
                    className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.iconOrEmoji ? `${cat.iconOrEmoji} ` : ''}
                        {cat.name.en}
                        {cat.visible === false ? ' (Hidden category)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dish-price-input"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Price (Optional)
                  </label>
                  <input
                    id="dish-price-input"
                    type="number"
                    min={0}
                    step="0.01"
                    value={draft.price}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, price: e.target.value }))
                    }
                    placeholder="e.g. 650"
                    className="font-tabular mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {priceError && (
                    <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                      {priceError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="dish-currency-input"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Currency
                  </label>
                  <input
                    id="dish-currency-input"
                    type="text"
                    maxLength={12}
                    value={draft.currency}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, currency: e.target.value }))
                    }
                    placeholder={defaultCurrency}
                    className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={draft.showPrice}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, showPrice: e.target.checked }))
                    }
                    className="h-5 w-5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
                  />
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    Show price on customer menu & dish screen
                  </span>
                </label>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <ImageField
                label="Main Dish Photo"
                value={draft.photoUrl}
                onChange={(photoUrl) => {
                  trackUploadedImage(photoUrl);
                  setDraft((prev) => ({ ...prev, photoUrl }));
                }}
                uploadPathPrefix={dishId ? `dishes/${dishId}` : 'dishes/uploads'}
                altName={draft.name.en.trim() || 'Dish photo'}
                aspectRatioHint="4:3"
              />

              {/* Badges & Visibility Switches */}
              <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Dish Badges
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {DISH_BADGE_VALUES.map((badge: DishBadge) => {
                      const active = draft.badges.includes(badge);
                      return (
                        <button
                          key={badge}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              badges: active
                                ? prev.badges.filter((b) => b !== badge)
                                : [...prev.badges, badge],
                            }))
                          }
                          className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {ADMIN_BADGE_META[badge].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <Sparkles
                        className="h-4 w-4 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block text-sm font-semibold text-[var(--text-primary)]">
                          Today&apos;s Special
                        </span>
                        <span className="text-xs text-[var(--text-secondary)]">
                          Highlights this dish at the top of the menu
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.isTodaysSpecial}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          isTodaysSpecial: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 rounded accent-[var(--accent-primary)]"
                    />
                  </label>

                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 px-3.5 py-2.5">
                    <div>
                      <span className="block text-sm font-semibold text-[var(--text-primary)]">
                        Available on Customer Menu
                      </span>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {draft.available
                          ? 'Visible to guests as soon as saved'
                          : 'Hidden draft — only visible in Admin'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.available}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          available: e.target.checked,
                        }))
                      }
                      className="h-5 w-5 rounded accent-[var(--accent-primary)]"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NUTRITION */}
      {activeTab === 'nutrition' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
          <div className="space-y-5 xl:col-span-7">
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:grid-cols-2">
              {(
                [
                  {
                    key: 'calories',
                    label: 'Calories (kcal)',
                    max: 10000,
                    error: caloriesError,
                  },
                  {
                    key: 'protein',
                    label: 'Protein (g)',
                    max: 1000,
                    error: proteinError,
                  },
                  {
                    key: 'carbs',
                    label: 'Carbohydrates (g)',
                    max: 1000,
                    error: carbsError,
                  },
                  { key: 'fat', label: 'Fat (g)', max: 1000, error: fatError },
                  {
                    key: 'fiber',
                    label: 'Dietary Fiber (g)',
                    max: 1000,
                    error: fiberError,
                  },
                ] as const
              ).map((metric) => (
                <div key={metric.key}>
                  <label
                    htmlFor={`nutrition-${metric.key}`}
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    {metric.label}
                  </label>
                  <input
                    id={`nutrition-${metric.key}`}
                    type="number"
                    min={0}
                    max={metric.max}
                    step="0.1"
                    value={draft.nutrition[metric.key]}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDraft((prev) => ({
                        ...prev,
                        nutrition: {
                          ...prev.nutrition,
                          [metric.key]: Number.isFinite(val) ? val : 0,
                        },
                      }));
                    }}
                    className="font-tabular mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {metric.error && (
                    <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                      {metric.error}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <LocalizedField
              label="Serving Size (Optional)"
              value={draft.nutrition.servingSize}
              onChange={(servingSize) =>
                setDraft((prev) => ({
                  ...prev,
                  nutrition: { ...prev.nutrition, servingSize },
                }))
              }
              maxLength={120}
              required={false}
              placeholder={{
                en: 'e.g. 1 plated portion (350 g)',
                am: 'ለምሳሌ፡ 1 መደበኛ ሰሐን (350 ግ)',
                om: 'Fkn: Saaxinii 1 (350 g)',
              }}
              context="Food serving size unit"
            />
          </div>

          {/* Live Nutrition Card Preview */}
          <aside className="xl:sticky xl:top-24 xl:col-span-5">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-[var(--accent-primary)] uppercase">
                  Live Nutrition Preview
                </span>
                {localize(draft.nutrition.servingSize, previewLang).trim() && (
                  <span className="text-xs text-[var(--text-muted)]">
                    {localize(draft.nutrition.servingSize, previewLang)}
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                  <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringR}
                      fill="none"
                      stroke="var(--bg-surface)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringR}
                      fill="none"
                      stroke="var(--accent-primary)"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringC}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span className="font-tabular text-lg font-bold text-[var(--text-primary)]">
                      {Math.max(0, draft.nutrition.calories || 0)}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">kcal</span>
                  </div>
                </div>

                <div className="w-full flex-1 space-y-2.5">
                  {[
                    {
                      label: 'Protein',
                      value: Math.max(0, draft.nutrition.protein || 0),
                      color: 'var(--status-success)',
                    },
                    {
                      label: 'Carbs',
                      value: Math.max(0, draft.nutrition.carbs || 0),
                      color: 'var(--accent-primary)',
                    },
                    {
                      label: 'Fat',
                      value: Math.max(0, draft.nutrition.fat || 0),
                      color: 'var(--status-warning)',
                    },
                    {
                      label: 'Fiber',
                      value: Math.max(0, draft.nutrition.fiber || 0),
                      color: 'var(--text-secondary)',
                    },
                  ].map((m) => (
                    <div key={m.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[var(--text-primary)]">
                          {m.label}
                        </span>
                        <span className="font-tabular font-semibold text-[var(--text-primary)]">
                          {m.value}g
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.min(100, (m.value / macroMax) * 100)}%`,
                            backgroundColor: m.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 3: INGREDIENTS */}
      {activeTab === 'ingredients' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Ingredients ({ingredients.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Drag handles or arrows to reorder. Use &ldquo;Add Many&rdquo; to list several ingredient names quickly and add descriptions/photos later.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAddManyOpen((v) => !v)}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  addManyOpen
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <ListPlus className="h-4 w-4" aria-hidden="true" />
                <span>Add Many</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setEditingIngredient({
                    id: `tmp-ing-${Date.now()}`,
                    name: { en: '', am: '', om: '' },
                    description: { en: '', am: '', om: '' },
                    photoUrl: '',
                    order: ingredients.length + 1,
                  })
                }
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Ingredient</span>
              </button>
            </div>
          </div>

          {addManyOpen && (
            <div className="space-y-3 rounded-2xl border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)]/25 p-4">
              <label
                htmlFor="add-many-ingredients-text"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Quick Add Multiple Ingredients (one per line or comma-separated)
              </label>
              <textarea
                id="add-many-ingredients-text"
                rows={4}
                value={addManyText}
                onChange={(e) => setAddManyText(e.target.value)}
                placeholder={'Ivory Teff Grain\nHighland Berbere\nCaramelized Shallots\nRoasted Garlic'}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddManyOpen(false);
                    setAddManyText('');
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddManyIngredients}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-foreground)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Ingredients to Dish</span>
                </button>
              </div>
            </div>
          )}

          {ingredients.length === 0 ? (
            <AdminEmptyState
              icon={Salad}
              title="No ingredients added yet"
              description="Add ingredients individually with photos or use Add Many to enter a list in seconds."
              actionLabel="Add First Ingredient"
              onAction={() =>
                setEditingIngredient({
                  id: `tmp-ing-${Date.now()}`,
                  name: { en: '', am: '', om: '' },
                  description: { en: '', am: '', om: '' },
                  photoUrl: '',
                  order: 1,
                })
              }
            />
          ) : (
            <ReorderList
              items={ingredients}
              getKey={(item) => item.id}
              ariaLabel="Reorder dish ingredients"
              onReorder={(next) =>
                setIngredients(
                  next.map((item, idx) => ({ ...item, order: idx + 1 }))
                )
              }
              renderItem={(item) => (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                      {item.photoUrl ? (
                        <ResolvedImage
                          src={item.photoUrl}
                          alt={item.name.en}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Salad className="h-5 w-5 text-[var(--accent-primary)] opacity-70" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                        {localize(item.name, previewLang) || item.name.en}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                        {localize(item.description, previewLang) ||
                          'No description yet'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingIngredient({ ...item })}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteIngredient(item)}
                      aria-label={`Remove ingredient ${item.name.en}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--status-danger)]/35 bg-[var(--status-danger)]/8 px-3 py-1.5 text-xs font-medium text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              )}
            />
          )}
        </div>
      )}

      {/* TAB 4: BENEFITS */}
      {activeTab === 'benefits' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <LocalizedField
              label="Health Benefits Summary"
              value={draft.benefitsSummary}
              onChange={(benefitsSummary) =>
                setDraft((prev) => ({ ...prev, benefitsSummary }))
              }
              multiline
              rows={5}
              maxLength={2500}
              required={false}
              context="Summary of the nutritional and wellness benefits of a restaurant dish"
            />
          </div>
          <div className="lg:col-span-5">
            <ImageField
              label="Benefits Highlight Photo (Optional)"
              value={draft.benefitsPhotoUrl}
              onChange={(benefitsPhotoUrl) => {
                trackUploadedImage(benefitsPhotoUrl);
                setDraft((prev) => ({ ...prev, benefitsPhotoUrl }));
              }}
              uploadPathPrefix={dishId ? `dishes/${dishId}/benefits` : 'dishes/benefits'}
              altName={`${draft.name.en.trim() || 'Dish'} benefits`}
              aspectRatioHint="16:9"
            />
          </div>
        </div>
      )}

      {/* TAB 5: HEALTH ASPECTS */}
      {activeTab === 'health-aspects' && (
        <div className="space-y-5">
          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Health Aspects ({healthAspects.length})
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Rate how strongly this dish supports each health area (1–5). Pick a suggestion below to pre-fill all 3 languages automatically.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSuggestionsModalKind('healthAspects')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Suggestions</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingAspect({
                      id: `tmp-ha-${Date.now()}`,
                      aspect: { en: '', am: '', om: '' },
                      level: 4,
                      explanation: { en: '', am: '', om: '' },
                      photoUrl: '',
                      order: healthAspects.length + 1,
                    })
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-foreground)]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Custom Aspect</span>
                </button>
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                Quick-Pick Suggestions (Pre-fills EN / አማ / OM):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.healthAspects.map((item, idx) => (
                  <button
                    key={`${item.en}-${idx}`}
                    type="button"
                    onClick={() => handlePickHealthAspectSuggestion(item)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                  >
                    <Plus className="h-3 w-3 text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>{localize(item, previewLang) || item.en}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {healthAspects.length === 0 ? (
            <AdminEmptyState
              icon={HeartPulse}
              title="No health aspects added yet"
              description="Click any suggestion chip above or add a custom health benefit aspect."
            />
          ) : (
            <ReorderList
              items={healthAspects}
              getKey={(item) => item.id}
              ariaLabel="Reorder health aspects"
              onReorder={(next) =>
                setHealthAspects(
                  next.map((item, idx) => ({ ...item, order: idx + 1 }))
                )
              }
              renderItem={(item) => (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                      {item.photoUrl ? (
                        <ResolvedImage
                          src={item.photoUrl}
                          alt={item.aspect.en}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <HeartPulse className="h-5 w-5 text-[var(--status-success)]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                        {localize(item.aspect, previewLang) || item.aspect.en}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="range"
                          min={1}
                          max={5}
                          step={1}
                          aria-label={`${item.aspect.en} strength level`}
                          value={item.level}
                          onChange={(e) => {
                            const nextLvl = Number(e.target.value) as HealthAspectLevel;
                            setHealthAspects((prev) =>
                              prev.map((entry) =>
                                entry.id === item.id
                                  ? { ...entry, level: nextLvl }
                                  : entry
                              )
                            );
                          }}
                          className="w-28 accent-[var(--status-success)]"
                        />
                        <span className="font-tabular text-xs font-semibold text-[var(--status-success)]">
                          {item.level} / 5
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingAspect({ ...item })}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHealthAspect(item)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--status-danger)]/35 bg-[var(--status-danger)]/8 px-3 py-1.5 text-xs font-medium text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              )}
            />
          )}
        </div>
      )}

      {/* TAB 6: AVOID-WITH CONDITIONS */}
      {activeTab === 'avoid-with' && (
        <div className="space-y-5">
          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Avoid-With Conditions ({avoidWith.length})
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Warn guests with specific dietary or medical considerations. Pick a suggestion below to pre-fill all 3 languages automatically.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSuggestionsModalKind('avoidConditions')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit Suggestions</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingAvoid({
                      id: `tmp-aw-${Date.now()}`,
                      condition: { en: '', am: '', om: '' },
                      reason: { en: '', am: '', om: '' },
                      photoUrl: '',
                      order: avoidWith.length + 1,
                    })
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-foreground)]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Custom Condition</span>
                </button>
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                Quick-Pick Suggestions (Pre-fills EN / አማ / OM):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.avoidConditions.map((item, idx) => (
                  <button
                    key={`${item.en}-${idx}`}
                    type="button"
                    onClick={() => handlePickAvoidSuggestion(item)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--status-warning)] hover:bg-[var(--status-warning)]/10"
                  >
                    <Plus className="h-3 w-3 text-[var(--status-warning)]" aria-hidden="true" />
                    <span>{localize(item, previewLang) || item.en}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {avoidWith.length === 0 ? (
            <AdminEmptyState
              icon={ShieldAlert}
              title="No avoid-with conditions listed"
              description="Pick a suggestion chip above or add a custom dietary caution."
            />
          ) : (
            <ReorderList
              items={avoidWith}
              getKey={(item) => item.id}
              ariaLabel="Reorder avoid-with conditions"
              onReorder={(next) =>
                setAvoidWith(next.map((item, idx) => ({ ...item, order: idx + 1 })))
              }
              renderItem={(item) => (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--status-warning)]/30 bg-[var(--status-warning)]/10">
                      {item.photoUrl ? (
                        <ResolvedImage
                          src={item.photoUrl}
                          alt={item.condition.en}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-[var(--status-warning)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                        {localize(item.condition, previewLang) || item.condition.en}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                        {localize(item.reason, previewLang) || 'No explanation yet'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingAvoid({ ...item })}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAvoidWith(item)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--status-danger)]/35 bg-[var(--status-danger)]/8 px-3 py-1.5 text-xs font-medium text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              )}
            />
          )}
        </div>
      )}

      {/* TAB 7: EXTRA PHOTOS & ALLERGEN TAGS */}
      {activeTab === 'media-allergens' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Extra Photo Gallery */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Extra Photo Gallery ({draft.extraPhotos.length}/20)
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Additional dish angles or plating photos shown on the Choice Screen gallery.
                </p>
              </div>
              <button
                type="button"
                disabled={draft.extraPhotos.length >= 20}
                onClick={() =>
                  setEditingExtraPhoto({
                    id: `ep-${Date.now()}`,
                    url: '',
                    caption: { en: '', am: '', om: '' },
                    isNew: true,
                  })
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-foreground)] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Photo</span>
              </button>
            </div>

            {draft.extraPhotos.length === 0 ? (
              <AdminEmptyState
                icon={ImageIcon}
                title="No extra photos yet"
                description="Upload extra close-ups or serving photos for guests to tap and zoom."
              />
            ) : (
              <ReorderList
                items={draft.extraPhotos}
                getKey={(item) => item.id}
                ariaLabel="Reorder extra dish photos"
                onReorder={(next) =>
                  setDraft((prev) => ({ ...prev, extraPhotos: next }))
                }
                renderItem={(item, idx) => (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                        <ResolvedImage
                          src={item.url}
                          alt={item.caption.en || `Extra photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {localize(item.caption, previewLang) || `Photo #${idx + 1}`}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Order #{idx + 1}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingExtraPhoto({ ...item })}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            extraPhotos: prev.extraPhotos.filter(
                              (ep) => ep.id !== item.id
                            ),
                          }))
                        }
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--status-danger)]/35 bg-[var(--status-danger)]/8 px-3 py-1.5 text-xs font-medium text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                )}
              />
            )}
          </section>

          {/* Allergen Tags */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Allergen Tags ({draft.allergenTags.length}/30)
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Free localized allergen labels displayed on the Choice Screen and used by the AI assistant.
                </p>
              </div>
              <button
                type="button"
                disabled={draft.allergenTags.length >= 30}
                onClick={() =>
                  setEditingAllergen({
                    id: `tag-${Date.now()}`,
                    label: { en: '', am: '', om: '' },
                    isNew: true,
                  })
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-foreground)] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Tag</span>
              </button>
            </div>

            {draft.allergenTags.length === 0 ? (
              <AdminEmptyState
                icon={Layers}
                title="No allergen tags"
                description="Add allergen tags such as Gluten, Tree Nuts, Dairy, or Sesame."
              />
            ) : (
              <div className="space-y-2">
                {draft.allergenTags.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {localize(tag.label, previewLang) || tag.label.en}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {[tag.label.en, tag.label.am, tag.label.om]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingAllergen({ ...tag })}
                        aria-label={`Edit allergen ${tag.label.en}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            allergenTags: prev.allergenTags.filter(
                              (t) => t.id !== tag.id
                            ),
                          }))
                        }
                        aria-label={`Remove allergen ${tag.label.en}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 8: CUSTOMER PREVIEW */}
      {activeTab === 'preview' && (
        <DishCustomerPreview
          draft={draft}
          ingredients={ingredients}
          healthAspects={healthAspects}
          avoidWith={avoidWith}
          categories={categories}
          previewLang={previewLang}
          onPreviewLangChange={onPreviewLangChange}
        />
      )}

      {/* Sticky Save / Discard Bar */}
      <SaveCancelBar
        dirty={dirty}
        saving={saving}
        disabled={hasValidationErrors || isOffline}
        saveLabel={isNew ? 'Create Dish' : 'Save Dish'}
        onSave={() => void handleSave()}
        onCancel={() => void handleDiscard()}
      />

      {/* MODALS FOR SUB-ITEMS & SUGGESTIONS */}

      {/* Ingredient Modal */}
      <AnimatePresence>
        {editingIngredient && (
          <SubItemModal
            title={
              ingredients.some((i) => i.id === editingIngredient.id)
                ? 'Edit Ingredient'
                : 'Add Ingredient'
            }
            onClose={() => setEditingIngredient(null)}
            canSave={editingIngredient.name.en.trim().length > 0}
            onSave={() => {
              const cleaned: DishIngredient = {
                ...editingIngredient,
                name: { ...editingIngredient.name },
                description: { ...editingIngredient.description },
              };
              setIngredients((prev) => {
                const exists = prev.some((i) => i.id === cleaned.id);
                return exists
                  ? prev.map((i) => (i.id === cleaned.id ? cleaned : i))
                  : [...prev, { ...cleaned, order: prev.length + 1 }];
              });
              setEditingIngredient(null);
            }}
          >
            <LocalizedField
              label="Ingredient Name"
              value={editingIngredient.name}
              onChange={(name) =>
                setEditingIngredient((prev) => (prev ? { ...prev, name } : prev))
              }
              maxLength={200}
              required
              context="Culinary ingredient name"
            />
            <LocalizedField
              label="Short Description"
              value={editingIngredient.description}
              onChange={(description) =>
                setEditingIngredient((prev) =>
                  prev ? { ...prev, description } : prev
                )
              }
              multiline
              rows={2}
              maxLength={1200}
              required={false}
              context="Brief ingredient origin or preparation detail"
            />
            <ImageField
              label="Ingredient Photo (Optional)"
              value={editingIngredient.photoUrl}
              onChange={(photoUrl) => {
                trackUploadedImage(photoUrl);
                setEditingIngredient((prev) =>
                  prev ? { ...prev, photoUrl } : prev
                );
              }}
              uploadPathPrefix={
                dishId ? `dishes/${dishId}/ingredients` : 'dishes/ingredients'
              }
              altName={editingIngredient.name.en || 'Ingredient'}
              aspectRatioHint="1:1"
            />
          </SubItemModal>
        )}
      </AnimatePresence>

      {/* Health Aspect Modal */}
      <AnimatePresence>
        {editingAspect && (
          <SubItemModal
            title={
              healthAspects.some((a) => a.id === editingAspect.id)
                ? 'Edit Health Aspect'
                : 'Add Health Aspect'
            }
            onClose={() => setEditingAspect(null)}
            canSave={editingAspect.aspect.en.trim().length > 0}
            onSave={() => {
              const cleaned = { ...editingAspect };
              setHealthAspects((prev) => {
                const exists = prev.some((a) => a.id === cleaned.id);
                return exists
                  ? prev.map((a) => (a.id === cleaned.id ? cleaned : a))
                  : [...prev, { ...cleaned, order: prev.length + 1 }];
              });
              setEditingAspect(null);
            }}
          >
            <LocalizedField
              label="Health Aspect"
              value={editingAspect.aspect}
              onChange={(aspect) =>
                setEditingAspect((prev) => (prev ? { ...prev, aspect } : prev))
              }
              maxLength={200}
              required
              context="Nutritional or wellness benefit category"
            />

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 p-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="aspect-level-range"
                  className="text-sm font-semibold text-[var(--text-primary)]"
                >
                  Contribution Level (1–5)
                </label>
                <span className="font-tabular text-sm font-bold text-[var(--status-success)]">
                  {editingAspect.level} / 5
                </span>
              </div>
              <input
                id="aspect-level-range"
                type="range"
                min={1}
                max={5}
                step={1}
                value={editingAspect.level}
                onChange={(e) =>
                  setEditingAspect((prev) =>
                    prev
                      ? { ...prev, level: Number(e.target.value) as HealthAspectLevel }
                      : prev
                  )
                }
                className="mt-3 w-full accent-[var(--status-success)]"
              />
            </div>

            <LocalizedField
              label="Explanation"
              value={editingAspect.explanation}
              onChange={(explanation) =>
                setEditingAspect((prev) =>
                  prev ? { ...prev, explanation } : prev
                )
              }
              multiline
              rows={2}
              maxLength={1500}
              required={false}
              context="Why this dish supports this health aspect"
            />
            <ImageField
              label="Aspect Photo (Optional)"
              value={editingAspect.photoUrl}
              onChange={(photoUrl) => {
                trackUploadedImage(photoUrl);
                setEditingAspect((prev) => (prev ? { ...prev, photoUrl } : prev));
              }}
              uploadPathPrefix={
                dishId ? `dishes/${dishId}/aspects` : 'dishes/aspects'
              }
              altName={editingAspect.aspect.en || 'Health aspect'}
              aspectRatioHint="1:1"
            />
          </SubItemModal>
        )}
      </AnimatePresence>

      {/* Avoid-With Condition Modal */}
      <AnimatePresence>
        {editingAvoid && (
          <SubItemModal
            title={
              avoidWith.some((a) => a.id === editingAvoid.id)
                ? 'Edit Dietary Caution'
                : 'Add Dietary Caution'
            }
            onClose={() => setEditingAvoid(null)}
            canSave={editingAvoid.condition.en.trim().length > 0}
            onSave={() => {
              const cleaned = { ...editingAvoid };
              setAvoidWith((prev) => {
                const exists = prev.some((a) => a.id === cleaned.id);
                return exists
                  ? prev.map((a) => (a.id === cleaned.id ? cleaned : a))
                  : [...prev, { ...cleaned, order: prev.length + 1 }];
              });
              setEditingAvoid(null);
            }}
          >
            <LocalizedField
              label="Condition"
              value={editingAvoid.condition}
              onChange={(condition) =>
                setEditingAvoid((prev) => (prev ? { ...prev, condition } : prev))
              }
              maxLength={200}
              required
              context="Medical or dietary condition to avoid with this dish"
            />
            <LocalizedField
              label="Reason / Caution Note"
              value={editingAvoid.reason}
              onChange={(reason) =>
                setEditingAvoid((prev) => (prev ? { ...prev, reason } : prev))
              }
              multiline
              rows={2}
              maxLength={1500}
              required={false}
              context="Brief reason why a guest with this condition should avoid or modify this dish"
            />
            <ImageField
              label="Condition Icon / Photo (Optional)"
              value={editingAvoid.photoUrl}
              onChange={(photoUrl) => {
                trackUploadedImage(photoUrl);
                setEditingAvoid((prev) => (prev ? { ...prev, photoUrl } : prev));
              }}
              uploadPathPrefix={dishId ? `dishes/${dishId}/avoid` : 'dishes/avoid'}
              altName={editingAvoid.condition.en || 'Dietary caution'}
              aspectRatioHint="1:1"
            />
          </SubItemModal>
        )}
      </AnimatePresence>

      {/* Extra Photo Modal */}
      <AnimatePresence>
        {editingExtraPhoto && (
          <SubItemModal
            title={editingExtraPhoto.isNew ? 'Add Extra Photo' : 'Edit Extra Photo'}
            onClose={() => setEditingExtraPhoto(null)}
            canSave={editingExtraPhoto.url.trim().length > 0}
            onSave={() => {
              const nextItem = {
                id: editingExtraPhoto.id,
                url: editingExtraPhoto.url.trim(),
                caption: editingExtraPhoto.caption,
              };
              setDraft((prev) => {
                const exists = prev.extraPhotos.some((p) => p.id === nextItem.id);
                return {
                  ...prev,
                  extraPhotos: exists
                    ? prev.extraPhotos.map((p) =>
                        p.id === nextItem.id ? nextItem : p
                      )
                    : [...prev.extraPhotos, nextItem],
                };
              });
              setEditingExtraPhoto(null);
            }}
          >
            <ImageField
              label="Dish Photo"
              value={editingExtraPhoto.url}
              onChange={(url) => {
                trackUploadedImage(url);
                setEditingExtraPhoto((prev) => (prev ? { ...prev, url } : prev));
              }}
              uploadPathPrefix={dishId ? `dishes/${dishId}/extra` : 'dishes/extra'}
              altName={editingExtraPhoto.caption.en || draft.name.en || 'Dish gallery photo'}
              aspectRatioHint="4:3"
            />
            <LocalizedField
              label="Caption (Optional)"
              value={editingExtraPhoto.caption}
              onChange={(caption) =>
                setEditingExtraPhoto((prev) =>
                  prev ? { ...prev, caption } : prev
                )
              }
              maxLength={200}
              required={false}
              context="Short dish photo caption"
            />
          </SubItemModal>
        )}
      </AnimatePresence>

      {/* Allergen Tag Modal */}
      <AnimatePresence>
        {editingAllergen && (
          <SubItemModal
            title={editingAllergen.isNew ? 'Add Allergen Tag' : 'Edit Allergen Tag'}
            onClose={() => setEditingAllergen(null)}
            canSave={editingAllergen.label.en.trim().length > 0}
            onSave={() => {
              const nextTag = {
                id: editingAllergen.id,
                label: editingAllergen.label,
              };
              setDraft((prev) => {
                const exists = prev.allergenTags.some((t) => t.id === nextTag.id);
                return {
                  ...prev,
                  allergenTags: exists
                    ? prev.allergenTags.map((t) =>
                        t.id === nextTag.id ? nextTag : t
                      )
                    : [...prev.allergenTags, nextTag],
                };
              });
              setEditingAllergen(null);
            }}
          >
            <LocalizedField
              label="Allergen Tag"
              value={editingAllergen.label}
              onChange={(label) =>
                setEditingAllergen((prev) => (prev ? { ...prev, label } : prev))
              }
              maxLength={120}
              required
              placeholder={{ en: 'e.g. Tree Nuts', am: 'ለምሳሌ፡ ለውዝ', om: 'Fkn: Loozii' }}
              context="Food allergen tag displayed on a restaurant menu dish"
            />
          </SubItemModal>
        )}
      </AnimatePresence>

      {/* Editable Suggestion Lists Modal */}
      <DishSuggestionsModal
        open={Boolean(suggestionsModalKind)}
        kind={suggestionsModalKind ?? 'healthAspects'}
        suggestions={suggestions}
        isOffline={isOffline}
        onClose={() => setSuggestionsModalKind(null)}
      />

      {/* Unsaved Changes Confirmation when clicking Back */}
      <ConfirmDialog
        open={leaveConfirmOpen}
        title={labels.dialogs.dishEditorLeave.title}
        message={labels.dialogs.dishEditorLeave.message}
        confirmLabel={labels.dialogs.dishEditorLeave.confirmLabel}
        cancelLabel={labels.dialogs.dishEditorLeave.cancelLabel}
        danger
        onConfirm={() => {
          setLeaveConfirmOpen(false);
          void cleanupSessionOrphans().finally(() => {
            onDirtyChange?.(false);
            onBack();
          });
        }}
        onCancel={() => setLeaveConfirmOpen(false)}
      />

      {/* Concurrent Edit Conflict Confirmation */}
      <ConfirmDialog
        open={conflictConfirmOpen}
        title={
          remoteConflict === 'deleted'
            ? labels.dialogs.dishConflict.deletedTitle
            : labels.dialogs.dishConflict.updatedTitle
        }
        message={
          remoteConflict === 'deleted'
            ? labels.dialogs.dishConflict.deletedMessage
            : labels.dialogs.dishConflict.updatedMessage
        }
        confirmLabel={labels.dialogs.dishConflict.confirmLabel}
        cancelLabel={
          remoteConflict === 'deleted'
            ? labels.feedback.cancel
            : labels.dialogs.dishConflict.reloadLabel
        }
        danger
        onConfirm={() => {
          setConflictConfirmOpen(false);
          void handleSave(true);
        }}
        onCancel={() => {
          setConflictConfirmOpen(false);
          if (remoteConflict === 'updated') {
            setRemoteConflict(null);
            setRetryNonce((n) => n + 1);
          }
        }}
      />

      {/* AnimatePresence spacer for reduced motion */}
      {prefersReducedMotion === null ? null : null}
    </div>
  );
}

interface SubItemModalProps {
  title: string;
  canSave: boolean;
  onClose: () => void;
  onSave: () => void;
  children: React.ReactNode;
}

function SubItemModal({
  title,
  canSave,
  onClose,
  onSave,
  children,
}: SubItemModalProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={
          prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={
          prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }
        }
        transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <h3 className="font-display text-lg font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">{children}</div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSave}
            onClick={onSave}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] disabled:opacity-50"
          >
            Apply to Dish
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
