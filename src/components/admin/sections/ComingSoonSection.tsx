import type { LucideIcon } from 'lucide-react';
import { Clock } from 'lucide-react';

export interface ComingSoonSectionProps {
  title: string;
  partCode: string;
  description: string;
  icon: LucideIcon;
}

export function ComingSoonSection({
  title,
  partCode,
  description,
  icon: Icon,
}: ComingSoonSectionProps) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 shadow-[var(--shadow-card)] sm:p-10">
      <div className="mx-auto flex max-w-lg flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[var(--accent-primary)] uppercase">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Coming in {partCode}</span>
        </p>
        <h1 className="font-display mt-2 text-2xl font-semibold text-[var(--text-primary)]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      </div>
    </div>
  );
}
