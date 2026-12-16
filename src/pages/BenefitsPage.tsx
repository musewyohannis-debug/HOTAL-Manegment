import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Expand,
  Flame,
  HeartPulse,
  Inbox,
  Info,
  RefreshCw,
  ShieldAlert,
  UtensilsCrossed,
} from 'lucide-react';
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react';
import { useNavigate, useParams } from 'react-router-dom';
import { DishDetailHeader } from '../components/DishDetailHeader';
import { ImageLightbox, type LightboxPhoto } from '../components/ImageLightbox';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ResolvedImage } from '../components/ResolvedImage';
import { ThemeToggle } from '../components/ThemeToggle';
import { useDish } from '../hooks/useDish';
import { useSettings } from '../hooks/useSettings';

function AnimatedCounter({ value }: { value: number }) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const safeValue = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState<number>(
    prefersReducedMotion ? safeValue : 0
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(safeValue);
      return;
    }
    if (!inView) return;
    const isWhole = Number.isInteger(safeValue);
    const controls = animate(0, safeValue, {
      duration: 0.75,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) =>
        setDisplay(isWhole ? Math.round(latest) : Math.round(latest * 10) / 10),
    });
    return () => controls.stop();
  }, [safeValue, inView, prefersReducedMotion]);

  return (
    <span ref={ref} className="font-tabular">
      {display}
    </span>
  );
}

function BenefitsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-3 border-b border-[var(--border-subtle)] pb-5">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
        <div className="h-11 w-64 animate-pulse rounded-xl bg-[var(--bg-surface)]" />
      </div>
      <div className="h-56 w-full animate-pulse rounded-2xl bg-[var(--bg-surface-elevated)]" />
      <div className="h-44 w-full animate-pulse rounded-2xl bg-[var(--bg-surface-elevated)]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-36 animate-pulse rounded-2xl bg-[var(--bg-surface-elevated)]" />
        <div className="h-36 animate-pulse rounded-2xl bg-[var(--bg-surface-elevated)]" />
      </div>
    </div>
  );
}

