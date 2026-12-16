import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckSquare,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderInput,
  ImageOff,
  Languages,
  LayoutGrid,
  ListOrdered,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Square,
  Table2,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { useSettings } from '../../../hooks/useSettings';
import {
  bulkUpdateDishAvailability,
  bulkUpdateDishCategory,
  deleteDishesWithSubItems,
  duplicateDish,
  fetchDishDeletionSummary,
  reorderDishes,
  subscribeToAdminDishes,
  subscribeToCategories,
  toggleDishAvailability,
  type DishDeletionSummary,
} from '../../../services/adminService';
import { formatDishPrice } from '../../../services/dishesService';
import { localize } from '../../../services/settingsService';
import type { Category, Dish, Language } from '../../../types';
import { ResolvedImage } from '../../ResolvedImage';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  useAdminToast,
} from '../AdminFeedback';
import { ReorderList } from '../ReorderList';
import { DishEditorPage } from '../dishes/DishEditorPage';
import {
  ADMIN_BADGE_META,
  getDishMissingTranslationFields,
  hasDishMissingPhoto,
  hasDishMissingTranslations,
} from '../dishes/dishHelpers';

export interface DishesSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  isOffline?: boolean;
}

type ViewMode = 'table' | 'grid' | 'reorder';
type AvailabilityFilter = 'all' | 'available' | 'hidden';
type IssueFilter = 'all' | 'missing-translations' | 'missing-photo';
type SortOption =
  | 'order'
  | 'name-asc'
  | 'name-desc'
  | 'price-asc'
  | 'price-desc'
  | 'updated-desc';

const PREVIEW_LANGS: { code: Language; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'am', label: 'አማ' },
  { code: 'om', label: 'OM' },
];

function formatUpdatedAt(timestamp: number): string {
  if (!timestamp || !Number.isFinite(timestamp)) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return '—';
  }
}

function formatAdminDishPriceCell(
  dish: Dish,
  defaultCurrency: string
): { text: string; hiddenNote?: string } {
  const formattedVisible = formatDishPrice(dish, defaultCurrency);
  if (formattedVisible) {
    return { text: formattedVisible };
  }
  if (typeof dish.price === 'number' && Number.isFinite(dish.price)) {
    const currency = (dish.currency || defaultCurrency || 'ETB').trim();
    const num = Number.isInteger(dish.price)
      ? dish.price.toLocaleString()
      : dish.price.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
    return { text: `${num} ${currency}`, hiddenNote: 'Hidden on menu' };
  }
  return { text: '—' };
}

function resolveDishSubRoute(pathname: string): {
  mode: 'list' | 'new' | 'edit';
  dishId?: string;
} {
  const normalized = pathname.replace(/\/+$/, '');
  if (normalized === '/admin/dishes') {
    return { mode: 'list' };
  }
  if (normalized === '/admin/dishes/new') {
    return { mode: 'new' };
  }
  const match = normalized.match(/^\/admin\/dishes\/([^/]+)$/);
  if (match && match[1]) {
    try {
      return { mode: 'edit', dishId: decodeURIComponent(match[1]) };
    } catch {
      return { mode: 'edit', dishId: match[1] };
    }
  }
  return { mode: 'list' };
}

