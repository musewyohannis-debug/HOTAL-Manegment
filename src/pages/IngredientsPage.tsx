import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Expand,
  Inbox,
  RefreshCw,
  Salad,
  UtensilsCrossed,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate, useParams } from 'react-router-dom';
import { DishDetailHeader } from '../components/DishDetailHeader';
import { ImageLightbox, type LightboxPhoto } from '../components/ImageLightbox';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ResolvedImage } from '../components/ResolvedImage';
import { ThemeToggle } from '../components/ThemeToggle';
import { useDish } from '../hooks/useDish';
import { useSettings } from '../hooks/useSettings';

function IngredientsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-3 border-b border-[var(--border-subtle)] pb-5">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
        <div className="h-11 w-64 animate-pulse rounded-xl bg-[var(--bg-surface)]" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] sm:flex-row"
          >
            <div className="h-44 w-full animate-pulse bg-[var(--bg-surface)] sm:h-auto sm:w-36 sm:shrink-0" />
            <div className="flex-1 space-y-2.5 p-5">
              <div className="h-5 w-40 animate-pulse rounded-md bg-[var(--bg-surface)]" />
              <div className="h-4 w-full animate-pulse rounded-md bg-[var(--bg-surface)]" />
              <div className="h-4 w-3/4 animate-pulse rounded-md bg-[var(--bg-surface)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function IngredientsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { loading: settingsLoading, t, l } = useSettings();
  const { dish, ingredients, loading: dishLoading, error, retry } = useDish(id);

  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);

  const isLoading = dishLoading || settingsLoading;
  const sortedIngredients = [...ingredients].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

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
          <IngredientsSkeleton />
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
            activeTab="ingredients"
          />

          <section aria-labelledby="ingredients-heading" className="flex-1">
            <h2
              id="ingredients-heading"
              className="font-display mb-5 text-xl font-semibold text-[var(--text-primary)]"
            >
              {t('ingredients.title')}
            </h2>

            {sortedIngredients.length === 0 ? (
              <div className="mx-auto my-10 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-8 text-center shadow-[var(--shadow-card)]">
                <Inbox
                  className="mx-auto h-7 w-7 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-medium text-[var(--text-secondary)]">
                  {t('ingredients.empty')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sortedIngredients.map((item, idx) => {
                  const name = l(item.name);
                  const description = l(item.description);
                  const hasPhoto = Boolean(item.photoUrl && item.photoUrl.trim().length > 0);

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
                        delay: prefersReducedMotion ? 0 : Math.min((idx % 6) * 0.06, 0.3),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] sm:flex-row"
                    >
                      {hasPhoto ? (
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxPhoto({
                              src: item.photoUrl,
                              alt: name,
                              caption: description,
                            })
                          }
                          aria-label={t('detail.zoomPhotoAria', { name })}
                          className="group relative h-44 w-full shrink-0 overflow-hidden bg-[var(--bg-surface)] sm:h-auto sm:w-36 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                        >
                          <ResolvedImage
                            src={item.photoUrl}
                            alt={name}
                            lazy
                            blurUp
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            fallback={
                              <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)]">
                                <Salad
                                  className="h-6 w-6 text-[var(--accent-primary)] opacity-70"
                                  aria-hidden="true"
                                />
                              </div>
                            }
                          />
                          <span
                            aria-hidden="true"
                            className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/55 text-white opacity-85 backdrop-blur-sm transition-opacity group-hover:opacity-100"
                          >
                            <Expand className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      ) : (
                        <div className="flex h-36 w-full shrink-0 items-center justify-center bg-gradient-to-br from-[var(--bg-surface)] to-[var(--accent-soft)] sm:h-auto sm:w-36">
                          <Salad
                            className="h-7 w-7 text-[var(--accent-primary)] opacity-70"
                            aria-hidden="true"
                          />
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-center p-5">
                        <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                          {name}
                        </h3>
                        {description && (
                          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {description}
                          </p>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          <ImageLightbox
            photo={lightboxPhoto}
            onClose={() => setLightboxPhoto(null)}
          />
        </>
      )}
    </motion.div>
  );
}
