import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Info,
  Search,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { subscribeToCustomers } from '../../../services/adminService';
import type { UserProfile } from '../../../types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  useAdminToast,
} from '../AdminFeedback';

type CustomerSortKey = 'lastVisit' | 'visits' | 'registered' | 'name';

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function formatDateTime(epochMs: number): string {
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

function formatDateShort(epochMs: number): string {
  if (!epochMs || !Number.isFinite(epochMs)) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(epochMs));
  } catch {
    return '—';
  }
}

function escapeCsvCell(raw: string | number | boolean): string {
  let str = String(raw ?? '');
  // Neutralize formula injection in spreadsheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function CustomersSection() {
  const { labels } = useAdminLanguage();
  const { showToast } = useAdminToast();

  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [regularOnly, setRegularOnly] = useState(false);
  const [sortKey, setSortKey] = useState<CustomerSortKey>('lastVisit');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const unsub = subscribeToCustomers(
      (list) => {
        setCustomers(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, [retryNonce]);

  const stats = useMemo(() => {
    const weekCutoff = Date.now() - ONE_WEEK_MS;
    let regularCount = 0;
    let newThisWeek = 0;
    for (const c of customers) {
      if (c.isRegular) regularCount += 1;
      if (c.createdAt && c.createdAt >= weekCutoff) newThisWeek += 1;
    }
    return {
      total: customers.length,
      regular: regularCount,
      newThisWeek,
    };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (regularOnly && !c.isRegular) return false;
      if (q) {
        const hay = `${c.displayName} ${c.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'name':
          cmp = (a.displayName || a.email).localeCompare(b.displayName || b.email);
          break;
        case 'visits':
          cmp = a.visitCount - b.visitCount;
          break;
        case 'registered':
          cmp = (a.createdAt || 0) - (b.createdAt || 0);
          break;
        case 'lastVisit':
        default:
          cmp = (a.lastVisitAt || 0) - (b.lastVisitAt || 0);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [customers, searchQuery, regularOnly, sortKey, sortDir]);

  const handleToggleSort = (nextKey: CustomerSortKey) => {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === 'name' ? 'asc' : 'desc');
    }
  };

  const handleExportCsv = () => {
    if (filteredCustomers.length === 0) {
      showToast('No customer records to export.', 'info');
      return;
    }

    const headers = [
      'Name',
      'Email',
      'Visit Count',
      'Regular Status',
      'Last Visit',
      'Registered Date',
    ];
    const rows = filteredCustomers.map((c) => [
      escapeCsvCell(c.displayName || 'Guest'),
      escapeCsvCell(c.email || ''),
      escapeCsvCell(c.visitCount),
      escapeCsvCell(c.isRegular ? 'Regular Guest' : 'Guest'),
      escapeCsvCell(c.lastVisitAt ? new Date(c.lastVisitAt).toISOString() : ''),
      escapeCsvCell(c.createdAt ? new Date(c.createdAt).toISOString() : ''),
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hotel-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast(
      `Exported ${filteredCustomers.length} customer record(s) to CSV.`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            {labels.sections.customers.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {labels.sections.customers.subtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={loading || filteredCustomers.length === 0}
          onClick={handleExportCsv}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{labels.sections.customers.exportCsv}</span>
        </button>
      </header>

      {/* Purpose Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
        <span>
          This list is strictly <strong>read-only</strong> and exists solely to help your hospitality team recognize returning and regular guests. Customer profiles cannot be edited or deleted from this dashboard.
        </span>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>{labels.sections.customers.totalSignedUp}</span>
            <Users className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          </div>
          <p className="font-display mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {loading ? '—' : stats.total}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Regular Guests</span>
            <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <p className="font-display mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {loading ? '—' : stats.regular}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>New This Week</span>
            <Sparkles className="h-4 w-4 text-[var(--status-success)]" aria-hidden="true" />
          </div>
          <p className="font-display mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {loading ? '—' : stats.newThisWeek}
          </p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by guest name or email..."
            aria-label="Search customers"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-4 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
          <input
            type="checkbox"
            checked={regularOnly}
            onChange={(e) => setRegularOnly(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent-primary)]"
          />
          <UserCheck className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <span>Regular guests only</span>
        </label>
      </section>

      {loading ? (
        <AdminLoadingState rows={5} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={retry} />
      ) : filteredCustomers.length === 0 ? (
        <AdminEmptyState
          icon={Users}
          title={
            customers.length === 0
              ? 'No signed-up guests yet'
              : 'No matching guests'
          }
          description={
            customers.length === 0
              ? 'Guests who optionally sign up on the welcome screen will appear here.'
              : 'Try adjusting your search query or turning off the Regular-only filter.'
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
                      <button
                        type="button"
                        onClick={() => handleToggleSort('name')}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]"
                      >
                        <span>Guest</span>
                        <ArrowDownUp
                          className={`h-3.5 w-3.5 ${
                            sortKey === 'name' ? 'text-[var(--accent-primary)]' : 'opacity-50'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Email
                    </th>
                    <th scope="col" className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('visits')}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]"
                      >
                        <span>Visits</span>
                        <ArrowDownUp
                          className={`h-3.5 w-3.5 ${
                            sortKey === 'visits' ? 'text-[var(--accent-primary)]' : 'opacity-50'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('lastVisit')}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]"
                      >
                        <span>Last Visit</span>
                        <ArrowDownUp
                          className={`h-3.5 w-3.5 ${
                            sortKey === 'lastVisit'
                              ? 'text-[var(--accent-primary)]'
                              : 'opacity-50'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('registered')}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)]"
                      >
                        <span>Registered</span>
                        <ArrowDownUp
                          className={`h-3.5 w-3.5 ${
                            sortKey === 'registered'
                              ? 'text-[var(--accent-primary)]'
                              : 'opacity-50'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.uid}
                      className="transition-colors hover:bg-[var(--bg-surface)]/50"
                    >
                      <td className="px-4 py-3.5 font-semibold text-[var(--text-primary)]">
                        {customer.displayName || 'Guest'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                        {customer.email || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {customer.visitCount}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                        {formatDateTime(customer.lastVisitAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                        {formatDateShort(customer.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {customer.isRegular ? (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            <span>Regular</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)]">
                            Guest
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card Stack */}
          <div className="space-y-3 md:hidden">
            {filteredCustomers.map((customer) => (
              <div
                key={customer.uid}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {customer.displayName || 'Guest'}
                    </p>
                    <p className="truncate text-xs text-[var(--text-secondary)]">
                      {customer.email || '—'}
                    </p>
                  </div>
                  {customer.isRegular ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/12 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      <span>Regular</span>
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                      Guest
                    </span>
                  )}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <div>
                    <dt className="text-[var(--text-muted)]">Visits</dt>
                    <dd className="font-mono font-semibold text-[var(--text-primary)]">
                      {customer.visitCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Registered</dt>
                    <dd className="text-[var(--text-primary)]">
                      {formatDateShort(customer.createdAt)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[var(--text-muted)]">Last Visit</dt>
                    <dd className="text-[var(--text-primary)]">
                      {formatDateTime(customer.lastVisitAt)}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
