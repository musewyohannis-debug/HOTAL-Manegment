import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DEFAULT_DISH_SUGGESTIONS } from '../../../data/sampleData';
import { saveDishSuggestions } from '../../../services/adminService';
import type { DishSuggestionsSettings, L } from '../../../types';
import { useAdminToast } from '../AdminFeedback';
import { LocalizedField } from '../LocalizedField';

export interface DishSuggestionsModalProps {
  open: boolean;
  kind: 'healthAspects' | 'avoidConditions';
  suggestions: DishSuggestionsSettings;
  isOffline?: boolean;
  onClose: () => void;
}

export function DishSuggestionsModal({
  open,
  kind,
  suggestions,
  isOffline = false,
  onClose,
}: DishSuggestionsModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const { showToast } = useAdminToast();
  const [items, setItems] = useState<L[]>([]);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const isHealth = kind === 'healthAspects';
  const title = isHealth
    ? 'Edit Health Aspect Suggestions'
    : 'Edit Avoid-With Condition Suggestions';
  const itemLabel = isHealth ? 'Health Aspect' : 'Condition';

  useEffect(() => {
    if (!open) return;
    const source = isHealth ? suggestions.healthAspects : suggestions.avoidConditions;
    setItems(source.map((entry) => ({ ...entry })));
  }, [open, isHealth, suggestions]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onClose]);

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const handleSave = async () => {
    if (savingRef.current) return;
    if (isOffline) {
      showToast('Reconnect to the internet before saving suggestions.', 'error');
      return;
    }

    const cleaned = items
      .map((item) => ({
        en: item.en.trim(),
        ...(item.am?.trim() ? { am: item.am.trim() } : {}),
        ...(item.om?.trim() ? { om: item.om.trim() } : {}),
      }))
      .filter((item) => item.en.length > 0);

    if (cleaned.length === 0) {
      showToast('Keep at least one suggestion item.', 'error');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const payload: DishSuggestionsSettings = {
        healthAspects: isHealth ? cleaned : suggestions.healthAspects,
        avoidConditions: isHealth ? suggestions.avoidConditions : cleaned,
      };
      await saveDishSuggestions(payload);
      showToast('Suggestion list updated.', 'success');
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save suggestion list.',
        'error'
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    const defaults = isHealth
      ? DEFAULT_DISH_SUGGESTIONS.healthAspects
      : DEFAULT_DISH_SUGGESTIONS.avoidConditions;
    setItems(defaults.map((entry) => ({ ...entry })));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="suggestions-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
          onClick={() => {
            if (!saving) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h2
                  id="suggestions-modal-title"
                  className="font-display text-lg font-semibold"
                >
                  {title}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Saved in Settings. Picking a suggestion fills English, Amharic, and Afaan Oromo automatically.
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                aria-label="Close suggestions editor"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-secondary)]">
                      {itemLabel} #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, idx - 1)}
                        aria-label={`Move ${itemLabel} up`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => handleMove(idx, idx + 1)}
                        aria-label={`Move ${itemLabel} down`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() =>
                          setItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`Remove ${itemLabel}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 text-[var(--status-danger)] disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <LocalizedField
                    label={`${itemLabel} Name`}
                    value={item}
                    onChange={(next) =>
                      setItems((prev) =>
                        prev.map((entry, i) => (i === idx ? next : entry))
                      )
                    }
                    maxLength={200}
                    required
                    context={`Menu nutrition ${itemLabel.toLowerCase()} preset`}
                  />
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={items.length >= 40}
                  onClick={() =>
                    setItems((prev) => [...prev, { en: '', am: '', om: '' }])
                  }
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Suggestion</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restore Defaults</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] px-5 py-3.5">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || isOffline}
                onClick={() => void handleSave()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {saving && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Save Suggestions</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
