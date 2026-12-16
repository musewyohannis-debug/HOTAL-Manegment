import { ArrowLeft, Compass, Home } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { useSettings } from '../hooks/useSettings';

export function NotFoundPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { t } = useSettings();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-1 flex-col"
    >
      <header className="flex flex-wrap items-center justify-end gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </header>

      <section className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-7 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="font-tabular mt-4 text-xs font-semibold text-[var(--text-muted)]">
            404
          </p>
          <h1 className="font-display mt-1 text-2xl font-semibold text-[var(--text-primary)]">
            {t('notFound.title')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t('notFound.message')}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('choice.backToMenu')}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{t('notFound.goHome')}</span>
            </button>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
