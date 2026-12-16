import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useSettings } from '../hooks/useSettings';

export interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useSettings();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={t('theme.toggleAria')}
      aria-pressed={isDark}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${className}`}
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t('theme.light')}</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>{t('theme.dark')}</span>
        </>
      )}
    </button>
  );
}
