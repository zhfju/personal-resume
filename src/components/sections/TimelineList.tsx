import { ExternalAction } from '@/components/ui/ActionLink';
import { timeline } from '@/content';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';

export function TimelineList() {
  const lastIndex = timeline.items.length - 1;

  return (
    <ol className="timeline-list relative m-0 list-none p-0">
      {timeline.items.map((item, index) => {
        const isCurrent = index === 0;
        const isFirst = index === 0;
        const isLast = index === lastIndex;

        return (
          <li
            key={item.id}
            className={cn(
              'timeline-entry relative pl-7 sm:pl-9',
              !isFirst && 'pt-8 sm:pt-9',
              !isLast && 'pb-8 sm:pb-9',
            )}
          >
            {timeline.items.length > 1 ? (
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute left-[5px] w-px bg-rule',
                  isFirst && 'top-3.5 bottom-0',
                  !isFirst && !isLast && 'inset-y-0',
                  isLast && 'top-0 h-[44px] sm:h-[49px]',
                )}
              />
            ) : null}

            {!isFirst ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 left-7 border-t border-rule/60 sm:left-9"
              />
            ) : null}

            <div className="sm:grid sm:grid-cols-[8.75rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-8">
              <div className="relative space-y-1">
                <span
                  aria-hidden="true"
                  className={cn(
                    'timeline-dot absolute top-[4.5px] -left-7 z-10 size-[11px] rounded-full border transition-colors duration-200 ease-[var(--ease-out-strong)] sm:-left-9',
                    isCurrent
                      ? 'border-accent bg-accent shadow-[0_0_10px_rgba(157,164,255,0.45)]'
                      : 'border-muted/60 bg-canvas',
                  )}
                />
                <p
                  className={cn(
                    'm-0 font-mono text-sm font-semibold tracking-tight tabular-nums',
                    isCurrent ? 'text-accent' : 'text-ink',
                  )}
                >
                  {item.period}
                </p>
                <p className="m-0 text-xs font-medium text-muted">{item.stage}</p>
              </div>

              <div className="mt-3 max-w-[54ch] space-y-3 sm:mt-0">
                <h3 className="m-0 font-serif text-lg font-semibold leading-snug text-pretty text-ink sm:text-[1.22rem]">
                  {item.title}
                </h3>

                <p className="m-0 text-sm leading-[1.82] text-pretty text-ink-secondary sm:text-[15px]">
                  {item.summary}
                </p>

                {item.highlights && item.highlights.length > 0 ? (
                  <ul className="m-0 list-none space-y-2 pl-0 pt-0.5 text-sm leading-[1.75] text-ink-secondary">
                    {item.highlights.map((hl) => (
                      <li key={hl} className="flex items-baseline gap-2.5">
                        <span
                          aria-hidden="true"
                          className="shrink-0 font-mono text-xs text-muted/70"
                        >
                          —
                        </span>
                        <span className="min-w-0 text-pretty">{hl}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {item.tags && item.tags.length > 0 ? (
                  <p className="m-0 pt-1 font-mono text-xs text-muted">
                    {item.tags.join(' · ')}
                  </p>
                ) : null}

                {item.links && item.links.length > 0 ? (
                  <div className="flex flex-wrap gap-4 pt-1">
                    {item.links.map((link) => (
                      <ExternalAction
                        key={link.href}
                        href={link.href}
                        className="directory-link inline-flex items-center gap-1 text-xs font-semibold text-accent no-underline hover:underline"
                      >
                        <span>{link.label}</span>
                        <AppIcon name="arrow-up-right" className="size-3.5" />
                      </ExternalAction>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
