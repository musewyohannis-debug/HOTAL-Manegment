import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, LogIn, Moon, RotateCcw, Sun, UserPlus, Utensils } from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { DEFAULT_BRANDING } from '../../../data/sampleData';
import { useSettings } from '../../../hooks/useSettings';
import { saveBrandingSettings } from '../../../services/adminService';
import { localize, resolveUiText } from '../../../services/settingsService';
import type { BrandingSettings, Language, ThemeMode } from '../../../types';
import {
  validateMaxLength,
  validateNumberRange,
  validateRequiredEnglish,
} from '../../../utils/adminValidation';
import { ResolvedImage } from '../../ResolvedImage';
import { SaveCancelBar, useAdminToast } from '../AdminFeedback';
import { ImageField } from '../ImageField';
import { LocalizedField } from '../LocalizedField';

export interface BrandingSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  isOffline?: boolean;
}

function normalizeBrandingDraft(source: BrandingSettings): BrandingSettings {
  return {
    hotelName: { ...source.hotelName },
    tagline: { ...source.tagline },
    welcomeMessage: { ...source.welcomeMessage },
    logoUrl: source.logoUrl ?? '',
    welcomeBackgroundUrl: source.welcomeBackgroundUrl ?? '',
    regularVisitThreshold: source.regularVisitThreshold || 3,
    showGuestAuth: source.showGuestAuth !== false,
    defaultCurrency: (source.defaultCurrency ?? 'ETB').trim() || 'ETB',
  };
}

function brandingEquals(a: BrandingSettings, b: BrandingSettings): boolean {
  return (
    (a.hotelName.en ?? '').trim() === (b.hotelName.en ?? '').trim() &&
    (a.hotelName.am ?? '').trim() === (b.hotelName.am ?? '').trim() &&
    (a.hotelName.om ?? '').trim() === (b.hotelName.om ?? '').trim() &&
    (a.tagline.en ?? '').trim() === (b.tagline.en ?? '').trim() &&
    (a.tagline.am ?? '').trim() === (b.tagline.am ?? '').trim() &&
    (a.tagline.om ?? '').trim() === (b.tagline.om ?? '').trim() &&
    (a.welcomeMessage.en ?? '').trim() === (b.welcomeMessage.en ?? '').trim() &&
    (a.welcomeMessage.am ?? '').trim() === (b.welcomeMessage.am ?? '').trim() &&
    (a.welcomeMessage.om ?? '').trim() === (b.welcomeMessage.om ?? '').trim() &&
    a.logoUrl.trim() === b.logoUrl.trim() &&
    a.welcomeBackgroundUrl.trim() === b.welcomeBackgroundUrl.trim() &&
    Number(a.regularVisitThreshold) === Number(b.regularVisitThreshold) &&
    (a.showGuestAuth !== false) === (b.showGuestAuth !== false) &&
    (a.defaultCurrency ?? 'ETB').trim() === (b.defaultCurrency ?? 'ETB').trim()
  );
}

