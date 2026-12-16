import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  Languages,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Upload,
  Wand2,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { SAMPLE_DISH_BUNDLES } from '../../../data/sampleData';
import {
  translateBatchMissingLanguages,
  type BatchTranslationInputItem,
} from '../../../services/aiService';
import {
  computeBackupImportSummary,
  executeBackupImport,
  exportCatalogBackup,
  importSampleDishesAsHidden,
  parseAndValidateBackup,
  saveReviewedTranslations,
  scanMissingTranslations,
  type BackupImportSummary,
  type CatalogBackupPayload,
  type MissingTranslationItem,
  type MissingTranslationScope,
} from '../../../services/dataToolsService';
import {
  AdminEmptyState,
  AdminErrorState,
  ConfirmDialog,
  SaveCancelBar,
  useAdminToast,
} from '../AdminFeedback';

export interface DataToolsSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  isOffline?: boolean;
}

const TRANSLATION_BATCH_SIZE = 6;
const TRANSLATION_BATCH_PAUSE_MS = 1100;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

const SCOPE_LABELS: Record<MissingTranslationScope, string> = {
  dish: 'Dish & Sub-item',
  category: 'Category',
  uiText: 'Interface Text',
  settings: 'Site Setting',
};

export function DataToolsSection({
  onDirtyChange,
  isOffline = false,
}: DataToolsSectionProps) {
  const { labels } = useAdminLanguage();
  const { showToast } = useAdminToast();

  // ---------------------------------------------------------------------------
  // 1. Sample Data Importer State
  // ---------------------------------------------------------------------------
  const [sampleConfirmOpen, setSampleConfirmOpen] = useState(false);
  const [importingSample, setImportingSample] = useState(false);
  const importingSampleRef = useRef(false);

  const handleImportSampleDishes = async () => {
    if (importingSampleRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before importing sample dishes.', 'error');
      return;
    }
    importingSampleRef.current = true;
    setImportingSample(true);
    try {
      const { importedCount } = await importSampleDishesAsHidden();
      setSampleConfirmOpen(false);
      showToast(
        `Added ${importedCount} sample dishes as hidden drafts. Review and publish them in Dishes.`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to import sample dishes.',
        'error'
      );
    } finally {
      importingSampleRef.current = false;
      setImportingSample(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 2. Backup Export & Import State
  // ---------------------------------------------------------------------------
  const [exportingBackup, setExportingBackup] = useState(false);

  const [importFileName, setImportFileName] = useState('');
  const [importValidationErrors, setImportValidationErrors] = useState<string[]>([]);
  const [importPayload, setImportPayload] = useState<CatalogBackupPayload | null>(
    null
  );
  const [importSummary, setImportSummary] = useState<BackupImportSummary | null>(
    null
  );
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [confirmKeyword, setConfirmKeyword] = useState('');
  const [importingBackup, setImportingBackup] = useState(false);
  const importingBackupRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = async () => {
    if (isOffline) {
      showToast('Reconnect to the internet before exporting a backup.', 'error');
      return;
    }
    setExportingBackup(true);
    try {
      const backup = await exportCatalogBackup();
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hotel-menu-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(
        `Exported ${backup.dishes.length} dish(es) and ${backup.categories.length} category(ies) (customer data excluded).`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to export backup JSON.',
        'error'
      );
    } finally {
      setExportingBackup(false);
    }
  };

  const resetBackupImport = () => {
    setImportFileName('');
    setImportValidationErrors([]);
    setImportPayload(null);
    setImportSummary(null);
    setConfirmKeyword('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleBackupFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportValidationErrors([]);
    setImportPayload(null);
    setImportSummary(null);
    setConfirmKeyword('');

    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
      if (!result.valid || !result.payload) {
        setImportValidationErrors(
          result.errors.length > 0
            ? result.errors
            : ['Backup file failed validation.']
        );
        return;
      }

      const summary = await computeBackupImportSummary(result.payload);
      setImportPayload(result.payload);
      setImportSummary(summary);
    } catch (err) {
      setImportValidationErrors([
        err instanceof Error ? err.message : 'Could not read backup JSON file.',
      ]);
    }
  };

  const handleConfirmBackupImport = async () => {
    if (importingBackupRef.current || !importPayload || confirmKeyword.trim() !== 'IMPORT') return;
    if (isOffline) {
      showToast('Reconnect to the internet before importing a backup.', 'error');
      return;
    }

    importingBackupRef.current = true;
    setImportingBackup(true);
    try {
      await executeBackupImport({
        payload: importPayload,
        mode: importMode,
      });
      showToast(
        `Backup imported (${importMode} mode): ${importPayload.dishes.length} dish(es) and ${importPayload.categories.length} category(ies).`,
        'success'
      );
      resetBackupImport();
      // Refresh missing-translation scan if already loaded
      if (scanCompleted) {
        void runScanTranslations();
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Backup import failed.',
        'error'
      );
    } finally {
      importingBackupRef.current = false;
      setImportingBackup(false);
    }
  };

  // ---------------------------------------------------------------------------
  // 3. Translation Helper State
  // ---------------------------------------------------------------------------
  const [scanningTranslations, setScanningTranslations] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanCompleted, setScanCompleted] = useState(false);
  const [missingItems, setMissingItems] = useState<MissingTranslationItem[]>([]);
  const [baselineItems, setBaselineItems] = useState<MissingTranslationItem[]>([]);

  const [scopeFilter, setScopeFilter] = useState<'all' | MissingTranslationScope>(
    'all'
  );
  const [translationSearch, setTranslationSearch] = useState('');

  const [translatingAll, setTranslatingAll] = useState(false);
  const [translateProgress, setTranslateProgress] = useState<{
    done: number;
    total: number;
    batchIndex: number;
    totalBatches: number;
  } | null>(null);
  const cancelTranslationRef = useRef(false);
  const [savingTranslations, setSavingTranslations] = useState(false);
  const savingTranslationsRef = useRef(false);
  const [rescanConfirmOpen, setRescanConfirmOpen] = useState(false);

  const runScanTranslations = useCallback(async () => {
    if (isOffline) {
      setScanError('Reconnect to the internet to scan database translations.');
      return;
    }
    setScanningTranslations(true);
    setScanError(null);
    try {
      const scanned = await scanMissingTranslations();
      setMissingItems(scanned);
      setBaselineItems(scanned.map((item) => ({ ...item })));
      setScanCompleted(true);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Failed to scan translations.'
      );
    } finally {
      setScanningTranslations(false);
    }
  }, [isOffline]);

  useEffect(() => {
    void runScanTranslations();
  }, [runScanTranslations]);

  useEffect(() => {
    return () => {
      cancelTranslationRef.current = true;
    };
  }, []);

  const hasTranslationDraftEdits = useMemo(() => {
    if (missingItems.length !== baselineItems.length) return true;
    for (let i = 0; i < missingItems.length; i += 1) {
      const cur = missingItems[i];
      const base = baselineItems[i];
      if (!base || cur.am !== base.am || cur.om !== base.om) {
        return true;
      }
    }
    return false;
  }, [missingItems, baselineItems]);

  useEffect(() => {
    onDirtyChange?.(hasTranslationDraftEdits);
    return () => onDirtyChange?.(false);
  }, [hasTranslationDraftEdits, onDirtyChange]);

  const readyToSaveCount = useMemo(
    () =>
      missingItems.filter(
        (item) =>
          (item.missingAm && item.am.trim().length > 0) ||
          (item.missingOm && item.om.trim().length > 0)
      ).length,
    [missingItems]
  );

  const filteredMissingItems = useMemo(() => {
    const q = translationSearch.trim().toLowerCase();
    return missingItems.filter((item) => {
      if (scopeFilter !== 'all' && item.scope !== scopeFilter) return false;
      if (q) {
        const hay = `${item.label} ${item.en} ${item.am} ${item.om}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [missingItems, scopeFilter, translationSearch]);

  const handleFieldDraftChange = (
    itemId: string,
    lang: 'am' | 'om',
    value: string
  ) => {
    setMissingItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, [lang]: value } : item))
    );
  };

  const handleTranslateAllMissing = async () => {
    if (isOffline) {
      showToast('Reconnect to the internet before running AI translation.', 'error');
      return;
    }

    // Only translate fields that are currently blank so existing or manually edited drafts aren't overwritten
    const pendingItems: BatchTranslationInputItem[] = [];
    const pendingTargetMap = new Map<string, { am: boolean; om: boolean }>();
    missingItems.forEach((item) => {
      const targets: ('am' | 'om')[] = [];
      if (item.missingAm && item.am.trim().length === 0) targets.push('am');
      if (item.missingOm && item.om.trim().length === 0) targets.push('om');
      if (targets.length > 0) {
        pendingItems.push({
          id: item.id,
          en: item.en,
          targetLanguages: targets,
          context: item.context,
        });
        pendingTargetMap.set(item.id, {
          am: targets.includes('am'),
          om: targets.includes('om'),
        });
      }
    });

    if (pendingItems.length === 0) {
      showToast(
        'All currently listed missing fields already have draft text ready for review.',
        'info'
      );
      return;
    }

    cancelTranslationRef.current = false;
    setTranslatingAll(true);

    const batches: BatchTranslationInputItem[][] = [];
    for (let i = 0; i < pendingItems.length; i += TRANSLATION_BATCH_SIZE) {
      batches.push(pendingItems.slice(i, i + TRANSLATION_BATCH_SIZE));
    }

    let completedCount = 0;
    let filledFieldsCount = 0;

    try {
      for (let bIdx = 0; bIdx < batches.length; bIdx += 1) {
        if (cancelTranslationRef.current) {
          showToast(
            `Stopped after translating ${completedCount} of ${pendingItems.length} item(s). Review drafts below before saving.`,
            'info'
          );
          return;
        }

        const batch = batches[bIdx];
        setTranslateProgress({
          done: completedCount,
          total: pendingItems.length,
          batchIndex: bIdx + 1,
          totalBatches: batches.length,
        });

        let results: Record<string, { am?: string; om?: string }> | null = null;
        let attempt = 0;
        while (attempt < 3 && !cancelTranslationRef.current) {
          try {
            results = await translateBatchMissingLanguages(batch);
            break;
          } catch (err) {
            const status =
              err && typeof err === 'object' && 'status' in err
                ? Number((err as { status?: unknown }).status)
                : 0;
            if (status === 429 && attempt < 2) {
              attempt += 1;
              await sleep(2500 * attempt);
              continue;
            }
            throw err;
          }
        }

        if (results) {
          for (const inputItem of batch) {
            const translated = results[inputItem.id];
            const wanted = pendingTargetMap.get(inputItem.id);
            if (!translated || !wanted) continue;
            if (wanted.am && translated.am?.trim()) filledFieldsCount += 1;
            if (wanted.om && translated.om?.trim()) filledFieldsCount += 1;
          }

          setMissingItems((prev) =>
            prev.map((item) => {
              const translated = results?.[item.id];
              if (!translated) return item;
              let nextAm = item.am;
              let nextOm = item.om;
              if (item.missingAm && !nextAm.trim() && translated.am) {
                nextAm = translated.am;
              }
              if (item.missingOm && !nextOm.trim() && translated.om) {
                nextOm = translated.om;
              }
              return { ...item, am: nextAm, om: nextOm };
            })
          );
        }

        completedCount += batch.length;
        setTranslateProgress({
          done: completedCount,
          total: pendingItems.length,
          batchIndex: bIdx + 1,
          totalBatches: batches.length,
        });

        if (bIdx < batches.length - 1 && !cancelTranslationRef.current) {
          await sleep(TRANSLATION_BATCH_PAUSE_MS);
        }
      }

      showToast(
        `Drafted ${filledFieldsCount} translation(s) across ${completedCount} item(s). Review below and click Save when ready.`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Batch translation stopped due to an error.',
        'error'
      );
    } finally {
      setTranslatingAll(false);
      setTranslateProgress(null);
      cancelTranslationRef.current = false;
    }
  };

  const handleSaveReviewedTranslations = async () => {
    if (savingTranslationsRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving translations.', 'error');
      return;
    }
    if (readyToSaveCount === 0) return;

    savingTranslationsRef.current = true;
    setSavingTranslations(true);
    try {
      const savedCount = await saveReviewedTranslations(missingItems);
      showToast(
        `Saved ${savedCount} reviewed translation update(s) to Firestore.`,
        'success'
      );
      await runScanTranslations();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save translations.',
        'error'
      );
    } finally {
      savingTranslationsRef.current = false;
      setSavingTranslations(false);
    }
  };

  const handleDiscardTranslationDrafts = () => {
    setMissingItems(baselineItems.map((item) => ({ ...item })));
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.sections.dataTools.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.sections.dataTools.subtitle}
        </p>
      </header>

      {/* Top Grid: Sample Data + Backup Export */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Load Sample Data Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {labels.sections.dataTools.loadSampleTitle}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Imports {SAMPLE_DISH_BUNDLES.length} sample Ethiopian &amp; wellness dishes with nutrition and sub-items
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Adds the built-in sample dishes to Firestore as{' '}
              <strong className="text-[var(--text-primary)]">hidden drafts</strong>{' '}
              (unpublished until you switch them on).
              Existing dishes are never overwritten or modified.
            </p>
          </div>

          <div className="mt-5">
            <button
              type="button"
              disabled={importingSample || isOffline}
              onClick={() => setSampleConfirmOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
            >
              <Database className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{labels.sections.dataTools.loadSampleButton}</span>
            </button>
          </div>
        </section>

        {/* Backup Export Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <Download className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {labels.sections.dataTools.backupExportTitle}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Full content snapshot excluding guest personal data
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Downloads a single JSON file containing all settings, categories,
              dishes, ingredients, health aspects, and avoid-with cautions (with
              image URLs). Customer profiles, admins, and raw image blobs are excluded.
            </p>
          </div>

          <div className="mt-5">
            <button
              type="button"
              disabled={exportingBackup || isOffline}
              onClick={() => void handleExportBackup()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {exportingBackup ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {exportingBackup
                  ? labels.sections.dataTools.preparingBackup
                  : labels.sections.dataTools.downloadBackupButton}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Backup Import Section */}
      <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {labels.sections.dataTools.backupImportTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
                Upload a backup JSON file, verify its structure, choose Merge or Replace mode, and type IMPORT to confirm.
              </p>
            </div>
          </div>

          {importFileName && (
            <button
              type="button"
              onClick={resetBackupImport}
              className="text-xs font-medium text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]"
            >
              Clear selected file
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] sm:text-sm">
            <FileJson className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{importFileName ? `Selected: ${importFileName}` : 'Choose Backup JSON File'}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleBackupFileSelected(e)}
              disabled={importingBackup}
              className="sr-only"
            />
          </label>
        </div>

        {importValidationErrors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 p-4 text-xs text-[var(--status-danger)] sm:text-sm"
          >
            <p className="font-semibold">Backup validation failed:</p>
            <ul className="mt-1.5 space-y-1 pl-4">
              {importValidationErrors.map((msg, idx) => (
                <li key={idx}>• {msg}</li>
              ))}
            </ul>
          </div>
        )}

        {importPayload && importSummary && (
          <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--status-success)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Backup file validated ({importPayload.exportedAt.slice(0, 10)})</span>
            </div>

            {/* Mode Selection */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                  importMode === 'merge'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]'
                }`}
              >
                <input
                  type="radio"
                  name="backup-import-mode"
                  value="merge"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="mt-1 h-4 w-4 accent-[var(--accent-primary)]"
                />
                <div className="text-xs">
                  <p className="font-semibold text-[var(--text-primary)] sm:text-sm">
                    Merge Mode (Recommended)
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    Adds missing dishes/categories and updates matching IDs without deleting existing items absent from the backup.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                  importMode === 'replace'
                    ? 'border-[var(--status-danger)] bg-[var(--status-danger)]/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]'
                }`}
              >
                <input
                  type="radio"
                  name="backup-import-mode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="mt-1 h-4 w-4 accent-[var(--status-danger)]"
                />
                <div className="text-xs">
                  <p className="font-semibold text-[var(--text-primary)] sm:text-sm">
                    Replace Mode
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    Replaces the entire menu catalog with this backup. Existing dishes and categories not in the file will be removed.
                  </p>
                </div>
              </label>
            </div>

            {/* Diff Summary */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 text-xs sm:text-sm">
              <p className="font-semibold text-[var(--text-primary)]">
                Summary of changes ({importMode} mode):
              </p>
              <ul className="mt-2 space-y-1 text-[var(--text-secondary)]">
                <li>
                  • Settings documents updated:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {importSummary.settingsKeys.length > 0
                      ? importSummary.settingsKeys.join(', ')
                      : 'None'}
                  </strong>
                </li>
                <li>
                  • Categories:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {importSummary.categoriesAdded} new
                  </strong>
                  ,{' '}
                  <strong className="text-[var(--text-primary)]">
                    {importSummary.categoriesUpdated} updated
                  </strong>
                  {importMode === 'replace' &&
                    importSummary.categoriesRemovedInReplace > 0 && (
                      <span className="font-semibold text-[var(--status-danger)]">
                        , {importSummary.categoriesRemovedInReplace} removed
                      </span>
                    )}
                </li>
                <li>
                  • Dishes:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {importSummary.dishesAdded} new
                  </strong>
                  ,{' '}
                  <strong className="text-[var(--text-primary)]">
                    {importSummary.dishesUpdated} updated
                  </strong>
                  {' '}({importSummary.subItemsCount} total sub-items)
                  {importMode === 'replace' &&
                    importSummary.dishesRemovedInReplace > 0 && (
                      <span className="font-semibold text-[var(--status-danger)]">
                        , {importSummary.dishesRemovedInReplace} removed
                      </span>
                    )}
                </li>
              </ul>
            </div>

            {/* Typed Confirmation */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor="backup-confirm-input"
                  className="mb-1 block text-xs font-semibold text-[var(--text-primary)]"
                >
                  Type <code className="rounded bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 font-mono">IMPORT</code> to confirm
                </label>
                <input
                  id="backup-confirm-input"
                  type="text"
                  value={confirmKeyword}
                  onChange={(e) => setConfirmKeyword(e.target.value)}
                  placeholder="IMPORT"
                  disabled={importingBackup}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={
                  importingBackup ||
                  isOffline ||
                  confirmKeyword.trim() !== 'IMPORT'
                }
                onClick={() => void handleConfirmBackupImport()}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
                  importMode === 'replace'
                    ? 'bg-[var(--status-danger)] text-white hover:opacity-90'
                    : 'bg-[var(--accent-primary)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]'
                }`}
              >
                {importingBackup ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {importingBackup
                    ? 'Importing...'
                    : importMode === 'replace'
                      ? 'Replace Catalog from Backup'
                      : 'Merge Backup into Database'}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Translation Helper Section */}
      <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Languages className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Translation Helper (Amharic &amp; Afaan Oromo)
              </h2>
              <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
                Find every dish, sub-item, category, setting, and UI label missing Amharic or Afaan Oromo, draft with Gemini in small batches, review, then save.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={scanningTranslations || translatingAll || isOffline}
              onClick={() => {
                if (hasTranslationDraftEdits) {
                  setRescanConfirmOpen(true);
                } else {
                  void runScanTranslations();
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50 sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 ${scanningTranslations ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Re-scan</span>
            </button>

            {translatingAll ? (
              <button
                type="button"
                onClick={() => {
                  cancelTranslationRef.current = true;
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--status-danger)] px-4 py-2 text-xs font-semibold text-white sm:text-sm"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Stop Batch</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  scanningTranslations ||
                  missingItems.length === 0 ||
                  isOffline ||
                  savingTranslations
                }
                onClick={() => void handleTranslateAllMissing()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50 sm:text-sm"
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                <span>Translate All Missing with Gemini</span>
              </button>
            )}
          </div>
        </div>

        {/* Batch Progress Banner */}
        {translateProgress && (
          <div className="rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
                Translating batch {translateProgress.batchIndex} of{' '}
                {translateProgress.totalBatches}...
              </span>
              <span className="font-mono">
                {translateProgress.done} / {translateProgress.total} items
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-surface)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{
                  width: `${Math.round(
                    (translateProgress.done / Math.max(1, translateProgress.total)) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Filter Controls */}
        {missingItems.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <div className="relative sm:col-span-8">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={translationSearch}
                onChange={(e) => setTranslationSearch(e.target.value)}
                placeholder="Filter missing items by field name or English text..."
                aria-label="Filter missing translations"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-4 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-4">
              <select
                aria-label="Filter by content type"
                value={scopeFilter}
                onChange={(e) =>
                  setScopeFilter(e.target.value as 'all' | MissingTranslationScope)
                }
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
              >
                <option value="all">All sections ({missingItems.length})</option>
                <option value="dish">
                  Dishes &amp; Sub-items (
                  {missingItems.filter((i) => i.scope === 'dish').length})
                </option>
                <option value="category">
                  Categories (
                  {missingItems.filter((i) => i.scope === 'category').length})
                </option>
                <option value="uiText">
                  Interface Texts (
                  {missingItems.filter((i) => i.scope === 'uiText').length})
                </option>
                <option value="settings">
                  Site Settings (
                  {missingItems.filter((i) => i.scope === 'settings').length})
                </option>
              </select>
            </div>
          </div>
        )}

        {/* Results */}
        {scanError ? (
          <AdminErrorState
            message={scanError}
            onRetry={() => void runScanTranslations()}
          />
        ) : scanningTranslations && !scanCompleted ? (
          <div className="flex items-center gap-2 py-8 text-sm text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
            <span>Scanning dishes, categories, settings, and interface texts...</span>
          </div>
        ) : missingItems.length === 0 ? (
          <AdminEmptyState
            icon={CheckCircle2}
            title="All active content is translated"
            description="Every dish, ingredient, category, setting, and interface text has both Amharic and Afaan Oromo filled in."
          />
        ) : filteredMissingItems.length === 0 ? (
          <AdminEmptyState
            icon={Search}
            title="No matching missing items"
            description="Try clearing the search box or switching the section filter."
          />
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-[var(--text-secondary)]">
              Showing {filteredMissingItems.length} item(s) missing Amharic or Afaan Oromo.{' '}
              {readyToSaveCount > 0 && (
                <strong className="text-[var(--accent-primary)]">
                  {readyToSaveCount} draft(s) ready to save.
                </strong>
              )}
            </p>

            <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
              {filteredMissingItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        EN: <span className="text-[var(--text-primary)]">{item.en}</span>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {SCOPE_LABELS[item.scope]}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`tr-am-${item.id}`}
                        className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]"
                      >
                        <span>Amharic (አማርኛ)</span>
                        {item.missingAm && !item.am.trim() && (
                          <span className="text-amber-600 dark:text-amber-400">
                            Missing
                          </span>
                        )}
                      </label>
                      <input
                        id={`tr-am-${item.id}`}
                        type="text"
                        value={item.am}
                        disabled={!item.missingAm || savingTranslations || translatingAll}
                        onChange={(e) =>
                          handleFieldDraftChange(item.id, 'am', e.target.value)
                        }
                        placeholder="Amharic draft..."
                        className="min-h-[40px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`tr-om-${item.id}`}
                        className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]"
                      >
                        <span>Afaan Oromo</span>
                        {item.missingOm && !item.om.trim() && (
                          <span className="text-amber-600 dark:text-amber-400">
                            Missing
                          </span>
                        )}
                      </label>
                      <input
                        id={`tr-om-${item.id}`}
                        type="text"
                        value={item.om}
                        disabled={!item.missingOm || savingTranslations || translatingAll}
                        onChange={(e) =>
                          handleFieldDraftChange(item.id, 'om', e.target.value)
                        }
                        placeholder="Afaan Oromo draft..."
                        className="min-h-[40px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60 sm:text-sm"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <SaveCancelBar
          dirty={hasTranslationDraftEdits}
          saving={savingTranslations}
          disabled={readyToSaveCount === 0 || isOffline || translatingAll}
          saveLabel={labels.sections.dataTools.saveReviewedLabel.replace(
            '{count}',
            String(readyToSaveCount)
          )}
          cancelLabel={labels.sections.dataTools.discardDrafts}
          onSave={() => void handleSaveReviewedTranslations()}
          onCancel={handleDiscardTranslationDrafts}
        />
      </section>

      {/* Sample Import Confirmation Modal */}
      <ConfirmDialog
        open={sampleConfirmOpen}
        title={labels.dialogs.sampleImport.title}
        message={labels.dialogs.sampleImport.messageTemplate.replace(
          '{count}',
          String(SAMPLE_DISH_BUNDLES.length)
        )}
        confirmLabel={
          importingSample
            ? labels.dialogs.sampleImport.importingLabel
            : labels.dialogs.sampleImport.confirmLabel
        }
        cancelLabel={labels.feedback.cancel}
        busy={importingSample}
        onConfirm={() => void handleImportSampleDishes()}
        onCancel={() => {
          if (!importingSample) setSampleConfirmOpen(false);
        }}
      />

      <ConfirmDialog
        open={rescanConfirmOpen}
        title={labels.dialogs.rescanTranslations.title}
        message={labels.dialogs.rescanTranslations.message}
        confirmLabel={labels.dialogs.rescanTranslations.confirmLabel}
        cancelLabel={labels.dialogs.rescanTranslations.cancelLabel}
        danger
        onConfirm={() => {
          setRescanConfirmOpen(false);
          void runScanTranslations();
        }}
        onCancel={() => setRescanConfirmOpen(false)}
      />

      {hasTranslationDraftEdits && (
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remember to review and click Save Reviewed Translations above to commit drafts.</span>
        </div>
      )}
    </div>
  );
}