export function BenefitsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { loading: settingsLoading, t, l } = useSettings();
  const {
    dish,
    healthAspects,
    avoidWith,
    loading: dishLoading,
    error,
    retry,
  } = useDish(id);

  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);

  const isLoading = dishLoading || settingsLoading;
  const sortedAspects = [...healthAspects].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  const sortedAvoidWith = [...avoidWith].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  const nutrition = dish?.nutrition;
  const caloriesVal = Number(nutrition?.calories) || 0;
  const proteinVal = Number(nutrition?.protein) || 0;
  const carbsVal = Number(nutrition?.carbs) || 0;
  const fatVal = Number(nutrition?.fat) || 0;
  const fiberVal = Number(nutrition?.fiber) || 0;

  const hasNutrition = Boolean(
    nutrition &&
      (caloriesVal > 0 ||
        proteinVal > 0 ||
        carbsVal > 0 ||
        fatVal > 0 ||
        fiberVal > 0 ||
        l(nutrition.servingSize).trim().length > 0)
  );

  const summaryText = dish ? l(dish.benefitsSummary).trim() : '';
  const summaryPhoto = dish?.benefitsPhotoUrl?.trim() ?? '';
  const hasSummary = Boolean(summaryText || summaryPhoto);
  const hasAspects = sortedAspects.length > 0;
  const hasAvoidWith = sortedAvoidWith.length > 0;
  const hasAnyBenefitsContent =
    hasNutrition || hasSummary || hasAspects || hasAvoidWith;

  const macroMax = Math.max(proteinVal, carbsVal, fatVal, fiberVal, 40);

  const calorieRingRadius = 46;
  const calorieRingCircumference = 2 * Math.PI * calorieRingRadius;
  const calorieProgress = nutrition
    ? Math.min(1, Math.max(0.08, caloriesVal / 900))
    : 0;
  const calorieTargetOffset =
    calorieRingCircumference * (1 - calorieProgress);

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-1 flex-col pb-12"
    >
      {isLoading ? (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => navigate(id ? `/dish/${id}` : '/menu')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('detail.backToChoice')}</span>
            </button>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>
          <BenefitsSkeleton />
        </>
      ) : error && !dish ? (
        <div
          role="alert"
          className="mx-auto my-12 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center gap-2.5 text-[var(--status-danger)]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="font-display text-lg font-semibold">
              {t('common.error')}
            </h1>
          </div>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {t('common.errorHint')}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={retry}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <span>{t('choice.backToMenu')}</span>
            </button>
          </div>
        </div>
      ) : !dish || dish.available === false ? (
        <div className="mx-auto my-12 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-7 text-center shadow-[var(--shadow-card)]">
          <UtensilsCrossed
            className="mx-auto h-8 w-8 text-[var(--accent-primary)] opacity-80"
            aria-hidden="true"
          />
          <h1 className="font-display mt-4 text-xl font-semibold text-[var(--text-primary)]">
            {t('choice.unavailableTitle')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('choice.unavailableMessage')}
          </p>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('choice.backToMenu')}</span>
          </button>
        </div>
      ) : (
        <>
          <DishDetailHeader
            dishId={dish.id}
            dishName={l(dish.name)}
            activeTab="benefits"
          />

          {!hasAnyBenefitsContent ? (
            <div className="mx-auto my-10 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-8 text-center shadow-[var(--shadow-card)]">
              <Inbox
                className="mx-auto h-7 w-7 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-[var(--text-secondary)]">
                {t('benefits.empty')}
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* 1. CALORIE and NUTRITION card */}
              {hasNutrition && nutrition && (
                <motion.section
                  aria-labelledby="nutrition-heading"
                  initial={
                    prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.36,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)] sm:p-7"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2
                      id="nutrition-heading"
                      className="font-display text-xl font-semibold text-[var(--text-primary)]"
                    >
                      {t('benefits.nutrition')}
                    </h2>
                    {l(nutrition.servingSize).trim() && (
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {t('benefits.servingSize')}: {l(nutrition.servingSize)}
                      </span>
                    )}
                  </div>

                  <div className="mt-6 grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                    {/* Calorie Ring */}
                    <div className="flex flex-col items-center justify-center md:col-span-4">
                      <div
                        role="img"
                        aria-label={`${t('benefits.calories')}: ${caloriesVal} ${t('benefits.kcalUnit')}`}
                        className="relative flex h-32 w-32 items-center justify-center"
                      >
                        <svg
                          className="h-32 w-32 -rotate-90"
                          viewBox="0 0 112 112"
                          aria-hidden="true"
                        >
                          <circle
                            cx="56"
                            cy="56"
                            r={calorieRingRadius}
                            fill="none"
                            stroke="var(--bg-surface)"
                            strokeWidth="9"
                          />
                          <motion.circle
                            cx="56"
                            cy="56"
                            r={calorieRingRadius}
                            fill="none"
                            stroke="var(--accent-primary)"
                            strokeWidth="9"
                            strokeLinecap="round"
                            strokeDasharray={calorieRingCircumference}
                            initial={
                              prefersReducedMotion
                                ? { strokeDashoffset: calorieTargetOffset }
                                : { strokeDashoffset: calorieRingCircumference }
                            }
                            whileInView={{ strokeDashoffset: calorieTargetOffset }}
                            viewport={{ once: true, amount: 'some' }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.9,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <Flame
                            className="h-4 w-4 text-[var(--accent-primary)]"
                            aria-hidden="true"
                          />
                          <span className="mt-0.5 text-2xl font-bold text-[var(--text-primary)]">
                            <AnimatedCounter value={caloriesVal} />
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            {t('benefits.kcalUnit')}
                          </span>
                        </div>
                      </div>
                      <span className="mt-2 text-xs font-medium text-[var(--text-secondary)]">
                        {t('benefits.calories')}
                      </span>
                    </div>

                    {/* Macro Progress Bars */}
                    <div className="space-y-3.5 md:col-span-8">
                      {(
                        [
                          {
                            key: 'protein',
                            label: t('benefits.protein'),
                            value: proteinVal,
                            color: 'var(--status-success)',
                          },
                          {
                            key: 'carbs',
                            label: t('benefits.carbs'),
                            value: carbsVal,
                            color: 'var(--accent-primary)',
                          },
                          {
                            key: 'fat',
                            label: t('benefits.fat'),
                            value: fatVal,
                            color: 'var(--status-warning)',
                          },
                          {
                            key: 'fiber',
                            label: t('benefits.fiber'),
                            value: fiberVal,
                            color: 'var(--text-secondary)',
                          },
                        ] as const
                      ).map((macro, idx) => {
                        const ratio = Math.min(1, Math.max(0, macro.value / macroMax));
                        return (
                          <div key={macro.key} className="space-y-1.5">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-medium text-[var(--text-primary)]">
                                {macro.label}
                              </span>
                              <span className="font-tabular font-semibold text-[var(--text-primary)]">
                                <AnimatedCounter value={macro.value} />
                                {t('benefits.gramsUnit')}
                              </span>
                            </div>
                            <div
                              role="progressbar"
                              aria-label={macro.label}
                              aria-valuenow={macro.value}
                              aria-valuemin={0}
                              aria-valuemax={macroMax}
                              className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]"
                            >
                              <motion.div
                                className="h-full w-full origin-left rounded-full"
                                style={{ backgroundColor: macro.color }}
                                initial={
                                  prefersReducedMotion
                                    ? { scaleX: ratio }
                                    : { scaleX: 0 }
                                }
                                whileInView={{ scaleX: ratio }}
                                viewport={{ once: true, amount: 'some' }}
                                transition={{
                                  duration: prefersReducedMotion ? 0 : 0.7,
                                  delay: prefersReducedMotion ? 0 : idx * 0.08,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.section>
              )}

              {/* 2. BENEFITS SUMMARY */}
              {hasSummary && (
                <motion.section
                  aria-labelledby="summary-heading"
                  initial={
                    prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.36,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] md:grid md:grid-cols-12 md:items-stretch"
                >
                  {summaryPhoto && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxPhoto({
                          src: summaryPhoto,
                          alt: `${l(dish.name)} — ${t('benefits.summaryTitle')}`,
                          caption: summaryText,
                        })
                      }
                      aria-label={t('detail.zoomPhotoAria', {
                        name: `${l(dish.name)} — ${t('benefits.summaryTitle')}`,
                      })}
                      className="group relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)] md:col-span-5 md:aspect-auto md:min-h-[220px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                      <ResolvedImage
                        src={summaryPhoto}
                        alt={`${l(dish.name)} — ${t('benefits.summaryTitle')}`}
                        lazy
                        blurUp
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--bg-surface)] to-[var(--accent-soft)]">
                            <HeartPulse
                              className="h-8 w-8 text-[var(--accent-primary)] opacity-75"
                              aria-hidden="true"
                            />
                          </div>
                        }
                      />
                      <span
                        aria-hidden="true"
                        className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-lg bg-black/55 text-white opacity-85 backdrop-blur-sm transition-opacity group-hover:opacity-100"
                      >
                        <Expand className="h-4 w-4" />
                      </span>
                    </button>
                  )}

                  <div
                    className={`flex flex-col justify-center p-6 sm:p-7 ${
                      summaryPhoto ? 'md:col-span-7' : 'md:col-span-12'
                    }`}
                  >
                    <h2
                      id="summary-heading"
                      className="font-display text-xl font-semibold text-[var(--text-primary)]"
                    >
                      {t('benefits.summaryTitle')}
                    </h2>
                    {summaryText && (
                      <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                        {summaryText}
                      </p>
                    )}
                  </div>
                </motion.section>
              )}

              {/* 3. CONTRIBUTION TO HEALTH ASPECTS */}
              {hasAspects && (
                <section aria-labelledby="aspects-heading">
                  <h2
                    id="aspects-heading"
                    className="font-display mb-4 text-xl font-semibold text-[var(--text-primary)]"
                  >
                    {t('benefits.aspectsTitle')}
                  </h2>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {sortedAspects.map((item, idx) => {
                      const aspectName = l(item.aspect);
                      const explanation = l(item.explanation);
                      const hasPhoto = Boolean(item.photoUrl && item.photoUrl.trim());
                      const level = Math.min(5, Math.max(1, item.level));

                      return (
                        <motion.article
                          key={item.id}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 16 }
                          }
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 'some' }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.36,
                            delay: prefersReducedMotion
                              ? 0
                              : Math.min((idx % 6) * 0.06, 0.3),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] sm:flex-row"
                        >
                          {hasPhoto ? (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxPhoto({
                                  src: item.photoUrl,
                                  alt: aspectName,
                                  caption: explanation,
                                })
                              }
                              aria-label={t('detail.zoomPhotoAria', {
                                name: aspectName,
                              })}
                              className="group relative h-40 w-full shrink-0 overflow-hidden bg-[var(--bg-surface)] sm:h-auto sm:w-32 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                            >
                              <ResolvedImage
                                src={item.photoUrl}
                                alt={aspectName}
                                lazy
                                blurUp
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                fallback={
                                  <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)]">
                                    <HeartPulse
                                      className="h-6 w-6 text-[var(--status-success)] opacity-75"
                                      aria-hidden="true"
                                    />
                                  </div>
                                }
                              />
                              <span
                                aria-hidden="true"
                                className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/55 text-white opacity-85 backdrop-blur-sm"
                              >
                                <Expand className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          ) : (
                            <div className="flex h-32 w-full shrink-0 items-center justify-center bg-gradient-to-br from-[var(--bg-surface)] to-[var(--accent-soft)] sm:h-auto sm:w-32">
                              <HeartPulse
                                className="h-6 w-6 text-[var(--status-success)] opacity-75"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          <div className="flex flex-1 flex-col justify-center p-5">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                                {aspectName}
                              </h3>
                              <span className="font-tabular shrink-0 text-xs font-semibold text-[var(--status-success)]">
                                {t('benefits.levelOfFive', { level })}
                              </span>
                            </div>

                            {/* 1-5 Animated Level Meter */}
                            <div
                              role="meter"
                              aria-valuemin={1}
                              aria-valuemax={5}
                              aria-valuenow={level}
                              className="mt-2.5 flex items-center gap-1.5"
                              aria-label={t('benefits.levelOfFive', { level })}
                            >
                              {[1, 2, 3, 4, 5].map((step) => {
                                const filled = step <= level;
                                return (
                                  <motion.span
                                    key={step}
                                    initial={
                                      prefersReducedMotion
                                        ? { opacity: filled ? 1 : 0.3 }
                                        : { scaleX: 0.4, opacity: 0.25 }
                                    }
                                    whileInView={{
                                      scaleX: 1,
                                      opacity: filled ? 1 : 0.28,
                                    }}
                                    viewport={{ once: true, amount: 'some' }}
                                    transition={{
                                      duration: prefersReducedMotion ? 0 : 0.28,
                                      delay: prefersReducedMotion ? 0 : step * 0.06,
                                    }}
                                    className={`h-2 flex-1 rounded-full ${
                                      filled
                                        ? 'bg-[var(--status-success)]'
                                        : 'bg-[var(--border-strong)]'
                                    }`}
                                  />
                                );
                              })}
                            </div>

                            {explanation && (
                              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                                {explanation}
                              </p>
                            )}
                          </div>
                        </motion.article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 4. NOT RECOMMENDED WITH / HEALTH CONDITIONS TO AVOID */}
              {hasAvoidWith && (
                <section aria-labelledby="avoid-heading" className="space-y-4">
                  <div className="flex items-center gap-2 text-[var(--status-warning)]">
                    <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <h2
                      id="avoid-heading"
                      className="font-display text-xl font-semibold text-[var(--text-primary)]"
                    >
                      {t('benefits.avoidWith')}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {sortedAvoidWith.map((item, idx) => {
                      const condition = l(item.condition);
                      const reason = l(item.reason);
                      const hasPhoto = Boolean(item.photoUrl && item.photoUrl.trim());

                      return (
                        <motion.article
                          key={item.id}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 16 }
                          }
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 'some' }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.36,
                            delay: prefersReducedMotion
                              ? 0
                              : Math.min((idx % 6) * 0.06, 0.3),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="flex flex-col overflow-hidden rounded-2xl border border-[var(--status-warning)]/30 bg-[var(--status-warning)]/[0.06] shadow-sm sm:flex-row dark:bg-[var(--status-warning)]/[0.09]"
                        >
                          {hasPhoto ? (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxPhoto({
                                  src: item.photoUrl,
                                  alt: condition,
                                  caption: reason,
                                })
                              }
                              aria-label={t('detail.zoomPhotoAria', {
                                name: condition,
                              })}
                              className="group relative h-36 w-full shrink-0 overflow-hidden bg-[var(--bg-surface)] sm:h-auto sm:w-32 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--status-warning)]"
                            >
                              <ResolvedImage
                                src={item.photoUrl}
                                alt={condition}
                                lazy
                                blurUp
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                fallback={
                                  <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)]">
                                    <AlertTriangle
                                      className="h-6 w-6 text-[var(--status-warning)]"
                                      aria-hidden="true"
                                    />
                                  </div>
                                }
                              />
                              <span
                                aria-hidden="true"
                                className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/55 text-white opacity-85 backdrop-blur-sm"
                              >
                                <Expand className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          ) : (
                            <div className="flex h-28 w-full shrink-0 items-center justify-center bg-[var(--status-warning)]/10 sm:h-auto sm:w-28">
                              <AlertTriangle
                                className="h-6 w-6 text-[var(--status-warning)]"
                                aria-hidden="true"
                              />
                            </div>
                          )}

                          <div className="flex flex-1 flex-col justify-center p-5">
                            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                              {condition}
                            </h3>
                            {reason && (
                              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                                {reason}
                              </p>
                            )}
                          </div>
                        </motion.article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Editable Medical Disclaimer */}
              <aside
                aria-label={t('benefits.disclaimer')}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--text-muted)]"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                <p>{t('benefits.disclaimer')}</p>
              </aside>
            </div>
          )}

          <ImageLightbox
            photo={lightboxPhoto}
            onClose={() => setLightboxPhoto(null)}
          />
        </>
      )}
    </motion.div>
  );
}
