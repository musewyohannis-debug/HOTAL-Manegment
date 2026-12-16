import { useEffect, useRef } from 'react';
import { UtensilsCrossed, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useSettings } from '../hooks/useSettings';
import { ResolvedImage } from './ResolvedImage';

export interface LightboxPhoto {
  src: string;
  alt: string;
  caption?: string;
}

export interface ImageLightboxProps {
  photo: LightboxPhoto | null;
  onClose: () => void;
}

export function ImageLightbox({ photo, onClose }: ImageLightboxProps) {
  const { t } = useSettings();
  const prefersReducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!photo) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [photo, onClose]);

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          ref={dialogRef}
          key="image-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={photo.alt}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-md sm:p-8"
        >
          <div className="mb-3 flex w-full max-w-4xl items-center justify-end">
            <button
              type="button"
              autoFocus
              onClick={onClose}
              aria-label={t('detail.closeLightboxAria')}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/25 bg-black/60 text-white transition-colors hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.95, y: 8 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] shadow-2xl"
          >
            <div className="flex max-h-[75vh] w-full items-center justify-center bg-[var(--bg-surface)]">
              <ResolvedImage
                src={photo.src}
                alt={photo.alt}
                className="max-h-[75vh] w-full object-contain"
                fallback={
                  <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 px-6 py-12 text-center text-[var(--text-secondary)]">
                    <UtensilsCrossed
                      className="h-8 w-8 text-[var(--accent-primary)] opacity-80"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium">{t('menu.photoUnavailable')}</span>
                  </div>
                }
              />
            </div>
            {(photo.alt || photo.caption) && (
              <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-5 py-3.5 text-left">
                <p className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {photo.alt}
                </p>
                {photo.caption && (
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {photo.caption}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
