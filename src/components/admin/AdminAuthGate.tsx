import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FIRST_ADMIN_BOOTSTRAP_ENABLED } from '../../config/adminConfig';
import { adminLabels } from '../../config/adminLabels';
import { useUser } from '../../hooks/useUser';
import {
  claimFirstAdmin,
  isBootstrapAvailable,
} from '../../services/adminService';
import {
  sendAdminPasswordReset,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
} from '../../services/userService';
import { ThemeToggle } from '../ThemeToggle';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_NEW_ADMIN_PASSWORD_LENGTH = 10;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_COOLDOWN_MS = 60_000;
const RATE_LIMIT_STORAGE_KEY = 'hotel_admin_login_rate_limit_v1';
export const ADMIN_INACTIVITY_NOTICE_KEY = 'hotel_admin_inactivity_notice';

interface RateLimitState {
  attempts: number;
  cooldownUntil: number;
}

function readRateLimitState(): RateLimitState {
  if (typeof window === 'undefined') {
    return { attempts: 0, cooldownUntil: 0 };
  }
  try {
    const raw = window.sessionStorage.getItem(RATE_LIMIT_STORAGE_KEY);
    if (!raw) return { attempts: 0, cooldownUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<RateLimitState>;
    const attempts =
      typeof parsed.attempts === 'number' && Number.isFinite(parsed.attempts)
        ? Math.max(0, parsed.attempts)
        : 0;
    const cooldownUntil =
      typeof parsed.cooldownUntil === 'number' &&
      Number.isFinite(parsed.cooldownUntil)
        ? Math.max(0, parsed.cooldownUntil)
        : 0;
    if (cooldownUntil > 0 && cooldownUntil <= Date.now()) {
      return { attempts: 0, cooldownUntil: 0 };
    }
    return { attempts, cooldownUntil };
  } catch {
    return { attempts: 0, cooldownUntil: 0 };
  }
}

function writeRateLimitState(next: RateLimitState): void {
  if (typeof window === 'undefined') return;
  try {
    if (next.attempts === 0 && next.cooldownUntil === 0) {
      window.sessionStorage.removeItem(RATE_LIMIT_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(
        RATE_LIMIT_STORAGE_KEY,
        JSON.stringify(next)
      );
    }
  } catch {
    // Ignore storage errors
  }
}

function getAuthErrorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code)
    : '';
}

function mapLoginError(error: unknown): string {
  const code = getAuthErrorCode(error);
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return adminLabels.auth.loginGenericError;
    case 'auth/too-many-requests':
      return `${adminLabels.auth.cooldownTitle}. ${adminLabels.auth.cooldownPrefix} 60 ${adminLabels.auth.cooldownSuffix}`;
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication yet.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication.';
    default:
      return adminLabels.auth.loginGenericError;
  }
}

function mapBootstrapError(error: unknown): string {
  const code = getAuthErrorCode(error);
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return adminLabels.auth.loginGenericError;
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Existing Account to sign in.';
    case 'auth/weak-password':
      return adminLabels.validation.passwordTooShort;
    case 'auth/invalid-email':
      return adminLabels.validation.invalidEmail;
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication yet.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication.';
    default:
      return error instanceof Error ? error.message : 'Unable to complete setup.';
  }
}

interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barClass: string;
}

