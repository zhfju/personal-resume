import { PageContainer } from '@/components/layout/PageContainer';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ExternalAction } from '@/components/ui/ActionLink';
import type { LinkDirectoryContent } from '@/content/schemas';
import { AppIcon } from '@/lib/icons';
import { resolveAssetUrl } from '@/lib/assets';
import { usePageTitle } from '@/lib/use-page-title';

export function LinkDirectory({ heading, items, emptyText, children }: LinkDirectoryContent & { children?: ReactNode }) {
  usePageTitle(heading);

  return (
    <PageContainer className="page-enter pt-8 pb-12 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageHeader title={heading} />
      {items.length === 0 ? (
        <p className="m-0 py-6 text-ink-secondary">{emptyText}</p>
      ) : (
        <ul className="m-0 list-none divide-y divide-rule border-b border-rule p-0">
          {items.map(({ name, href, description }) => (
            <li key={href}>
              <ExternalAction href={resolveAssetUrl(href)} className="directory-link group flex w-full items-center justify-between gap-5 py-6 no-underline">
                <div className="min-w-0 space-y-1 break-words">
                  <span className="block text-lg font-semibold text-ink group-hover:text-accent">{name}</span>
                  {description ? <span className="block text-sm leading-relaxed text-ink-secondary">{description}</span> : null}
                </div>
                <AppIcon name="arrow-up-right" className="size-5 shrink-0 text-muted group-hover:text-accent" />
              </ExternalAction>
            </li>
          ))}
        </ul>
      )}
      {children}
    </PageContainer>
  );
}
