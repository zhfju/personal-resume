import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  meta?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  description,
  meta,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-4 border-b border-rule pb-8 sm:flex-row sm:items-end sm:justify-between sm:pb-10',
        className,
      )}
    >
      <div className="flex max-w-3xl flex-col gap-3">
        {subtitle ? (
          <p className="m-0 text-sm font-medium leading-snug text-muted">{subtitle}</p>
        ) : null}
        <h1 className="m-0 font-serif text-[clamp(2rem,1.45rem+2.1vw,3.1rem)] leading-[1.18] font-semibold tracking-[-0.025em] text-ink">
          {title}
        </h1>
        {description ? (
          <p className="m-0 max-w-2xl pt-0.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
            {description}
          </p>
        ) : null}
      </div>

      {meta ? (
        <div className="shrink-0 text-sm font-medium text-muted tabular-nums">{meta}</div>
      ) : null}
    </header>
  );
}
