import {
  ArrowRight,
  Database,
  FolderTree,
  HelpCircle,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Palette,
  Shield,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { useAdminLanguage } from '../../../contexts/AdminLanguageContext';

export interface HelpSectionProps {
  onNavigate: (path: string) => void;
}

const GUIDE_ICONS: Record<string, LucideIcon> = {
  'add-dish': UtensilsCrossed,
  'add-category': FolderTree,
  'branding-logo': Palette,
  'change-photo': ImageIcon,
  'edit-text': Languages,
  translate: Sparkles,
  backup: Database,
  'add-admin': Shield,
};

export function HelpSection({ onNavigate }: HelpSectionProps) {
  const { labels } = useAdminLanguage();
  const { help, nav } = labels;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
              {help.heading}
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
              {help.subheading}
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {help.guides.map((guide) => {
          const Icon = GUIDE_ICONS[guide.id] ?? HelpCircle;
          return (
            <section
              key={guide.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                        {guide.title}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {guide.summary}
                      </p>
                    </div>
                  </div>
                </div>

                <ol className="mt-4 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {guide.steps.map((step, index) => (
                    <li key={index} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent-primary)]">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="mt-5 flex justify-end border-t border-[var(--border-subtle)] pt-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate(guide.targetPath)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:border-[var(--accent-primary)]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                >
                  <span>{guide.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Shortcuts & Safety Behavior */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex items-center gap-2.5">
          <Keyboard
            className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {help.safeguardsTitle}
          </h2>
        </div>

        <ul className="mt-3 grid grid-cols-1 gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:grid-cols-2 sm:text-sm">
          <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
            <strong className="text-[var(--text-primary)]">
              {help.safeguards.unsavedTitle}
            </strong>{' '}
            {help.safeguards.unsavedBody}
          </li>
          <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
            <strong className="text-[var(--text-primary)]">
              {help.safeguards.concurrentTitle}
            </strong>{' '}
            {help.safeguards.concurrentBody}
          </li>
          <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
            <strong className="text-[var(--text-primary)]">
              {help.safeguards.keyboardTitle}
            </strong>{' '}
            {help.safeguards.keyboardPrefix}{' '}
            <kbd className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[11px]">
              Esc
            </kbd>{' '}
            {help.safeguards.keyboardSuffix}
          </li>
          <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
            <strong className="text-[var(--text-primary)]">
              {help.safeguards.quickJumpTitle}
            </strong>{' '}
            {help.safeguards.quickJumpPrefix}{' '}
            <button
              type="button"
              onClick={() => onNavigate('/admin/hotel-info')}
              className="font-semibold text-[var(--accent-primary)] underline underline-offset-2"
            >
              {nav.hotelInfo}
            </button>{' '}
            {help.safeguards.quickJumpOr}{' '}
            <button
              type="button"
              onClick={() => onNavigate('/admin/ai')}
              className="font-semibold text-[var(--accent-primary)] underline underline-offset-2"
            >
              {nav.ai}
            </button>
            .
          </li>
        </ul>
      </section>
    </div>
  );
}
