import { createFileRoute } from '@tanstack/react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { GiscusBoard, isGiscusConfigured } from '@/components/sections/GiscusBoard';
import { guestbook } from '@/content';
import { usePageTitle } from '@/lib/use-page-title';

function GuestbookPage() {
  usePageTitle('留言板');

  const configured = isGiscusConfigured(guestbook.giscus);

  return (
    <div className="pt-8 pb-16 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageContainer className="space-y-14 sm:space-y-16">
        <PageHeader
          title={guestbook.heading}
          subtitle={guestbook.subtitle}
          description={guestbook.description}
          meta={
            <span className="font-mono text-xs text-muted">
              {configured ? 'Giscus · Discussions' : 'GitHub Discussions'}
            </span>
          }
        />

        <section className="grid grid-cols-1 gap-8 xl:grid-cols-12 xl:gap-10">
          <div className="space-y-5 xl:col-span-4">
            <div className="space-y-4 xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">留言須知</h2>

              {guestbook.prompt ? (
                <p className="m-0 text-sm leading-relaxed text-ink-secondary">{guestbook.prompt}</p>
              ) : null}

              {guestbook.guidelines.length > 0 ? (
                <ul className="m-0 list-none space-y-2.5 border-t border-rule pt-4 pl-0 text-sm leading-[1.75] text-ink-secondary">
                  {guestbook.guidelines.map((line) => (
                    <li key={line} className="flex items-baseline gap-2.5">
                      <span
                        aria-hidden="true"
                        className="shrink-0 font-mono text-xs text-muted/70"
                      >
                        —
                      </span>
                      <span className="min-w-0 text-pretty">{line}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div className="xl:col-span-8">
            <GiscusBoard config={guestbook.giscus} setupNotice={guestbook.setupNotice} />
          </div>
        </section>
      </PageContainer>
    </div>
  );
}

export const Route = createFileRoute('/guestbook')({
  component: GuestbookPage,
});
