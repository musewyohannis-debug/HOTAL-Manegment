import { useState, type PointerEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Flame,
  HeartPulse,
  RefreshCw,
  Salad,
  ShieldAlert,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ImageLightbox, type LightboxPhoto } from '../components/ImageLightbox';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ResolvedImage } from '../components/ResolvedImage';
import { ThemeToggle } from '../components/ThemeToggle';
import { useDish } from '../hooks/useDish';
import { useSettings } from '../hooks/useSettings';
import { formatDishPrice } from '../services/dishesService';
import type { Dish, DishBadge } from '../types';

function badgeStyleClass(badge: DishBadge): string {
  switch (badge) {
    case 'new':
      return 'border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] text-[var(--accent-primary)]';
    case 'chefsPick':
      return 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300';
    case 'fasting':
    case 'vegetarian':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300';
    case 'spicy':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300';
    default:
      return 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';
  }
}

interface ChoiceOptionCardProps {
  title: string;
  subtitle: string;
  imageUrl: string;
  badgeText?: string | null;
  icon: ReactNode;
  fallbackLabel: string;
  delay: number;
  onClick: () => void;
}

function ChoiceOptionCard({
  title,
  subtitle,
  imageUrl,
  badgeText,
  icon,
  fallbackLabel,
  delay,
  onClick,
}: ChoiceOptionCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const smoothX = useSpring(tiltX, { stiffness: 210, damping: 22 });
  const smoothY = useSpring(tiltY, { stiffness: 210, damping: 22 });

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    tiltY.set(nx * 2.8);
    tiltX.set(-ny * 2.8);
  };

  const handlePointerLeave = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
      animate={
        prefersReducedMotion
          ? { opacity: 1 }
          : {
              opacity: 1,
              y: [0, -3, 0],
            }
      }
      transition={{
        opacity: { duration: 0.35, delay },
        y: prefersReducedMotion
          ? { duration: 0 }
          : {
              duration: 5.5,
              delay: delay + 0.4,
              repeat: Infinity,
              ease: 'easeInOut',
            },
      }}
      style={
        prefersReducedMotion
          ? undefined
          : {
              rotateX: smoothX,
              rotateY: smoothY,
              transformPerspective: 950,
            }
      }
      whileHover={
        prefersReducedMotion
          ? undefined
          : {
              y: -6,
              scale: 1.015,
              boxShadow: 'var(--accent-glow-strong)',
            }
      }
      whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
      className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--accent-primary)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-surface)]">
        <ResolvedImage
          src={imageUrl}
          alt={title}
          lazy
          blurUp
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          fallback={
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--bg-surface)] via-[var(--accent-soft)] to-[var(--bg-surface)]">
              <div className="text-[var(--accent-primary)]">{icon}</div>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {fallbackLabel}
              </span>
            </div>
          }
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent"
        />
        {badgeText && (
          <span className="font-tabular absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
            <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>{badgeText}</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 items-center justify-between gap-4 p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2 text-[var(--accent-primary)]">
            {icon}
            <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
              {title}
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {subtitle}
          </p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-transform duration-200 group-hover:translate-x-1 group-hover:border-[var(--accent-primary)]/40 group-hover:text-[var(--accent-primary)]">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
    </motion.button>
  );
}

