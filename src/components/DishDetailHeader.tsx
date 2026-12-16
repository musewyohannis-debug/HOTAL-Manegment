import { ArrowLeft, HeartPulse, Salad } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../hooks/useSettings';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

export type DishDetailTab = 'ingredients' | 'benefits';

export interface DishDetailHeaderProps {
  dishId: string;
  dishName: string;
  activeTab: DishDetailTab;
}

export function DishDetailHeader({
  dishId,
  dishName,
  activeTab,
}: DishDetailHeaderProps) {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { t } = useSettings();

  const tabs: { id: DishDetailTab; label: string; to: string; icon: typeof Salad }[] = [
    {
      id: 'ingredients',
      label: t('choice.ingredients'),
      to: `/dish/${dishId}/ingredients`,
      icon: Salad,
    },
    {
      id: 'benefits',
      label: t('choice.benefits'),
      to: `/dish/${dishId}/benefits`,
      icon: HeartPulse,
    },
  ];

  return (
    <header className="mb-7 space-y-4">
      {/* Top Row: Back to Choice + ThemeToggle & LanguageSwitcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => navigate(`/dish/${dishId}`)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--border-strong)] sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t('detail.backToChoice')}</span>
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>

      {/* Dish Name + Tab Switch */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 md:flex-row md:items-end">
        <div className="min-w-0">
          {dishName && (
            <h1 className="font-display text-balance text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {dishName}
            </h1>
          )}
        </div>

        <nav
          aria-label={t('choice.title')}
          className="grid w-full grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 md:inline-flex md:w-auto"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (!isActive) navigate(tab.to);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="dish-detail-tab-indicator"
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.22,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="absolute inset-0 rounded-lg bg-[var(--bg-surface-elevated)] shadow-sm"
                  />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 ${
                    isActive ? 'text-[var(--accent-primary)]' : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="relative z-10 text-center leading-tight">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
