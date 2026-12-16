import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Loader2,
  RefreshCw,
  Replace,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { DEFAULT_MEDIA } from '../../../data/sampleData';
import { useSettings } from '../../../hooks/useSettings';
import { assertAdminOnline } from '../../../services/activityLogger';
import {
  deleteMediaLibraryAsset,
  fetchMediaLibrary,
  replaceMediaLibraryAsset,
  saveMediaSettings,
  type MediaLibraryItem,
} from '../../../services/adminService';
import type { MediaSettings } from '../../../types';
import { validateImageFile } from '../../../utils/adminValidation';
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

export interface MediaSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  onNavigate?: (path: string) => void;
  isOffline?: boolean;
}

type MediaTabId = 'slots' | 'library';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(ms: number): string {
  if (!ms) return 'Unknown date';
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Unknown date';
  }
}

function mediaEquals(a: MediaSettings, b: MediaSettings): boolean {
  return (
    a.choiceIngredientsImageUrl.trim() === b.choiceIngredientsImageUrl.trim() &&
    a.choiceBenefitsImageUrl.trim() === b.choiceBenefitsImageUrl.trim()
  );
}

export function MediaSection({
  onDirtyChange,
  onNavigate,
  isOffline = false,
}: MediaSectionProps) {
  const { labels } = useAdminLanguage();
  const { media } = useSettings();
  const { showToast } = useAdminToast();

  const [activeTab, setActiveTab] = useState<MediaTabId>('slots');

  // --- Tab 1: Media Slots (settings/media) ---
  const savedSlots = useMemo<MediaSettings>(
    () => ({
      choiceIngredientsImageUrl: media.choiceIngredientsImageUrl ?? '',
      choiceBenefitsImageUrl: media.choiceBenefitsImageUrl ?? '',
    }),
    [media]
  );

  const [slotDraft, setSlotDraft] = useState<MediaSettings>(savedSlots);
  const [savingSlots, setSavingSlots] = useState(false);
  const savingSlotsRef = useRef(false);

  const slotsDirty = useMemo(
    () => !mediaEquals(slotDraft, savedSlots),
    [slotDraft, savedSlots]
  );

  useEffect(() => {
    if (!slotsDirty) {
      setSlotDraft(savedSlots);
    }
  }, [savedSlots, slotsDirty]);

  useEffect(() => {
    onDirtyChange?.(slotsDirty);
    return () => onDirtyChange?.(false);
  }, [slotsDirty, onDirtyChange]);

  const handleSaveSlots = async () => {
    if (savingSlotsRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving media slots.', 'error');
      return;
    }

    savingSlotsRef.current = true;
    setSavingSlots(true);
    try {
      await saveMediaSettings(slotDraft);
      showToast('Media slots updated.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save media slots.',
        'error'
      );
    } finally {
      savingSlotsRef.current = false;
      setSavingSlots(false);
    }
  };

  // --- Tab 2: Media Library ---
  const [libraryItems, setLibraryItems] = useState<MediaLibraryItem[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [libraryLoadedOnce, setLibraryLoadedOnce] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [cacheBust, setCacheBust] = useState(0);

  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<MediaLibraryItem | null>(
    null
  );
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MediaLibraryItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);

  const loadLibrary = useCallback(async () => {
    setLibraryLoading(true);
    setLibraryError(null);
    try {
      const items = await fetchMediaLibrary();
      setLibraryItems(items);
      setLibraryLoadedOnce(true);
    } catch (err) {
      setLibraryError(
        err instanceof Error ? err.message : 'Could not load uploaded images.'
      );
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'library' && !libraryLoadedOnce && !libraryLoading) {
      void loadLibrary();
    }
  }, [activeTab, libraryLoadedOnce, libraryLoading, loadLibrary]);

  const filteredLibrary = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return libraryItems.filter((item) => {
      if (unusedOnly && item.usedIn.length > 0) return false;
      if (!q) return true;
      const inPath = item.path.toLowerCase().includes(q);
      const inUrl = item.url.toLowerCase().includes(q);
      const inUsage = item.usedIn.some(
        (u) =>
          u.label.toLowerCase().includes(q) || u.section.toLowerCase().includes(q)
      );
      return inPath || inUrl || inUsage;
    });
  }, [libraryItems, librarySearch, unusedOnly]);

  const totalStats = useMemo(() => {
    const totalBytes = libraryItems.reduce((acc, item) => acc + item.sizeBytes, 0);
    const unusedCount = libraryItems.filter(
      (item) => item.usedIn.length === 0
    ).length;
    return {
      count: libraryItems.length,
      totalBytes,
      unusedCount,
    };
  }, [libraryItems]);

  const handleStartReplace = (item: MediaLibraryItem) => {
    if (isOffline) {
      showToast('Reconnect to the internet before replacing an image.', 'error');
      return;
    }
    setReplaceTarget(item);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (file: File | undefined | null) => {
    const target = replaceTarget;
    setReplaceTarget(null);
    if (!file || !target) return;

    const validationErr = validateImageFile(file);
    if (validationErr) {
      showToast(validationErr, 'error');
      return;
    }

    try {
      assertAdminOnline();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Offline', 'error');
      return;
    }

    setReplacingId(target.id);
    try {
      const { nextUrl } = await replaceMediaLibraryAsset(target, file);
      setCacheBust((n) => n + 1);
      await loadLibrary();
      if (nextUrl === target.url) {
        showToast(
          'Image replaced in-place. Existing references now use the new image.',
          'success'
        );
      } else {
        showToast('Image uploaded to replace previous asset.', 'success');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to replace image.',
        'error'
      );
    } finally {
      setReplacingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before deleting images.', 'error');
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    try {
      await deleteMediaLibraryAsset(deleteTarget);
      setLibraryItems((prev) =>
        prev.filter((item) => item.id !== deleteTarget.id)
      );
      showToast('Image deleted from media storage.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to delete image.',
        'error'
      );
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  const deleteWarningMessage = useMemo(() => {
    if (!deleteTarget) return '';
    if (deleteTarget.usedIn.length === 0) {
      return `Permanently delete "${deleteTarget.path}" (${formatBytes(
        deleteTarget.sizeBytes
      )})? This asset is not currently referenced by Branding, Hotel Info, Media Slots, or any Dish.`;
    }
    const usageList = deleteTarget.usedIn
      .map((u) => `• ${u.label}`)
      .join('\n');
    return `WARNING: This image is currently active in ${deleteTarget.usedIn.length} location(s):\n\n${usageList}\n\nDeleting it will leave broken or blank fallback visuals in those places until replaced. Continue anyway?`;
  }, [deleteTarget]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.sections.media.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.sections.media.subtitle}
        </p>
      </header>

      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Media management views"
        className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'slots'}
          onClick={() => setActiveTab('slots')}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'slots'
              ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-foreground)]'
              : 'border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
          <span>{labels.sections.media.slotsTab}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'library'}
          onClick={() => setActiveTab('library')}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'library'
              ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-foreground)]'
              : 'border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          <span>{labels.sections.media.libraryTab}</span>
        </button>
      </div>

      {/* TAB 1: MEDIA SLOTS */}
      {activeTab === 'slots' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Slot 1: Choice Screen -> Ingredients Card */}
            <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    Ingredients Choice Card
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--accent-primary)]">
                    Used in: Dish Choice Screen (/dish/:id) — &ldquo;What&apos;s Inside&rdquo; option card
                  </p>
                </div>
                <button
                  type="button"
                  disabled={
                    slotDraft.choiceIngredientsImageUrl.trim() ===
                    DEFAULT_MEDIA.choiceIngredientsImageUrl
                  }
                  onClick={() =>
                    setSlotDraft((prev) => ({
                      ...prev,
                      choiceIngredientsImageUrl:
                        DEFAULT_MEDIA.choiceIngredientsImageUrl,
                    }))
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{labels.sections.branding.resetToDefault}</span>
                </button>
              </div>

              <ImageField
                label="Ingredients Card Artwork"
                value={slotDraft.choiceIngredientsImageUrl}
                onChange={(choiceIngredientsImageUrl) =>
                  setSlotDraft((prev) => ({
                    ...prev,
                    choiceIngredientsImageUrl,
                  }))
                }
                uploadPathPrefix="media/choice-ingredients"
                altName="Ingredients choice option preview"
                aspectRatioHint="16:9"
              />
            </section>

            {/* Slot 2: Choice Screen -> Benefits Card */}
            <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    Benefits &amp; Nutrition Choice Card
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--accent-primary)]">
                    Used in: Dish Choice Screen (/dish/:id) — &ldquo;Benefits &amp; Nutrition&rdquo; option card
                  </p>
                </div>
                <button
                  type="button"
                  disabled={
                    slotDraft.choiceBenefitsImageUrl.trim() ===
                    DEFAULT_MEDIA.choiceBenefitsImageUrl
                  }
                  onClick={() =>
                    setSlotDraft((prev) => ({
                      ...prev,
                      choiceBenefitsImageUrl:
                        DEFAULT_MEDIA.choiceBenefitsImageUrl,
                    }))
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{labels.sections.branding.resetToDefault}</span>
                </button>
              </div>

              <ImageField
                label="Benefits Card Artwork"
                value={slotDraft.choiceBenefitsImageUrl}
                onChange={(choiceBenefitsImageUrl) =>
                  setSlotDraft((prev) => ({
                    ...prev,
                    choiceBenefitsImageUrl,
                  }))
                }
                uploadPathPrefix="media/choice-benefits"
                altName="Benefits and nutrition choice option preview"
                aspectRatioHint="16:9"
              />
            </section>
          </div>

          {/* Inventory of All Customer Decorative Slots */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              All Customer Decorative Image Slots
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Every shared decorative image slot across the customer pages is mapped below. Dish, ingredient, and health photos are edited directly on each dish.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Hotel Logo &amp; Welcome Backdrop
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Used in: Welcome Screen (/), Menu Header (/menu), and browser favicon
                  </p>
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin/branding')}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)]"
                  >
                    <span>Edit in Branding</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    Hotel Photo Gallery
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Used in: Optional Hotel Info showcase &amp; footer gallery
                  </p>
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin/hotel-info')}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)]"
                  >
                    <span>Edit in Hotel Info</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </section>

          <SaveCancelBar
            dirty={slotsDirty}
            saving={savingSlots}
            disabled={isOffline}
            onSave={() => void handleSaveSlots()}
            onCancel={() => setSlotDraft(savedSlots)}
          />
        </div>
      )}

      {/* TAB 2: MEDIA LIBRARY */}
      {activeTab === 'library' && (
        <div className="space-y-4">
          {/* Hidden file input for Replace action */}
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              void handleReplaceFileSelected(file);
            }}
          />

          {/* Search, Unused Filter & Summary */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search by file path or where used..."
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pr-3.5 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={unusedOnly}
                onClick={() => setUnusedOnly((u) => !u)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  unusedOnly
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>
                  Find unused images ({totalStats.unusedCount})
                </span>
              </button>

              <button
                type="button"
                disabled={libraryLoading}
                onClick={() => void loadLibrary()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50 sm:text-sm"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${libraryLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {libraryLoadedOnce && !libraryError && (
            <p className="text-xs text-[var(--text-secondary)]">
              Showing {filteredLibrary.length} of {totalStats.count} uploaded{' '}
              {totalStats.count === 1 ? 'image' : 'images'} • Total stored size:{' '}
              <span className="font-tabular font-medium text-[var(--text-primary)]">
                {formatBytes(totalStats.totalBytes)}
              </span>
            </p>
          )}

          {libraryLoading && !libraryLoadedOnce ? (
            <AdminLoadingState rows={4} />
          ) : libraryError ? (
            <AdminErrorState
              message={libraryError}
              onRetry={() => void loadLibrary()}
            />
          ) : filteredLibrary.length === 0 ? (
            <AdminEmptyState
              icon={ImageIcon}
              title={
                libraryItems.length === 0
                  ? 'No uploaded images yet'
                  : 'No matching images'
              }
              description={
                libraryItems.length === 0
                  ? 'Images uploaded through Branding, Media Slots, Hotel Gallery, or Dishes appear here for reuse and cleanup.'
                  : unusedOnly
                    ? 'Every uploaded image is currently linked to at least one active setting or dish.'
                    : 'Try clearing your search query or filter.'
              }
              actionLabel={
                unusedOnly || librarySearch
                  ? 'Reset filters'
                  : undefined
              }
              onAction={
                unusedOnly || librarySearch
                  ? () => {
                      setUnusedOnly(false);
                      setLibrarySearch('');
                    }
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredLibrary.map((item) => {
                const isReplacing = replacingId === item.id;
                const previewSrc =
                  item.source === 'storage' && cacheBust > 0
                    ? `${item.previewSrc}${
                        item.previewSrc.includes('?') ? '&' : '?'
                      }v=${cacheBust}`
                    : item.previewSrc;

                return (
                  <article
                    key={item.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)]"
                  >
                    <div className="relative h-44 w-full overflow-hidden bg-[var(--bg-canvas)]">
                      <ResolvedImage
                        src={previewSrc}
                        alt={item.path}
                        lazy
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div className="space-y-2">
                        <p
                          title={item.path}
                          className="truncate text-sm font-semibold text-[var(--text-primary)]"
                        >
                          {item.path}
                        </p>

                        <p className="text-xs text-[var(--text-muted)]">
                          {item.source === 'firestore'
                            ? 'Firestore WebP'
                            : 'Firebase Storage'}{' '}
                          •{' '}
                          <span className="font-tabular">
                            {formatBytes(item.sizeBytes)}
                          </span>{' '}
                          • {formatDate(item.createdAt)}
                        </p>

                        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
                          {item.usedIn.length > 0 ? (
                            <div className="space-y-1">
                              <p className="font-medium text-[var(--text-primary)]">
                                Used in ({item.usedIn.length}):
                              </p>
                              <ul className="space-y-0.5 text-[var(--text-secondary)]">
                                {item.usedIn.slice(0, 3).map((refItem, idx) => (
                                  <li key={idx} className="truncate">
                                    • {refItem.label}
                                  </li>
                                ))}
                                {item.usedIn.length > 3 && (
                                  <li className="text-[var(--text-muted)]">
                                    +{item.usedIn.length - 3} more location(s)
                                  </li>
                                )}
                              </ul>
                            </div>
                          ) : (
                            <p className="flex items-center gap-1.5 text-[var(--text-muted)]">
                              <AlertTriangle
                                className="h-3.5 w-3.5 text-[var(--status-warning)]"
                                aria-hidden="true"
                              />
                              <span>Unused — not referenced anywhere</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isReplacing || isOffline}
                          onClick={() => handleStartReplace(item)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
                        >
                          {isReplacing ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Replace className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isReplacing ? 'Replacing...' : 'Replace'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isReplacing || isOffline}
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--status-danger)]/35 bg-[var(--status-danger)]/8 px-3 py-2 text-xs font-medium text-[var(--status-danger)] transition-colors hover:bg-[var(--status-danger)]/15 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <ConfirmDialog
            open={Boolean(deleteTarget)}
            title={
              deleteTarget && deleteTarget.usedIn.length > 0
                ? labels.dialogs.deleteMedia.titleInUse
                : labels.dialogs.deleteMedia.titleUnused
            }
            message={deleteWarningMessage}
            confirmLabel={
              deleteTarget && deleteTarget.usedIn.length > 0
                ? labels.dialogs.deleteMedia.confirmInUse
                : labels.dialogs.deleteMedia.confirmUnused
            }
            danger
            busy={deleting}
            onConfirm={() => void handleConfirmDelete()}
            onCancel={() => {
              if (!deleting) setDeleteTarget(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
