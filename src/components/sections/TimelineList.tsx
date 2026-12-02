import { ExternalAction } from '@/components/ui/ActionLink';
import { timeline } from '@/content';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';

export function TimelineList() {
  return (
    <ol className="timeline-list relative m-0 list-none space-y-8 p-0 before:absolute before:top-2.5 before:bottom-3 before:left-[5px] before:w-px before:bg-rule">
      {timeline.items.map((item, index) => {
        const isCurrent = index === 0;

        return (
          <li
            key={item.id}
            className="timeline-entry relative pl-7 sm:grid sm:grid-cols-12 sm:gap-6 sm:pl-8"
          >
            <span
              aria-hidden="true"
              className={cn(
                'timeline-dot absolute top-1.5 left-0 size-[11px] rounded-full border transition-colors duration-200 ease-[var(--ease-out-strong)]',
                isCurrent
                  ? 'border-accent bg-accent shadow-[0_0_10px_rgba(157,164,255,0.45)]'
                  : 'border-muted/60 bg-canvas',
              )}
            />

            <div className="space-y-1 sm:col-span-3">
              <p
                className={cn(
                  'm-0 font-mono text-sm font-semibold tabular-nums',
                  isCurrent ? 'text-accent' : 'text-ink',
                )}
              >
                {item.period}
              </p>
              <p className="m-0 text-xs font-medium text-muted">{item.stage}</p>
            </div>

            <div className="mt-2 space-y-2 sm:col-span-9 sm:mt-0">
              <h3 className="m-0 text-base font-bold leading-snug text-pretty text-ink sm:text-lg">
                {item.title}
              </h3>
              <p className="m-0 text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                {item.summary}
              </p>

              {item.highlights && item.highlights.length > 0 ? (
                <ul className="m-0 list-disc space-y-1 pl-5 text-sm text-ink-secondary">
                  {item.highlights.map((hl) => (
                    <li key={hl}>{hl}</li>
                  ))}
                </ul>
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
          </li>
        );
      })}
    </ol>
  );
}
