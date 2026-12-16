import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Building2,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  FolderTree,
  Globe,
  HelpCircle,
  History,
  Image as ImageIcon,
  Languages,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  Palette,
  Shield,
  Users,
  UtensilsCrossed,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../components/ThemeToggle';
import {
  ADMIN_INACTIVITY_NOTICE_KEY,
  AdminAuthGate,
} from '../components/admin/AdminAuthGate';
import {
  AdminToastProvider,
  ConfirmDialog,
  useAdminToast,
} from '../components/admin/AdminFeedback';
import { ActivityLogSection } from '../components/admin/sections/ActivityLogSection';
import { AdminsSection } from '../components/admin/sections/AdminsSection';
import { AiSettingsSection } from '../components/admin/sections/AiSettingsSection';
import { BrandingSection } from '../components/admin/sections/BrandingSection';
import { CategoriesSection } from '../components/admin/sections/CategoriesSection';
import { CustomersSection } from '../components/admin/sections/CustomersSection';
import { DashboardSection } from '../components/admin/sections/DashboardSection';
import { DataToolsSection } from '../components/admin/sections/DataToolsSection';
import { DishesSection } from '../components/admin/sections/DishesSection';
import { HelpSection } from '../components/admin/sections/HelpSection';
import { HotelInfoSection } from '../components/admin/sections/HotelInfoSection';
import { MediaSection } from '../components/admin/sections/MediaSection';
import { UiTextSection } from '../components/admin/sections/UiTextSection';
import { ADMIN_INACTIVITY_TIMEOUT_MS } from '../config/adminConfig';
import {
  ADMIN_LANGUAGES,
  type AdminLabels,
  type AdminLanguageCode,
} from '../config/adminLabels';
import {
  AdminLanguageProvider,
  useAdminLanguage,
} from '../contexts/AdminLanguageContext';
import { useSettings } from '../hooks/useSettings';
import { useUser } from '../hooks/useUser';
import { signOutUser } from '../services/userService';

type AdminSectionId =
  | 'dashboard'
  | 'branding'
  | 'hotel-info'
  | 'texts'
  | 'media'
  | 'categories'
  | 'dishes'
  | 'ai'
  | 'customers'
  | 'admins'
  | 'data-tools'
  | 'activity-log'
  | 'help';

