import { createFileRoute } from '@tanstack/react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ExternalAction } from '@/components/ui/ActionLink';
import { CopyEmailButton } from '@/components/ui/CopyEmailButton';
import { otherContactChannels, primaryEmailChannel, profile } from '@/content';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

function ContactPage() {
  const { contact } = profile;
  const email = primaryEmailChannel;
  usePageTitle(contact.heading);

  return (
    <PageContainer className="page-enter pt-8 pb-12 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageHeader title={contact.heading} description={contact.lead} />

      {email ? (
        <section className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-b border-rule py-8 lg:py-12">
          <div className="min-w-0">
            <h2 className="m-0 flex items-center gap-2.5 text-sm font-medium text-ink-secondary">
              <AppIcon name={email.icon} className="size-4" />
              {email.label}
            </h2>
            <p className="m-0 mt-3 font-serif text-2xl font-semibold tracking-tight break-words text-ink lg:text-[clamp(2rem,3.1vw,3.6rem)] lg:leading-tight">
              {email.displayText}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {email.href ? (
              <a
                href={email.href}
                target={email.external ? '_blank' : undefined}
                rel={email.external ? 'noopener noreferrer' : undefined}
                className="contact-compose inline-flex min-h-11 items-center gap-3 font-semibold text-ink"
              >
                <svg aria-hidden="true" viewBox="0 0 64 56" className="w-14 text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                  <path className="envelope-flap" d="M5 24 32 7l27 17" />
                  <g className="envelope-letter">
                    <rect x="11" y="23" width="42" height="24" rx="2" fill="var(--theme-surface-solid)" />
                    <path d="M18 29h23m-23 5h14" opacity=".6" />
                  </g>
                  <path d="M5 24 32 39l27-15v25H5Z" fill="var(--theme-canvas)" />
                  <path d="m5 49 18-15m36 15L41 34" opacity=".65" />
                </svg>
                <span>撰寫郵件</span>
              </a>
            ) : null}
            {email.copyValue ? <CopyEmailButton email={email.copyValue} variant="ghost" /> : null}
          </div>
        </section>
      ) : null}

      {otherContactChannels.length > 0 ? (
        <ul className="m-0 grid list-none gap-x-12 p-0 lg:grid-cols-2">
          {otherContactChannels.map((channel) => {
            const details = (
              <>
                <AppIcon name={channel.icon} className="size-5 shrink-0 text-muted transition-colors duration-150 group-hover:text-ink" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink transition-colors duration-150 group-hover:text-accent">
                    {channel.label}
                  </span>
                  <span className="mt-1 block text-sm break-words text-ink-secondary">{channel.displayText}</span>
                </span>
              </>
            );

            return (
              <li key={channel.id} className="min-w-0 border-b border-rule">
                {channel.href ? (
                  <ExternalAction
                    href={channel.href}
                    external={Boolean(channel.external)}
                    className="group flex w-full items-start gap-4 py-6 no-underline"
                  >
                    {details}
                    <AppIcon name="arrow-up-right" className="size-4 shrink-0 text-muted transition-colors duration-150 group-hover:text-accent" />
                  </ExternalAction>
                ) : (
                  <div className="flex items-start gap-4 py-6">{details}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </PageContainer>
  );
}

export const Route = createFileRoute('/contact')({
  component: ContactPage,
});
