import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Eye,
  EyeOff,
  FolderTree,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import {
  deleteCategoryWithResolution,
  reorderCategories,
  saveCategory,
  subscribeToAdminDishes,
  subscribeToCategories,
  toggleCategoryVisibility,
} from '../../../services/adminService';
import type { Category, Dish, L } from '../../../types';
import {
  validateMaxLength,
  validateRequiredEnglish,
} from '../../../utils/adminValidation';
import { ResolvedImage } from '../../ResolvedImage';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  ConfirmDialog,
  useAdminToast,
} from '../AdminFeedback';
import { ImageField } from '../ImageField';
import { LocalizedField } from '../LocalizedField';
import { ReorderList } from '../ReorderList';

export interface CategoriesSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  isOffline?: boolean;
}

interface CategoryFormState {
  id?: string;
  name: L;
  description: L;
  iconOrEmoji: string;
  imageUrl: string;
  visible: boolean;
  order: number;
  createdAt?: number;
}

const PRESET_EMOJIS = ['🍽️', '🌅', '🥗', '🍲', '🥩', '🐟', '🥬', '🍰', '☕', '🥤'];

function makeEmptyCategoryForm(nextOrder: number): CategoryFormState {
  return {
    name: { en: '', am: '', om: '' },
    description: { en: '', am: '', om: '' },
    iconOrEmoji: '',
    imageUrl: '',
    visible: true,
    order: nextOrder,
  };
}

