import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useSettings } from '../hooks/useSettings';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function LocalizedErrorFallback({
  message,
  onReset,
}: {
  message: string;
  onReset: () => void;
}) {
  const { t } = useSettings();

  return (
    <div
      role="alert"
      className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-6 py-12 text-[var(--text-primary)]"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2.5 text-[var(--status-danger)]">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h1 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            {t('common.crashTitle')}
          </h1>
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {message || t('common.error')}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>{t('common.retry')}</span>
        </button>
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught application error:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <LocalizedErrorFallback
          message={this.state.message}
          onReset={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}
