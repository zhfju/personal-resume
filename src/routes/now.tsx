import { createFileRoute } from '@tanstack/react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { now } from '@/content';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

function NowPage() {
  usePageTitle('近況');

  const lastSnapshotIndex = now.snapshots.length - 1;

  return (
    <div className="pt-8 pb-16 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageContainer className="space-y-16 sm:space-y-20 lg:space-y-16">
        <PageHeader
          title={now.heading}
          subtitle={now.subtitle}
          description={now.description}
          meta={
            <div className="flex flex-col items-start gap-1 text-left sm:items-end sm:text-right">
              <span className="font-mono text-xs text-accent tabular-nums">
                更新於 {now.updatedAt}
              </span>
              {now.location || now.status ? (
                <span className="text-xs text-muted">
                  {[now.location, now.status].filter(Boolean).join(' · ')}
                </span>
              ) : null}
            </div>
          }
        />

        {/* Current Focus Sections */}
        <div className="space-y-14 sm:space-y-16">
          {now.sections.map((section, sectionIndex) => (
            <section
              key={section.id}
              className={cn(
                'grid grid-cols-1 gap-6 xl:grid-cols-12 xl:gap-10',
                sectionIndex > 0 && 'border-t border-rule pt-12 sm:pt-14',
              )}
            >
              <div className="space-y-1.5 xl:col-span-4">
                <div className="space-y-1.5 xl:sticky xl:top-10">
                  <span className="block font-mono text-xs text-accent tabular-nums">
                    {section.label}
                  </span>
                  <h2 className="m-0 font-serif text-2xl font-bold text-ink">{section.heading}</h2>
                </div>
              </div>

              <ul className="m-0 list-none divide-y divide-rule p-0 xl:col-span-8">
                {section.items.map((item) => (
                  <li
                    key={item.title}
                    className="space-y-2 py-5 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-x-6 sm:gap-y-2 sm:space-y-0"
                  >
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        {item.href ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group inline-flex items-baseline gap-1.5 font-serif text-lg font-semibold text-ink no-underline transition-colors duration-150 hover:text-accent"
                          >
                            <span>{item.title}</span>
                            <AppIcon
                              name="arrow-up-right"
                              className="size-3.5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                            />
                          </a>
                        ) : (
                          <h3 className="m-0 font-serif text-lg font-semibold text-ink">
                            {item.title}
                          </h3>
                        )}
                        {item.status ? (
                          <span className="font-mono text-xs text-accent">[{item.status}]</span>
                        ) : null}
                      </div>

                      <p className="m-0 max-w-[64ch] text-sm leading-[1.82] text-pretty text-ink-secondary sm:text-[15px]">
                        {item.detail}
                      </p>
                    </div>

                    {item.meta ? (
                      <span className="block shrink-0 font-mono text-xs text-muted tabular-nums sm:text-right">
                        {item.meta}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Historical Snapshots Timeline */}
        {now.snapshots.length > 0 ? (
          <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
            <div className="space-y-2 xl:col-span-4">
              <div className="space-y-2 xl:sticky xl:top-10">
                <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                  {now.snapshotsHeading}
                </h2>
                {now.snapshotsDescription ? (
                  <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                    {now.snapshotsDescription}
                  </p>
                ) : null}
                <p className="m-0 font-mono text-xs text-muted tabular-nums">
                  共 {now.snapshots.length} 份時間快照
                </p>
              </div>
            </div>

            <div className="xl:col-span-8">
              <ol className="relative m-0 list-none p-0">
                {now.snapshots.map((snapshot, index) => {
                  const isCurrent = index === 0;
                  const isFirst = index === 0;
                  const isLast = index === lastSnapshotIndex;

                  return (
                    <li
                      key={snapshot.id}
                      className={cn(
                        'relative pl-7 sm:pl-9',
                        !isFirst && 'pt-8 sm:pt-9',
                        !isLast && 'pb-8 sm:pb-9',
                      )}
                    >
                      {now.snapshots.length > 1 ? (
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

                      <div className="sm:grid sm:grid-cols-[8.25rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-8">
                        <div className="relative space-y-1">
                          <span
                            aria-hidden="true"
                            className={cn(
                              'absolute top-[5px] -left-7 z-10 size-[11px] rounded-full border sm:-left-9',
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
                            {snapshot.date}
                          </p>
                          <p className="m-0 text-xs font-medium text-muted">{snapshot.period}</p>
                        </div>

                        <div className="mt-3 max-w-[58ch] space-y-3 sm:mt-0">
                          <h3 className="m-0 font-serif text-lg leading-snug font-semibold text-pretty text-ink sm:text-[1.2rem]">
                            {snapshot.title}
                          </h3>

                          <p className="m-0 text-sm leading-[1.82] text-pretty text-ink-secondary sm:text-[15px]">
                            {snapshot.summary}
                          </p>

                          <ul className="m-0 list-none space-y-2 pt-0.5 pl-0 text-sm leading-[1.75] text-ink-secondary">
                            {snapshot.highlights.map((highlight) => (
                              <li key={highlight} className="flex items-baseline gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="shrink-0 font-mono text-xs text-muted/70"
                                >
                                  —
                                </span>
                                <span className="min-w-0 text-pretty">{highlight}</span>
                              </li>
                            ))}
                          </ul>

                          {snapshot.tags.length > 0 ? (
                            <p className="m-0 pt-1 font-mono text-xs text-muted">
                              {snapshot.tags.join(' · ')}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>
        ) : null}
      </PageContainer>
    </div>
  );
}

export const Route = createFileRoute('/now')({
  component: NowPage,
});