function DishChoiceSkeleton() {
  return (
    <div aria-busy="true" className="space-y-8">
      <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] lg:grid lg:grid-cols-12">
        <div className="aspect-[4/3] w-full animate-pulse bg-[var(--bg-surface)] lg:col-span-6 lg:aspect-auto lg:min-h-[320px]" />
        <div className="space-y-4 p-6 sm:p-8 lg:col-span-6">
          <div className="h-6 w-24 animate-pulse rounded-md bg-[var(--bg-surface)]" />
          <div className="h-9 w-3/4 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
          <div className="h-4 w-full animate-pulse rounded-md bg-[var(--bg-surface)]" />
          <div className="h-4 w-5/6 animate-pulse rounded-md bg-[var(--bg-surface)]" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)]"
          >
            <div className="aspect-[16/10] w-full animate-pulse bg-[var(--bg-surface)]" />
            <div className="space-y-2.5 p-6">
              <div className="h-6 w-40 animate-pulse rounded-md bg-[var(--bg-surface)]" />
              <div className="h-4 w-full animate-pulse rounded-md bg-[var(--bg-surface)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DishChoicePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const { branding, media, loading: settingsLoading, t, l } = useSettings();
  const { dish: liveDish, loading: dishLoading, error, retry } = useDish(id);
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(
    null
  );

  // Use navigation state dish ONLY while the initial live Firestore snapshot is hydrating
  const previewDish = (location.state as { dish?: Dish } | null)?.dish;
  const activeDish = liveDish ?? (dishLoading && previewDish?.id === id ? previewDish : null);

  const showSkeleton = (dishLoading || settingsLoading) && !activeDish;
  const priceLabel = activeDish
    ? formatDishPrice(activeDish, branding.defaultCurrency || 'ETB')
    : null;
  const activeBadges = activeDish?.badges ?? [];
  const allergenTags = (activeDish?.allergenTags ?? [])
    .map((tag) => l(tag).trim())
    .filter((tag) => tag.length > 0);
  const extraPhotos = (activeDish?.extraPhotos ?? []).filter((photo) =>
    Boolean(photo?.url?.trim())
  );

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-1 flex-col pb-10"
    >
      {/* Top Utility Bar */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--border-strong)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('choice.backToMenu')}</span>
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      {showSkeleton ? (
        <DishChoiceSkeleton />
      ) : error && !activeDish ? (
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
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <span>{t('choice.backToMenu')}</span>
            </button>
          </div>
        </div>
      ) : !activeDish || activeDish.available === false ? (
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
            className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('choice.backToMenu')}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Selected Dish Hero Card (receives shared-element dish photo from /menu) */}
          <motion.section
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] lg:grid lg:grid-cols-12 lg:items-stretch"
          >
            <motion.div
              layoutId={`dish-photo-${activeDish.id}`}
              className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)] lg:col-span-6 lg:aspect-auto lg:min-h-[320px]"
            >
              <ResolvedImage
                src={activeDish.photoUrl}
                alt={l(activeDish.name)}
                blurUp
                className="h-full w-full object-cover"
                fallback={
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--bg-surface)] via-[var(--accent-soft)] to-[var(--bg-surface)]">
                    <UtensilsCrossed
                      className="h-10 w-10 text-[var(--accent-primary)] opacity-75"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      {t('menu.photoUnavailable')}
                    </span>
                  </div>
                }
              />
            </motion.div>

            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2">
                {(activeDish.nutrition?.calories ?? 0) > 0 && (
                  <span className="font-tabular inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                    <Flame
                      className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <span>{t('menu.kcal', { calories: activeDish.nutrition.calories })}</span>
                  </span>
                )}

                {priceLabel && (
                  <span className="font-tabular inline-flex items-center rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                    {priceLabel}
                  </span>
                )}

                {activeDish.isTodaysSpecial && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>{t('menu.todaysSpecial')}</span>
                  </span>
                )}

                {activeBadges.map((badge) => (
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

              <h1 className="font-display mt-3 text-balance text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {l(activeDish.name)}
              </h1>

              {l(activeDish.description) && (
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {l(activeDish.description)}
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
                        key={`${tag}-${idx}`}
                        className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.section>

          {/* Choice Option Cards */}
          <section aria-labelledby="choice-heading">
            <div className="mb-4">
              <h2
                id="choice-heading"
                className="font-display text-lg font-semibold text-[var(--text-primary)] sm:text-xl"
              >
                {t('choice.choosePrompt')}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <ChoiceOptionCard
                title={t('choice.ingredients')}
                subtitle={t('choice.ingredientsSubtitle')}
                imageUrl={media.choiceIngredientsImageUrl}
                icon={<Salad className="h-5 w-5" aria-hidden="true" />}
                fallbackLabel={t('choice.ingredients')}
                delay={0.08}
                onClick={() => navigate(`/dish/${activeDish.id}/ingredients`)}
              />

              <ChoiceOptionCard
                title={t('choice.benefits')}
                subtitle={t('choice.benefitsSubtitle')}
                imageUrl={media.choiceBenefitsImageUrl}
                badgeText={
                  (activeDish.nutrition?.calories ?? 0) > 0
                    ? t('choice.caloriesTeaser', {
                        calories: activeDish.nutrition.calories,
                      })
                    : null
                }
                icon={<HeartPulse className="h-5 w-5" aria-hidden="true" />}
                fallbackLabel={t('choice.benefits')}
                delay={0.16}
                onClick={() => navigate(`/dish/${activeDish.id}/benefits`)}
              />
            </div>
          </section>

          {/* Extra Photo Gallery (shown when extraPhotos exist; opens existing lightbox) */}
          {extraPhotos.length > 0 && (
            <section aria-labelledby="extra-gallery-heading">
              <h2
                id="extra-gallery-heading"
                className="font-display mb-3 text-lg font-semibold text-[var(--text-primary)] sm:text-xl"
              >
                {t('choice.galleryTitle')}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {extraPhotos.map((photo, idx) => {
                  const caption = l(photo.caption).trim();
                  const dishName = l(activeDish.name);
                  return (
                    <button
                      key={`${photo.url}-${idx}`}
                      type="button"
                      onClick={() =>
                        setLightboxPhoto({
                          src: photo.url,
                          alt: caption || dishName,
                          caption: caption || undefined,
                        })
                      }
                      aria-label={t('detail.zoomPhotoAria', {
                        name: caption || dishName,
                      })}
                      className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-left shadow-[var(--shadow-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                      <ResolvedImage
                        src={photo.url}
                        alt={caption || dishName}
                        lazy
                        blurUp
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        fallback={
                          <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)]">
                            <UtensilsCrossed
                              className="h-6 w-6 text-[var(--accent-primary)] opacity-70"
                              aria-hidden="true"
                            />
                          </div>
                        }
                      />
                      {caption && (
                        <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/75 to-transparent px-3 pt-5 pb-2 text-xs font-medium text-white">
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

      <ImageLightbox
        photo={activeDish && activeDish.available !== false ? lightboxPhoto : null}
        onClose={() => setLightboxPhoto(null)}
      />
    </motion.div>
  );
}
