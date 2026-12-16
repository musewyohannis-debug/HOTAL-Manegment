import { SUPPORTED_LANGUAGES, useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../hooks/useSettings';
import type { Language } from '../types';

export interface LanguageSwitcherProps {
  className?: string;
}

const LANG_LABEL_KEYS: Record<Language, string> = {
  en: 'lang.en',
  am: 'lang.am',
  om: 'lang.om',
};

export function LanguageSwitcher({ className = '' }: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage();
  const { t } = useSettings();

  return (
    <div
      role="group"
      aria-label={t('lang.switcherAria')}
      className={`inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 ${className}`}
    >
      {SUPPORTED_LANGUAGES.map((code) => {
        const active = language === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLanguage(code)}
            aria-pressed={active}
            className={`min-h-[44px] rounded-lg px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors sm:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
              active
                ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t(LANG_LABEL_KEYS[code])}
          </button>
        );
      })}
    </div>
  );
}
