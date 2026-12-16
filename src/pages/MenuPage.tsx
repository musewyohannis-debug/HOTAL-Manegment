import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Flame,
  Inbox,
  MapPin,
  RefreshCw,
  Sparkles,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import { useNavigate } from 'react-router-dom';
import {
  HotelInfoFooter,
  hasVisibleHotelInfo,
} from '../components/HotelInfoFooter';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ResolvedImage } from '../components/ResolvedImage';
import { ThemeToggle } from '../components/ThemeToggle';
import { useCategories } from '../hooks/useCategories';
import { useDishes } from '../hooks/useDishes';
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

interface DishCardProps {
  dish: Dish;
  index: number;
  name: string;
  description: string;
  calorieLabel: string | null;
  priceLabel: string | null;
  badgeLabels: { key: DishBadge; label: string }[];
  ariaLabel: string;
  photoUnavailableText: string;
  onSelect: (dish: Dish) => void;
}

function DishCard({
  dish,
  index,
  name,
  description,
  calorieLabel,
  priceLabel,
  badgeLabels,
  ariaLabel,
  photoUnavailableText,
  onSelect,
}: DishCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const smoothTiltX = useSpring(tiltX, { stiffness: 220, damping: 24 });
  const smoothTiltY = useSpring(tiltY, { stiffness: 220, damping: 24 });

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    tiltY.set(nx * 2.4);
    tiltX.set(-ny * 2.4);
  };

  const handlePointerLeave = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <motion.div
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.35,
        delay: prefersReducedMotion ? 0 : Math.min(index * 0.05, 0.35),
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <motion.button
        type="button"
        onClick={() => onSelect(dish)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={ariaLabel}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX: smoothTiltX,
                rotateY: smoothTiltY,
                transformPerspective: 900,
              }
        }
        whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.01 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
      >
        <motion.div
          layoutId={`dish-photo-${dish.id}`}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)]"
        >
          <ResolvedImage
            src={dish.photoUrl}
            alt={name}
            lazy
            blurUp
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            fallback={
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--bg-surface)] via-[var(--accent-soft)] to-[var(--bg-surface)] px-4 text-center">
                <UtensilsCrossed
                  className="h-7 w-7 text-[var(--accent-primary)] opacity-75"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {photoUnavailableText}
                </span>
              </div>
            }
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          />
        </motion.div>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-lg font-semibold leading-snug text-[var(--text-primary)]">
                {name}
              </h2>
              {calorieLabel && (
                <span className="font-tabular inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
                  <Flame
                    className="h-3 w-3 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>{calorieLabel}</span>
                </span>
              )}
            </div>

            {description && (
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {description}
              </p>
            )}
          </div>

          {(priceLabel || badgeLabels.length > 0) && (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)]/70">
              {badgeLabels.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {badgeLabels.map((b) => (
                    <span
                      key={b.key}
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${badgeStyleClass(
                        b.key
                      )}`}
                    >
                      {b.label}
                    </span>
                  ))}
                </div>
              ) : (
                <span />
              )}

              {priceLabel && (
                <span className="font-tabular text-sm font-semibold text-[var(--accent-primary)] whitespace-nowrap">
                  {priceLabel}
                </span>
              )}
            </div>
          )}
        </div>
      </motion.button>
    </motion.div>
  );
}

function MenuSkeletonGrid() {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)]"
        >
          <div className="aspect-[4/3] w-full animate-pulse bg-[var(--bg-surface)]" />
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="h-5 w-2/3 animate-pulse rounded-md bg-[var(--bg-surface)]" />
              <div className="h-5 w-16 animate-pulse rounded-md bg-[var(--bg-surface)]" />
            </div>
            <div className="h-4 w-full animate-pulse rounded-md bg-[var(--bg-surface)]" />
            <div className="h-4 w-4/5 animate-pulse rounded-md bg-[var(--bg-surface)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MenuPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const hotelInfoRef = useRef<HTMLElement | null>(null);
  const { branding, hotelInfo, loading: settingsLoading, t, l } = useSettings();
  const { dishes, loading: dishesLoading, error, retry } = useDishes();
  const { visibleCategories } = useCategories();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest > 16;
    if (next !== scrolled) {
      setScrolled(next);
    }
  });

  // Reset category filter if the active category is hidden or deleted in real time
  useEffect(() => {
    if (selectedCategoryId === 'all') return;
    const stillVisible = visibleCategories.some(
      (cat) => cat.id === selectedCategoryId
    );
    if (!stillVisible) {
      setSelectedCategoryId('all');
    }
  }, [selectedCategoryId, visibleCategories]);

  const availableDishes = useMemo(
    () =>
      dishes
        .filter((dish) => dish.available === true)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [dishes]
  );

  const todaysSpecials = useMemo(
    () => availableDishes.filter((dish) => dish.isTodaysSpecial === true),
    [availableDishes]
  );

  const filteredDishes = useMemo(() => {
    if (visibleCategories.length === 0 || selectedCategoryId === 'all') {
      return availableDishes;
    }
    return availableDishes.filter(
      (dish) => dish.categoryId === selectedCategoryId
    );
  }, [availableDishes, selectedCategoryId, visibleCategories.length]);

  const hotelName = l(branding.hotelName).trim();
  const defaultCurrency = branding.defaultCurrency || 'ETB';
  const isLoading = dishesLoading || settingsLoading;
  const showHotelInfoSection = hasVisibleHotelInfo(hotelInfo, l);

  const handleSelectDish = (dish: Dish) => {
    navigate(`/dish/${dish.id}`, { state: { dish } });
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-1 flex-col"
    >
      {/* Header: Sticky Scroll-Animated Navigation Strip + Page Title/Subtitle */}
      <header className="mb-6">
        <div
          className={`sticky top-0 z-30 -mx-5 px-5 transition-[background-color,border-color,box-shadow,padding] duration-200 sm:-mx-8 sm:px-8 ${
            scrolled
              ? 'border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 py-2.5 shadow-sm backdrop-blur-md'
              : 'border-b border-transparent bg-transparent py-3'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => navigate('/')}
                aria-label={t('menu.backToWelcome')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t('menu.backToWelcome')}</span>
              </button>

              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
                  <ResolvedImage
                    src={branding.logoUrl}
                    alt={hotelName || t('menu.title')}
                    className="h-full w-full object-cover"
                    fallback={
                      <Utensils
                        className="h-4 w-4 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                    }
                  />
                </div>
                {hotelName && (
                  <span className="font-display truncate text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                    {hotelName}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {showHotelInfoSection && (
                <button
                  type="button"
                  onClick={() =>
                    hotelInfoRef.current?.scrollIntoView({
                      behavior: prefersReducedMotion ? 'auto' : 'smooth',
                    })
                  }
                  className="hidden min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] lg:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t('hotelInfo.heading')}</span>
                </button>
              )}
              <div className="hidden md:block">
                <LanguageSwitcher />
              </div>
              <ThemeToggle />
            </div>
          </div>
        </div>

        {/* Mobile/Tablet LanguageSwitcher inside header below sticky bar (keeps sticky bar compact) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 md:hidden">
          <LanguageSwitcher />
          {showHotelInfoSection && (
            <button
              type="button"
              onClick={() =>
                hotelInfoRef.current?.scrollIntoView({
                  behavior: prefersReducedMotion ? 'auto' : 'smooth',
                })
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{t('hotelInfo.heading')}</span>
            </button>
          )}
        </div>

        <div className="mt-5 sm:mt-7">
          <h1 className="font-display text-balance text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t('menu.title')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {t('menu.subtitle')}
          </p>
        </div>
      </header>

      {/* Horizontal Category Filter Chips Bar (hidden when no visible categories exist) */}
      {!isLoading && visibleCategories.length > 0 && (
        <nav
          aria-label={t('menu.categoriesAria')}
          className="scrollbar-none mb-7 -mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8"
        >
          <button
            type="button"
            aria-pressed={selectedCategoryId === 'all'}
            onClick={() => setSelectedCategoryId('all')}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
              selectedCategoryId === 'all'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-foreground)] shadow-sm'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <span>{t('menu.allCategories')}</span>
          </button>

          {visibleCategories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            const catName = l(cat.name);
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] font-semibold text-[var(--accent-foreground)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {cat.imageUrl ? (
                  <span className="h-5 w-5 shrink-0 overflow-hidden rounded-md bg-[var(--bg-surface)]">
                    <ResolvedImage
                      src={cat.imageUrl}
                      alt={catName}
                      lazy
                      className="h-full w-full object-cover"
                    />
                  </span>
                ) : cat.iconOrEmoji ? (
                  <span className="text-sm leading-none" aria-hidden="true">
                    {cat.iconOrEmoji}
                  </span>
                ) : null}
                <span>{catName}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Today's Special Highlighted Strip */}
      {!isLoading &&
        !error &&
        selectedCategoryId === 'all' &&
        todaysSpecials.length > 0 && (
          <motion.section
            aria-labelledby="todays-special-heading"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
            className="mb-8 rounded-3xl border border-[var(--accent-primary)]/35 bg-gradient-to-br from-[var(--accent-soft)] via-[var(--bg-surface-elevated)] to-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-[var(--accent-primary)]">
                  <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h2
                    id="todays-special-heading"
                    className="font-display text-lg font-semibold text-[var(--text-primary)] sm:text-xl"
                  >
                    {t('menu.todaysSpecial')}
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
                  {t('menu.todaysSpecialSubtitle')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {todaysSpecials.map((specialDish) => {
                const name = l(specialDish.name);
                const desc = l(specialDish.description);
                const priceLabel = formatDishPrice(specialDish, defaultCurrency);
                const calories = specialDish.nutrition?.calories;
                const badgeLabels = (specialDish.badges ?? []).map((b) => ({
                  key: b,
                  label: t(`badge.${b}`),
                }));

                return (
                  <motion.button
                    key={specialDish.id}
                    type="button"
                    onClick={() => handleSelectDish(specialDish)}
                    aria-label={t('menu.viewDishAria', { name })}
                    whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.01 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-left shadow-sm transition-colors hover:border-[var(--accent-primary)]/50 sm:flex-row focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <div className="aspect-[16/10] w-full shrink-0 overflow-hidden bg-[var(--bg-surface)] sm:aspect-square sm:w-36">
                      <ResolvedImage
                        src={specialDish.photoUrl}
                        alt={name}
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
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display line-clamp-2 text-base font-semibold leading-snug text-[var(--text-primary)]">
                            {name}
                          </h3>
                          {priceLabel && (
                            <span className="font-tabular shrink-0 text-sm font-semibold text-[var(--accent-primary)] whitespace-nowrap">
                              {priceLabel}
                            </span>
                          )}
                        </div>
                        {desc && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {desc}
                          </p>
                        )}
                      </div>

                      {(calories > 0 || badgeLabels.length > 0) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {badgeLabels.slice(0, 3).map((b) => (
                            <span
                              key={b.key}
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${badgeStyleClass(
                                b.key
                              )}`}
                            >
                              {b.label}
                            </span>
                          ))}
                          {calories > 0 && (
                            <span className="font-tabular inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                              <Flame className="h-3 w-3 text-[var(--accent-primary)]" aria-hidden="true" />
                              <span>{t('menu.kcal', { calories })}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.section>
        )}

      {/* Content Area: Loading / Error / Empty / Dishes Grid */}
      <section className="flex-1 pb-6">
        {isLoading ? (
          <MenuSkeletonGrid />
        ) : error ? (
          <div
            role="alert"
            className="mx-auto my-10 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5 text-[var(--status-danger)]">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold">
                {t('common.error')}
              </h2>
            </div>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {t('common.errorHint')}
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.retry')}</span>
            </button>
          </div>
        ) : availableDishes.length === 0 ? (
          <div className="mx-auto my-12 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-8 text-center shadow-[var(--shadow-card)]">
            <Inbox
              className="mx-auto h-7 w-7 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-[var(--text-secondary)]">
              {t('menu.empty')}
            </p>
          </div>
        ) : filteredDishes.length === 0 ? (
          <div className="mx-auto my-12 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-8 text-center shadow-[var(--shadow-card)]">
            <Inbox
              className="mx-auto h-7 w-7 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-[var(--text-secondary)]">
              {t('menu.noDishesInCategory')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredDishes.map((dish, index) => {
                const name = l(dish.name);
                const description = l(dish.description);
                const calories = dish.nutrition?.calories;
                const calorieLabel =
                  typeof calories === 'number' && calories > 0
                    ? t('menu.kcal', { calories })
                    : null;
                const priceLabel = formatDishPrice(dish, defaultCurrency);
                const badgeLabels = (dish.badges ?? []).map((b) => ({
                  key: b,
                  label: t(`badge.${b}`),
                }));

                return (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    index={index}
                    name={name}
                    description={description}
                    calorieLabel={calorieLabel}
                    priceLabel={priceLabel}
                    badgeLabels={badgeLabels}
                    ariaLabel={t('menu.viewDishAria', { name })}
                    photoUnavailableText={t('menu.photoUnavailable')}
                    onSelect={handleSelectDish}
                  />
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Hotel Info Footer (shown only when enabled in Hotel Info settings) */}
      <HotelInfoFooter sectionRef={hotelInfoRef} />
    </motion.div>
  );
}
