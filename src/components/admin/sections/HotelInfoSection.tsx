import { useEffect, useMemo, useRef, useState } from 'react';
import { Link as LinkIcon, MapPin, Plus, Trash2 } from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { useSettings } from '../../../hooks/useSettings';
import { saveHotelInfoSettings } from '../../../services/adminService';
import type {
  HotelCustomLink,
  HotelGalleryItem,
  HotelInfoSettings,
} from '../../../types';
import {
  validateEmail,
  validateOptionalUrl,
} from '../../../utils/adminValidation';
import { SaveCancelBar, useAdminToast } from '../AdminFeedback';
import { ImageField } from '../ImageField';
import { LocalizedField } from '../LocalizedField';
import { ReorderList } from '../ReorderList';

export interface HotelInfoSectionProps {
  onDirtyChange?: (dirty: boolean) => void;
  isOffline?: boolean;
}

function cloneHotelInfo(source: HotelInfoSettings): HotelInfoSettings {
  return {
    showOnCustomerSite: Boolean(source.showOnCustomerSite),
    address: { ...source.address },
    phone: source.phone ?? '',
    email: source.email ?? '',
    website: source.website ?? '',
    openingHours: { ...source.openingHours },
    googleMapsUrl: source.googleMapsUrl ?? '',
    socialLinks: { ...source.socialLinks },
    customLinks: source.customLinks.map((link) => ({
      id: link.id,
      label: { ...link.label },
      url: link.url ?? '',
    })),
    footerText: { ...source.footerText },
    gallery: source.gallery.map((item, idx) => ({
      id: item.id,
      photoUrl: item.photoUrl ?? '',
      caption: { ...item.caption },
      order: item.order || idx + 1,
    })),
  };
}

