import { useState, type RefObject } from 'react';
import {
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useSettings } from '../hooks/useSettings';
import { ImageLightbox, type LightboxPhoto } from './ImageLightbox';
import { ResolvedImage } from './ResolvedImage';
import type { HotelInfoSettings, L } from '../types';

export interface HotelInfoFooterProps {
  sectionRef?: RefObject<HTMLElement | null>;
}

const SOCIAL_ITEMS: {
  key: 'facebook' | 'instagram' | 'tiktok' | 'telegram' | 'whatsapp';
  uiKey: string;
}[] = [
  { key: 'facebook', uiKey: 'hotelInfo.social.facebook' },
  { key: 'instagram', uiKey: 'hotelInfo.social.instagram' },
  { key: 'tiktok', uiKey: 'hotelInfo.social.tiktok' },
  { key: 'telegram', uiKey: 'hotelInfo.social.telegram' },
  { key: 'whatsapp', uiKey: 'hotelInfo.social.whatsapp' },
];

function normalizeExternalHref(raw: string): string {
  const trimmed = raw.trim().replace(/[\u0000-\u001F\u007F]/g, '');
  if (!trimmed) return '';
  if (/^(https?:\/\/|tel:|mailto:)/i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(trimmed)) return '';
  return `https://${trimmed}`;
}

export function hasVisibleHotelInfo(
  hotelInfo: HotelInfoSettings,
  l: (field: L | undefined | null) => string
): boolean {
  if (!hotelInfo.showOnCustomerSite) return false;
  if (l(hotelInfo.address).trim()) return true;
  if (l(hotelInfo.openingHours).trim()) return true;
  if (l(hotelInfo.footerText).trim()) return true;
  if (hotelInfo.phone.trim()) return true;
  if (hotelInfo.email.trim()) return true;
  if (normalizeExternalHref(hotelInfo.website).length > 0) return true;
  if (normalizeExternalHref(hotelInfo.googleMapsUrl).length > 0) return true;
  if (
    SOCIAL_ITEMS.some(
      (item) => normalizeExternalHref(hotelInfo.socialLinks[item.key] ?? '').length > 0
    )
  ) {
    return true;
  }
  if (
    hotelInfo.customLinks.some(
      (link) => normalizeExternalHref(link.url).length > 0
    )
  ) {
    return true;
  }
  if (hotelInfo.gallery.some((item) => item.photoUrl.trim().length > 0)) {
    return true;
  }
  return false;
}

export function HotelInfoFooter({ sectionRef }: HotelInfoFooterProps) {
  const prefersReducedMotion = useReducedMotion();
  const { branding, hotelInfo, t, l } = useSettings();
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(
    null
  );

  if (!hotelInfo.showOnCustomerSite) {
    return null;
  }

  const addressText = l(hotelInfo.address).trim();
  const hoursText = l(hotelInfo.openingHours).trim();
  const footerText = l(hotelInfo.footerText).trim();
  const phone = hotelInfo.phone.trim();
  const email = hotelInfo.email.trim();
  const website = normalizeExternalHref(hotelInfo.website);
  const mapsUrl = normalizeExternalHref(hotelInfo.googleMapsUrl);
  const hotelName = l(branding.hotelName).trim();

  const activeSocials = SOCIAL_ITEMS.map((item) => ({
    key: item.key,
    label: t(item.uiKey),
    url: normalizeExternalHref(hotelInfo.socialLinks[item.key] ?? ''),
  })).filter((item) => item.url.length > 0);

  const activeCustomLinks = hotelInfo.customLinks
    .map((link) => {
      const safeUrl = normalizeExternalHref(link.url);
      return {
        id: link.id,
        label: l(link.label).trim() || safeUrl,
        url: safeUrl,
      };
    })
    .filter((link) => link.url.length > 0);

  const gallery = [...hotelInfo.gallery]
    .filter((item) => item.photoUrl.trim().length > 0)
    .sort((a, b) => a.order - b.order);

  const hasAnyContent = Boolean(
    addressText ||
      hoursText ||
      phone ||
      email ||
      website ||
      mapsUrl ||
      activeSocials.length > 0 ||
      activeCustomLinks.length > 0 ||
      footerText ||
      gallery.length > 0
  );

  if (!hasAnyContent) {
    return null;
  }

  return (
    <footer
      ref={sectionRef}
      aria-labelledby="hotel-info-footer-heading"
      className="mt-10 border-t border-[var(--border-subtle)] pt-8 pb-6"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.35,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)] sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[var(--accent-primary)] uppercase">
              {hotelName || t('hotelInfo.heading')}
            </p>
            <h2
              id="hotel-info-footer-heading"
              className="font-display mt-1 text-xl font-semibold text-[var(--text-primary)] sm:text-2xl"
            >
              {t('hotelInfo.heading')}
            </h2>
          </div>

          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{t('hotelInfo.directions')}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* Info Grid */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {addressText && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t('hotelInfo.address')}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
                {addressText}
              </p>
            </div>
          )}

          {hoursText && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t('hotelInfo.hours')}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
                {hoursText}
              </p>
            </div>
          )}

          {(phone || email || website) && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                <Phone className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t('hotelInfo.contact')}</span>
              </div>
              <div className="mt-2 space-y-1 text-sm">
                {phone && (
                  <a
                    href={`tel:${phone.replace(/\s+/g, '')}`}
                    className="flex min-h-[44px] items-center gap-2 rounded-lg px-1 text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="font-tabular break-all">{phone}</span>
                  </a>
                )}
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="flex min-h-[44px] items-center gap-2 rounded-lg px-1 text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="break-all">{email}</span>
                  </a>
                )}
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center gap-2 rounded-lg px-1 text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="truncate">{website.replace(/^https?:\/\//i, '')}</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Social & Custom Links */}
        {(activeSocials.length > 0 || activeCustomLinks.length > 0) && (
          <div className="mt-6">
            <p className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
              {t('hotelInfo.links')}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {activeSocials.map((item) => (
                <a
                  key={item.key}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <span>{item.label}</span>
                  <ExternalLink className="h-3 w-3 opacity-65" aria-hidden="true" />
                </a>
              ))}
              {activeCustomLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="h-3 w-3 opacity-65" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Hotel Photo Gallery */}
        {gallery.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
              {t('hotelInfo.gallery')}
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {gallery.map((item) => {
                const caption = l(item.caption).trim();
                const photoLabel = caption || hotelName || t('hotelInfo.gallery');
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={t('detail.zoomPhotoAria', { name: photoLabel })}
                    onClick={() =>
                      setLightboxPhoto({
                        src: item.photoUrl,
                        alt: photoLabel,
                        caption: caption || undefined,
                      })
                    }
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <ResolvedImage
                      src={item.photoUrl}
                      alt={caption || hotelName || t('hotelInfo.gallery')}
                      lazy
                      blurUp
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    {caption && (
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/75 to-transparent px-2.5 pt-5 pb-2 text-[11px] font-medium text-white">
                        {caption}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {footerText && (
          <p className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
            {footerText}
          </p>
        )}
      </motion.div>

      <ImageLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </footer>
  );
}
