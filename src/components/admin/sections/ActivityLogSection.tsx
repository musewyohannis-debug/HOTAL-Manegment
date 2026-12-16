import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  History,
  Info,
  Search,
  X,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import {
  ACTIVITY_LOG_RETENTION_DAYS,
  ACTIVITY_LOG_RETENTION_MS,
} from '../../../config/adminConfig';
import { subscribeToActivityLog } from '../../../services/activityLogger';
import type {
  ActivityAction,
  ActivityEntityType,
  ActivityLogEntry,
} from '../../../types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../AdminFeedback';

type DatePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

const ACTION_BADGE_STYLES: Record<ActivityAction, string> = {
  create:
    'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  update:
    'border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] text-[var(--accent-primary)]',
  delete:
    'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300',
  reorder:
    'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  toggle:
    'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  import:
    'border-violet-500/30 bg-violet-500/12 text-violet-700 dark:text-violet-300',
  auth:
    'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]',
};

const ENTITY_TYPE_LABELS: Record<ActivityEntityType, string> = {
  dish: 'Dish',
  category: 'Category',
  branding: 'Branding',
  hotelInfo: 'Hotel Info',
  uiText: 'Interface Text',
  media: 'Media',
  ai: 'AI Settings',
  admin: 'Admin',
  data: 'Data Tools',
};

function formatTimestamp(epochMs: number): string {
  if (!epochMs || !Number.isFinite(epochMs)) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(epochMs));
  } catch {
    return '—';
  }
}