export function HotelInfoSection({
  onDirtyChange,
  isOffline = false,
}: HotelInfoSectionProps) {
  const { labels } = useAdminLanguage();
  const { hotelInfo } = useSettings();
  const { showToast } = useAdminToast();

  const savedSnapshot = useMemo(() => cloneHotelInfo(hotelInfo), [hotelInfo]);
  const [draft, setDraft] = useState<HotelInfoSettings>(savedSnapshot);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSnapshot),
    [draft, savedSnapshot]
  );

  useEffect(() => {
    if (!dirty) {
      setDraft(savedSnapshot);
    }
  }, [savedSnapshot, dirty]);

  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  const emailError =
    draft.email.trim().length > 0 ? validateEmail(draft.email) : null;
  const websiteError = validateOptionalUrl(draft.website, 'Website URL');
  const mapsError = validateOptionalUrl(
    draft.googleMapsUrl,
    'Google Maps Link'
  );
  const socialErrors = {
    facebook: validateOptionalUrl(draft.socialLinks.facebook, 'Facebook URL'),
    instagram: validateOptionalUrl(draft.socialLinks.instagram, 'Instagram URL'),
    tiktok: validateOptionalUrl(draft.socialLinks.tiktok, 'TikTok URL'),
    telegram: validateOptionalUrl(draft.socialLinks.telegram, 'Telegram URL'),
    whatsapp: validateOptionalUrl(draft.socialLinks.whatsapp, 'WhatsApp URL'),
  };
  const firstSocialError =
    socialErrors.facebook ||
    socialErrors.instagram ||
    socialErrors.tiktok ||
    socialErrors.telegram ||
    socialErrors.whatsapp ||
    null;

  const customLinkFieldErrors = draft.customLinks.map((item, idx) => {
    const labelMissing =
      item.url.trim().length > 0 && !item.label.en.trim()
        ? `Custom Link #${idx + 1}: English label is required when a URL is provided.`
        : null;
    const urlMissing =
      item.label.en.trim().length > 0 && !item.url.trim()
        ? `Custom Link #${idx + 1}: Destination URL is required.`
        : null;
    const urlInvalid = validateOptionalUrl(
      item.url,
      `Custom Link #${idx + 1} URL`
    );
    return { id: item.id, labelMissing, urlMissing, urlInvalid };
  });

  const customLinkError =
    customLinkFieldErrors.find((e) => e.labelMissing || e.urlMissing || e.urlInvalid)
      ?.labelMissing ||
    customLinkFieldErrors.find((e) => e.urlMissing)?.urlMissing ||
    customLinkFieldErrors.find((e) => e.urlInvalid)?.urlInvalid ||
    null;

  const firstValidationError =
    emailError ||
    websiteError ||
    mapsError ||
    firstSocialError ||
    customLinkError ||
    null;

  const hasValidationErrors = Boolean(firstValidationError);

  const handleSave = async () => {
    if (savingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving hotel info.', 'error');
      return;
    }
    if (firstValidationError) {
      showToast(firstValidationError, 'error');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      await saveHotelInfoSettings(draft);
      showToast('Hotel information updated.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save hotel info.',
        'error'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const addCustomLink = () => {
    const newItem: HotelCustomLink = {
      id: `link-${Date.now().toString(36)}`,
      label: { en: '' },
      url: '',
    };
    setDraft((prev) => ({
      ...prev,
      customLinks: [...prev.customLinks, newItem],
    }));
  };

  const updateCustomLink = (id: string, patch: Partial<HotelCustomLink>) => {
    setDraft((prev) => ({
      ...prev,
      customLinks: prev.customLinks.map((link) =>
        link.id === id ? { ...link, ...patch } : link
      ),
    }));
  };

  const removeCustomLink = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      customLinks: prev.customLinks.filter((link) => link.id !== id),
    }));
  };

  const addGalleryPhoto = () => {
    const newPhoto: HotelGalleryItem = {
      id: `photo-${Date.now().toString(36)}`,
      photoUrl: '',
      caption: { en: '' },
      order: draft.gallery.length + 1,
    };
    setDraft((prev) => ({
      ...prev,
      gallery: [...prev.gallery, newPhoto],
    }));
  };

  const updateGalleryPhoto = (id: string, patch: Partial<HotelGalleryItem>) => {
    setDraft((prev) => ({
      ...prev,
      gallery: prev.gallery.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const removeGalleryPhoto = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      gallery: prev.gallery
        .filter((item) => item.id !== id)
        .map((item, idx) => ({ ...item, order: idx + 1 })),
    }));
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.sections.hotelInfo.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.sections.hotelInfo.subtitle}
        </p>
      </header>

      {/* Customer Visibility Toggle */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]">
        <div>
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Show hotel info on the customer site
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Controls whether guests see your contact, hours, social links, and gallery once customer display is enabled.
          </p>
        </div>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={draft.showOnCustomerSite}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                showOnCustomerSite: e.target.checked,
              }))
            }
            className="h-5 w-5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
          />
          <span className="text-sm font-medium text-[var(--text-primary)]">
            {draft.showOnCustomerSite ? 'Shown on site' : 'Hidden'}
          </span>
        </label>
      </section>

      {/* Location, Contact & Hours */}
      <section className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Contact, Location & Hours
          </h2>
        </div>

        <LocalizedField
          label="Street Address"
          value={draft.address}
          onChange={(address) => setDraft((prev) => ({ ...prev, address }))}
          maxLength={400}
          required={false}
          context="Hotel physical street address"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="hotel-phone"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Phone Number
            </label>
            <input
              id="hotel-phone"
              type="tel"
              value={draft.phone}
              onChange={(e) => setDraft((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="+251 11 000 0000"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hotel-email"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Contact Email
            </label>
            <input
              id="hotel-email"
              type="email"
              value={draft.email}
              onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="contact@example.com"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {emailError && (
              <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                {emailError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="hotel-website"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Website URL
            </label>
            <input
              id="hotel-website"
              type="url"
              value={draft.website}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, website: e.target.value }))
              }
              placeholder="https://example.com"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {websiteError && (
              <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                {websiteError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="hotel-maps"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Google Maps Link
            </label>
            <input
              id="hotel-maps"
              type="url"
              value={draft.googleMapsUrl}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, googleMapsUrl: e.target.value }))
              }
              placeholder="https://maps.google.com/?q=..."
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {mapsError && (
              <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                {mapsError}
              </p>
            )}
          </div>
        </div>

        <LocalizedField
          label="Opening Hours"
          value={draft.openingHours}
          onChange={(openingHours) => setDraft((prev) => ({ ...prev, openingHours }))}
          multiline
          rows={3}
          maxLength={1000}
          required={false}
          context="Hotel restaurant and dining service opening hours"
        />

        <LocalizedField
          label="Footer Text"
          value={draft.footerText}
          onChange={(footerText) => setDraft((prev) => ({ ...prev, footerText }))}
          multiline
          rows={2}
          maxLength={1000}
          required={false}
          context="Short hotel footer note or service message"
        />
      </section>

      {/* Social Links & Custom Links */}
      <section className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex items-center gap-2">
          <LinkIcon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Social & Custom Links
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              { key: 'facebook', label: 'Facebook URL', placeholder: 'https://facebook.com/...' },
              { key: 'instagram', label: 'Instagram URL', placeholder: 'https://instagram.com/...' },
              { key: 'tiktok', label: 'TikTok URL', placeholder: 'https://tiktok.com/@...' },
              { key: 'telegram', label: 'Telegram URL', placeholder: 'https://t.me/...' },
              { key: 'whatsapp', label: 'WhatsApp URL / Link', placeholder: 'https://wa.me/...' },
            ] as const
          ).map((field) => {
            const err = socialErrors[field.key];
            return (
              <div key={field.key}>
                <label
                  htmlFor={`social-${field.key}`}
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {field.label}
                </label>
                <input
                  id={`social-${field.key}`}
                  type="url"
                  value={draft.socialLinks[field.key]}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      socialLinks: {
                        ...prev.socialLinks,
                        [field.key]: e.target.value,
                      },
                    }))
                  }
                  placeholder={field.placeholder}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {err && (
                  <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                    {err}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Custom Links */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Custom Links ({draft.customLinks.length})
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Add booking links, room service menus, feedback forms, or events.
              </p>
            </div>
            <button
              type="button"
              onClick={addCustomLink}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/45"
            >
              <Plus className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{labels.sections.hotelInfo.addCustomLink}</span>
            </button>
          </div>

          {customLinkError && (
            <p role="alert" className="text-xs text-[var(--status-danger)]">
              {customLinkError}
            </p>
          )}

          {draft.customLinks.map((item, idx) => {
            const rowErr = customLinkFieldErrors.find((e) => e.id === item.id);
            const urlErr = rowErr?.urlMissing || rowErr?.urlInvalid || null;
            return (
              <div
                key={item.id}
                className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Custom Link #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCustomLink(item.id)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{labels.sections.hotelInfo.removeCustomLink}</span>
                  </button>
                </div>
                <LocalizedField
                  label="Link Label"
                  value={item.label}
                  onChange={(label) => updateCustomLink(item.id, { label })}
                  maxLength={80}
                  required
                  error={rowErr?.labelMissing}
                  context="Button or link label shown to hotel guests"
                />
                <div>
                  <label
                    htmlFor={`custom-url-${item.id}`}
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Destination URL
                  </label>
                  <input
                    id={`custom-url-${item.id}`}
                    type="url"
                    value={item.url}
                    onChange={(e) => updateCustomLink(item.id, { url: e.target.value })}
                    placeholder="https://..."
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {urlErr && (
                    <p role="alert" className="mt-1 text-xs text-[var(--status-danger)]">
                      {urlErr}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hotel Photo Gallery */}
      <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Hotel Photo Gallery ({draft.gallery.length})
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Add, caption, and reorder photos of your dining room, terrace, or kitchen.
            </p>
          </div>
          <button
            type="button"
            onClick={addGalleryPhoto}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{labels.sections.hotelInfo.addGalleryPhoto}</span>
          </button>
        </div>

        {draft.gallery.length > 0 && (
          <ReorderList
            items={draft.gallery}
            getKey={(item) => item.id}
            ariaLabel="Hotel gallery photos"
            onReorder={(next) =>
              setDraft((prev) => ({
                ...prev,
                gallery: next.map((item, idx) => ({ ...item, order: idx + 1 })),
              }))
            }
            renderItem={(item, idx) => (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Photo #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeGalleryPhoto(item.id)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{labels.sections.hotelInfo.removePhoto}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <ImageField
                    label="Gallery Image"
                    value={item.photoUrl}
                    onChange={(photoUrl) => updateGalleryPhoto(item.id, { photoUrl })}
                    uploadPathPrefix="hotel-gallery"
                    altName={item.caption.en.trim() || `Hotel photo ${idx + 1}`}
                    aspectRatioHint="16:9"
                  />
                  <LocalizedField
                    label="Caption"
                    value={item.caption}
                    onChange={(caption) => updateGalleryPhoto(item.id, { caption })}
                    multiline
                    rows={3}
                    maxLength={240}
                    required={false}
                    context="Short photo caption for hotel gallery"
                  />
                </div>
              </div>
            )}
          />
        )}
      </section>

      <SaveCancelBar
        dirty={dirty}
        saving={saving}
        disabled={hasValidationErrors || isOffline}
        onSave={() => void handleSave()}
        onCancel={() => setDraft(savedSnapshot)}
      />
    </div>
  );
}
