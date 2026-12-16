import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2, Shield, Trash2, UserPlus } from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';
import { useUser } from '../../../hooks/useUser';
import {
  addAdminByEmail,
  removeAdmin,
  subscribeToAdmins,
} from '../../../services/adminService';
import type { AdminRecord } from '../../../types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  ConfirmDialog,
  useAdminToast,
} from '../AdminFeedback';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AdminsSectionProps {
  isOffline?: boolean;
}

export function AdminsSection({ isOffline = false }: AdminsSectionProps) {
  const { labels } = useAdminLanguage();
  const { user } = useUser();
  const { showToast } = useAdminToast();

  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [emailInput, setEmailInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [targetToRemove, setTargetToRemove] = useState<AdminRecord | null>(null);
  const [removing, setRemoving] = useState(false);
  const addingRef = useRef(false);
  const removingRef = useRef(false);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToAdmins(
      (list) => {
        setAdmins(list);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [retryNonce]);

  const handleAddAdmin = async (event: FormEvent) => {
    event.preventDefault();
    if (addingRef.current) return;
    setFormError(null);

    if (isOffline) {
      setFormError(labels.topBar.offlineWarning);
      return;
    }

    const trimmed = emailInput.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setFormError(labels.validation.invalidEmail);
      return;
    }
    if (!user) return;

    addingRef.current = true;
    setAdding(true);
    try {
      const created = await addAdminByEmail(trimmed, user.uid);
      setEmailInput('');
      showToast(`Granted admin access to ${created.email}.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to add administrator.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!targetToRemove || !user || removingRef.current) return;
    removingRef.current = true;
    setRemoving(true);
    try {
      await removeAdmin(targetToRemove, user.uid, admins.length);
      showToast(
        `Removed admin access for ${targetToRemove.email || targetToRemove.uid}.`,
        'info'
      );
      setTargetToRemove(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to remove administrator.',
        'error'
      );
    } finally {
      removingRef.current = false;
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          {labels.admins.heading}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {labels.admins.subheading}
        </p>
      </header>

      {/* Add Admin by Email Card */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          {labels.admins.addTitle}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
          {labels.admins.addHelper}
        </p>

        <form
          onSubmit={handleAddAdmin}
          noValidate
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start"
        >
          <div className="flex-1">
            <label htmlFor="add-admin-email" className="sr-only">
              {labels.auth.emailLabel}
            </label>
            <input
              id="add-admin-email"
              type="email"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder={labels.admins.emailPlaceholder}
              disabled={adding || isOffline}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
            />
            {formError && (
              <p role="alert" className="mt-1.5 text-xs text-[var(--status-danger)]">
                {formError}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={adding || isOffline}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {adding ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{labels.admins.addButton}</span>
          </button>
        </form>
      </section>

      {/* Current Admins List */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {labels.admins.activeAdminsHeading} ({admins.length})
          </h2>
        </div>

        {loading ? (
          <AdminLoadingState rows={3} />
        ) : error ? (
          <AdminErrorState message={error} onRetry={retry} />
        ) : admins.length === 0 ? (
          <AdminEmptyState
            icon={Shield}
            title={labels.admins.emptyTitle}
            description={labels.admins.emptyDesc}
          />
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)]">
            {admins.map((adminItem) => {
              const isSelf = adminItem.uid === user?.uid;
              const isOnlyAdmin = admins.length <= 1;
              const disableRemove = isSelf || isOnlyAdmin || isOffline;

              let removeTitle = `${labels.admins.removeButton} ${adminItem.email || adminItem.uid}`;
              if (isSelf) {
                removeTitle = labels.admins.cannotRemoveSelf;
              } else if (isOnlyAdmin) {
                removeTitle = labels.admins.cannotRemoveLast;
              }

              return (
                <li
                  key={adminItem.uid}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {adminItem.email || adminItem.uid}
                      </p>
                      {isSelf && (
                        <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                          {labels.admins.currentSessionBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {adminItem.displayName ? `${adminItem.displayName} • ` : ''}
                      {adminItem.addedAt
                        ? new Date(adminItem.addedAt).toLocaleDateString()
                        : labels.admins.administratorLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={disableRemove}
                    title={removeTitle}
                    onClick={() => setTargetToRemove(adminItem)}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--status-danger)] transition-colors hover:border-[var(--status-danger)]/50 disabled:cursor-not-allowed disabled:opacity-45 sm:self-auto"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{labels.admins.removeButton}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(targetToRemove)}
        title={labels.admins.confirmRemoveTitle}
        message={`${labels.admins.confirmRemoveMessage} (${targetToRemove?.email || targetToRemove?.uid || ''})`}
        confirmLabel={labels.admins.removeButton}
        cancelLabel={labels.feedback.cancel}
        danger
        busy={removing}
        onConfirm={() => void handleConfirmRemove()}
        onCancel={() => setTargetToRemove(null)}
      />
    </div>
  );
}