export function CategoriesSection({
  onDirtyChange,
  isOffline = false,
}: CategoriesSectionProps) {
  const { labels } = useAdminLanguage();
  const prefersReducedMotion = useReducedMotion();
  const { showToast } = useAdminToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(() =>
    makeEmptyCategoryForm(1)
  );
  const [initialFormSnapshot, setInitialFormSnapshot] = useState('');
  const [savingForm, setSavingForm] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  // Delete resolution modal state
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteMode, setDeleteMode] = useState<'move' | 'uncategorize'>(
    'uncategorize'
  );
  const [moveTargetId, setMoveTargetId] = useState('');
  const [deleting, setDeleting] = useState(false);

  const savingFormRef = useRef(false);
  const togglingRef = useRef(false);
  const deletingRef = useRef(false);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let catsReady = false;
    let dishesReady = false;
    const checkDone = () => {
      if (catsReady && dishesReady) setLoading(false);
    };

    const unsubCats = subscribeToCategories(
      (list) => {
        setCategories(list);
        catsReady = true;
        setError(null);
        checkDone();
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubDishes = subscribeToAdminDishes(
      (list) => {
        setDishes(list);
        dishesReady = true;
        checkDone();
      },
      () => {
        dishesReady = true;
        checkDone();
      }
    );

    return () => {
      unsubCats();
      unsubDishes();
    };
  }, [retryNonce]);

  const isFormDirty = useMemo(
    () => editorOpen && JSON.stringify(form) !== initialFormSnapshot,
    [editorOpen, form, initialFormSnapshot]
  );

  useEffect(() => {
    onDirtyChange?.(isFormDirty);
    return () => onDirtyChange?.(false);
  }, [isFormDirty, onDirtyChange]);

  useEffect(() => {
    if (!editorOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingFormRef.current) {
        setEditorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorOpen]);

  useEffect(() => {
    if (!deleteTarget) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingRef.current) {
        setDeleteTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget]);

  const dishCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const dish of dishes) {
      if (dish.categoryId) {
        counts.set(dish.categoryId, (counts.get(dish.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [dishes]);

  const openCreateModal = () => {
    const maxOrder = categories.reduce((m, c) => Math.max(m, c.order), 0);
    const nextForm = makeEmptyCategoryForm(maxOrder + 1);
    setForm(nextForm);
    setInitialFormSnapshot(JSON.stringify(nextForm));
    setEditorOpen(true);
  };

  const openEditModal = (cat: Category) => {
    const nextForm: CategoryFormState = {
      id: cat.id,
      name: { ...cat.name },
      description: cat.description ? { ...cat.description } : { en: '', am: '', om: '' },
      iconOrEmoji: cat.iconOrEmoji ?? '',
      imageUrl: cat.imageUrl ?? '',
      visible: cat.visible !== false,
      order: cat.order,
      createdAt: cat.createdAt,
    };
    setForm(nextForm);
    setInitialFormSnapshot(JSON.stringify(nextForm));
    setEditorOpen(true);
  };

  const nameError =
    validateRequiredEnglish(form.name, 'Category Name') ||
    validateMaxLength(form.name.en, 160, 'Category Name');
  const iconError = validateMaxLength(form.iconOrEmoji, 32, 'Icon or Emoji');
  const formHasError = Boolean(nameError || iconError);

  const handleSaveCategory = async () => {
    if (savingFormRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving categories.', 'error');
      return;
    }
    if (formHasError) {
      showToast(nameError || iconError || 'Fix validation errors first.', 'error');
      return;
    }

    savingFormRef.current = true;
    setSavingForm(true);
    try {
      await saveCategory({
        id: form.id,
        name: form.name,
        description: form.description,
        iconOrEmoji: form.iconOrEmoji,
        imageUrl: form.imageUrl,
        visible: form.visible,
        order: form.order,
        createdAt: form.createdAt,
      });
      showToast(
        form.id ? 'Category updated.' : 'Category created.',
        'success'
      );
      setEditorOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save category.',
        'error'
      );
    } finally {
      savingFormRef.current = false;
      setSavingForm(false);
    }
  };

  const handleToggleVisible = async (cat: Category) => {
    if (togglingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before changing visibility.', 'error');
      return;
    }
    const nextVisible = cat.visible === false;
    togglingRef.current = true;
    setTogglingId(cat.id);
    try {
      await toggleCategoryVisibility(cat, nextVisible);
      showToast(
        nextVisible
          ? `"${cat.name.en}" is now visible on the customer menu.`
          : `"${cat.name.en}" hidden from the customer menu.`,
        'info'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update visibility.',
        'error'
      );
    } finally {
      togglingRef.current = false;
      setTogglingId(null);
    }
  };

  const handleReorder = async (nextOrdered: Category[]) => {
    if (isOffline) {
      showToast('Reconnect to the internet before reordering.', 'error');
      return;
    }
    const previous = categories;
    setCategories(nextOrdered.map((cat, idx) => ({ ...cat, order: idx + 1 })));
    setReordering(true);
    try {
      await reorderCategories(nextOrdered);
      showToast('Category order updated.', 'success');
    } catch (err) {
      setCategories(previous);
      showToast(
        err instanceof Error ? err.message : 'Failed to reorder categories.',
        'error'
      );
    } finally {
      setReordering(false);
    }
  };

  const handleRequestDelete = (cat: Category) => {
    const otherCategories = categories.filter((c) => c.id !== cat.id);
    const affectedCount = dishCountByCategory.get(cat.id) ?? 0;
    if (affectedCount > 0 && otherCategories.length > 0) {
      setDeleteMode('move');
      setMoveTargetId(otherCategories[0].id);
    } else {
      setDeleteMode('uncategorize');
      setMoveTargetId('');
    }
    setDeleteTarget(cat);
  };

  const deleteTargetDishCount = deleteTarget
    ? dishCountByCategory.get(deleteTarget.id) ?? 0
    : 0;
  const otherCategoriesForMove = useMemo(
    () =>
      deleteTarget ? categories.filter((c) => c.id !== deleteTarget.id) : [],
    [categories, deleteTarget]
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before deleting a category.', 'error');
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    try {
      const affected = await deleteCategoryWithResolution({
        category: deleteTarget,
        resolution:
          deleteTargetDishCount > 0 ? deleteMode : 'uncategorize',
        targetCategoryId:
          deleteTargetDishCount > 0 && deleteMode === 'move'
            ? moveTargetId
            : undefined,
      });
      showToast(
        affected > 0
          ? `Category deleted and ${affected} dish(es) updated.`
          : 'Category deleted.',
        'success'
      );
      setDeleteTarget(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete category.',
        'error'
      );
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            {labels.sections.categories.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {labels.sections.categories.subtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={isOffline}
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{labels.sections.categories.addCategory}</span>
        </button>
      </header>

      {loading ? (
        <AdminLoadingState rows={4} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={retry} />
      ) : categories.length === 0 ? (
        <AdminEmptyState
          icon={FolderTree}
          title={labels.sections.categories.emptyTitle}
          description={labels.sections.categories.emptyDesc}
          actionLabel={labels.sections.categories.createFirst}
          onAction={openCreateModal}
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>
              {categories.length}{' '}
              {categories.length === 1 ? 'category' : 'categories'} • Drag handles or use arrows to reorder
            </span>
            {reordering && (
              <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>{labels.sections.dishes.savingOrder}</span>
              </span>
            )}
          </div>

          <ReorderList
            items={categories}
            getKey={(cat) => cat.id}
            disabled={reordering || isOffline}
            ariaLabel="Reorder menu categories"
            onReorder={(next) => void handleReorder(next)}
            renderItem={(cat) => {
              const count = dishCountByCategory.get(cat.id) ?? 0;
              const isVisible = cat.visible !== false;
              const isToggling = togglingId === cat.id;

              return (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {/* Thumbnail */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                      {cat.imageUrl ? (
                        <ResolvedImage
                          src={cat.imageUrl}
                          alt={cat.name.en}
                          className="h-full w-full object-cover"
                          fallback={
                            cat.iconOrEmoji ? (
                              <span className="text-xl" aria-hidden="true">
                                {cat.iconOrEmoji}
                              </span>
                            ) : (
                              <FolderTree
                                className="h-5 w-5 text-[var(--accent-primary)]"
                                aria-hidden="true"
                              />
                            )
                          }
                        />
                      ) : cat.iconOrEmoji ? (
                        <span className="text-xl" aria-hidden="true">
                          {cat.iconOrEmoji}
                        </span>
                      ) : (
                        <FolderTree
                          className="h-5 w-5 text-[var(--accent-primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display truncate text-base font-semibold text-[var(--text-primary)]">
                          {cat.iconOrEmoji && cat.imageUrl
                            ? `${cat.iconOrEmoji} ${cat.name.en}`
                            : cat.name.en}
                        </p>
                        {!isVisible && (
                          <span className="text-xs font-medium text-[var(--text-muted)]">
                            (Hidden)
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                        {count} {count === 1 ? 'dish' : 'dishes'}
                        {cat.name.am ? ` • ${cat.name.am}` : ''}
                        {cat.name.om ? ` • ${cat.name.om}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isToggling || isOffline}
                      onClick={() => void handleToggleVisible(cat)}
                      aria-label={
                        isVisible
                          ? `Hide ${cat.name.en}`
                          : `Show ${cat.name.en}`
                      }
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50 ${
                        isVisible
                          ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                          : 'border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 text-[var(--status-warning)]'
                      }`}
                    >
                      {isToggling ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : isVisible ? (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(cat)}
                      aria-label={`Edit ${cat.name.en}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => handleRequestDelete(cat)}
                      aria-label={`Delete ${cat.name.en}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--status-danger)]/35 bg-[var(--status-danger)]/8 px-3 py-2 text-xs font-medium text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger)]/15 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            }}
          />
        </div>
      )}

      {/* Add / Edit Category Modal */}
      <AnimatePresence>
        {editorOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={() => {
              if (!savingForm) setEditorOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 10 }
              }
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
                <h2
                  id="category-modal-title"
                  className="font-display text-lg font-semibold text-[var(--text-primary)]"
                >
                  {form.id ? 'Edit Category' : 'Add Category'}
                </h2>
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={() => setEditorOpen(false)}
                  aria-label="Close category dialog"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <LocalizedField
                  label="Category Name"
                  value={form.name}
                  onChange={(name) => setForm((prev) => ({ ...prev, name }))}
                  maxLength={160}
                  required
                  error={nameError}
                  context="Restaurant menu category name (e.g. Breakfast, Mains, Fasting Plates)"
                />

                <LocalizedField
                  label="Short Description (Optional)"
                  value={form.description}
                  onChange={(description) =>
                    setForm((prev) => ({ ...prev, description }))
                  }
                  multiline
                  rows={2}
                  maxLength={600}
                  required={false}
                  context="Optional menu category subtitle"
                />

                {/* Icon / Emoji + Visibility */}
                <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 p-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="cat-icon-input"
                      className="block text-sm font-semibold text-[var(--text-primary)]"
                    >
                      Icon or Emoji (Optional)
                    </label>
                    <input
                      id="cat-icon-input"
                      type="text"
                      maxLength={32}
                      value={form.iconOrEmoji}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          iconOrEmoji: e.target.value,
                        }))
                      }
                      placeholder="e.g. 🍲 or ☕"
                      className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PRESET_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          aria-label={`Use emoji ${emoji}`}
                          onClick={() =>
                            setForm((prev) => ({ ...prev, iconOrEmoji: emoji }))
                          }
                          className={`flex h-11 w-11 items-center justify-center rounded-lg border text-base transition-colors ${
                            form.iconOrEmoji === emoji
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                    {iconError && (
                      <p role="alert" className="mt-1.5 text-xs text-[var(--status-danger)]">
                        {iconError}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Show on Customer Menu
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Hidden categories stay saved here without appearing in the customer filter bar.
                      </p>
                    </div>
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 self-start">
                      <input
                        type="checkbox"
                        checked={form.visible}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            visible: e.target.checked,
                          }))
                        }
                        className="h-5 w-5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
                      />
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {form.visible ? 'Visible to guests' : 'Hidden'}
                      </span>
                    </label>
                  </div>
                </div>

                <ImageField
                  label="Category Thumbnail Image (Optional)"
                  value={form.imageUrl}
                  onChange={(imageUrl) =>
                    setForm((prev) => ({ ...prev, imageUrl }))
                  }
                  uploadPathPrefix="categories"
                  altName={form.name.en.trim() || 'Category thumbnail'}
                  aspectRatioHint="1:1"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] px-5 py-3.5">
                <button
                  type="button"
                  disabled={savingForm}
                  onClick={() => setEditorOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] disabled:opacity-50"
                >
                  {labels.feedback.cancel}
                </button>
                <button
                  type="button"
                  disabled={savingForm || formHasError || isOffline}
                  onClick={() => void handleSaveCategory()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  {savingForm && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{form.id ? 'Save Category' : 'Create Category'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Empty Category Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget && deleteTargetDishCount === 0)}
        title={labels.dialogs.deleteCategoryEmpty.title}
        message={
          deleteTarget
            ? labels.dialogs.deleteCategoryEmpty.messageTemplate.replace(
                '{name}',
                deleteTarget.name.en
              )
            : ''
        }
        confirmLabel={labels.dialogs.deleteCategoryEmpty.confirmLabel}
        danger
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />

      {/* Delete Non-Empty Category Dish Resolution Dialog */}
      <AnimatePresence>
        {deleteTarget && deleteTargetDishCount > 0 && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cat-delete-resolve-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={() => {
              if (!deleting) setDeleteTarget(null);
            }}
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
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning)]"
                  aria-hidden="true"
                />
                <div>
                  <h2
                    id="cat-delete-resolve-title"
                    className="font-display text-lg font-semibold text-[var(--text-primary)]"
                  >
                    {(deleteTargetDishCount === 1
                      ? labels.dialogs.deleteCategoryResolve.titleSingular
                      : labels.dialogs.deleteCategoryResolve.titlePlural
                    ).replace('{count}', String(deleteTargetDishCount))}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Dishes are never deleted automatically when removing &ldquo;
                    {deleteTarget.name.en}&rdquo;.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    otherCategoriesForMove.length === 0
                      ? 'cursor-not-allowed border-[var(--border-subtle)] opacity-50'
                      : deleteMode === 'move'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <input
                    type="radio"
                    name="cat-delete-mode"
                    disabled={otherCategoriesForMove.length === 0}
                    checked={deleteMode === 'move'}
                    onChange={() => setDeleteMode('move')}
                    className="mt-1 h-4 w-4 accent-[var(--accent-primary)]"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">
                      {labels.dialogs.deleteCategoryResolve.moveLabel}
                    </span>
                    {otherCategoriesForMove.length > 0 ? (
                      <select
                        disabled={deleteMode !== 'move' || deleting}
                        value={moveTargetId}
                        onChange={(e) => setMoveTargetId(e.target.value)}
                        className="mt-2 min-h-[40px] w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-50"
                      >
                        {otherCategoriesForMove.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name.en}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
                        {labels.dialogs.deleteCategoryResolve.noOtherCategories}
                      </span>
                    )}
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    deleteMode === 'uncategorize'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <input
                    type="radio"
                    name="cat-delete-mode"
                    checked={deleteMode === 'uncategorize'}
                    onChange={() => setDeleteMode('uncategorize')}
                    className="mt-1 h-4 w-4 accent-[var(--accent-primary)]"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">
                      {labels.dialogs.deleteCategoryResolve.uncategorizeLabel}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                      {labels.dialogs.deleteCategoryResolve.uncategorizeDesc}
                    </span>
                  </div>
                </label>
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] disabled:opacity-50"
                >
                  {labels.feedback.cancel}
                </button>
                <button
                  type="button"
                  disabled={
                    deleting ||
                    (deleteMode === 'move' && !moveTargetId)
                  }
                  onClick={() => void handleConfirmDelete()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--status-danger)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {deleting && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{labels.dialogs.deleteCategoryResolve.confirmLabel}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
