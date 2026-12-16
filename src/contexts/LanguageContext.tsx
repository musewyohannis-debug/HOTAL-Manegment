import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Language } from '../types';

const LANGUAGE_STORAGE_KEY = 'hotel_menu_language';

export const SUPPORTED_LANGUAGES: readonly Language[] = ['en', 'am', 'om'];

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  applyDefaultLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function readStoredLanguage(): Language | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'en' || stored === 'am' || stored === 'om') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(
    () => readStoredLanguage() ?? 'en'
  );
  const hasExplicitSelectionRef = useRef<boolean>(readStoredLanguage() !== null);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    hasExplicitSelectionRef.current = true;
    setLanguageState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const applyDefaultLanguage = useCallback((next: Language) => {
    if (hasExplicitSelectionRef.current || readStoredLanguage() !== null) {
      return;
    }
    setLanguageState(next);
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage, applyDefaultLanguage }),
    [language, setLanguage, applyDefaultLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
