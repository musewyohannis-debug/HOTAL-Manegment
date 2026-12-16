import { useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Flame,
  HeartPulse,
  Inbox,
  Info,
  Moon,
  Salad,
  ShieldAlert,
  Sparkles,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import { useSettings } from '../../../hooks/useSettings';
import { formatDishPrice } from '../../../services/dishesService';
import { localize, resolveUiText } from '../../../services/settingsService';
import type {
  Category,
  DishAvoidWith,
  DishBadge,
  DishHealthAspect,
  DishIngredient,
  Language,
  ThemeMode,
} from '../../../types';
import { ImageLightbox, type LightboxPhoto } from '../../ImageLightbox';
import { ResolvedImage } from '../../ResolvedImage';
import type { DishDraftData } from './dishHelpers';

type PreviewScreen = 'choice' | 'ingredients' | 'benefits';

const PREVIEW_THEME_VARS: Record<ThemeMode, Record<string, string>> = {
  light: {
    colorScheme: 'light',
    '--bg-canvas': '#faf8f5',
    '--bg-surface': '#f3efe9',
    '--bg-surface-elevated': '#ffffff',
    '--text-primary': '#1c1917',
    '--text-secondary': '#57534e',
    '--text-muted': '#66605b',
    '--border-subtle': 'rgba(28, 25, 23, 0.09)',
    '--border-strong': 'rgba(28, 25, 23, 0.18)',
    '--accent-primary': '#9a5b13',
    '--accent-hover': '#7c470d',
    '--accent-foreground': '#ffffff',
    '--accent-soft': 'rgba(154, 91, 19, 0.1)',
    '--status-success': '#266437',
    '--status-warning': '#9a4a06',
    '--status-danger': '#b91c1c',
    '--shadow-card':
      '0 1px 2px rgba(28, 25, 23, 0.05), 0 8px 24px rgba(28, 25, 23, 0.05)',
  },
  dark: {
    colorScheme: 'dark',
    '--bg-canvas': '#12100e',
    '--bg-surface': '#1b1815',
    '--bg-surface-elevated': '#24201c',
    '--text-primary': '#f5f2ec',
    '--text-secondary': '#c8c2b9',
    '--text-muted': '#a39c93',
    '--border-subtle': 'rgba(245, 242, 236, 0.1)',
    '--border-strong': 'rgba(245, 242, 236, 0.2)',
    '--accent-primary': '#d99b43',
    '--accent-hover': '#e5af5f',
    '--accent-foreground': '#12100e',
    '--accent-soft': 'rgba(217, 155, 67, 0.14)',
    '--status-success': '#5cb874',
    '--status-warning': '#f59e0b',
    '--status-danger': '#f87171',
    '--shadow-card':
      '0 1px 2px rgba(0, 0, 0, 0.35), 0 10px 28px rgba(0, 0, 0, 0.4)',
  },
};

function badgeStyleClass(badge: DishBadge): string {
  switch (badge) {
    case 'new':
      return 'border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] text-[var(--accent-primary)]';
    case 'chefsPick':
      return 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300';
    case 'fasting':
    case 'vegetarian':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    case 'spicy':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300';
    default:
      return 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';
  }
}

export interface DishCustomerPreviewProps {
  draft: DishDraftData;
  ingredients: DishIngredient[];
  healthAspects: DishHealthAspect[];
  avoidWith: DishAvoidWith[];
  categories: Category[];
  previewLang: Language;
  onPreviewLangChange: (lang: Language) => void;
}

export function DishCustomerPreview({
  draft,
  ingredients,
  healthAspects,
  avoidWith,
  categories,
  previewLang,
  onPreviewLangChange,
}: DishCustomerPreviewProps) {
  const { branding, media, uiText } = useSettings();
  const [screen, setScreen] = useState<PreviewScreen>('choice');
  const [previewTheme, setPreviewTheme] = useState<ThemeMode>('light');
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);

  const t = (key: string, params?: Record<string, string | number>) => {
    let resolved = resolveUiText(key, uiText, previewLang);
    if (params) {
      for (const [pk, pv] of Object.entries(params)) {
        resolved = resolved.replace(new RegExp(`\\{${pk}\\}`, 'g'), String(pv));
      }
    }
    return resolved;
  };
  const l = (value: Parameters<typeof localize>[0]) => localize(value, previewLang);

  const numericPrice = draft.price.trim() ? Number(draft.price) : undefined;
  const priceLabel = formatDishPrice(
    {
      price:
        typeof numericPrice === 'number' && Number.isFinite(numericPrice) && numericPrice >= 0
          ? numericPrice
          : undefined,
      currency: draft.currency,
      showPrice: draft.showPrice,
    },
    branding.defaultCurrency || 'ETB'
  );

  const dishName = l(draft.name).trim() || 'Untitled Dish';
  const dishDesc = l(draft.description).trim();
  const categoryName = draft.categoryId
    ? l(categories.find((c) => c.id === draft.categoryId)?.name)
    : '';
  const allergenTags = draft.allergenTags
    .map((tag) => l(tag.label).trim())
    .filter(Boolean);

  const nutrition = draft.nutrition;
  const servingText = l(nutrition.servingSize).trim();
  const hasNutrition =
    nutrition.calories > 0 ||
    nutrition.protein > 0 ||
    nutrition.carbs > 0 ||
    nutrition.fat > 0 ||
    nutrition.fiber > 0 ||
    servingText.length > 0;

  const summaryText = l(draft.benefitsSummary).trim();
  const summaryPhoto = draft.benefitsPhotoUrl.trim();
  const hasSummary = Boolean(summaryText || summaryPhoto);
  const hasAnyBenefits =
    hasNutrition || hasSummary || healthAspects.length > 0 || avoidWith.length > 0;

  const macroMax = Math.max(
    nutrition.protein,
    nutrition.carbs,
    nutrition.fat,
    nutrition.fiber,
    40
  );
  const ringRadius = 44;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference *
    (1 - Math.min(1, Math.max(0.08, (nutrition.calories || 0) / 900)));

  return (
    <div className="space-y-4">
      {/* Preview Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] p-1">
          {(
            [
              { id: 'choice', label: 'Choice Screen' },
              { id: 'ingredients', label: 'Ingredients View' },
              { id: 'benefits', label: 'Benefits View' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScreen(tab.id)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                screen === tab.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[var(--bg-surface)] p-1">
            {(['en', 'am', 'om'] as Language[]).map((langCode) => (
              <button
                key={langCode}
                type="button"
                onClick={() => onPreviewLangChange(langCode)}
                className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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
              setPreviewTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            {previewTheme === 'dark' ? (
              <Moon className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            )}
            <span>{previewTheme === 'dark' ? 'Night Mode' : 'Light Mode'}</span>
          </button>
        </div>
      </div>

      {!draft.available && (
        <div className="rounded-xl border border-[var(--status-warning)]/35 bg-[var(--status-warning)]/10 px-4 py-2.5 text-xs text-[var(--status-warning)]">
          This dish is currently marked as a hidden draft (`available = false`). Guests will not see it on the live menu until you publish it on the Basic tab.
        </div>
      )}

      {/* Scoped Light / Night Customer Stage */}
      <div
        style={PREVIEW_THEME_VARS[previewTheme] as CSSProperties}
        className={`overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-[var(--text-primary)] shadow-lg transition-colors sm:p-6 ${
          previewTheme === 'dark' ? 'dark' : ''
        }`}
      >
        {/* Simulated Customer Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-4">
          <button
            type="button"
            onClick={() => setScreen('choice')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {screen === 'choice' ? t('choice.backToMenu') : t('detail.backToChoice')}
            </span>
          </button>

          {screen !== 'choice' && (
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-1">
              <button
                type="button"
                onClick={() => setScreen('ingredients')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  screen === 'ingredients'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t('choice.ingredients')}
              </button>
              <button
                type="button"
                onClick={() => setScreen('benefits')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  screen === 'benefits'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t('choice.benefits')}
              </button>
            </div>
          )}
        </div>

        {/* 1. CHOICE SCREEN */}
        {screen === 'choice' && (
          <div className="space-y-7">
            <section className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] lg:grid lg:grid-cols-12">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)] lg:col-span-6 lg:aspect-auto lg:min-h-[280px]">
                <ResolvedImage
                  src={draft.photoUrl}
                  alt={dishName}
                  className="h-full w-full object-cover"
                  fallback={
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--bg-surface)] via-[var(--accent-soft)] to-[var(--bg-surface)]">
                      <UtensilsCrossed
                        className="h-9 w-9 text-[var(--accent-primary)] opacity-75"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {t('menu.photoUnavailable')}
                      </span>
                    </div>
                  }
                />
              </div>

              <div className="flex flex-col justify-center p-5 sm:p-7 lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2">
                  {categoryName && (
                    <span className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                      {categoryName}
                    </span>
                  )}
                  {nutrition.calories > 0 && (
                    <span className="font-tabular inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                      <Flame
                        className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <span>{t('menu.kcal', { calories: nutrition.calories })}</span>
                    </span>
                  )}
                  {priceLabel && (
                    <span className="font-tabular inline-flex items-center rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                      {priceLabel}
                    </span>
                  )}
                  {draft.isTodaysSpecial && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>{t('menu.todaysSpecial')}</span>
                    </span>
                  )}
                  {draft.badges.map((badge) => (
                    <span
                      key={badge}
                      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${badgeStyleClass(
                        badge
                      )}`}
                    >
                      {t(`badge.${badge}`)}
                    </span>
                  ))}
                </div>

                <h2 className="font-display mt-3 text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
                  {dishName}
                </h2>
                {dishDesc && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {dishDesc}
                  </p>
                )}

                {allergenTags.length > 0 && (
                  <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <ShieldAlert
                        className="h-3.5 w-3.5 text-[var(--status-warning)]"
                        aria-hidden="true"
                      />
                      <span>{t('choice.allergensTitle')}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {allergenTags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section>
              <h3 className="font-display mb-3 text-lg font-semibold text-[var(--text-primary)]">
                {t('choice.choosePrompt')}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setScreen('ingredients')}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--accent-primary)]/50"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)]">
                    <ResolvedImage
                      src={media.choiceIngredientsImageUrl}
                      alt={t('choice.ingredients')}
                      className="h-full w-full object-cover"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--bg-surface)] to-[var(--accent-soft)]">
                          <Salad className="h-8 w-8 text-[var(--accent-primary)] opacity-75" aria-hidden="true" />
                        </div>
                      }
                    />
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                        <Salad className="h-4 w-4" aria-hidden="true" />
                        <span className="font-display text-lg font-semibold text-[var(--text-primary)]">
                          {t('choice.ingredients')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {t('choice.ingredientsSubtitle')}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScreen('benefits')}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--accent-primary)]/50"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)]">
                    <ResolvedImage
                      src={media.choiceBenefitsImageUrl}
                      alt={t('choice.benefits')}
                      className="h-full w-full object-cover"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--bg-surface)] to-[var(--accent-soft)]">
                          <HeartPulse className="h-8 w-8 text-[var(--accent-primary)] opacity-75" aria-hidden="true" />
                        </div>
                      }
                    />
                    {nutrition.calories > 0 && (
                      <span className="font-tabular absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                        <Flame className="h-3 w-3 text-[var(--accent-primary)]" />
                        {t('choice.caloriesTeaser', { calories: nutrition.calories })}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                        <HeartPulse className="h-4 w-4" aria-hidden="true" />
                        <span className="font-display text-lg font-semibold text-[var(--text-primary)]">
                          {t('choice.benefits')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {t('choice.benefitsSubtitle')}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  </div>
                </button>
              </div>
            </section>

            {draft.extraPhotos.length > 0 && (
              <section>
                <h3 className="font-display mb-3 text-lg font-semibold text-[var(--text-primary)]">
                  {t('choice.galleryTitle')}
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {draft.extraPhotos.map((photo, idx) => {
                    const caption = l(photo.caption).trim();
                    return (
                      <button
                        key={photo.id || idx}
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            src: photo.url,
                            alt: caption || dishName,
                            caption: caption || undefined,
                          })
                        }
                        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                      >
                        <ResolvedImage
                          src={photo.url}
                          alt={caption || dishName}
                          className="h-full w-full object-cover"
                          fallback={
                            <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)]">
                              <UtensilsCrossed className="h-5 w-5 text-[var(--text-muted)]" aria-hidden="true" />
                            </div>
                          }
                        />
                        {caption && (
                          <span className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-2 py-1 text-[11px] text-white">
                            {caption}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {/* 2. INGREDIENTS VIEW */}
        {screen === 'ingredients' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {dishName} — {t('ingredients.title')}
            </h2>

            {ingredients.length === 0 ? (
              <div className="mx-auto my-8 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-7 text-center">
                <Inbox className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
                <p className="mt-3 text-sm text-[var(--text-secondary)]">
                  {t('ingredients.empty')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {ingredients.map((item) => {
                  const name = l(item.name) || 'Ingredient';
                  const desc = l(item.description);
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] sm:flex-row"
                    >
                      {item.photoUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxPhoto({
                              src: item.photoUrl,
                              alt: name,
                              caption: desc || undefined,
                            })
                          }
                          aria-label={t('detail.zoomPhotoAria', { name })}
                          className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden bg-[var(--bg-surface)] sm:h-auto sm:w-32"
                        >
                          <ResolvedImage
                            src={item.photoUrl}
                            alt={name}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ) : (
                        <div className="flex h-36 w-full shrink-0 items-center justify-center bg-[var(--bg-surface)] sm:h-auto sm:w-32">
                          <Salad className="h-6 w-6 text-[var(--accent-primary)] opacity-70" />
                        </div>
                      )}
                      <div className="flex flex-1 flex-col justify-center p-4">
                        <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                          {name}
                        </h3>
                        {desc && (
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                            {desc}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. BENEFITS VIEW */}
        {screen === 'benefits' && (
          <div className="space-y-6">
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {dishName} — {t('benefits.title')}
            </h2>

            {!hasAnyBenefits ? (
              <div className="mx-auto my-8 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-7 text-center">
                <Inbox className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
                <p className="mt-3 text-sm text-[var(--text-secondary)]">
                  {t('benefits.empty')}
                </p>
              </div>
            ) : (
              <>
                {hasNutrition && (
                  <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                        {t('benefits.nutrition')}
                      </h3>
                      {servingText && (
                        <span className="text-xs text-[var(--text-muted)]">
                          {t('benefits.servingSize')}: {servingText}
                        </span>
                      )}
                    </div>

                    <div className="mt-5 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                      <div className="flex flex-col items-center md:col-span-4">
                        <div className="relative flex h-28 w-28 items-center justify-center">
                          <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112">
                            <circle
                              cx="56"
                              cy="56"
                              r={ringRadius}
                              fill="none"
                              stroke="var(--bg-surface)"
                              strokeWidth="9"
                            />
                            <circle
                              cx="56"
                              cy="56"
                              r={ringRadius}
                              fill="none"
                              stroke="var(--accent-primary)"
                              strokeWidth="9"
                              strokeLinecap="round"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={ringOffset}
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                            <span className="font-tabular text-xl font-bold">
                              {nutrition.calories}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              {t('benefits.kcalUnit')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 md:col-span-8">
                        {[
                          { label: t('benefits.protein'), value: nutrition.protein, color: 'var(--status-success)' },
                          { label: t('benefits.carbs'), value: nutrition.carbs, color: 'var(--accent-primary)' },
                          { label: t('benefits.fat'), value: nutrition.fat, color: 'var(--status-warning)' },
                          { label: t('benefits.fiber'), value: nutrition.fiber, color: 'var(--text-secondary)' },
                        ].map((macro) => {
                          const pct = Math.min(100, Math.max(0, (macro.value / macroMax) * 100));
                          return (
                            <div key={macro.label} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="font-medium">{macro.label}</span>
                                <span className="font-tabular font-semibold">
                                  {macro.value}
                                  {t('benefits.gramsUnit')}
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${pct}%`, backgroundColor: macro.color }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                )}

                {hasSummary && (
                  <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] md:grid md:grid-cols-12">
                    {summaryPhoto && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxPhoto({
                            src: summaryPhoto,
                            alt: `${dishName} — ${t('benefits.summaryTitle')}`,
                            caption: summaryText || undefined,
                          })
                        }
                        aria-label={t('detail.zoomPhotoAria', {
                          name: `${dishName} — ${t('benefits.summaryTitle')}`,
                        })}
                        className="aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)] md:col-span-5 md:aspect-auto"
                      >
                        <ResolvedImage
                          src={summaryPhoto}
                          alt={t('benefits.summaryTitle')}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    )}
                    <div
                      className={`p-5 ${
                        summaryPhoto ? 'md:col-span-7' : 'md:col-span-12'
                      }`}
                    >
                      <h3 className="font-display text-lg font-semibold">
                        {t('benefits.summaryTitle')}
                      </h3>
                      {summaryText && (
                        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {summaryText}
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {healthAspects.length > 0 && (
                  <section className="space-y-3">
                    <h3 className="font-display text-lg font-semibold">
                      {t('benefits.aspectsTitle')}
                    </h3>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {healthAspects.map((item) => (
                        <article
                          key={item.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] sm:flex-row"
                        >
                          {item.photoUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxPhoto({
                                  src: item.photoUrl,
                                  alt: l(item.aspect),
                                  caption: l(item.explanation) || undefined,
                                })
                              }
                              aria-label={t('detail.zoomPhotoAria', {
                                name: l(item.aspect),
                              })}
                              className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden bg-[var(--bg-surface)] sm:h-auto sm:w-28"
                            >
                              <ResolvedImage
                                src={item.photoUrl}
                                alt={l(item.aspect)}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          ) : (
                            <div className="flex h-28 w-full shrink-0 items-center justify-center bg-[var(--bg-surface)] sm:h-auto sm:w-28">
                              <HeartPulse className="h-5 w-5 text-[var(--status-success)]" />
                            </div>
                          )}
                          <div className="flex-1 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-display text-base font-semibold">
                                {l(item.aspect)}
                              </h4>
                              <span className="font-tabular text-xs font-semibold text-[var(--status-success)]">
                                {t('benefits.levelOfFive', { level: item.level })}
                              </span>
                            </div>
                            <div className="mt-2 flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1.5 flex-1 rounded-full ${
                                    step <= item.level
                                      ? 'bg-[var(--status-success)]'
                                      : 'bg-[var(--border-strong)] opacity-35'
                                  }`}
                                />
                              ))}
                            </div>
                            {l(item.explanation) && (
                              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                                {l(item.explanation)}
                              </p>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

                {avoidWith.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center gap-2 text-[var(--status-warning)]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                        {t('benefits.avoidWith')}
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {avoidWith.map((item) => (
                        <article
                          key={item.id}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[var(--status-warning)]/30 bg-[var(--status-warning)]/[0.06] sm:flex-row"
                        >
                          {item.photoUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxPhoto({
                                  src: item.photoUrl,
                                  alt: l(item.condition),
                                  caption: l(item.reason) || undefined,
                                })
                              }
                              aria-label={t('detail.zoomPhotoAria', {
                                name: l(item.condition),
                              })}
                              className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden bg-[var(--status-warning)]/10 sm:h-auto sm:w-24"
                            >
                              <ResolvedImage
                                src={item.photoUrl}
                                alt={l(item.condition)}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          ) : (
                            <div className="flex h-24 w-full shrink-0 items-center justify-center bg-[var(--status-warning)]/10 sm:h-auto sm:w-24">
                              <AlertTriangle className="h-5 w-5 text-[var(--status-warning)]" />
                            </div>
                          )}
                          <div className="flex-1 p-4">
                            <h4 className="font-display text-base font-semibold">
                              {l(item.condition)}
                            </h4>
                            {l(item.reason) && (
                              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                                {l(item.reason)}
                              </p>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

                <footer className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <p>{t('benefits.disclaimer')}</p>
                </footer>
              </>
            )}
          </div>
        )}
      </div>

      <ImageLightbox photo={lightboxPhoto} onClose={() => setLightboxPhoto(null)} />
    </div>
  );
}