export function BrandingSection({
  onDirtyChange,
  isOffline = false,
}: BrandingSectionProps) {
  const { labels } = useAdminLanguage();
  const { branding, uiText } = useSettings();
  const { showToast } = useAdminToast();

  const savedSnapshot = useMemo(() => normalizeBrandingDraft(branding), [branding]);
  const [draft, setDraft] = useState<BrandingSettings>(savedSnapshot);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const [previewLang, setPreviewLang] = useState<Language>('en');
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>('light');

  const dirty = useMemo(
    () => !brandingEquals(draft, savedSnapshot),
    [draft, savedSnapshot]
  );

  // Sync incoming Firestore updates when no unsaved edits exist
  useEffect(() => {
    if (!dirty) {
      setDraft(savedSnapshot);
    }
  }, [savedSnapshot, dirty]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const hotelNameError =
    validateRequiredEnglish(draft.hotelName, 'Hotel Name') ||
    validateMaxLength(draft.hotelName.en, 160, 'Hotel Name');
  const thresholdError = validateNumberRange(
    draft.regularVisitThreshold,
    1,
    100,
    'Regular visit threshold'
  );
  const currencyError = validateMaxLength(
    draft.defaultCurrency,
    12,
    'Default currency'
  );
  const hasValidationErrors = Boolean(
    hotelNameError || thresholdError || currencyError
  );

  const handleSave = async () => {
    if (savingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving branding.', 'error');
      return;
    }
    if (hasValidationErrors) {
      showToast(
        hotelNameError ||
          thresholdError ||
          currencyError ||
          'Fix validation errors first.',
        'error'
      );
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await saveBrandingSettings(draft);
      showToast('Branding & welcome page updated.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save branding.',
        'error'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(savedSnapshot);
  };

  const previewHotelName = localize(draft.hotelName, previewLang).trim();
  const previewTagline = localize(draft.tagline, previewLang).trim();
  const previewWelcomeMsg = localize(draft.welcomeMessage, previewLang).trim();
  const previewCta = resolveUiText('welcome.start', uiText, previewLang);
  const previewLogin = resolveUiText('welcome.login', uiText, previewLang);
  const previewSignup = resolveUiText('welcome.signup', uiText, previewLang);
  const previewBgUrl = draft.welcomeBackgroundUrl.trim();
  const isNight = previewTheme === 'dark';

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.sections.branding.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.sections.branding.subtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Form Column */}
        <div className="space-y-5 xl:col-span-7">
          <LocalizedField
            label="Hotel Name"
            value={draft.hotelName}
            onChange={(hotelName) => setDraft((prev) => ({ ...prev, hotelName }))}
            maxLength={160}
            required
            error={hotelNameError}
            context="Hotel brand name shown on the welcome screen and menu header"
          />

          <LocalizedField
            label="Tagline"
            value={draft.tagline}
            onChange={(tagline) => setDraft((prev) => ({ ...prev, tagline }))}
            maxLength={300}
            required={false}
            context="Short welcoming subtitle under the hotel name"
          />

          <LocalizedField
            label="Welcome Message"
            value={draft.welcomeMessage}
            onChange={(welcomeMessage) =>
              setDraft((prev) => ({ ...prev, welcomeMessage }))
            }
            multiline
            rows={3}
            maxLength={1500}
            required={false}
            context="Warm introductory paragraph on the welcome screen"
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Used on Welcome (/), Menu Header (/menu), and Favicon
                </span>
                <button
                  type="button"
                  disabled={draft.logoUrl.trim() === DEFAULT_BRANDING.logoUrl}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      logoUrl: DEFAULT_BRANDING.logoUrl,
                    }))
                  }
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{labels.sections.branding.resetToDefault}</span>
                </button>
              </div>
              <ImageField
                label="Hotel Logo"
                value={draft.logoUrl}
                onChange={(logoUrl) => setDraft((prev) => ({ ...prev, logoUrl }))}
                uploadPathPrefix="branding/logo"
                altName={draft.hotelName.en.trim() || 'Hotel Logo'}
                aspectRatioHint="1:1"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Used on Welcome Screen (/) backdrop
                </span>
                <button
                  type="button"
                  disabled={
                    draft.welcomeBackgroundUrl.trim() ===
                    DEFAULT_BRANDING.welcomeBackgroundUrl
                  }
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      welcomeBackgroundUrl: DEFAULT_BRANDING.welcomeBackgroundUrl,
                    }))
                  }
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{labels.sections.branding.resetToDefault}</span>
                </button>
              </div>
              <ImageField
                label="Welcome Background Image"
                value={draft.welcomeBackgroundUrl}
                onChange={(welcomeBackgroundUrl) =>
                  setDraft((prev) => ({ ...prev, welcomeBackgroundUrl }))
                }
                uploadPathPrefix="branding/welcome-bg"
                altName="Welcome screen backdrop"
                aspectRatioHint="16:9"
                helperText="Leave empty to display the animated gradient background."
              />
            </div>
          </div>

          {/* Visit Threshold, Currency & Guest Auth Toggle */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:grid-cols-2">
            <div>
              <label
                htmlFor="branding-visit-threshold"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Regular-Customer Visit Threshold
              </label>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Number of sessions before a signed-in guest earns the Regular Guest greeting.
              </p>
              <input
                id="branding-visit-threshold"
                type="number"
                min={1}
                max={100}
                value={draft.regularVisitThreshold}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    regularVisitThreshold: Number(e.target.value),
                  }))
                }
                className="font-tabular mt-2.5 min-h-[44px] w-32 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {thresholdError && (
                <p role="alert" className="mt-1.5 text-xs text-[var(--status-danger)]">
                  {thresholdError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="branding-default-currency"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                Default Menu Currency
              </label>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Default currency code or symbol shown beside dish prices (e.g. ETB, USD).
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <input
                  id="branding-default-currency"
                  type="text"
                  maxLength={12}
                  value={draft.defaultCurrency ?? 'ETB'}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultCurrency: e.target.value,
                    }))
                  }
                  placeholder="ETB"
                  className="min-h-[44px] w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {(['ETB', 'USD', 'EUR'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, defaultCurrency: code }))
                    }
                    className={`min-h-[44px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                      (draft.defaultCurrency ?? 'ETB').trim().toUpperCase() === code
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
              {currencyError && (
                <p role="alert" className="mt-1.5 text-xs text-[var(--status-danger)]">
                  {currencyError}
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 sm:col-span-2 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Show Log In / Sign Up on welcome page
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Turn off if you want walk-in guests to jump straight into the menu without account prompts.
                </p>
              </div>
              <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-3 self-start sm:self-center">
                <input
                  type="checkbox"
                  checked={draft.showGuestAuth !== false}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      showGuestAuth: e.target.checked,
                    }))
                  }
                  className="h-5 w-5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
                />
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {draft.showGuestAuth !== false ? 'Visible to guests' : 'Hidden on welcome page'}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Live Welcome Preview Panel */}
        <aside className="xl:sticky xl:top-24 xl:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span className="text-xs font-semibold tracking-wide text-[var(--text-primary)] uppercase">
                  {labels.sections.branding.livePreview}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-xl bg-[var(--bg-surface)] p-1">
                  {(['en', 'am', 'om'] as Language[]).map((langCode) => (
                    <button
                      key={langCode}
                      type="button"
                      onClick={() => setPreviewLang(langCode)}
                      className={`min-h-[44px] rounded-lg px-2.5 text-[11px] font-semibold uppercase transition-colors ${
                        previewLang === langCode
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {langCode === 'am' ? 'አማ' : langCode.toUpperCase()}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setPreviewTheme((t) => (t === 'light' ? 'dark' : 'light'))
                  }
                  aria-label="Toggle preview theme"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  {isNight ? (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Simulated Welcome Stage */}
            <div
              className={`relative flex min-h-[420px] flex-col justify-between overflow-hidden p-5 transition-colors ${
                isNight
                  ? 'bg-gradient-to-br from-[#17120E] via-[#211A14] to-[#120E0A] text-[#F7F3EC]'
                  : 'bg-gradient-to-br from-[#FAF6EE] via-[#F2E9D8] to-[#EAE0CC] text-[#1D1610]'
              }`}
            >
              {previewBgUrl && (
                <>
                  <ResolvedImage
                    src={previewBgUrl}
                    alt="Welcome preview backdrop"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${
                      isNight
                        ? 'bg-black/62'
                        : 'bg-[#FAF6EE]/78 backdrop-blur-[1px]'
                    }`}
                  />
                </>
              )}

              {/* Preview Top Bar */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  className={`rounded-lg border px-2 py-1 text-[10px] font-medium ${
                    isNight
                      ? 'border-white/15 bg-black/35 text-[#E5DDD0]'
                      : 'border-black/10 bg-white/75 text-[#4E4032]'
                  }`}
                >
                  {previewLang === 'en'
                    ? 'English'
                    : previewLang === 'am'
                      ? 'አማርኛ'
                      : 'Afaan Oromoo'}
                </span>

                {draft.showGuestAuth !== false && (
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium ${
                        isNight
                          ? 'border-white/15 bg-black/40 text-white'
                          : 'border-black/10 bg-white/85 text-[#1D1610]'
                      }`}
                    >
                      <LogIn className="h-3 w-3 text-[#C88428]" aria-hidden="true" />
                      <span>{previewLogin}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium ${
                        isNight
                          ? 'border-white/15 bg-black/40 text-white'
                          : 'border-black/10 bg-white/85 text-[#1D1610]'
                      }`}
                    >
                      <UserPlus className="h-3 w-3 text-[#C88428]" aria-hidden="true" />
                      <span>{previewSignup}</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Preview Center Hero */}
              <div className="relative z-10 my-auto flex flex-col items-center py-6 text-center">
                <div
                  className={`mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border shadow-md ${
                    isNight
                      ? 'border-white/20 bg-[#251D16]'
                      : 'border-black/10 bg-white'
                  }`}
                >
                  <ResolvedImage
                    src={draft.logoUrl}
                    alt={previewHotelName || 'Hotel Logo'}
                    className="h-full w-full object-cover"
                    fallback={
                      <Utensils
                        className="h-7 w-7 text-[#C88428]"
                        aria-hidden="true"
                      />
                    }
                  />
                </div>

                <h2 className="font-display text-xl font-semibold leading-tight">
                  {previewHotelName || 'Hotel Name'}
                </h2>

                {previewTagline && (
                  <p className="mt-1.5 text-xs font-medium text-[#C88428]">
                    {previewTagline}
                  </p>
                )}

                {previewWelcomeMsg && (
                  <p
                    className={`mt-2.5 max-w-xs text-xs leading-relaxed ${
                      isNight ? 'text-[#D6CCBE]' : 'text-[#4E4032]'
                    }`}
                  >
                    {previewWelcomeMsg}
                  </p>
                )}

                <span className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#9A5B13] px-5 py-2.5 text-xs font-semibold text-white shadow-md">
                  {previewCta}
                </span>
              </div>

              <div className="relative z-10 text-center text-[10px] opacity-70">
                Preview reflects unsaved draft in {previewTheme} mode
              </div>
            </div>
          </div>
        </aside>
      </div>

      <SaveCancelBar
        dirty={dirty}
        saving={saving}
        disabled={hasValidationErrors || isOffline}
        onSave={() => void handleSave()}
        onCancel={handleDiscard}
      />
    </div>
  );
}
