import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderTree,
  History,
  ImageOff,
  Languages,
  Star,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { subscribeToActivityLog } from '../../../services/activityLogger';
import {
  subscribeToAdminDishes,
  subscribeToCategories,
  subscribeToCustomers,
} from '../../../services/adminService';
import type { ActivityLogEntry, Category, Dish, UserProfile } from '../../../types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../AdminFeedback';

export interface DashboardSectionProps {
  onNavigate: (path: string) => void;
}

function formatRelativeTime(timestampMs: number, justNowLabel: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return justNowLabel;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return new Date(timestampMs).toLocaleDateString();
}

export function DashboardSection({ onNavigate }: DashboardSectionProps) {
  const { labels } = useAdminLanguage();
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [dishesLoading, setDishesLoading] = useState(true);
  const [dishesError, setDishesError] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [customersLoading, setCustomersLoading] = useState(true);

  const [activity, setActivity] = useState<ActivityLogEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState<string | null>(null);

  const [retryNonce, setRetryNonce] = useState(0);

  const retry = useCallback(() => {
    setDishesError(null);
    setActivityError(null);
    setDishesLoading(true);
    setCategoriesLoading(true);
    setCustomersLoading(true);
    setActivityLoading(true);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const unsubDishes = subscribeToAdminDishes(
      (list) => {
        setDishes(list);
        setDishesLoading(false);
        setDishesError(null);
      },
      (err) => {
        setDishesError(err.message);
        setDishesLoading(false);
      }
    );

    const unsubCategories = subscribeToCategories(
      (list) => {
        setCategories(list);
        setCategoriesLoading(false);
      },
      () => {
        setCategoriesLoading(false);
      }
    );

    const unsubCustomers = subscribeToCustomers(
      (list) => {
        setCustomers(list);
        setCustomersLoading(false);
      },
      () => {
        setCustomersLoading(false);
      }
    );

    const unsubActivity = subscribeToActivityLog(
      (entries) => {
        setActivity(entries);
        setActivityLoading(false);
        setActivityError(null);
      },
      (err) => {
        setActivityError(err.message);
        setActivityLoading(false);
      },
      10
    );

    return () => {
      unsubDishes();
      unsubCategories();
      unsubCustomers();
      unsubActivity();
    };
  }, [retryNonce]);

  const stats = useMemo(() => {
    const totalDishes = dishes.length;
    const availableDishes = dishes.filter((d) => d.available).length;
    const hiddenDishes = totalDishes - availableDishes;
    const totalCategories = categories.length;
    const registeredCustomers = customers.length;
    const regularCustomers = customers.filter((c) => c.isRegular).length;

    const missingTranslationDishes = dishes.filter(
      (d) =>
        !d.name.am?.trim() ||
        !d.name.om?.trim() ||
        !d.description.am?.trim() ||
        !d.description.om?.trim()
    );
    const missingPhotoDishes = dishes.filter((d) => !d.photoUrl?.trim());

    return {
      totalDishes,
      availableDishes,
      hiddenDishes,
      totalCategories,
      registeredCustomers,
      regularCustomers,
      missingTranslationsCount: missingTranslationDishes.length,
      missingPhotosCount: missingPhotoDishes.length,
    };
  }, [dishes, categories, customers]);

  const metricsLoading = dishesLoading || categoriesLoading || customersLoading;

  const statCards = [
    {
      label: labels.dashboard.totalDishes,
      value: stats.totalDishes,
      icon: UtensilsCrossed,
      path: '/admin/dishes',
    },
    {
      label: labels.dashboard.availableDishes,
      value: stats.availableDishes,
      icon: Eye,
      path: '/admin/dishes',
    },
    {
      label: labels.dashboard.hiddenDishes,
      value: stats.hiddenDishes,
      icon: EyeOff,
      path: '/admin/dishes',
    },
    {
      label: labels.dashboard.categoriesCount,
      value: stats.totalCategories,
      icon: FolderTree,
      path: '/admin/categories',
    },
    {
      label: labels.dashboard.registeredCustomers,
      value: stats.registeredCustomers,
      icon: Users,
      path: '/admin/customers',
    },
    {
      label: labels.dashboard.regularCustomers,
      value: stats.regularCustomers,
      icon: Star,
      path: '/admin/customers',
    },
  ];

  return (
    <div className="space-y-7">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.dashboard.heading}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.dashboard.subheading}
        </p>
      </header>

      {dishesError && <AdminErrorState message={dishesError} onRetry={retry} />}

      {/* Live Metrics Grid */}
      {metricsLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => onNavigate(card.path)}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--accent-primary)]/45"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    className="h-4 w-4 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-3">
                  <p className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                    {card.value}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {card.label}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {!dishesLoading && stats.totalDishes === 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
          <UtensilsCrossed
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <span>{labels.dashboard.sampleDishesNotice}</span>
        </div>
      )}

      {/* Needs Attention Warnings */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          {labels.dashboard.attentionHeading}
        </h2>

        {!dishesLoading &&
        stats.missingTranslationsCount === 0 &&
        stats.missingPhotosCount === 0 &&
        stats.totalDishes > 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-[var(--status-success)]/25 bg-[var(--status-success)]/10 p-4 text-sm text-[var(--text-primary)]">
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-[var(--status-success)]"
              aria-hidden="true"
            />
            <span>{labels.dashboard.allCompleteMessage}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigate('/admin/dishes')}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--accent-primary)]/45"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    stats.missingTranslationsCount > 0
                      ? 'bg-[var(--status-warning)]/15 text-[var(--status-warning)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }`}
                >
                  {stats.missingTranslationsCount > 0 ? (
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Languages className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {labels.dashboard.missingTranslationsTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {stats.missingTranslationsCount}{' '}
                    {stats.missingTranslationsCount === 1
                      ? labels.dashboard.dishSingular
                      : labels.dashboard.dishPlural}{' '}
                    {labels.dashboard.needingAmOmText}
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                <span>{labels.dashboard.reviewInDishes}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/admin/dishes')}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--accent-primary)]/45"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    stats.missingPhotosCount > 0
                      ? 'bg-[var(--status-warning)]/15 text-[var(--status-warning)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }`}
                >
                  <ImageOff className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {labels.dashboard.missingPhotosTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {stats.missingPhotosCount}{' '}
                    {stats.missingPhotosCount === 1
                      ? labels.dashboard.dishSingular
                      : labels.dashboard.dishPlural}{' '}
                    {labels.dashboard.withoutPrimaryPhoto}
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                <span>{labels.dashboard.reviewInDishes}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Latest 10 Activity Log Entries */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              {labels.dashboard.recentActivityHeading}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {labels.dashboard.recentActivitySubheading}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/admin/activity-log')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{labels.dashboard.fullLogButton}</span>
          </button>
        </div>

        {activityLoading ? (
          <AdminLoadingState rows={3} />
        ) : activityError ? (
          <AdminErrorState message={activityError} onRetry={retry} />
        ) : activity.length === 0 ? (
          <AdminEmptyState
            icon={History}
            title={labels.dashboard.noActivityTitle}
            description={labels.dashboard.noActivityYet}
          />
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {activity.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {entry.summary}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {entry.actorEmail} • {entry.entityType} ({entry.action})
                  </p>
                </div>
                <span className="shrink-0 text-xs text-[var(--text-muted)]">
                  {formatRelativeTime(entry.createdAt, labels.dashboard.justNow)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
