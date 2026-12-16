import { useEffect, useState, type ReactNode } from 'react';
import { WifiOff } from 'lucide-react';
import { useSettings } from '../hooks/useSettings';
import { AiAssistant } from './AiAssistant';

export interface AppShellProps {
  /** Controls whether the AI concierge mounts on this route (false on "/", true elsewhere). */
  aiEnabled: boolean;
  children: ReactNode;
}

/**
 * Customer route shell layout.
 * Mounts AiAssistant only when both the route's `aiEnabled` flag and
 * `settings/ai.enabled` from Firestore are true.
 */
export function AppShell({ aiEnabled, children }: AppShellProps) {
  const { ai, t, retry } = useSettings();
  const showAssistant = aiEnabled && ai.enabled;
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleOfflineRetry = () => {
    setIsOffline(typeof navigator !== 'undefined' ? !navigator.onLine : false);
    retry();
  };

  return (
    <div
      data-ai-enabled={showAssistant ? 'true' : 'false'}
      className="min-h-screen w-full bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-xl focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 text-sm font-semibold focus:text-[var(--accent-foreground)] focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-[var(--accent-primary)]"
      >
        {t('common.skipToContent')}
      </a>

      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-center text-xs font-medium text-[var(--text-secondary)]"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center justify-center gap-1.5">
              <WifiOff
                className="h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                aria-hidden="true"
              />
              <span>{t('common.offlineNotice')}</span>
            </span>
            <button
              type="button"
              onClick={handleOfflineRetry}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              {t('common.retry')}
            </button>
          </div>
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className={`mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-8 outline-none sm:px-8 ${
          showAssistant ? 'pb-24' : ''
        }`}
      >
        {children}
      </main>
      {showAssistant && <AiAssistant />}
    </div>
  );
}
