import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { defaultUiText } from '../../../config/defaultUiText';
import {
  APP_USED_UI_KEYS,
  UI_TEXT_GROUPS,
  auditUiTextKeys,
  getUiTextGroup,
  type UiTextGroupId,
} from '../../../config/uiTextAudit';
import { useSettings } from '../../../hooks/useSettings';
import { cleanL, saveUiTextSettings } from '../../../services/adminService';
import { translateMissingLanguages } from '../../../services/aiService';
import type { L, UiTextMap } from '../../../types';
import { SaveCancelBar, useAdminToast } from '../AdminFeedback';

export interface UiTextSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  isOffline?: boolean;
}

function lEquals(a: L | undefined, b: L | undefined): boolean {
  return (
    (a?.en ?? '').trim() === (b?.en ?? '').trim() &&
    (a?.am ?? '').trim() === (b?.am ?? '').trim() &&
    (a?.om ?? '').trim() === (b?.om ?? '').trim()
  );
}

function buildEffectiveMap(overrides: UiTextMap): UiTextMap {
  const merged: UiTextMap = {};
  for (const [key, defVal] of Object.entries(defaultUiText)) {
    merged[key] = cleanL(overrides[key] ?? defVal, defVal.en);
  }
  // Preserve overrides for any app-used keys not yet in defaultUiText
  const usedSet = new Set<string>(APP_USED_UI_KEYS);
  for (const [key, val] of Object.entries(overrides)) {
    if (!merged[key] && usedSet.has(key)) {
      merged[key] = cleanL(val, val.en);
    }
  }
  return merged;
}