export function DishesSection({
  onDirtyChange,
  isOffline = false,
}: DishesSectionProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { labels } = useAdminLanguage();
  const prefersReducedMotion = useReducedMotion();
  const { branding } = useSettings();
  const { showToast } = useAdminToast();
  const defaultCurrency = branding.defaultCurrency || 'ETB';

  const subRoute = useMemo(
    () => resolveDishSubRoute(location.pathname),
    [location.pathname]
  );

  // Real-time catalog subscriptions
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  // List UI state
  const [previewLang, setPreviewLang] = useState<Language>('en');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [issueFilter, setIssueFilter] = useState<IssueFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('order');

  // Row / bulk operation states
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkTargetCategory, setBulkTargetCategory] = useState<string>('');

  // Detailed deletion confirmation modal state
  const [deleteTargets, setDeleteTargets] = useState<Dish[] | null>(null);
  const [deleteSummary, setDeleteSummary] =
    useState<DishDeletionSummary | null>(null);
  const [loadingDeleteSummary, setLoadingDeleteSummary] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const togglingRef = useRef(false);
  const duplicatingRef = useRef(false);
  const reorderingRef = useRef(false);
  const deletingRef = useRef(false);
  const bulkBusyRef = useRef(false);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let dishesReady = false;
    let catsReady = false;
    const markReady = () => {
      if (dishesReady && catsReady) setLoading(false);
    };

    const unsubDishes = subscribeToAdminDishes(
      (list) => {
        setDishes(list);
        dishesReady = true;
        setError(null);
        markReady();
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubCats = subscribeToCategories(
      (list) => {
        setCategories(list);
        catsReady = true;
        markReady();
      },
      () => {
        catsReady = true;
        markReady();
      }
    );

    return () => {
      unsubDishes();
      unsubCats();
    };
  }, [retryNonce]);

  // Prune stale selections if dishes get deleted
  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const validIds = new Set(dishes.map((d) => d.id));
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) next.add(id);
      });
      return next.size === prev.size ? prev : next;
    });
  }, [dishes]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((cat) => map.set(cat.id, cat));
    return map;
  }, [categories]);

  const nextOrder = useMemo(
    () => dishes.reduce((max, d) => Math.max(max, d.order), 0) + 1,
    [dishes]
  );

  const stats = useMemo(() => {
    let availableCount = 0;
    let missingTransCount = 0;
    let missingPhotoCount = 0;
    for (const d of dishes) {
      if (d.available) availableCount += 1;
      if (hasDishMissingTranslations(d)) missingTransCount += 1;
      if (hasDishMissingPhoto(d)) missingPhotoCount += 1;
    }
    return {
      total: dishes.length,
      available: availableCount,
      hidden: dishes.length - availableCount,
      missingTrans: missingTransCount,
      missingPhoto: missingPhotoCount,
    };
  }, [dishes]);

  const filteredAndSortedDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = dishes.filter((dish) => {
      if (categoryFilter === 'uncategorized') {
        if (dish.categoryId && categoryMap.has(dish.categoryId)) return false;
      } else if (categoryFilter !== 'all') {
        if (dish.categoryId !== categoryFilter) return false;
      }

      if (availabilityFilter === 'available' && !dish.available) return false;
      if (availabilityFilter === 'hidden' && dish.available) return false;

      if (
        issueFilter === 'missing-translations' &&
        !hasDishMissingTranslations(dish)
      ) {
        return false;
      }
      if (issueFilter === 'missing-photo' && !hasDishMissingPhoto(dish)) {
        return false;
      }

      if (q) {
        const cat = dish.categoryId ? categoryMap.get(dish.categoryId) : undefined;
        const haystack = [
          dish.name.en,
          dish.name.am ?? '',
          dish.name.om ?? '',
          dish.description.en,
          cat?.name.en ?? '',
          cat?.name.am ?? '',
          cat?.name.om ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return localize(a.name, previewLang).localeCompare(
            localize(b.name, previewLang)
          );
        case 'name-desc':
          return localize(b.name, previewLang).localeCompare(
            localize(a.name, previewLang)
          );
        case 'price-asc': {
          const ap = typeof a.price === 'number' ? a.price : Number.POSITIVE_INFINITY;
          const bp = typeof b.price === 'number' ? b.price : Number.POSITIVE_INFINITY;
          return ap - bp || a.order - b.order;
        }
        case 'price-desc': {
          const ap = typeof a.price === 'number' ? a.price : -1;
          const bp = typeof b.price === 'number' ? b.price : -1;
          return bp - ap || a.order - b.order;
        }
        case 'updated-desc':
          return (b.updatedAt || 0) - (a.updatedAt || 0) || a.order - b.order;
        case 'order':
        default:
          return a.order - b.order;
      }
    });

    return sorted;
  }, [
    dishes,
    searchQuery,
    categoryFilter,
    availabilityFilter,
    issueFilter,
    sortBy,
    previewLang,
    categoryMap,
  ]);

  const orderedAllDishes = useMemo(
    () => [...dishes].sort((a, b) => a.order - b.order),
    [dishes]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    categoryFilter !== 'all' ||
    availabilityFilter !== 'all' ||
    issueFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setAvailabilityFilter('all');
    setIssueFilter('all');
    setSortBy('order');
  };

  const selectedDishes = useMemo(
    () => dishes.filter((d) => selectedIds.has(d.id)),
    [dishes, selectedIds]
  );

  const allFilteredSelected =
    filteredAndSortedDishes.length > 0 &&
    filteredAndSortedDishes.every((d) => selectedIds.has(d.id));

  const toggleSelectOne = (dishId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(dishId)) {
        next.delete(dishId);
      } else {
        next.add(dishId);
      }
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredAndSortedDishes.forEach((d) => next.delete(d.id));
      } else {
        filteredAndSortedDishes.forEach((d) => next.add(d.id));
      }
      return next;
    });
  };

  const handleToggleAvailability = async (dish: Dish) => {
    if (togglingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before changing dish availability.', 'error');
      return;
    }
    togglingRef.current = true;
    setTogglingId(dish.id);
    try {
      await toggleDishAvailability(dish, !dish.available);
      showToast(
        !dish.available
          ? `"${dish.name.en}" is now visible on the customer menu.`
          : `"${dish.name.en}" is now hidden from the customer menu.`,
        'info'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update availability.',
        'error'
      );
    } finally {
      togglingRef.current = false;
      setTogglingId(null);
    }
  };

  const handleDuplicateDish = async (dish: Dish) => {
    if (duplicatingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before duplicating a dish.', 'error');
      return;
    }
    duplicatingRef.current = true;
    setDuplicatingId(dish.id);
    try {
      const newDishId = await duplicateDish(dish.id, nextOrder);
      showToast(
        `Duplicated "${dish.name.en}" with all sub-items and photos. Opening copy...`,
        'success'
      );
      navigate(`/admin/dishes/${newDishId}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to duplicate dish.',
        'error'
      );
    } finally {
      duplicatingRef.current = false;
      setDuplicatingId(null);
    }
  };

  const handleReorder = async (nextOrdered: Dish[]) => {
    if (reorderingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before reordering dishes.', 'error');
      return;
    }
    const previous = dishes;
    setDishes(nextOrdered.map((item, idx) => ({ ...item, order: idx + 1 })));
    reorderingRef.current = true;
    setReordering(true);
    try {
      await reorderDishes(nextOrdered);
      showToast('Dish menu order updated.', 'success');
    } catch (err) {
      setDishes(previous);
      showToast(
        err instanceof Error ? err.message : 'Failed to reorder dishes.',
        'error'
      );
    } finally {
      reorderingRef.current = false;
      setReordering(false);
    }
  };

  const openDeleteModal = async (targets: Dish[]) => {
    if (targets.length === 0) return;
    setDeleteTargets(targets);
    setDeleteSummary(null);
    setLoadingDeleteSummary(true);
    try {
      const summary = await fetchDishDeletionSummary(targets);
      setDeleteSummary(summary);
    } catch {
      setDeleteSummary({
        dishCount: targets.length,
        ingredientsCount: 0,
        healthAspectsCount: 0,
        avoidWithCount: 0,
        extraPhotosCount: targets.reduce(
          (sum, d) => sum + (d.extraPhotos?.length ?? 0),
          0
        ),
        storedImagesCount: 0,
      });
    } finally {
      setLoadingDeleteSummary(false);
    }
  };

  const closeDeleteModal = useCallback(() => {
    if (deleting) return;
    setDeleteTargets(null);
    setDeleteSummary(null);
  }, [deleting]);

  useEffect(() => {
    if (!deleteTargets || deleteTargets.length === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDeleteModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTargets, closeDeleteModal]);

  const confirmDelete = async () => {
    if (!deleteTargets || deleteTargets.length === 0 || deletingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before deleting dishes.', 'error');
      return;
    }
    deletingRef.current = true;
    setDeleting(true);
    try {
      await deleteDishesWithSubItems(deleteTargets);
      const deletedSet = new Set(deleteTargets.map((d) => d.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        deletedSet.forEach((id) => next.delete(id));
        return next;
      });
      showToast(
        deleteTargets.length === 1
          ? `Deleted "${deleteTargets[0].name.en}", all sub-items, and stored images.`
          : `Deleted ${deleteTargets.length} dishes, all sub-items, and stored images.`,
        'info'
      );
      setDeleteTargets(null);
      setDeleteSummary(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete dishes.',
        'error'
      );
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  const handleBulkAvailability = async (available: boolean) => {
    if (selectedDishes.length === 0 || bulkBusyRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before running bulk updates.', 'error');
      return;
    }
    bulkBusyRef.current = true;
    setBulkBusy(true);
    try {
      await bulkUpdateDishAvailability(selectedDishes, available);
      showToast(
        `${available ? 'Published' : 'Hid'} ${selectedDishes.length} dish(es).`,
        'success'
      );
      setSelectedIds(new Set());
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Bulk availability update failed.',
        'error'
      );
    } finally {
      bulkBusyRef.current = false;
      setBulkBusy(false);
    }
  };

  const handleBulkCategoryChange = async () => {
    if (selectedDishes.length === 0 || bulkBusyRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before running bulk updates.', 'error');
      return;
    }
    const targetId = bulkTargetCategory.trim() || null;
    const catLabel = targetId
      ? categoryMap.get(targetId)?.name.en || 'selected category'
      : 'Uncategorized';
    bulkBusyRef.current = true;
    setBulkBusy(true);
    try {
      await bulkUpdateDishCategory(selectedDishes, targetId, catLabel);
      showToast(
        `Moved ${selectedDishes.length} dish(es) to ${catLabel}.`,
        'success'
      );
      setSelectedIds(new Set());
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update dish categories.',
        'error'
      );
    } finally {
      bulkBusyRef.current = false;
      setBulkBusy(false);
    }
  };

  // Sub-route: Dish Editor (New or Edit)
  if (subRoute.mode === 'new' || subRoute.mode === 'edit') {
    return (
      <DishEditorPage
        key={subRoute.dishId ?? 'new-dish'}
        dishId={subRoute.mode === 'edit' ? subRoute.dishId : undefined}
        nextOrder={nextOrder}
        categories={categories}
        previewLang={previewLang}
        onPreviewLangChange={setPreviewLang}
        isOffline={isOffline}
        onDirtyChange={onDirtyChange}
        onBack={() => navigate('/admin/dishes')}
        onSavedNewDish={(newId) => navigate(`/admin/dishes/${newId}`, { replace: true })}
      />
    );
  }

  // Ensure list view does not keep stale dirty state from a previous route
  // (Handed smoothly when DishEditorPage unmounts via its cleanup effect)

  if (loading) {
    return <AdminLoadingState rows={5} />;
  }

  if (error) {
    return <AdminErrorState message={error} onRetry={retry} />;
  }

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)] sm:text-xl">
              {labels.sections.dishes.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              {labels.sections.dishes.subtitle}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)]">
                {stats.total} {labels.sections.dishes.totalLabel}
              </span>
              <span className="rounded-lg border border-[var(--status-success)]/25 bg-[var(--status-success)]/10 px-2.5 py-1 font-medium text-[var(--status-success)]">
                {stats.available} {labels.sections.dishes.liveLabel}
              </span>
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)]">
                {stats.hidden} {labels.sections.dishes.hiddenLabel}
              </span>
              {stats.missingTrans > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setIssueFilter((prev) =>
                      prev === 'missing-translations' ? 'all' : 'missing-translations'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 transition-colors hover:bg-amber-500/18 dark:text-amber-300"
                >
                  <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {stats.missingTrans} {labels.sections.dishes.missingTranslationsLabel}
                  </span>
                </button>
              )}
              {stats.missingPhoto > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setIssueFilter((prev) =>
                      prev === 'missing-photo' ? 'all' : 'missing-photo'
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 transition-colors hover:bg-amber-500/18 dark:text-amber-300"
                >
                  <ImageOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {stats.missingPhoto} {labels.sections.dishes.missingPhotoLabel}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Preview Language Switcher */}
            <div
              role="group"
              aria-label="Preview dish names in language"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
            >
              {PREVIEW_LANGS.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setPreviewLang(lang.code)}
                  className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                    previewLang === lang.code
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <a
              href="#/menu"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:text-sm"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{labels.sections.dishes.previewCustomerSite}</span>
            </a>

            <button
              type="button"
              onClick={() => navigate('/admin/dishes/new')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{labels.sections.dishes.addNewDish}</span>
            </button>
          </div>
        </div>
      </section>

      {dishes.length === 0 ? (
        <AdminEmptyState
          icon={UtensilsCrossed}
          title={labels.sections.dishes.emptyTitle}
          description={labels.sections.dishes.emptyDesc}
          actionLabel={labels.sections.dishes.addNewDish}
          onAction={() => navigate('/admin/dishes/new')}
        />
      ) : (
        <>
          {/* Search, Filters, Sort & View Mode Bar */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)] sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Search */}
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes in EN, አማርኛ, or Afaan Oromo..."
                  aria-label="Search dishes"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-4 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {/* View Mode Switcher */}
              <div
                role="group"
                aria-label="Dishes view mode"
                className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                    viewMode === 'table'
                      ? 'bg-[var(--bg-surface-elevated)] font-semibold text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[var(--bg-surface-elevated)] font-semibold text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('reorder')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                    viewMode === 'reorder'
                      ? 'bg-[var(--bg-surface-elevated)] font-semibold text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reorder</span>
                </button>
              </div>
            </div>

            {viewMode !== 'reorder' && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {/* Category Filter */}
                <label className="block">
                  <span className="sr-only">Filter by category</span>
                  <select
                    aria-label="Filter by category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
                  >
                    <option value="all">All categories</option>
                    <option value="uncategorized">Uncategorized</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.iconOrEmoji ? `${cat.iconOrEmoji} ` : ''}
                        {localize(cat.name, previewLang)}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Availability Filter */}
                <label className="block">
                  <span className="sr-only">Filter by availability</span>
                  <select
                    aria-label="Filter by availability"
                    value={availabilityFilter}
                    onChange={(e) =>
                      setAvailabilityFilter(e.target.value as AvailabilityFilter)
                    }
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
                  >
                    <option value="all">All availability</option>
                    <option value="available">Available (Live)</option>
                    <option value="hidden">Hidden only</option>
                  </select>
                </label>

                {/* Issue Filter */}
                <label className="block">
                  <span className="sr-only">Filter by completeness</span>
                  <select
                    aria-label="Filter by completeness"
                    value={issueFilter}
                    onChange={(e) => setIssueFilter(e.target.value as IssueFilter)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
                  >
                    <option value="all">All completeness checks</option>
                    <option value="missing-translations">Missing translations</option>
                    <option value="missing-photo">Missing primary photo</option>
                  </select>
                </label>

                {/* Sort */}
                <label className="relative block">
                  <span className="sr-only">Sort dishes</span>
                  <ArrowUpDown
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <select
                    aria-label="Sort dishes"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-3 pl-9 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
                  >
                    <option value="order">Sort: Menu order</option>
                    <option value="name-asc">Sort: Name (A–Z)</option>
                    <option value="name-desc">Sort: Name (Z–A)</option>
                    <option value="price-asc">Sort: Price (Low–High)</option>
                    <option value="price-desc">Sort: Price (High–Low)</option>
                    <option value="updated-desc">Sort: Last updated</option>
                  </select>
                </label>
              </div>
            )}

            {hasActiveFilters && viewMode !== 'reorder' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span>
                  Showing {filteredAndSortedDishes.length} of {dishes.length} dish(es)
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset filters</span>
                </button>
              </div>
            )}
          </section>

          {/* Bulk Action Bar */}
          <AnimatePresence>
            {selectedIds.size > 0 && viewMode !== 'reorder' && (
              <motion.section
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)]/70 px-4 py-3 shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {selectedIds.size} {labels.sections.dishes.selectedSuffix}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-xs font-medium text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
                  >
                    {labels.sections.dishes.clearSelection}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={bulkBusy || isOffline}
                    onClick={() => void handleBulkAvailability(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{labels.sections.dishes.bulkShow}</span>
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy || isOffline}
                    onClick={() => void handleBulkAvailability(false)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
                  >
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{labels.sections.dishes.bulkHide}</span>
                  </button>

                  {/* Bulk Category Change */}
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Bulk target category"
                      value={bulkTargetCategory}
                      onChange={(e) => setBulkTargetCategory(e.target.value)}
                      disabled={bulkBusy || isOffline}
                      className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    >
                      <option value="">{labels.sections.dishes.uncategorized}</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.iconOrEmoji ? `${cat.iconOrEmoji} ` : ''}
                          {cat.name.en}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={bulkBusy || isOffline}
                      onClick={() => void handleBulkCategoryChange()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
                    >
                      <FolderInput className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{labels.sections.dishes.bulkMoveCategory}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={bulkBusy || isOffline}
                    onClick={() => void openDeleteModal(selectedDishes)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--status-danger)] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{labels.sections.dishes.bulkDeleteSelected}</span>
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* View 1: Drag-to-Reorder Mode */}
          {viewMode === 'reorder' ? (
            <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                    {labels.sections.dishes.reorderTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {labels.sections.dishes.reorderSubtitle}
                  </p>
                </div>
                {reordering && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    {labels.sections.dishes.savingOrder}
                  </span>
                )}
              </div>

              <ReorderList
                items={orderedAllDishes}
                getKey={(dish) => dish.id}
                onReorder={(next) => void handleReorder(next)}
                disabled={reordering || isOffline}
                ariaLabel="Reorder dishes"
                renderItem={(dish, index) => {
                  const cat = dish.categoryId
                    ? categoryMap.get(dish.categoryId)
                    : undefined;
                  return (
                    <div className="flex items-center gap-3">
                      <span className="w-6 shrink-0 text-center text-xs font-semibold text-[var(--text-muted)]">
                        #{index + 1}
                      </span>
                      <div className="h-11 w-14 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                        {dish.photoUrl ? (
                          <ResolvedImage
                            src={dish.photoUrl}
                            alt={localize(dish.name, previewLang)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                            <ImageOff className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {localize(dish.name, previewLang)}
                          </p>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                              dish.available
                                ? 'bg-[var(--status-success)]/12 text-[var(--status-success)]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                            }`}
                          >
                            {dish.available ? 'Live' : 'Hidden'}
                          </span>
                        </div>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          {cat ? localize(cat.name, previewLang) : 'Uncategorized'}
                        </p>
                      </div>
                    </div>
                  );
                }}
              />
            </section>
          ) : filteredAndSortedDishes.length === 0 ? (
            <AdminEmptyState
              icon={Search}
              title="No matching dishes"
              description="No dishes match your current search or filter settings."
              actionLabel="Reset Filters"
              onAction={clearFilters}
            />
          ) : viewMode === 'grid' ? (
            /* View 2: Grid Cards */
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1 text-xs text-[var(--text-secondary)]">
                <button
                  type="button"
                  onClick={toggleSelectAllFiltered}
                  className="inline-flex min-h-[36px] items-center gap-2 font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  {allFilteredSelected ? (
                    <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
                  ) : (
                    <Square className="h-4 w-4 text-[var(--text-muted)]" />
                  )}
                  <span>
                    {allFilteredSelected
                      ? 'Deselect all shown'
                      : `Select all ${filteredAndSortedDishes.length} shown`}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredAndSortedDishes.map((dish) => {
                  const isSelected = selectedIds.has(dish.id);
                  const cat = dish.categoryId
                    ? categoryMap.get(dish.categoryId)
                    : undefined;
                  const priceCell = formatAdminDishPriceCell(dish, defaultCurrency);
                  const missingTrans = getDishMissingTranslationFields(dish);
                  const missingPhoto = hasDishMissingPhoto(dish);
                  const displayName = localize(dish.name, previewLang);

                  return (
                    <article
                      key={dish.id}
                      className={`flex flex-col overflow-hidden rounded-2xl border bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] transition-colors ${
                        isSelected
                          ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
                          : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      {/* Thumbnail + Selection Overlay */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)]">
                        {dish.photoUrl ? (
                          <ResolvedImage
                            src={dish.photoUrl}
                            alt={displayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--text-muted)]">
                            <ImageOff className="h-7 w-7" aria-hidden="true" />
                            <span className="text-xs font-medium">Missing photo</span>
                          </div>
                        )}

                        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSelectOne(dish.id)}
                            aria-label={`Select ${dish.name.en}`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
                          >
                            {isSelected ? (
                              <CheckSquare className="h-4 w-4 text-amber-300" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={togglingId === dish.id || isOffline}
                            onClick={() => void handleToggleAvailability(dish)}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold backdrop-blur-sm transition-colors disabled:opacity-50 ${
                              dish.available
                                ? 'bg-emerald-600/90 text-white hover:bg-emerald-700'
                                : 'bg-black/65 text-white/90 hover:bg-black/80'
                            }`}
                          >
                            {togglingId === dish.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : dish.available ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                            <span>{dish.available ? 'Live' : 'Hidden'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">
                              {displayName}
                            </h3>
                            {previewLang !== 'en' &&
                              displayName !== dish.name.en && (
                                <p className="truncate text-xs text-[var(--text-muted)]">
                                  {dish.name.en}
                                </p>
                              )}
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {priceCell.text}
                            </p>
                            {priceCell.hiddenNote && (
                              <p className="text-[10px] text-[var(--text-muted)]">
                                {priceCell.hiddenNote}
                              </p>
                            )}
                          </div>
                        </div>

                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {cat
                            ? `${cat.iconOrEmoji ? `${cat.iconOrEmoji} ` : ''}${localize(
                                cat.name,
                                previewLang
                              )}`
                            : 'Uncategorized'}
                        </p>

                        {/* Badges & Completeness Indicators */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {dish.isTodaysSpecial && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              Today&apos;s Special
                            </span>
                          )}
                          {(dish.badges ?? []).map((badge) => (
                            <span
                              key={badge}
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${ADMIN_BADGE_META[badge].styleClass}`}
                            >
                              {ADMIN_BADGE_META[badge].label}
                            </span>
                          ))}
                          {missingPhoto && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                              <ImageOff className="h-3 w-3" aria-hidden="true" />
                              No photo
                            </span>
                          )}
                          {missingTrans.length > 0 && (
                            <span
                              title={`Missing: ${missingTrans.join(', ')}`}
                              className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
                            >
                              <Languages className="h-3 w-3" aria-hidden="true" />
                              {missingTrans.length} translation(s) missing
                            </span>
                          )}
                        </div>

                        <p className="mt-auto pt-3 text-[11px] text-[var(--text-muted)]">
                          Updated {formatUpdatedAt(dish.updatedAt)}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/dishes/${dish.id}`)}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>

                          <a
                            href={`#/dish/${dish.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Preview on customer site"
                            aria-label={`Preview ${dish.name.en} on customer site`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </a>

                          <button
                            type="button"
                            disabled={duplicatingId === dish.id || isOffline}
                            onClick={() => void handleDuplicateDish(dish)}
                            title="Duplicate dish"
                            aria-label={`Duplicate ${dish.name.en}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
                          >
                            {duplicatingId === dish.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Copy className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isOffline}
                            onClick={() => void openDeleteModal([dish])}
                            title="Delete dish"
                            aria-label={`Delete ${dish.name.en}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--status-danger)] transition-colors hover:border-[var(--status-danger)]/50 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            /* View 3: Table (Desktop) + Stacked Cards (Mobile) */
            <>
              <div className="hidden overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                        <th scope="col" className="w-11 px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={toggleSelectAllFiltered}
                            aria-label={
                              allFilteredSelected
                                ? 'Deselect all dishes'
                                : 'Select all dishes'
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                          >
                            {allFilteredSelected ? (
                              <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Dish
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Category
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Price
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Status
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Badges &amp; Checks
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Updated
                        </th>
                        <th scope="col" className="px-3 py-3 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredAndSortedDishes.map((dish) => {
                        const isSelected = selectedIds.has(dish.id);
                        const cat = dish.categoryId
                          ? categoryMap.get(dish.categoryId)
                          : undefined;
                        const priceCell = formatAdminDishPriceCell(
                          dish,
                          defaultCurrency
                        );
                        const missingTrans = getDishMissingTranslationFields(dish);
                        const missingPhoto = hasDishMissingPhoto(dish);
                        const displayName = localize(dish.name, previewLang);

                        return (
                          <tr
                            key={dish.id}
                            className={`transition-colors hover:bg-[var(--bg-surface)]/55 ${
                              isSelected ? 'bg-[var(--accent-soft)]/35' : ''
                            }`}
                          >
                            <td className="px-3 py-3 text-center align-middle">
                              <button
                                type="button"
                                onClick={() => toggleSelectOne(dish.id)}
                                aria-label={`Select ${dish.name.en}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                              >
                                {isSelected ? (
                                  <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
                                ) : (
                                  <Square className="h-4 w-4" />
                                )}
                              </button>
                            </td>

                            <td className="px-3 py-3 align-middle">
                              <div className="flex items-center gap-3">
                                <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                                  {dish.photoUrl ? (
                                    <ResolvedImage
                                      src={dish.photoUrl}
                                      alt={displayName}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                                      <ImageOff className="h-4 w-4" aria-hidden="true" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 max-w-[220px]">
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/admin/dishes/${dish.id}`)}
                                    className="block truncate text-left font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                                  >
                                    {displayName}
                                  </button>
                                  {previewLang !== 'en' &&
                                    displayName !== dish.name.en && (
                                      <p className="truncate text-xs text-[var(--text-muted)]">
                                        {dish.name.en}
                                      </p>
                                    )}
                                  <p className="text-[11px] text-[var(--text-muted)]">
                                    Order #{dish.order}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-3 py-3 align-middle text-xs text-[var(--text-secondary)]">
                              {cat ? (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)]">
                                  {cat.iconOrEmoji && <span>{cat.iconOrEmoji}</span>}
                                  <span>{localize(cat.name, previewLang)}</span>
                                </span>
                              ) : (
                                <span className="text-[var(--text-muted)]">
                                  Uncategorized
                                </span>
                              )}
                            </td>

                            <td className="px-3 py-3 align-middle text-xs whitespace-nowrap">
                              <span className="font-semibold text-[var(--text-primary)]">
                                {priceCell.text}
                              </span>
                              {priceCell.hiddenNote && (
                                <span className="block text-[10px] text-[var(--text-muted)]">
                                  {priceCell.hiddenNote}
                                </span>
                              )}
                            </td>

                            <td className="px-3 py-3 align-middle">
                              <button
                                type="button"
                                disabled={togglingId === dish.id || isOffline}
                                onClick={() => void handleToggleAvailability(dish)}
                                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                  dish.available
                                    ? 'border-[var(--status-success)]/30 bg-[var(--status-success)]/12 text-[var(--status-success)] hover:bg-[var(--status-success)]/20'
                                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {togglingId === dish.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : dish.available ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5" />
                                )}
                                <span>{dish.available ? 'Available' : 'Hidden'}</span>
                              </button>
                            </td>

                            <td className="px-3 py-3 align-middle">
                              <div className="flex max-w-[240px] flex-wrap gap-1">
                                {dish.isTodaysSpecial && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                                    Special
                                  </span>
                                )}
                                {(dish.badges ?? []).map((badge) => (
                                  <span
                                    key={badge}
                                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${ADMIN_BADGE_META[badge].styleClass}`}
                                  >
                                    {ADMIN_BADGE_META[badge].label}
                                  </span>
                                ))}
                                {missingPhoto && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                                    <ImageOff className="h-3 w-3" aria-hidden="true" />
                                    No photo
                                  </span>
                                )}
                                {missingTrans.length > 0 && (
                                  <span
                                    title={`Missing: ${missingTrans.join(', ')}`}
                                    className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300"
                                  >
                                    <Languages className="h-3 w-3" aria-hidden="true" />
                                    {missingTrans.length} missing
                                  </span>
                                )}
                                {!dish.isTodaysSpecial &&
                                  (dish.badges?.length ?? 0) === 0 &&
                                  !missingPhoto &&
                                  missingTrans.length === 0 && (
                                    <span className="text-xs text-[var(--text-muted)]">
                                      Complete
                                    </span>
                                  )}
                              </div>
                            </td>

                            <td className="px-3 py-3 align-middle text-xs whitespace-nowrap text-[var(--text-secondary)]">
                              {formatUpdatedAt(dish.updatedAt)}
                            </td>

                            <td className="px-3 py-3 text-right align-middle">
                              <div className="inline-flex items-center justify-end gap-1">
                                <a
                                  href={`#/dish/${dish.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Preview on customer site"
                                  aria-label={`Preview ${dish.name.en} on customer site`}
                                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                                >
                                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/admin/dishes/${dish.id}`)}
                                  title="Edit dish"
                                  aria-label={`Edit ${dish.name.en}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                                >
                                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={duplicatingId === dish.id || isOffline}
                                  onClick={() => void handleDuplicateDish(dish)}
                                  title="Duplicate dish"
                                  aria-label={`Duplicate ${dish.name.en}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
                                >
                                  {duplicatingId === dish.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Copy className="h-4 w-4" aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isOffline}
                                  onClick={() => void openDeleteModal([dish])}
                                  title="Delete dish"
                                  aria-label={`Delete ${dish.name.en}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--status-danger)] transition-colors hover:border-[var(--status-danger)]/50 disabled:opacity-50"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Card Stack for Table Mode */}
              <div className="space-y-3 md:hidden">
                <div className="flex items-center justify-between px-1 text-xs">
                  <button
                    type="button"
                    onClick={toggleSelectAllFiltered}
                    className="inline-flex min-h-[36px] items-center gap-2 font-medium text-[var(--text-primary)]"
                  >
                    {allFilteredSelected ? (
                      <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
                    ) : (
                      <Square className="h-4 w-4 text-[var(--text-muted)]" />
                    )}
                    <span>
                      {allFilteredSelected ? 'Deselect all' : 'Select all shown'}
                    </span>
                  </button>
                </div>

                {filteredAndSortedDishes.map((dish) => {
                  const isSelected = selectedIds.has(dish.id);
                  const cat = dish.categoryId
                    ? categoryMap.get(dish.categoryId)
                    : undefined;
                  const priceCell = formatAdminDishPriceCell(dish, defaultCurrency);
                  const missingTrans = getDishMissingTranslationFields(dish);
                  const missingPhoto = hasDishMissingPhoto(dish);
                  const displayName = localize(dish.name, previewLang);

                  return (
                    <div
                      key={dish.id}
                      className={`rounded-2xl border bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)] ${
                        isSelected
                          ? 'border-[var(--accent-primary)]'
                          : 'border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(dish.id)}
                          aria-label={`Select ${dish.name.en}`}
                          className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
                          ) : (
                            <Square className="h-4 w-4 text-[var(--text-muted)]" />
                          )}
                        </button>

                        <div className="h-14 w-18 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                          {dish.photoUrl ? (
                            <ResolvedImage
                              src={dish.photoUrl}
                              alt={displayName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
                              <ImageOff className="h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {displayName}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)]">
                            {cat ? localize(cat.name, previewLang) : 'Uncategorized'} ·{' '}
                            {priceCell.text}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            Updated {formatUpdatedAt(dish.updatedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {dish.isTodaysSpecial && (
                          <span className="rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                            Today&apos;s Special
                          </span>
                        )}
                        {(dish.badges ?? []).map((badge) => (
                          <span
                            key={badge}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${ADMIN_BADGE_META[badge].styleClass}`}
                          >
                            {ADMIN_BADGE_META[badge].label}
                          </span>
                        ))}
                        {missingPhoto && (
                          <span className="rounded-md border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            No photo
                          </span>
                        )}
                        {missingTrans.length > 0 && (
                          <span className="rounded-md border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            {missingTrans.length} missing translation(s)
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <button
                          type="button"
                          disabled={togglingId === dish.id || isOffline}
                          onClick={() => void handleToggleAvailability(dish)}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                            dish.available
                              ? 'border-[var(--status-success)]/30 bg-[var(--status-success)]/12 text-[var(--status-success)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {dish.available ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                          <span>{dish.available ? 'Available' : 'Hidden'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => navigate(`/admin/dishes/${dish.id}`)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        <a
                          href={`#/dish/${dish.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Preview ${dish.name.en} on customer site`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>

                        <button
                          type="button"
                          disabled={duplicatingId === dish.id || isOffline}
                          onClick={() => void handleDuplicateDish(dish)}
                          aria-label={`Duplicate ${dish.name.en}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-50"
                        >
                          {duplicatingId === dish.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => void openDeleteModal([dish])}
                          aria-label={`Delete ${dish.name.en}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--status-danger)] disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {/* Detailed Dish Deletion Confirmation Modal */}
      <AnimatePresence>
        {deleteTargets && deleteTargets.length > 0 && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-delete-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={closeDeleteModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 text-[var(--text-primary)] shadow-2xl"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-danger)]/12 text-[var(--status-danger)]">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="dish-delete-modal-title"
                    className="font-display text-lg font-semibold text-[var(--text-primary)]"
                  >
                    {deleteTargets.length === 1
                      ? labels.dialogs.dishDelete.singleTitleTemplate.replace(
                          '{name}',
                          deleteTargets[0].name.en
                        )
                      : labels.dialogs.dishDelete.multiTitleTemplate.replace(
                          '{count}',
                          String(deleteTargets.length)
                        )}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                    {labels.dialogs.dishDelete.warning}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs sm:text-sm">
                {loadingDeleteSummary || !deleteSummary ? (
                  <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{labels.dialogs.dishDelete.scanning}</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {labels.dialogs.dishDelete.willDeleteHeading}
                    </p>
                    <ul className="space-y-1 text-[var(--text-secondary)]">
                      <li>
                        • <strong className="text-[var(--text-primary)]">{deleteSummary.dishCount}</strong>{' '}
                        dish{deleteSummary.dishCount === 1 ? '' : 'es'}
                        {deleteTargets.length <= 3 &&
                          ` (${deleteTargets.map((d) => d.name.en).join(', ')})`}
                      </li>
                      <li>
                        • <strong className="text-[var(--text-primary)]">{deleteSummary.ingredientsCount}</strong>{' '}
                        ingredient item{deleteSummary.ingredientsCount === 1 ? '' : 's'}
                      </li>
                      <li>
                        • <strong className="text-[var(--text-primary)]">{deleteSummary.healthAspectsCount}</strong>{' '}
                        health aspect{deleteSummary.healthAspectsCount === 1 ? '' : 's'}
                      </li>
                      <li>
                        • <strong className="text-[var(--text-primary)]">{deleteSummary.avoidWithCount}</strong>{' '}
                        avoid-with caution{deleteSummary.avoidWithCount === 1 ? '' : 's'}
                      </li>
                      <li>
                        • <strong className="text-[var(--text-primary)]">{deleteSummary.extraPhotosCount}</strong>{' '}
                        extra gallery photo{deleteSummary.extraPhotosCount === 1 ? '' : 's'}
                      </li>
                      <li>
                        • <strong className="text-[var(--text-primary)]">{deleteSummary.storedImagesCount}</strong>{' '}
                        stored image file{deleteSummary.storedImagesCount === 1 ? '' : 's'} (if unused elsewhere)
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={closeDeleteModal}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
                >
                  {labels.feedback.cancel}
                </button>
                <button
                  type="button"
                  disabled={deleting || loadingDeleteSummary}
                  onClick={() => void confirmDelete()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--status-danger)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {deleting
                      ? labels.dialogs.dishDelete.deletingLabel
                      : deleteTargets.length === 1
                        ? labels.dialogs.dishDelete.singleConfirm
                        : labels.dialogs.dishDelete.multiConfirmTemplate.replace(
                            '{count}',
                            String(deleteTargets.length)
                          )}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
