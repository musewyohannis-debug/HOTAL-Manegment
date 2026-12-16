import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useIsPresent,
  useReducedMotion,
} from 'motion/react';
import {
  HashRouter,
  Route,
  Routes,
  useLocation,
  useOutlet,
} from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { DocumentHeadSync } from './components/DocumentHeadSync';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanguageProvider } from './contexts/LanguageContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { useSettings } from './hooks/useSettings';
import { useUser } from './hooks/useUser';
import { recordUserVisit } from './services/userService';

const WelcomePage = lazy(() =>
  import('./pages/WelcomePage').then((m) => ({ default: m.WelcomePage }))
);
const MenuPage = lazy(() =>
  import('./pages/MenuPage').then((m) => ({ default: m.MenuPage }))
);
const DishChoicePage = lazy(() =>
  import('./pages/DishChoicePage').then((m) => ({ default: m.DishChoicePage }))
);
const IngredientsPage = lazy(() =>
  import('./pages/IngredientsPage').then((m) => ({ default: m.IngredientsPage }))
);
const BenefitsPage = lazy(() =>
  import('./pages/BenefitsPage').then((m) => ({ default: m.BenefitsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({
    default: m.AdminPage,
  }))
);

function VisitTracker() {
  const { user, authReady } = useUser();
  const { branding, loading: settingsLoading } = useSettings();

  useEffect(() => {
    if (!authReady || !user || settingsLoading) return;
    void recordUserVisit(user, branding.regularVisitThreshold);
  }, [authReady, user, settingsLoading, branding.regularVisitThreshold]);

  return null;
}

function RouteLoadingFallback() {
  const { t } = useSettings();

  return (
    <div
      aria-busy="true"
      aria-label={t('common.loading')}
      className="flex flex-1 flex-col gap-6 py-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-11 w-28 animate-pulse rounded-xl bg-[var(--bg-surface)]" />
        <div className="h-11 w-44 animate-pulse rounded-xl bg-[var(--bg-surface)]" />
      </div>
      <div className="h-10 w-64 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]"
          />
        ))}
      </div>
    </div>
  );
}

function FrozenOutlet({ outlet }: { outlet: ReactNode }) {
  const isPresent = useIsPresent();
  const [snapshot, setSnapshot] = useState<ReactNode>(outlet);

  useEffect(() => {
    if (isPresent) {
      setSnapshot(outlet);
    }
  }, [isPresent, outlet]);

  return <>{isPresent ? outlet : snapshot}</>;
}

function CustomerLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const prefersReducedMotion = useReducedMotion();

  const aiEnabled =
    location.pathname === '/menu' ||
    /^\/dish\/[^/]+(?:\/(?:ingredients|benefits))?$/.test(location.pathname);

  return (
    <AppShell aiEnabled={aiEnabled}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.18,
            ease: 'easeOut',
          }}
          className="flex flex-1 flex-col"
        >
          <Suspense fallback={<RouteLoadingFallback />}>
            <FrozenOutlet outlet={outlet} />
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <LanguageProvider>
          <SettingsProvider>
            <DocumentHeadSync />
            <VisitTracker />
            <ErrorBoundary>
              <HashRouter>
                <LayoutGroup>
                  <Routes>
                    <Route element={<CustomerLayout />}>
                      <Route path="/" element={<WelcomePage />} />
                      <Route path="/menu" element={<MenuPage />} />
                      <Route path="/dish/:id" element={<DishChoicePage />} />
                      <Route
                        path="/dish/:id/ingredients"
                        element={<IngredientsPage />}
                      />
                      <Route
                        path="/dish/:id/benefits"
                        element={<BenefitsPage />}
                      />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                    <Route
                      path="/admin/*"
                      element={
                        <Suspense fallback={<RouteLoadingFallback />}>
                          <AdminPage />
                        </Suspense>
                      }
                    />
                  </Routes>
                </LayoutGroup>
              </HashRouter>
            </ErrorBoundary>
          </SettingsProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