export function UiTextSection({
  onDirtyChange,
  isOffline = false,
}: UiTextSectionProps) {
  const { labels } = useAdminLanguage();
  const { uiText } = useSettings();
  const { showToast } = useAdminToast();

  const savedEffective = useMemo(() => buildEffectiveMap(uiText), [uiText]);
  const [draft, setDraft] = useState<UiTextMap>(savedEffective);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const [groupFilter, setGroupFilter] = useState<UiTextGroupId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyOverridden, setOnlyOverridden] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(false);

  const [selectedAppKeyToAdd, setSelectedAppKeyToAdd] = useState('');
  const [translatingKey, setTranslatingKey] = useState<string | null>(null);
  const [bulkTranslating, setBulkTranslating] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [aiDraftBanner, setAiDraftBanner] = useState(false);

  const audit = useMemo(() => auditUiTextKeys(), []);

  const dirty = useMemo(() => {
    const keys = new Set([...Object.keys(draft), ...Object.keys(savedEffective)]);
    for (const k of keys) {
      if (!lEquals(draft[k], savedEffective[k])) return true;
    }
    return false;
  }, [draft, savedEffective]);

  useEffect(() => {
    if (!dirty) {
      setDraft(savedEffective);
    }
  }, [savedEffective, dirty]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const allKeys = useMemo(() => Object.keys(draft), [draft]);

  // Only allow adding keys that the app actually reads (`APP_USED_UI_KEYS`)
  const addableAppKeys = useMemo(() => {
    return APP_USED_UI_KEYS.filter(
      (key) => !draft[key] || !(key in defaultUiText)
    ).filter((key, index, arr) => arr.indexOf(key) === index && !draft[key]);
  }, [draft]);

  const filteredKeys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allKeys.filter((key) => {
      if (groupFilter !== 'all' && getUiTextGroup(key) !== groupFilter) {
        return false;
      }
      const entry = draft[key];
      const def = defaultUiText[key];
      const isOverridden = !def || !lEquals(entry, def);
      const hasMissing = !entry?.am?.trim() || !entry?.om?.trim();

      if (onlyOverridden && !isOverridden) return false;
      if (onlyMissing && !hasMissing) return false;

      if (!q) return true;
      return (
        key.toLowerCase().includes(q) ||
        (entry?.en ?? '').toLowerCase().includes(q) ||
        (entry?.am ?? '').toLowerCase().includes(q) ||
        (entry?.om ?? '').toLowerCase().includes(q) ||
        (def?.en ?? '').toLowerCase().includes(q)
      );
    });
  }, [allKeys, draft, groupFilter, onlyMissing, onlyOverridden, searchQuery]);

  const missingInFilteredCount = useMemo(
    () =>
      filteredKeys.filter(
        (key) => !draft[key]?.am?.trim() || !draft[key]?.om?.trim()
      ).length,
    [filteredKeys, draft]
  );

  const updateKeyLang = (key: string, lang: 'en' | 'am' | 'om', val: string) => {
    setDraft((prev) => {
      const current = prev[key] ?? { en: '' };
      const next: L = {
        en: lang === 'en' ? val : current.en,
        ...(lang === 'am'
          ? val
            ? { am: val }
            : {}
          : current.am
            ? { am: current.am }
            : {}),
        ...(lang === 'om'
          ? val
            ? { om: val }
            : {}
          : current.om
            ? { om: current.om }
            : {}),
      };
      return { ...prev, [key]: next };
    });
  };

  const resetKeyToDefault = (key: string) => {
    const def = defaultUiText[key];
    if (!def) return;
    setDraft((prev) => ({
      ...prev,
      [key]: { ...def },
    }));
  };

  const handleTranslateSingle = async (key: string) => {
    const entry = draft[key];
    if (!entry?.en?.trim()) return;
    const targets: ('am' | 'om')[] = [];
    if (!entry.am?.trim()) targets.push('am');
    if (!entry.om?.trim()) targets.push('om');
    if (targets.length === 0) return;

    setTranslatingKey(key);
    try {
      const result = await translateMissingLanguages({
        en: entry.en.trim(),
        targetLanguages: targets,
        context: `Hotel digital menu UI label (${key})`,
      });
      setDraft((prev) => {
        const cur = prev[key] ?? { en: entry.en };
        return {
          ...prev,
          [key]: {
            en: cur.en,
            ...(cur.am?.trim()
              ? { am: cur.am }
              : result.am
                ? { am: result.am }
                : {}),
            ...(cur.om?.trim()
              ? { om: cur.om }
              : result.om
                ? { om: result.om }
                : {}),
          },
        };
      });
      setAiDraftBanner(true);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : `Failed to translate ${key}.`,
        'error'
      );
    } finally {
      setTranslatingKey(null);
    }
  };

  const handleBulkAutoTranslate = async () => {
    const queue = filteredKeys.filter((key) => {
      const entry = draft[key];
      return Boolean(entry?.en?.trim()) && (!entry?.am?.trim() || !entry?.om?.trim());
    });

    if (queue.length === 0) {
      showToast('No missing translations in the current view.', 'info');
      return;
    }

    setBulkTranslating(true);
    setBulkProgress({ done: 0, total: queue.length });

    let successCount = 0;
    try {
      for (let i = 0; i < queue.length; i += 1) {
        const key = queue[i];
        const entry = draft[key];
        const targets: ('am' | 'om')[] = [];
        if (!entry.am?.trim()) targets.push('am');
        if (!entry.om?.trim()) targets.push('om');

        try {
          const result = await translateMissingLanguages({
            en: entry.en.trim(),
            targetLanguages: targets,
            context: `Hotel digital menu UI label (${key})`,
          });

          setDraft((prev) => {
            const cur = prev[key] ?? { en: entry.en };
            return {
              ...prev,
              [key]: {
                en: cur.en,
                ...(cur.am?.trim()
                  ? { am: cur.am }
                  : result.am
                    ? { am: result.am }
                    : {}),
                ...(cur.om?.trim()
                  ? { om: cur.om }
                  : result.om
                    ? { om: result.om }
                    : {}),
              },
            };
          });
          successCount += 1;
        } catch {
          // Continue remaining keys even if one fails
        }
        setBulkProgress({ done: i + 1, total: queue.length });
      }

      if (successCount > 0) {
        setAiDraftBanner(true);
        showToast(
          `Drafted translations for ${successCount} key(s). Review before saving.`,
          'success'
        );
      } else {
        showToast('Could not generate bulk translations right now.', 'error');
      }
    } finally {
      setBulkTranslating(false);
      setBulkProgress(null);
    }
  };

  const handleAddAppKey = () => {
    if (!selectedAppKeyToAdd) return;
    if (!APP_USED_UI_KEYS.includes(selectedAppKeyToAdd)) return;
    setDraft((prev) => ({
      ...prev,
      [selectedAppKeyToAdd]: prev[selectedAppKeyToAdd] ?? { en: '' },
    }));
    setSelectedAppKeyToAdd('');
  };

  const handleSave = async () => {
    if (savingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving interface texts.', 'error');
      return;
    }

    const emptyEnKey = Object.entries(draft).find(([, val]) => !val.en.trim());
    if (emptyEnKey) {
      showToast(`English text cannot be blank for "${emptyEnKey[0]}".`, 'error');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await saveUiTextSettings(draft);
      setAiDraftBanner(false);
      showToast('Interface texts saved and synced live.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save interface texts.',
        'error'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            {labels.sections.texts.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {labels.sections.texts.subtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={
            bulkTranslating ||
            isOffline ||
            missingInFilteredCount === 0
          }
          onClick={() => void handleBulkAutoTranslate()}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary)] shadow-sm transition-colors hover:border-[var(--accent-primary)]/45 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
        >
          {bulkTranslating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {bulkProgress
              ? labels.sections.texts.translatingProgress
                  .replace('{done}', String(bulkProgress.done))
                  .replace('{total}', String(bulkProgress.total))
              : `${labels.sections.texts.autoTranslateMissing} (${missingInFilteredCount})`}
          </span>
        </button>
      </header>

      {/* Code vs Dictionary Key Audit Warnings */}
      {(audit.missingFromDefault.length > 0 || audit.unusedByCode.length > 0) && (
        <div className="space-y-2 rounded-2xl border border-[var(--status-warning)]/30 bg-[var(--status-warning)]/10 p-4 text-xs text-[var(--text-primary)]">
          <div className="flex items-center gap-2 font-semibold text-[var(--status-warning)]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>UI Key Audit Notice</span>
          </div>
          {audit.missingFromDefault.length > 0 && (
            <p>
              <strong>Used by code but missing from defaultUiText:</strong>{' '}
              <span className="font-mono">{audit.missingFromDefault.join(', ')}</span>
            </p>
          )}
          {audit.unusedByCode.length > 0 && (
            <p className="text-[var(--text-secondary)]">
              <strong>In defaultUiText but not currently read by customer routes:</strong>{' '}
              <span className="font-mono">{audit.unusedByCode.join(', ')}</span>
            </p>
          )}
        </div>
      )}

      {aiDraftBanner && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] sm:text-sm"
        >
          Gemini generated draft translations for missing fields. Please review the edited rows below before clicking Save changes.
        </div>
      )}

      {/* Search, Group Tabs & Filters */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search key or text in English, Amharic, or Oromo..."
              aria-label="Search interface text keys"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-4 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)] sm:text-sm">
              <input
                type="checkbox"
                checked={onlyOverridden}
                onChange={(e) => setOnlyOverridden(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Show only overridden</span>
            </label>

            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)] sm:text-sm">
              <input
                type="checkbox"
                checked={onlyMissing}
                onChange={(e) => setOnlyMissing(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Show only missing translations</span>
            </label>
          </div>
        </div>

        {/* Page Group Selector */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {UI_TEXT_GROUPS.map((group) => {
            const isSelected = groupFilter === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setGroupFilter(group.id)}
                className={`min-h-[44px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] font-semibold text-[var(--accent-foreground)]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>

        {/* Add Key Only From App-Used Keys */}
        {addableAppKeys.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Add missing app-used key:
            </span>
            <select
              value={selectedAppKeyToAdd}
              onChange={(e) => setSelectedAppKeyToAdd(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
            >
              <option value="">Select app key...</option>
              {addableAppKeys.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedAppKeyToAdd}
              onClick={handleAddAppKey}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)] disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        )}
      </div>

      {/* Key List */}
      <p className="text-xs text-[var(--text-muted)]">
        Showing {filteredKeys.length} of {allKeys.length} keys
      </p>

      <div className="space-y-3">
        {filteredKeys.map((key) => {
          const entry = draft[key] ?? { en: '' };
          const def = defaultUiText[key];
          const isOverridden = Boolean(def && !lEquals(entry, def));
          const hasMissing = !entry.am?.trim() || !entry.om?.trim();
          const groupId = getUiTextGroup(key);

          return (
            <div
              key={key}
              className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <code className="rounded-lg bg-[var(--bg-surface)] px-2 py-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                    {key}
                  </code>
                  <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">
                    {groupId}
                  </span>
                  {isOverridden && (
                    <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                      Customized
                    </span>
                  )}
                  {hasMissing && (
                    <span className="text-[11px] font-medium text-[var(--status-warning)]">
                      Missing {!entry.am?.trim() && !entry.om?.trim() ? 'AM & OM' : !entry.am?.trim() ? 'AM' : 'OM'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasMissing && entry.en.trim() && (
                    <button
                      type="button"
                      disabled={translatingKey === key || bulkTranslating || isOffline}
                      onClick={() => void handleTranslateSingle(key)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)]/45 disabled:opacity-45"
                    >
                      {translatingKey === key ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Translate</span>
                    </button>
                  )}

                  {isOverridden && def && (
                    <button
                      type="button"
                      onClick={() => resetKeyToDefault(key)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{labels.sections.branding.resetToDefault}</span>
                    </button>
                  )}
                </div>
              </div>

              {def && (
                <p className="text-xs text-[var(--text-muted)]">
                  Default: <span className="text-[var(--text-secondary)]">{def.en}</span>
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    English (EN) *
                  </label>
                  <input
                    type="text"
                    value={entry.en}
                    onChange={(e) => updateKeyLang(key, 'en', e.target.value)}
                    aria-invalid={!entry.en.trim()}
                    className={`min-h-[44px] w-full rounded-xl border bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none ${
                      !entry.en.trim()
                        ? 'border-[var(--status-danger)] focus:border-[var(--status-danger)]'
                        : 'border-[var(--border-subtle)] focus:border-[var(--accent-primary)]'
                    }`}
                  />
                  {!entry.en.trim() && (
                    <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                      {labels.validation.requiredEnglish}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Amharic (አማርኛ)
                  </label>
                  <input
                    type="text"
                    value={entry.am ?? ''}
                    onChange={(e) => updateKeyLang(key, 'am', e.target.value)}
                    placeholder={def?.am || 'Optional Amharic translation'}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Afaan Oromo (OM)
                  </label>
                  <input
                    type="text"
                    value={entry.om ?? ''}
                    onChange={(e) => updateKeyLang(key, 'om', e.target.value)}
                    placeholder={def?.om || 'Optional Afaan Oromo translation'}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <SaveCancelBar
        dirty={dirty}
        saving={saving}
        disabled={isOffline}
        onSave={() => void handleSave()}
        onCancel={() => {
          setDraft(savedEffective);
          setAiDraftBanner(false);
        }}
      />
    </div>
  );
}
