import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useSettings } from '../hooks/useSettings';

export interface PlaceholderPageProps {
  partNumber: number;
  routeTitleKey: string;
  routePath: string;
  isEmpty?: boolean;
}

export function PlaceholderPage({
  partNumber,
  routeTitleKey,
  routePath,
  isEmpty = false,
}: PlaceholderPageProps) {
  const { loading, error, t, retry } = useSettings();

  if (loading) {
    return (
      <section
        aria-busy="true"
        className="flex flex-1 items-center justify-center py-16"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-6 py-5 shadow-[var(--shadow-card)]">
          <Loader2
            className="h-5 w-5 animate-spin text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <span className="text-sm font-medium text-[var(--text-secondary)]">
            {t('common.loading')}
          </span>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="flex flex-1 items-center justify-center py-16">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2.5 text-[var(--status-danger)]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h1 className="font-display text-lg font-semibold">
              {t('common.error')}
            </h1>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">{error.message}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            {t('common.retry')}
          </button>
        </div>
      </section>
    );
  }

  if (isEmpty) {
    return (
      <section className="flex flex-1 items-center justify-center py-16">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 text-center shadow-[var(--shadow-card)]">
          <Inbox
            className="mx-auto h-6 w-6 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {t('common.empty')}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-1 items-center justify-center py-16">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-8 shadow-[var(--shadow-card)]"
      >
        <p className="text-xs font-medium text-[var(--text-muted)]">
          {routePath}
        </p>
        <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          {t(routeTitleKey)}
        </h1>
        <p className="mt-2 text-base font-medium text-[var(--accent-primary)]">
          {t('placeholder.comingInPart', { part: partNumber })}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {t('placeholder.routeReserved')}
        </p>
      </motion.div>
    </section>
  );
}
