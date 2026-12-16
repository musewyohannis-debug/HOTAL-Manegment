import { useCallback, useRef, useState, type PointerEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Inbox,
  LogIn,
  LogOut,
  RefreshCw,
  User as UserIcon,
  UserPlus,
  Utensils,
} from 'lucide-react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { AuthModal, type AuthModalMode } from '../components/AuthModal';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ResolvedImage } from '../components/ResolvedImage';
import { ThemeToggle } from '../components/ThemeToggle';
import { WelcomeBackground } from '../components/WelcomeBackground';
import { useSettings } from '../hooks/useSettings';
import { useUser } from '../hooks/useUser';
import { signOutUser } from '../services/userService';

export function WelcomePage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { branding, loading, error, t, l, retry } = useSettings();
  const { user, profile } = useUser();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthModalMode>('login');
  const [loggingOut, setLoggingOut] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 20, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 20, mass: 0.6 });

  const bgParallaxX = useTransform(smoothX, [-1, 1], [-12, 12]);
  const bgParallaxY = useTransform(smoothY, [-1, 1], [-10, 10]);
  const cardRotateY = useTransform(smoothX, [-1, 1], [-3, 3]);
  const cardRotateX = useTransform(smoothY, [-1, 1], [3, -3]);

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (prefersReducedMotion || event.pointerType !== 'mouse') return;
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const normX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      pointerX.set(Math.max(-1, Math.min(1, normX)));
      pointerY.set(Math.max(-1, Math.min(1, normY)));
    },
    [prefersReducedMotion, pointerX, pointerY]
  );

  const handlePointerLeave = useCallback(() => {
    pointerX.set(0);
    pointerY.set(0);
  }, [pointerX, pointerY]);

  const openAuthModal = (mode: AuthModalMode) => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await signOutUser();
    } catch {
      // Non-blocking: guest browsing continues normally
    } finally {
      setLoggingOut(false);
    }
  };

  const hotelName = l(branding.hotelName).trim();
  const tagline = l(branding.tagline).trim();
  const welcomeMessage = l(branding.welcomeMessage).trim();
  const showGuestAuth = branding.showGuestAuth !== false;
  const hasBrandingContent = Boolean(hotelName || tagline || welcomeMessage);

  const guestName =
    profile?.displayName?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split('@')[0] ||
    t('welcome.guestFallbackName');

  const staggerParent = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { staggerChildren: 0.09, delayChildren: 0.12 },
    },
  };

  const staggerItem = {
    hidden: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 },
    visible: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
    },
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex flex-1 flex-col justify-between"
    >
      <WelcomeBackground
        backgroundUrl={branding.welcomeBackgroundUrl}
        parallaxX={bgParallaxX}
        parallaxY={bgParallaxY}
      />

      {/* Top Bar: LanguageSwitcher, ThemeToggle, and optional top-right Login / Sign Up */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        {showGuestAuth && (
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {user ? (
              <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/90 px-3 py-1.5 shadow-sm backdrop-blur-md">
                <UserIcon
                  className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span className="max-w-[120px] truncate text-xs font-medium text-[var(--text-primary)] sm:max-w-[160px] sm:text-sm">
                  {guestName}
                </span>
                <span className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={loggingOut}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-primary)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('welcome.logout')}</span>
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/90 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 backdrop-blur-md transition-colors hover:border-[var(--border-strong)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <LogIn className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t('welcome.login')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--bg-surface)]/95 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 border border-[var(--border-subtle)] backdrop-blur-md transition-colors hover:border-[var(--border-strong)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{t('welcome.signup')}</span>
                </button>
              </>
            )}
          </div>
        )}
      </header>

      {/* Non-blocking sync warning if Firestore fails */}
      {error && (
        <div
          role="status"
          className="relative z-10 mx-auto mt-4 flex w-full max-w-xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/90 px-4 py-2.5 text-xs text-[var(--text-secondary)] backdrop-blur-md"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[var(--status-warning)]" aria-hidden="true" />
            <span>{t('welcome.connectionNotice')}</span>
          </span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('common.retry')}</span>
          </button>
        </div>
      )}

      {/* Centered Hero Stage */}
      <section className="relative z-10 my-auto flex flex-col items-center justify-center py-10 text-center sm:py-14">
        {loading ? (
          <div
            aria-busy="true"
            aria-label={t('common.loading')}
            className="flex w-full max-w-md flex-col items-center gap-4 px-4"
          >
            <div className="h-24 w-24 animate-pulse rounded-3xl bg-[var(--bg-surface)]" />
            <div className="h-8 w-56 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
            <div className="h-4 w-72 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
            <div className="mt-4 h-12 w-44 animate-pulse rounded-xl bg-[var(--bg-surface)]" />
          </div>
        ) : !hasBrandingContent ? (
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/90 p-7 shadow-[var(--shadow-card)] backdrop-blur-md">
            <Inbox
              className="mx-auto h-7 w-7 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              {t('common.empty')}
            </p>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="mt-5 inline-flex min-h-[48px] max-w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-center text-sm font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <span>{t('welcome.start')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : {
                    rotateX: cardRotateX,
                    rotateY: cardRotateY,
                    transformPerspective: 900,
                  }
            }
            variants={staggerParent}
            initial="hidden"
            animate="visible"
            className="flex w-full max-w-2xl flex-col items-center"
          >
            {/* Logo Reveal */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.86 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.55,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="relative mb-6 flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-card)] sm:h-28 sm:w-28"
            >
              <ResolvedImage
                src={branding.logoUrl}
                alt={hotelName || t('welcome.title')}
                className="h-full w-full object-cover"
                fallback={
                  <Utensils
                    className="h-10 w-10 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                }
              />
            </motion.div>

            {/* Hotel Name */}
            {hotelName && (
              <motion.h1
                variants={staggerItem}
                className="font-display text-balance text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl"
              >
                {hotelName}
              </motion.h1>
            )}

            {/* Tagline */}
            {tagline && (
              <motion.p
                variants={staggerItem}
                className="mt-3 text-sm font-medium tracking-wide text-[var(--accent-primary)] sm:text-base"
              >
                {tagline}
              </motion.p>
            )}

            {/* Welcome Message */}
            {welcomeMessage && (
              <motion.p
                variants={staggerItem}
                className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base"
              >
                {welcomeMessage}
              </motion.p>
            )}

            {/* Signed-in Personalized Greeting */}
            {user && (
              <motion.div
                variants={staggerItem}
                className="mt-5 max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/90 px-5 py-3 shadow-sm backdrop-blur-md"
              >
                {profile?.isRegular && (
                  <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('welcome.regularBadge')}</span>
                  </div>
                )}
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {profile?.isRegular
                    ? t('welcome.welcomeBackRegular', { name: guestName })
                    : t('welcome.welcomeBack', { name: guestName })}
                </p>
              </motion.div>
            )}

            {/* Primary Action Button ("View Menu") with Shimmer + Ambient Pulse */}
            <motion.div variants={staggerItem} className="mt-8">
              <motion.button
                type="button"
                onClick={() => navigate('/menu')}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        boxShadow: [
                          'var(--accent-glow-soft)',
                          'var(--accent-glow-strong)',
                          'var(--accent-glow-soft)',
                        ],
                      }
                }
                transition={{
                  boxShadow: {
                    duration: 3.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                }}
                className="group relative inline-flex min-h-[52px] max-w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-[var(--accent-primary)] px-7 py-3.5 text-center text-base font-semibold text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)] sm:px-8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <span
                  aria-hidden="true"
                  className="cta-shimmer-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                />
                <span className="relative z-10">{t('welcome.start')}</span>
                <ArrowRight
                  className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </motion.button>
            </motion.div>

            {/* Optional Login Hint */}
            {showGuestAuth && !user && (
              <motion.p
                variants={staggerItem}
                className="mt-4 max-w-sm text-xs text-[var(--text-muted)]"
              >
                {t('welcome.optionalLoginHint')}
              </motion.p>
            )}
          </motion.div>
        )}
      </section>

      {/* Bottom Balance Spacer */}
      <div className="relative z-10 h-4" aria-hidden="true" />

      {/* Optional Guest Auth Modal */}
      <AuthModal
        open={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
