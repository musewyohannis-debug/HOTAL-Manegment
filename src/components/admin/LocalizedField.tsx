import { useId, useState } from 'react';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { useAdminLanguage } from '../../contexts/AdminLanguageContext';
import { translateMissingLanguages } from '../../services/aiService';
import type { L } from '../../types';
import { useAdminToast } from './AdminFeedback';

export interface LocalizedFieldProps {
  label: string;
  value: L;
  onChange: (next: L) => void;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  maxLength?: number;
  context?: string;
  helperText?: string;
  placeholder?: {
    en?: string;
    am?: string;
    om?: string;
  };
  disabled?: boolean;
  error?: string | null;
}

type LangTab = 'en' | 'am' | 'om';

const LANG_META: { code: LangTab; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'am', short: 'አማ', name: 'Amharic' },
  { code: 'om', short: 'OM', name: 'Afaan Oromo' },
];

export function LocalizedField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  required = true,
  maxLength,
  context,
  helperText,
  placeholder,
  disabled = false,
  error,
}: LocalizedFieldProps) {
  const inputId = useId();
  const { showToast } = useAdminToast();
  const { labels } = useAdminLanguage();
  const [activeTab, setActiveTab] = useState<LangTab>('en');
  const [translating, setTranslating] = useState(false);
  const [reviewNotice, setReviewNotice] = useState(false);

  const enVal = value.en ?? '';
  const amVal = value.am ?? '';
  const omVal = value.om ?? '';

  const missingAm = !amVal.trim();
  const missingOm = !omVal.trim();
  const canAutoTranslate =
    !disabled && enVal.trim().length > 0 && (missingAm || missingOm);

  const activeValue =
    activeTab === 'en' ? enVal : activeTab === 'am' ? amVal : omVal;

  const isEnInvalid = required && enVal.trim().length === 0;
  const isOverLimit =
    typeof maxLength === 'number' && activeValue.length > maxLength;

  const handleFieldChange = (text: string) => {
    const nextValue: L = {
      en: activeTab === 'en' ? text : enVal,
      ...(activeTab === 'am'
        ? text
          ? { am: text }
          : {}
        : amVal
          ? { am: amVal }
          : {}),
      ...(activeTab === 'om'
        ? text
          ? { om: text }
          : {}
        : omVal
          ? { om: omVal }
          : {}),
    };
    onChange(nextValue);
  };

  const handleAutoTranslate = async () => {
    const sourceEn = enVal.trim();
    if (!sourceEn) {
      showToast(labels.validation.enterEnglishFirst, 'info');
      return;
    }

    const targets: ('am' | 'om')[] = [];
    if (missingAm) targets.push('am');
    if (missingOm) targets.push('om');

    if (targets.length === 0) {
      showToast(labels.validation.alreadyTranslated, 'info');
      return;
    }

    setTranslating(true);
    try {
      const translations = await translateMissingLanguages({
        en: sourceEn,
        targetLanguages: targets,
        context: context || label,
      });

      const next: L = {
        en: enVal,
        ...(amVal.trim()
          ? { am: amVal }
          : translations.am
            ? { am: translations.am }
            : {}),
        ...(omVal.trim()
          ? { om: omVal }
          : translations.om
            ? { om: translations.om }
            : {}),
      };

      onChange(next);
      setReviewNotice(true);
      showToast(
        'Generated missing translations. Review the AM/OM tabs before saving.',
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Auto-translation failed.',
        'error'
      );
    } finally {
      setTranslating(false);
    }
  };

  return (
    <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-semibold text-[var(--text-primary)]"
        >
          {label}
          {required && (
            <span className="ml-1 text-[var(--status-danger)]" aria-hidden="true">
              *
            </span>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-2">
          {(missingAm || missingOm) && (
            <span className="text-[11px] font-medium text-[var(--status-warning)]">
              Missing:{' '}
              {[missingAm ? 'AM' : null, missingOm ? 'OM' : null]
                .filter(Boolean)
                .join(' & ')}
            </span>
          )}
          <button
            type="button"
            disabled={!canAutoTranslate || translating}
            onClick={() => void handleAutoTranslate()}
            title={labels.validation.translateMissingButton}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)]/40 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {translating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {translating
                ? labels.validation.translatingButton
                : labels.validation.translateMissingButton}
            </span>
          </button>
        </div>
      </div>

      {/* Language Selector Tabs */}
      <div
        role="tablist"
        aria-label={`${label} language tabs`}
        className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-surface-elevated)] p-1"
      >
        {LANG_META.map((lang) => {
          const isSelected = activeTab === lang.code;
          const isMissing =
            lang.code === 'en'
              ? isEnInvalid
              : lang.code === 'am'
                ? missingAm
                : missingOm;

          return (
            <button
              key={lang.code}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(lang.code)}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
                isSelected
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{lang.short}</span>
              <span className="hidden sm:inline">{lang.name}</span>
              {!isMissing && (
                <Check className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
              )}
              {isMissing && lang.code !== 'en' && (
                <span
                  aria-label="Missing translation"
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSelected
                      ? 'bg-[var(--accent-foreground)]/70'
                      : 'bg-[var(--status-warning)]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Input / Textarea */}
      {multiline ? (
        <textarea
          id={inputId}
          rows={rows}
          value={activeValue}
          disabled={disabled}
          onChange={(e) => handleFieldChange(e.target.value)}
          placeholder={
            placeholder?.[activeTab] ||
            (activeTab === 'en'
              ? 'Enter English text (required)...'
              : `Enter ${LANG_META.find((l) => l.code === activeTab)?.name} translation (optional)...`)
          }
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
        />
      ) : (
        <input
          id={inputId}
          type="text"
          value={activeValue}
          disabled={disabled}
          onChange={(e) => handleFieldChange(e.target.value)}
          placeholder={
            placeholder?.[activeTab] ||
            (activeTab === 'en'
              ? 'Enter English text (required)...'
              : `Enter ${LANG_META.find((l) => l.code === activeTab)?.name} translation (optional)...`)
          }
          className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
        />
      )}

      {/* Footer: helper, character counter, validation error, AI review note */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="min-w-0 flex-1 space-y-1">
          {error ? (
            <p role="alert" className="text-[var(--status-danger)]">
              {error}
            </p>
          ) : isEnInvalid && activeTab === 'en' ? (
            <p className="text-[var(--text-muted)]">
              {labels.validation.requiredEnglish}
            </p>
          ) : helperText ? (
            <p className="text-[var(--text-muted)]">{helperText}</p>
          ) : null}
          {reviewNotice && (
            <p className="text-[var(--accent-primary)]">
              {labels.validation.aiDraftNotice}
            </p>
          )}
        </div>
        {typeof maxLength === 'number' && (
          <span
            className={`shrink-0 font-mono text-[11px] ${
              isOverLimit
                ? 'font-semibold text-[var(--status-danger)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {activeValue.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