function evaluatePasswordStrength(value: string): PasswordStrengthResult {
  if (!value) {
    return {
      score: 0,
      label: adminLabels.auth.passwordStrengthWeak,
      barClass: 'bg-[var(--border-subtle)]',
    };
  }

  let points = 0;
  if (value.length >= MIN_NEW_ADMIN_PASSWORD_LENGTH) points += 1;
  if (value.length >= 14) points += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
  if (/\d/.test(value)) points += 1;
  if (/[^a-zA-Z0-9]/.test(value)) points += 1;

  if (value.length < MIN_NEW_ADMIN_PASSWORD_LENGTH || points <= 1) {
    return {
      score: 1,
      label: adminLabels.auth.passwordStrengthWeak,
      barClass: 'bg-[var(--status-danger)]',
    };
  }
  if (points === 2) {
    return {
      score: 2,
      label: adminLabels.auth.passwordStrengthFair,
      barClass: 'bg-[var(--status-warning)]',
    };
  }
  if (points === 3 || points === 4) {
    return {
      score: 3,
      label: adminLabels.auth.passwordStrengthGood,
      barClass: 'bg-[var(--accent-primary)]',
    };
  }
  return {
    score: 4,
    label: adminLabels.auth.passwordStrengthStrong,
    barClass: 'bg-[var(--status-success)]',
  };
}

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  autoComplete: 'current-password' | 'new-password';
  disabled?: boolean;
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-[var(--text-secondary)]"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-12 pl-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={
            visible
              ? adminLabels.auth.hidePassword
              : adminLabels.auth.showPassword
          }
          aria-pressed={visible}
          className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] disabled:opacity-50"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

export interface AdminAuthGateProps {
  children: ReactNode;
}

