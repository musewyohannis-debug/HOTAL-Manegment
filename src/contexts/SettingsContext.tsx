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
  DEFAULT_AI_SETTINGS,
  DEFAULT_BRANDING,
  DEFAULT_HOTEL_INFO,
  DEFAULT_MEDIA,
} from '../data/sampleData';
import {
  localize,
  resolveUiText,
  subscribeToAiSettings,
  subscribeToBranding,
  subscribeToHotelInfo,
  subscribeToMedia,
  subscribeToUiText,
} from '../services/settingsService';
import type {
  AiSettings,
  BrandingSettings,
  HotelInfoSettings,
  L,
  MediaSettings,
  UiTextMap,
} from '../types';
import { useLanguage } from './LanguageContext';

export interface SettingsContextValue {
  branding: BrandingSettings;
  hotelInfo: HotelInfoSettings;
  uiText: UiTextMap;
  media: MediaSettings;
  ai: AiSettings;
  loading: boolean;
  error: Error | null;
  t: (key: string, params?: Record<string, string | number>) => string;
  l: (value: L | undefined | null) => string;
  retry: () => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { language, applyDefaultLanguage } = useLanguage();
  const [branding, setBranding] = useState<BrandingSettings>(DEFAULT_BRANDING);
  const [hotelInfo, setHotelInfo] = useState<HotelInfoSettings>(DEFAULT_HOTEL_INFO);
  const [uiText, setUiText] = useState<UiTextMap>({});
  const [media, setMedia] = useState<MediaSettings>(DEFAULT_MEDIA);
  const [ai, setAi] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [loadedFlags, setLoadedFlags] = useState({
    branding: false,
    hotelInfo: false,
    uiText: false,
    media: false,
    ai: false,
  });
  const [error, setError] = useState<Error | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setLoadedFlags({
      branding: false,
      hotelInfo: false,
      uiText: false,
      media: false,
      ai: false,
    });
    setRetryToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handleError = (err: Error) => {
      setError(err);
      setLoadedFlags({
        branding: true,
        hotelInfo: true,
        uiText: true,
        media: true,
        ai: true,
      });
    };

    const unsubBranding = subscribeToBranding((next) => {
      setBranding(next);
      setLoadedFlags((prev) => ({ ...prev, branding: true }));
    }, handleError);

    const unsubHotelInfo = subscribeToHotelInfo((next) => {
      setHotelInfo(next);
      setLoadedFlags((prev) => ({ ...prev, hotelInfo: true }));
    }, handleError);

    const unsubUiText = subscribeToUiText((next) => {
      setUiText(next);
      setLoadedFlags((prev) => ({ ...prev, uiText: true }));
    }, handleError);

    const unsubMedia = subscribeToMedia((next) => {
      setMedia(next);
      setLoadedFlags((prev) => ({ ...prev, media: true }));
    }, handleError);

    const unsubAi = subscribeToAiSettings((next) => {
      setAi(next);
      setLoadedFlags((prev) => ({ ...prev, ai: true }));
    }, handleError);

    return () => {
      unsubBranding();
      unsubHotelInfo();
      unsubUiText();
      unsubMedia();
      unsubAi();
    };
  }, [retryToken]);

  useEffect(() => {
    if (loadedFlags.ai && ai.defaultLanguage) {
      applyDefaultLanguage(ai.defaultLanguage);
    }
  }, [loadedFlags.ai, ai.defaultLanguage, applyDefaultLanguage]);

  const loading = !(
    loadedFlags.branding &&
    loadedFlags.hotelInfo &&
    loadedFlags.uiText &&
    loadedFlags.media &&
    loadedFlags.ai
  );

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      let resolved = resolveUiText(key, uiText, language);
      if (params) {
        for (const [paramKey, paramValue] of Object.entries(params)) {
          resolved = resolved.replace(
            new RegExp(`\\{${paramKey}\\}`, 'g'),
            String(paramValue)
          );
        }
      }
      return resolved;
    },
    [uiText, language]
  );

  const l = useCallback(
    (value: L | undefined | null) => localize(value, language),
    [language]
  );

  const value = useMemo(
    () => ({
      branding,
      hotelInfo,
      uiText,
      media,
      ai,
      loading,
      error,
      t,
      l,
      retry,
    }),
    [branding, hotelInfo, uiText, media, ai, loading, error, t, l, retry]
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettingsContext(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
}
