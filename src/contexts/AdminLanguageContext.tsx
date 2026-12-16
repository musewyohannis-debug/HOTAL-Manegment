import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getActiveAdminLabels,
  getActiveAdminLanguage,
  getAdminLabels,
  loadStoredAdminLanguage,
  saveStoredAdminLanguage,
  setActiveAdminLanguage,
  type AdminLabels,
  type AdminLanguageCode,
} from '../config/adminLabels';

interface AdminLanguageContextValue {
  adminLang: AdminLanguageCode;
  setAdminLang: (lang: AdminLanguageCode) => void;
  labels: AdminLabels;
}

const AdminLanguageContext = createContext<AdminLanguageContextValue | undefined>(
  undefined
);

export function AdminLanguageProvider({ children }: { children: ReactNode }) {
  const [adminLang, setAdminLangState] = useState<AdminLanguageCode>(() => {
    const initial = loadStoredAdminLanguage();
    setActiveAdminLanguage(initial);
    return initial;
  });

  const setAdminLang = useCallback((lang: AdminLanguageCode) => {
    setActiveAdminLanguage(lang);
    saveStoredAdminLanguage(lang);
    setAdminLangState(lang);
  }, []);

  useEffect(() => {
    setActiveAdminLanguage(adminLang);
    saveStoredAdminLanguage(adminLang);
  }, [adminLang]);

  const labels = useMemo(() => getAdminLabels(adminLang), [adminLang]);

  const value = useMemo(
    () => ({ adminLang, setAdminLang, labels }),
    [adminLang, setAdminLang, labels]
  );

  return (
    <AdminLanguageContext.Provider value={value}>
      {children}
    </AdminLanguageContext.Provider>
  );
}

export function useAdminLanguage(): AdminLanguageContextValue {
  const ctx = useContext(AdminLanguageContext);
  if (!ctx) {
    return {
      adminLang: getActiveAdminLanguage(),
      setAdminLang: setActiveAdminLanguage,
      labels: getActiveAdminLabels(),
    };
  }
  return ctx;
}
