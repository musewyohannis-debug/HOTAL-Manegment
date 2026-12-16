import { useEffect, useRef } from 'react';
import { useSettings } from '../hooks/useSettings';
import { resolveImageUrl } from '../services/storageService';

const DEFAULT_FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%239A5B13'/%3E%3Ctext x='32' y='41' text-anchor='middle' font-family='Georgia,serif' font-size='28' fill='%23FFFFFF'%3EM%3C/text%3E%3C/svg%3E";

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el && content) {
    el.setAttribute('content', content);
  }
}

/**
 * Keeps document title, OpenGraph/meta description, and favicon synchronized
 * with the live hotel branding settings from Firestore.
 */
export function DocumentHeadSync() {
  const { branding, l, t } = useSettings();
  const initialFaviconRef = useRef<string | null>(null);

  const hotelName = l(branding.hotelName).trim();
  const tagline = l(branding.tagline).trim();
  const welcomeMessage = l(branding.welcomeMessage).trim();

  useEffect(() => {
    const title = hotelName || t('app.defaultTitle');
    const description =
      tagline ||
      welcomeMessage ||
      t('app.defaultDescription');

    document.title = title;
    setMetaContent('meta[name="description"]', description);
    setMetaContent('meta[property="og:title"]', title);
    setMetaContent('meta[property="og:description"]', description);
  }, [hotelName, tagline, welcomeMessage, t]);

  useEffect(() => {
    const linkEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!linkEl) return;
    if (initialFaviconRef.current === null) {
      initialFaviconRef.current = linkEl.href || DEFAULT_FAVICON_DATA_URI;
    }

    const logoUrl = branding.logoUrl?.trim();
    if (!logoUrl) {
      linkEl.href = initialFaviconRef.current;
      return;
    }

    let cancelled = false;
    resolveImageUrl(logoUrl)
      .then((resolved) => {
        if (!cancelled && resolved) {
          linkEl.href = resolved;
        }
      })
      .catch(() => {
        if (!cancelled && initialFaviconRef.current) {
          linkEl.href = initialFaviconRef.current;
        }
      });

    return () => {
      cancelled = true;
    };
  }, [branding.logoUrl]);

  return null;
}
