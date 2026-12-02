import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ArticleLink } from '@/components/ui/ArticleLink';
import type { ArticleDirectoryContent } from '@/content/schemas';
import { usePageTitle } from '@/lib/use-page-title';

export function ArticlesDirectory({ heading, items, emptyText }: ArticleDirectoryContent) {
  usePageTitle(heading);

  return (
    <PageContainer className="max-w-[58rem] pt-8 pb-12 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageHeader title={heading} />

      {items.length === 0 ? (
        <p className="py-6 text-ink-secondary">{emptyText}</p>
      ) : (
        <ul className="articles-list divide-y divide-rule border-b border-rule">
          {items.map((article) => (
            <li key={article.slug} className="articles-row article-sweep-row relative grid items-baseline gap-x-8 gap-y-2 py-6 sm:grid-cols-[5rem_minmax(0,1fr)] sm:py-8">
              <span className="font-mono text-xs text-muted tabular-nums">{article.publishedAt}</span>
              <div className="grid gap-2">
                <h2 className="font-serif text-[clamp(1.3rem,1rem+0.85vw,1.75rem)] leading-snug font-semibold text-pretty">
                  <ArticleLink article={article} inDirectory>{article.title}</ArticleLink>
                </h2>
                <p className="max-w-[40rem] text-[0.95rem] leading-[1.8] text-pretty text-ink-secondary">
                  {article.summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