export function AdminAuthGate({ children }: AdminAuthGateProps) {
  const { user, isAdmin, authReady, loading } = useUser();

  const [checkingBootstrap, setCheckingBootstrap] = useState(true);
  const [bootstrapAvailable, setBootstrapAvailable] = useState<boolean>(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const [bootstrapMode, setBootstrapMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const [rateLimit, setRateLimit] = useState<RateLimitState>(() =>
    readRateLimitState()
  );
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() => {
    const initial = readRateLimitState();
    return initial.cooldownUntil > Date.now()
      ? Math.ceil((initial.cooldownUntil - Date.now()) / 1000)
      : 0;
  });

  const [inactivityNotice, setInactivityNotice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const flagged =
        window.sessionStorage.getItem(ADMIN_INACTIVITY_NOTICE_KEY) === '1';
      if (flagged) {
        window.sessionStorage.removeItem(ADMIN_INACTIVITY_NOTICE_KEY);
      }
      return flagged;
    } catch {
      return false;
    }
  });

  const passwordStrength = useMemo(
    () => evaluatePasswordStrength(password),
    [password]
  );

  // Tick login cooldown countdown every second while active
  useEffect(() => {
    if (rateLimit.cooldownUntil <= Date.now()) {
      setCooldownSeconds(0);
      return;
    }

    const updateCountdown = () => {
      const remainingMs = rateLimit.cooldownUntil - Date.now();
      if (remainingMs <= 0) {
        const cleared: RateLimitState = { attempts: 0, cooldownUntil: 0 };
        writeRateLimitState(cleared);
        setRateLimit(cleared);
        setCooldownSeconds(0);
        return false;
      }
      setCooldownSeconds(Math.ceil(remainingMs / 1000));
      return true;
    };

    updateCountdown();
    const id = window.setInterval(() => {
      if (!updateCountdown()) {
        window.clearInterval(id);
      }
    }, 500);

    return () => window.clearInterval(id);
  }, [rateLimit.cooldownUntil]);

  const checkBootstrap = useCallback(async () => {
    if (!FIRST_ADMIN_BOOTSTRAP_ENABLED) {
      setBootstrapAvailable(false);
      setCheckingBootstrap(false);
      return;
    }
    setCheckingBootstrap(true);
    setBootstrapError(null);
    try {
      const available = await isBootstrapAvailable();
      setBootstrapAvailable(available);
    } catch {
      setBootstrapAvailable(false);
    } finally {
      setCheckingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void checkBootstrap();
  }, [checkBootstrap, user?.uid, isAdmin]);

  // Clear inactivity notice once signed in as admin
  useEffect(() => {
    if (user && isAdmin) {
      setInactivityNotice(false);
    }
  }, [user, isAdmin]);

  const recordFailedLoginAttempt = useCallback(() => {
    const current = readRateLimitState();
    const nextAttempts = current.attempts + 1;
    if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      const next: RateLimitState = {
        attempts: MAX_FAILED_LOGIN_ATTEMPTS,
        cooldownUntil: Date.now() + LOGIN_COOLDOWN_MS,
      };
      writeRateLimitState(next);
      setRateLimit(next);
      setCooldownSeconds(Math.ceil(LOGIN_COOLDOWN_MS / 1000));
    } else {
      const next: RateLimitState = {
        attempts: nextAttempts,
        cooldownUntil: 0,
      };
      writeRateLimitState(next);
      setRateLimit(next);
    }
  }, []);

  const resetLoginAttempts = useCallback(() => {
    const cleared: RateLimitState = { attempts: 0, cooldownUntil: 0 };
    writeRateLimitState(cleared);
    setRateLimit(cleared);
    setCooldownSeconds(0);
  }, []);

  const handleLoginSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setInactivityNotice(false);

    if (cooldownSeconds > 0) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setFormError(adminLabels.auth.loginMissingFields);
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError(adminLabels.validation.invalidEmail);
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(trimmedEmail, password);
      resetLoginAttempts();
      setPassword('');
    } catch (err) {
      const code = getAuthErrorCode(err);
      if (code === 'auth/too-many-requests') {
        const next: RateLimitState = {
          attempts: MAX_FAILED_LOGIN_ATTEMPTS,
          cooldownUntil: Date.now() + LOGIN_COOLDOWN_MS,
        };
        writeRateLimitState(next);
        setRateLimit(next);
        setCooldownSeconds(Math.ceil(LOGIN_COOLDOWN_MS / 1000));
      } else {
        recordFailedLoginAttempt();
      }
      setFormError(mapLoginError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setResetSent(false);

    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError(adminLabels.validation.invalidEmail);
      return;
    }

    setSubmitting(true);
    try {
      await sendAdminPasswordReset(trimmedEmail);
      setResetSent(true);
    } catch (err) {
      const code = getAuthErrorCode(err);
      if (code === 'auth/user-not-found') {
        // Keep response neutral so account existence is never disclosed
        setResetSent(true);
      } else if (code === 'auth/invalid-email') {
        setFormError(adminLabels.validation.invalidEmail);
      } else if (code === 'auth/network-request-failed') {
        setFormError('Network error while contacting Firebase Authentication.');
      } else {
        setFormError(
          err instanceof Error
            ? err.message
            : 'Unable to send password reset email.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError(adminLabels.validation.invalidEmail);
      return;
    }

    if (bootstrapMode === 'signup') {
      if (password.length < MIN_NEW_ADMIN_PASSWORD_LENGTH) {
        setFormError(adminLabels.validation.passwordTooShort);
        return;
      }
      if (password !== confirmPassword) {
        setFormError(adminLabels.validation.passwordsDoNotMatch);
        return;
      }
    } else if (!password) {
      setFormError(adminLabels.auth.loginMissingFields);
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser =
        bootstrapMode === 'signup'
          ? await signUpWithEmail('Hotel Admin', trimmedEmail, password)
          : await signInWithEmail(trimmedEmail, password);
      await claimFirstAdmin(signedInUser);
      setPassword('');
      setConfirmPassword('');
      setBootstrapAvailable(false);
    } catch (err) {
      setFormError(mapBootstrapError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimWithCurrentUser = async () => {
    if (!user) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await claimFirstAdmin(user);
      setBootstrapAvailable(false);
    } catch (err) {
      setFormError(mapBootstrapError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady || loading || checkingBootstrap) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-5 text-[var(--text-primary)]">
        <div
          aria-busy="true"
          className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-8 py-7 shadow-[var(--shadow-card)]"
        >
          <Loader2
            className="h-6 w-6 animate-spin text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {adminLabels.auth.verifyingSession}
          </p>
        </div>
      </div>
    );
  }

  // Authorized Admin
  if (user && isAdmin) {
    return <>{children}</>;
  }

  const isCoolingDown = cooldownSeconds > 0;
  const remainingAttempts = Math.max(
    0,
    MAX_FAILED_LOGIN_ATTEMPTS - rateLimit.attempts
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-3.5 sm:px-8">
        <Link
          to="/"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{adminLabels.auth.backToCustomerSite}</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)] sm:p-8">
          {bootstrapError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--status-warning)]/30 bg-[var(--status-warning)]/10 p-3.5 text-xs text-[var(--status-warning)]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{bootstrapError}</span>
            </div>
          )}

          {inactivityNotice && !user && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--text-primary)]"
            >
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <span>{adminLabels.topBar.inactivityLoggedOut}</span>
            </div>
          )}

          {/* Case 1: One-time first-admin setup (disabled permanently once locked) */}
          {FIRST_ADMIN_BOOTSTRAP_ENABLED && bootstrapAvailable ? (
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-4 text-2xl font-semibold text-[var(--text-primary)]">
                {adminLabels.auth.bootstrapTitle}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {adminLabels.auth.bootstrapSubtitle}
              </p>

              {formError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 px-4 py-3 text-sm text-[var(--status-danger)]"
                >
                  {formError}
                </div>
              )}

              {user ? (
                <div className="mt-6 space-y-4">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm">
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      {adminLabels.auth.currentlySignedInAs}
                    </p>
                    <p className="mt-1 font-medium break-all text-[var(--text-primary)]">
                      {user.email || user.uid}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleClaimWithCurrentUser()}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{adminLabels.auth.bootstrapCurrentAccountButton}</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void signOutUser()}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{adminLabels.auth.signOutUseDifferentEmail}</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-surface)] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setPassword('');
                        setConfirmPassword('');
                        setBootstrapMode('signup');
                      }}
                      className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                        bootstrapMode === 'signup'
                          ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {adminLabels.auth.bootstrapCreateTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setPassword('');
                        setConfirmPassword('');
                        setBootstrapMode('login');
                      }}
                      className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                        bootstrapMode === 'login'
                          ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {adminLabels.auth.bootstrapExistingTab}
                    </button>
                  </div>

                  <form
                    onSubmit={handleBootstrapSubmit}
                    className="mt-5 space-y-4"
                    noValidate
                  >
                    <div>
                      <label
                        htmlFor="bootstrap-email"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {adminLabels.auth.emailLabel}
                      </label>
                      <input
                        id="bootstrap-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={adminLabels.auth.emailPlaceholder}
                        disabled={submitting}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <PasswordInput
                      id="bootstrap-password"
                      label={adminLabels.auth.passwordLabel}
                      value={password}
                      onChange={setPassword}
                      placeholder={
                        bootstrapMode === 'signup'
                          ? adminLabels.auth.newPasswordPlaceholder
                          : adminLabels.auth.existingPasswordPlaceholder
                      }
                      autoComplete={
                        bootstrapMode === 'signup'
                          ? 'new-password'
                          : 'current-password'
                      }
                      disabled={submitting}
                    />

                    {bootstrapMode === 'signup' && (
                      <>
                        <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[var(--text-secondary)]">
                              {adminLabels.auth.passwordStrengthLabel}
                            </span>
                            <span className="font-semibold text-[var(--text-primary)]">
                              {passwordStrength.label}
                            </span>
                          </div>
                          <div
                            className="grid grid-cols-4 gap-1.5"
                            aria-hidden="true"
                          >
                            {[1, 2, 3, 4].map((segment) => (
                              <div
                                key={segment}
                                className={`h-1.5 rounded-full transition-colors ${
                                  passwordStrength.score >= segment
                                    ? passwordStrength.barClass
                                    : 'bg-[var(--border-subtle)]'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                            {adminLabels.auth.passwordRequirementsHint}
                          </p>
                        </div>

                        <PasswordInput
                          id="bootstrap-confirm-password"
                          label={adminLabels.auth.confirmPasswordLabel}
                          value={confirmPassword}
                          onChange={setConfirmPassword}
                          placeholder={adminLabels.auth.confirmPasswordPlaceholder}
                          autoComplete="new-password"
                          disabled={submitting}
                        />
                      </>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                    >
                      {submitting && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      <span>
                        {bootstrapMode === 'signup'
                          ? adminLabels.auth.bootstrapCreateButton
                          : adminLabels.auth.bootstrapSignInButton}
                      </span>
                    </button>
                  </form>
                </>
              )}
            </div>
          ) : user && !isAdmin ? (
            /* Case 2: Signed in, but UID is NOT in `admins/{uid}` */
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-danger)]/10 text-[var(--status-danger)]">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-4 text-2xl font-semibold text-[var(--text-primary)]">
                {adminLabels.auth.notAuthorizedTitle}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {adminLabels.auth.signedInAsLabel}{' '}
                <span className="font-medium break-all text-[var(--text-primary)]">
                  {user.email || user.uid}
                </span>
                . {adminLabels.auth.notAuthorizedBody}
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{adminLabels.auth.logOutButton}</span>
                </button>
                <Link
                  to="/"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{adminLabels.auth.backToCustomerSite}</span>
                </Link>
              </div>
            </div>
          ) : forgotMode ? (
            /* Case 3A: Forgot Password Flow */
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <MailCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-4 text-2xl font-semibold text-[var(--text-primary)]">
                {adminLabels.auth.forgotPasswordTitle}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {adminLabels.auth.forgotPasswordSubtitle}
              </p>

              {formError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 px-4 py-3 text-sm text-[var(--status-danger)]"
                >
                  {formError}
                </div>
              )}

              {resetSent && (
                <div
                  role="status"
                  className="mt-4 rounded-xl border border-[var(--status-success)]/30 bg-[var(--status-success)]/10 px-4 py-3 text-sm text-[var(--status-success)]"
                >
                  {adminLabels.auth.forgotPasswordSent}
                </div>
              )}

              <form
                onSubmit={handleForgotPasswordSubmit}
                className="mt-5 space-y-4"
                noValidate
              >
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {adminLabels.auth.emailLabel}
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={adminLabels.auth.emailPlaceholder}
                    disabled={submitting}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {submitting && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{adminLabels.auth.forgotPasswordSubmit}</span>
                </button>
              </form>

              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setForgotMode(false);
                  setFormError(null);
                  setResetSent(false);
                }}
                className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{adminLabels.auth.forgotPasswordBack}</span>
              </button>
            </div>
          ) : (
            /* Case 3B: Standard Email + Password Admin Login Form */
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="font-display mt-4 text-2xl font-semibold text-[var(--text-primary)]">
                {adminLabels.auth.loginTitle}
              </h1>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {adminLabels.auth.loginSubtitle}
              </p>

              {isCoolingDown ? (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[var(--status-warning)]/35 bg-[var(--status-warning)]/12 px-4 py-3 text-sm text-[var(--status-warning)]"
                >
                  <p className="font-semibold">{adminLabels.auth.cooldownTitle}</p>
                  <p className="mt-1 text-xs">
                    {adminLabels.auth.cooldownPrefix} {cooldownSeconds}{' '}
                    {adminLabels.auth.cooldownSuffix}
                  </p>
                </div>
              ) : (
                formError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 px-4 py-3 text-sm text-[var(--status-danger)]"
                  >
                    <p>{formError}</p>
                    {rateLimit.attempts > 0 && remainingAttempts > 0 && (
                      <p className="mt-1 text-xs opacity-90">
                        {adminLabels.auth.attemptsRemainingPrefix}{' '}
                        {remainingAttempts}
                      </p>
                    )}
                  </div>
                )
              )}

              <form
                onSubmit={handleLoginSubmit}
                className="mt-5 space-y-4"
                noValidate
              >
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {adminLabels.auth.emailLabel}
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={adminLabels.auth.emailPlaceholder}
                    disabled={submitting || isCoolingDown}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
                  />
                </div>

                <PasswordInput
                  id="admin-password"
                  label={adminLabels.auth.passwordLabel}
                  value={password}
                  onChange={setPassword}
                  placeholder={adminLabels.auth.existingPasswordPlaceholder}
                  autoComplete="current-password"
                  disabled={submitting || isCoolingDown}
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setForgotMode(true);
                      setFormError(null);
                      setResetSent(false);
                    }}
                    className="min-h-[44px] rounded-lg px-2 text-xs font-medium text-[var(--accent-primary)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                  >
                    {adminLabels.auth.forgotPasswordLink}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting || isCoolingDown}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {submitting && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>{adminLabels.auth.signInButton}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