interface AdminNavItem {
  id: AdminSectionId;
  path: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

function buildAdminNavItems(labels: AdminLabels): AdminNavItem[] {
  return [
    {
      id: 'dashboard',
      path: '/admin',
      label: labels.nav.dashboard,
      shortLabel: labels.nav.shortLabels.dashboard,
      icon: LayoutDashboard,
    },
    {
      id: 'branding',
      path: '/admin/branding',
      label: labels.nav.branding,
      shortLabel: labels.nav.shortLabels.branding,
      icon: Palette,
    },
    {
      id: 'hotel-info',
      path: '/admin/hotel-info',
      label: labels.nav.hotelInfo,
      shortLabel: labels.nav.shortLabels.hotelInfo,
      icon: Building2,
    },
    {
      id: 'texts',
      path: '/admin/texts',
      label: labels.nav.texts,
      shortLabel: labels.nav.shortLabels.texts,
      icon: Languages,
    },
    {
      id: 'media',
      path: '/admin/media',
      label: labels.nav.media,
      shortLabel: labels.nav.shortLabels.media,
      icon: ImageIcon,
    },
    {
      id: 'categories',
      path: '/admin/categories',
      label: labels.nav.categories,
      shortLabel: labels.nav.shortLabels.categories,
      icon: FolderTree,
    },
    {
      id: 'dishes',
      path: '/admin/dishes',
      label: labels.nav.dishes,
      shortLabel: labels.nav.shortLabels.dishes,
      icon: UtensilsCrossed,
    },
    {
      id: 'ai',
      path: '/admin/ai',
      label: labels.nav.ai,
      shortLabel: labels.nav.shortLabels.ai,
      icon: Bot,
    },
    {
      id: 'customers',
      path: '/admin/customers',
      label: labels.nav.customers,
      shortLabel: labels.nav.shortLabels.customers,
      icon: Users,
    },
    {
      id: 'admins',
      path: '/admin/admins',
      label: labels.nav.admins,
      shortLabel: labels.nav.shortLabels.admins,
      icon: Shield,
    },
    {
      id: 'data-tools',
      path: '/admin/data-tools',
      label: labels.nav.dataTools,
      shortLabel: labels.nav.shortLabels.dataTools,
      icon: Database,
    },
    {
      id: 'activity-log',
      path: '/admin/activity-log',
      label: labels.nav.activityLog,
      shortLabel: labels.nav.shortLabels.activityLog,
      icon: History,
    },
    {
      id: 'help',
      path: '/admin/help',
      label: labels.nav.help,
      shortLabel: labels.nav.shortLabels.help,
      icon: HelpCircle,
    },
  ];
}

const MOBILE_PRIMARY_IDS: AdminSectionId[] = [
  'dashboard',
  'dishes',
  'categories',
  'branding',
];

function resolveSectionFromPath(pathname: string): AdminSectionId {
  const normalized = pathname.replace(/\/+$/, '');
  const segment = normalized.replace(/^\/admin\/?/, '');
  if (segment === 'dishes' || segment.startsWith('dishes/')) {
    return 'dishes';
  }
  switch (segment) {
    case '':
      return 'dashboard';
    case 'branding':
      return 'branding';
    case 'hotel-info':
      return 'hotel-info';
    case 'texts':
      return 'texts';
    case 'media':
      return 'media';
    case 'categories':
      return 'categories';
    case 'ai':
      return 'ai';
    case 'customers':
      return 'customers';
    case 'admins':
      return 'admins';
    case 'data-tools':
      return 'data-tools';
    case 'activity-log':
      return 'activity-log';
    case 'help':
      return 'help';
    default:
      return 'dashboard';
  }
}

type PendingNavigationAction =
  | { type: 'path'; path: string }
  | { type: 'logout' };

function AdminDashboardWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user } = useUser();
  const { branding } = useSettings();
  const { showToast } = useAdminToast();

  const { adminLang, setAdminLang, labels } = useAdminLanguage();

  const navItems = useMemo(() => buildAdminNavItems(labels), [labels]);

  const activeSection = useMemo(
    () => resolveSectionFromPath(location.pathname),
    [location.pathname]
  );

  const activeNavItem = useMemo(
    () => navItems.find((item) => item.id === activeSection) ?? navItems[0],
    [activeSection, navItems]
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [isDirty, setIsDirty] = useState(false);
  const [pendingAction, setPendingAction] =
    useState<PendingNavigationAction | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Track online / offline connectivity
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

  // Close mobile "More" drawer with Escape key
  useEffect(() => {
    if (!mobileMoreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMoreOpen]);

  // Warn browser before closing tab/reloading with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Automatic sign-out after 30 minutes of inactivity
  const inactivityTimerRef = useRef<number | null>(null);
  useEffect(() => {
    const resetTimer = () => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
      }
      inactivityTimerRef.current = window.setTimeout(() => {
        try {
          window.sessionStorage.setItem(ADMIN_INACTIVITY_NOTICE_KEY, '1');
        } catch {
          // Ignore storage error
        }
        void signOutUser().finally(() => {
          showToast(labels.topBar.inactivityLoggedOut, 'info');
        });
      }, ADMIN_INACTIVITY_TIMEOUT_MS);
    };

    let lastResetAt = 0;
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastResetAt < 10_000) return;
      lastResetAt = now;
      resetTimer();
    };

    resetTimer();
    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'mousemove',
      'touchstart',
      'scroll',
    ];
    events.forEach((evt) =>
      window.addEventListener(evt, handleActivity, { passive: true })
    );

    return () => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
      }
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
    };
  }, [labels.topBar.inactivityLoggedOut, showToast]);

  const executeAction = useCallback(
    async (action: PendingNavigationAction) => {
      setMobileMoreOpen(false);
      setIsDirty(false);
      if (action.type === 'path') {
        navigate(action.path);
        return;
      }

      if (action.type === 'logout') {
        setLoggingOut(true);
        try {
          await signOutUser();
          showToast(labels.topBar.signedOutSuccess, 'info');
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : labels.topBar.signOutFailed,
            'error'
          );
        } finally {
          setLoggingOut(false);
        }
      }
    },
    [labels.topBar.signOutFailed, labels.topBar.signedOutSuccess, navigate, showToast]
  );

  const requestNavigation = useCallback(
    (path: string) => {
      const currentNormalized =
        location.pathname.replace(/\/+$/, '') || '/admin';
      const targetNormalized = path.replace(/\/+$/, '') || '/admin';
      if (currentNormalized === targetNormalized) {
        setMobileMoreOpen(false);
        return;
      }
      if (isDirty) {
        setPendingAction({ type: 'path', path });
        return;
      }
      void executeAction({ type: 'path', path });
    },
    [executeAction, isDirty, location.pathname]
  );

  const requestLogout = useCallback(() => {
    if (isDirty) {
      setPendingAction({ type: 'logout' });
      return;
    }
    void executeAction({ type: 'logout' });
  }, [executeAction, isDirty]);

  const mobilePrimaryItems = useMemo(
    () =>
      MOBILE_PRIMARY_IDS.map(
        (id) => navItems.find((item) => item.id === id)!
      ).filter(Boolean),
    [navItems]
  );

  return (
    <div
      lang={adminLang}
      className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Collapsible Desktop Left Sidebar */}
      <aside
        aria-label={labels.nav.adminNavigationAria}
        className={`hidden shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-4">
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wider text-[var(--accent-primary)] uppercase">
                {labels.brandEyebrow}
              </p>
              <h1 className="font-display mt-0.5 truncate text-base font-semibold text-[var(--text-primary)]">
                {branding.hotelName[adminLang] ||
                  branding.hotelName.en ||
                  labels.defaultWorkspaceTitle}
              </h1>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={
              sidebarCollapsed
                ? labels.nav.expandSidebar
                : labels.nav.collapseSidebar
            }
            title={
              sidebarCollapsed
                ? labels.nav.expandSidebar
                : labels.nav.collapseSidebar
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => requestNavigation(item.path)}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                    : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && (
                  <span className="line-clamp-2 break-words">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && user?.email && (
          <div className="border-t border-[var(--border-subtle)] px-4 py-3 text-xs">
            <p className="text-[var(--text-muted)]">{labels.topBar.signedInLabel}</p>
            <p className="mt-0.5 truncate font-medium text-[var(--text-primary)]">
              {user.email}
            </p>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold tracking-wider text-[var(--accent-primary)] uppercase md:hidden">
              {branding.hotelName[adminLang] ||
                branding.hotelName.en ||
                labels.brandEyebrow}
            </p>
            <p className="font-display truncate text-base font-semibold leading-snug text-[var(--text-primary)] sm:text-lg">
              {activeNavItem.label}
            </p>
          </div>

          <div className="flex max-w-full flex-wrap items-center gap-2">
            {/* View customer site in a new tab */}
            <a
              href="#/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[165px] truncate sm:max-w-none">
                {labels.topBar.viewCustomerSite}
              </span>
            </a>

            {/* Admin Language Selector (EN / AM / OM persisted in localStorage) */}
            <label className="relative inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)]">
              <Globe
                className="mr-1.5 h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <span className="sr-only">
                {labels.topBar.adminLanguageLabel}
              </span>
              <select
                aria-label={labels.topBar.adminLanguageLabel}
                value={adminLang}
                onChange={(e) => {
                  const chosen = e.target.value as AdminLanguageCode;
                  setAdminLang(chosen);
                }}
                className="min-h-[40px] max-w-[138px] cursor-pointer bg-transparent pr-1 text-xs font-medium text-[var(--text-primary)] focus:outline-none sm:max-w-none sm:text-sm"
              >
                {ADMIN_LANGUAGES.map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
                  >
                    {lang.code === 'am' ? 'አማ' : lang.code.toUpperCase()} ·{' '}
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </label>

            <ThemeToggle />

            <button
              type="button"
              disabled={loggingOut}
              onClick={requestLogout}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {loggingOut ? labels.topBar.loggingOut : labels.topBar.logOut}
              </span>
            </button>
          </div>
        </header>

        {/* Offline Connectivity Banner */}
        {isOffline && (
          <div
            role="status"
            className="flex items-center gap-2.5 border-b border-[var(--status-warning)]/30 bg-[var(--status-warning)]/12 px-4 py-2.5 text-xs font-medium text-[var(--status-warning)] sm:px-6 lg:px-8"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{labels.topBar.offlineWarning}</span>
          </div>
        )}

        {/* Main Section Content */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
          {activeSection === 'dashboard' ? (
            <DashboardSection onNavigate={requestNavigation} />
          ) : activeSection === 'branding' ? (
            <BrandingSection
              onDirtyChange={setIsDirty}
              isOffline={isOffline}
            />
          ) : activeSection === 'hotel-info' ? (
            <HotelInfoSection
              onDirtyChange={setIsDirty}
              isOffline={isOffline}
            />
          ) : activeSection === 'texts' ? (
            <UiTextSection
              onDirtyChange={setIsDirty}
              isOffline={isOffline}
            />
          ) : activeSection === 'media' ? (
            <MediaSection
              onDirtyChange={setIsDirty}
              onNavigate={requestNavigation}
              isOffline={isOffline}
            />
          ) : activeSection === 'categories' ? (
            <CategoriesSection
              onDirtyChange={setIsDirty}
              isOffline={isOffline}
            />
          ) : activeSection === 'dishes' ? (
            <DishesSection
              onDirtyChange={setIsDirty}
              isOffline={isOffline}
            />
          ) : activeSection === 'ai' ? (
            <AiSettingsSection
              onDirtyChange={setIsDirty}
              isOffline={isOffline}
            />
          ) : activeSection === 'customers' ? (
            <CustomersSection />
          ) : activeSection === 'admins' ? (
            <AdminsSection isOffline={isOffline} />
          ) : activeSection === 'data-tools' ? (
            <DataToolsSection
              onDirtyChange={setIsDirty}
              isOffline={isOffline}
            />
          ) : activeSection === 'activity-log' ? (
            <ActivityLogSection />
          ) : activeSection === 'help' ? (
            <HelpSection onNavigate={requestNavigation} />
          ) : (
            <DashboardSection onNavigate={requestNavigation} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation + More Button */}
      <nav
        aria-label={labels.nav.mobileNavigationAria}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/95 px-1 py-1.5 backdrop-blur-md md:hidden"
      >
        {mobilePrimaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => requestNavigation(item.path)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium leading-tight transition-colors ${
                isActive
                  ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{item.shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          aria-expanded={mobileMoreOpen}
          className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium leading-tight transition-colors ${
            mobileMoreOpen || !MOBILE_PRIMARY_IDS.includes(activeSection)
              ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <MoreHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="max-w-full truncate">{labels.nav.more}</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer */}
      <AnimatePresence>
        {mobileMoreOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={labels.topBar.allAdminSections}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={() => setMobileMoreOpen(false)}
            className="fixed inset-0 z-40 flex items-end bg-black/50 backdrop-blur-xs md:hidden"
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] w-full overflow-y-auto rounded-t-3xl border-t border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <p className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {labels.topBar.allAdminSections}
                </p>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label={labels.topBar.closeSectionsMenu}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pb-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => requestNavigation(item.path)}
                      className={`flex min-h-[48px] min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium leading-snug transition-colors ${
                        isActive
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="line-clamp-2 break-words">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unsaved Changes Navigation Guard */}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={labels.dialogs.unsavedNav.title}
        message={labels.dialogs.unsavedNav.message}
        confirmLabel={labels.dialogs.unsavedNav.confirmLabel}
        cancelLabel={labels.dialogs.unsavedNav.cancelLabel}
        danger
        onConfirm={() => {
          const next = pendingAction;
          setPendingAction(null);
          if (next) void executeAction(next);
        }}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}

export function AdminPage() {
  return (
    <AdminToastProvider>
      <AdminAuthGate>
        <AdminLanguageProvider>
          <AdminDashboardWorkspace />
        </AdminLanguageProvider>
      </AdminAuthGate>
    </AdminToastProvider>
  );
}