export function ActivityLogSection() {
  const { labels } = useAdminLanguage();
  const [entries, setEntries] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [adminFilter, setAdminFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ActivityEntityType>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const unsub = subscribeToActivityLog(
      (list) => {
        setEntries(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
      500
    );
    return unsub;
  }, [retryNonce]);

  // Automatically hide entries older than ACTIVITY_LOG_RETENTION_DAYS (90 days)
  const retentionCutoff = useMemo(() => {
    void entries.length;
    return Date.now() - ACTIVITY_LOG_RETENTION_MS;
  }, [entries]);

  const activeEntries = useMemo(
    () => entries.filter((e) => e.createdAt >= retentionCutoff),
    [entries, retentionCutoff]
  );

  const hiddenOldCount = entries.length - activeEntries.length;

  const adminOptions = useMemo(() => {
    const emails = new Set<string>();
    activeEntries.forEach((e) => {
      if (e.actorEmail) emails.add(e.actorEmail);
    });
    return Array.from(emails).sort((a, b) => a.localeCompare(b));
  }, [activeEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();
    const startOfTodayMs = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const sevenDaysMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysMs = Date.now() - 30 * 24 * 60 * 60 * 1000;

    const customFromMs = fromDate
      ? new Date(`${fromDate}T00:00:00`).getTime()
      : null;
    const customToMs = toDate
      ? new Date(`${toDate}T23:59:59.999`).getTime()
      : null;

    return activeEntries.filter((entry) => {
      if (adminFilter !== 'all' && entry.actorEmail !== adminFilter) {
        return false;
      }
      if (typeFilter !== 'all' && entry.entityType !== typeFilter) {
        return false;
      }
      if (datePreset === 'today' && entry.createdAt < startOfTodayMs) {
        return false;
      }
      if (datePreset === '7d' && entry.createdAt < sevenDaysMs) {
        return false;
      }
      if (datePreset === '30d' && entry.createdAt < thirtyDaysMs) {
        return false;
      }
      if (datePreset === 'custom') {
        if (customFromMs !== null && Number.isFinite(customFromMs) && entry.createdAt < customFromMs) {
          return false;
        }
        if (customToMs !== null && Number.isFinite(customToMs) && entry.createdAt > customToMs) {
          return false;
        }
      }
      if (q) {
        const hay = `${entry.actorEmail} ${entry.summary} ${entry.entityType} ${entry.entityId} ${entry.action}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeEntries,
    searchQuery,
    adminFilter,
    typeFilter,
    datePreset,
    fromDate,
    toDate,
  ]);

  const hasFilters =
    searchQuery.trim().length > 0 ||
    adminFilter !== 'all' ||
    typeFilter !== 'all' ||
    datePreset !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setAdminFilter('all');
    setTypeFilter('all');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.sections.activityLog.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.sections.activityLog.subtitle}
        </p>
      </header>

      {/* 90-day Retention Policy Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
        <span>
          Audit log entries are immutable and read-only. Entries older than{' '}
          <strong className="text-[var(--text-primary)]">
            {ACTIVITY_LOG_RETENTION_DAYS} days
          </strong>{' '}
          are automatically hidden from view
          {hiddenOldCount > 0 ? ` (${hiddenOldCount} older entry/entries hidden).` : '.'}
        </span>
      </div>

      {/* Filters Bar */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)] sm:p-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search */}
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search summary or item..."
              aria-label="Search activity log"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-4 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          {/* Filter by Admin */}
          <label className="block">
            <span className="sr-only">Filter by administrator</span>
            <select
              aria-label="Filter by administrator"
              value={adminFilter}
              onChange={(e) => setAdminFilter(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
            >
              <option value="all">All administrators</option>
              {adminOptions.map((email) => (
                <option key={email} value={email}>
                  {email}
                </option>
              ))}
            </select>
          </label>

          {/* Filter by Entity Type */}
          <label className="block">
            <span className="sr-only">Filter by change type</span>
            <select
              aria-label="Filter by change type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | ActivityEntityType)
              }
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
            >
              <option value="all">All item types</option>
              {(Object.keys(ENTITY_TYPE_LABELS) as ActivityEntityType[]).map(
                (typeKey) => (
                  <option key={typeKey} value={typeKey}>
                    {ENTITY_TYPE_LABELS[typeKey]}
                  </option>
                )
              )}
            </select>
          </label>

          {/* Filter by Date Preset */}
          <label className="block">
            <span className="sr-only">Filter by date</span>
            <select
              aria-label="Filter by date"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DatePreset)}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none sm:text-sm"
            >
              <option value="all">Last {ACTIVITY_LOG_RETENTION_DAYS} days</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="custom">Custom date range...</option>
            </select>
          </label>
        </div>

        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
            <div>
              <label
                htmlFor="log-from-date"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                From date
              </label>
              <input
                id="log-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="log-to-date"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                To date
              </label>
              <input
                id="log-to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {hasFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              Showing {filteredEntries.length} of {activeEntries.length} entry/entries
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          </div>
        )}
      </section>

      {loading ? (
        <AdminLoadingState rows={5} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={retry} />
      ) : filteredEntries.length === 0 ? (
        <AdminEmptyState
          icon={History}
          title={
            activeEntries.length === 0
              ? `No activity recorded in the last ${ACTIVITY_LOG_RETENTION_DAYS} days`
              : 'No matching activity entries'
          }
          description={
            activeEntries.length === 0
              ? 'Changes saved across Branding, Categories, Dishes, AI Settings, Data Tools, and Admins will be logged here.'
              : 'Try broadening your search, administrator, type, or date filter.'
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
                    <th scope="col" className="px-4 py-3">
                      When
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Admin
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Action
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Item
                    </th>
                    <th scope="col" className="px-4 py-3">
                      What Changed
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      className="transition-colors hover:bg-[var(--bg-surface)]/50"
                    >
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap text-[var(--text-secondary)]">
                        {formatTimestamp(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[var(--text-primary)]">
                        {entry.actorEmail || entry.actorUid}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            ACTION_BADGE_STYLES[entry.action] ??
                            ACTION_BADGE_STYLES.update
                          }`}
                        >
                          {entry.action}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {ENTITY_TYPE_LABELS[entry.entityType] ??
                            entry.entityType}
                        </span>
                        <span className="block max-w-[140px] truncate font-mono text-[11px] text-[var(--text-muted)]">
                          {entry.entityId}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
                        {entry.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card Stack */}
          <div className="space-y-3 md:hidden">
            {filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      ACTION_BADGE_STYLES[entry.action] ??
                      ACTION_BADGE_STYLES.update
                    }`}
                  >
                    {entry.action} ·{' '}
                    {ENTITY_TYPE_LABELS[entry.entityType] ?? entry.entityType}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {formatTimestamp(entry.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
                  {entry.summary}
                </p>
                <p className="mt-1.5 truncate text-xs text-[var(--text-secondary)]">
                  By {entry.actorEmail || entry.actorUid}
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
