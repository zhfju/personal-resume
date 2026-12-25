import { createFileRoute, Link, notFound, useRouterState } from '@tanstack/react-router';
import { ArticlePartsViewer } from '@/components/articles/ArticlePartsViewer';
import { ArticleSectionRenderer } from '@/components/articles/ArticleSectionRenderer';
import { InlineRichText } from '@/components/articles/InlineRichText';
import { PageContainer } from '@/components/layout/PageContainer';
import { ArticleLink } from '@/components/ui/ArticleLink';
import { getAdjacentArticles, getArticleBySlug } from '@/content';
import { readArticlesFilterFromState } from '@/lib/articles-filter';
import { resolveAssetUrl } from '@/lib/assets';
import { AppIcon } from '@/lib/icons';
import { useOgImage, usePageTitle } from '@/lib/use-page-title';

function ArticleNotFound() {
  usePageTitle('找不到文章');

  return (
    <PageContainer className="py-20 sm:py-28">
      <div className="grid max-w-xl justify-items-start gap-5 border-t border-rule pt-8">
        <p className="font-mono text-xs text-muted">404</p>
        <h1 className="font-serif text-3xl font-bold">找不到這篇文章</h1>
        <p className="text-ink-secondary">這篇文章可能尚未公開或網址有誤。</p>
        <Link to="/articles" className="article-link underline">返回文章列表</Link>
      </div>
    </PageContainer>
  );
}

function ArticleDetailPage() {
  const { article, adjacent } = Route.useLoaderData();
  const articlesFilter = useRouterState({
    select: (state) => readArticlesFilterFromState(state.location.state),
  });
  usePageTitle(article.title);
  useOgImage(`og/article-${article.slug}.png`);

  return (
    <PageContainer className="article-page mx-auto max-w-[41rem] pt-5 pb-12 sm:pt-8 lg:pt-12">
      <Link
        to="/articles"
        search={articlesFilter ?? {}}
        viewTransition
        className="article-back article-link inline-flex min-h-11 items-center gap-2 text-sm text-muted"
      >
        <AppIcon name="arrow-left" className="size-4" />
        <span className="article-link-text">返回文章列表</span>
      </Link>

      <article className="article-reader mt-6 min-w-0 sm:mt-9">
        <header className="grid grid-cols-[minmax(0,1fr)] gap-4 border-b border-rule pb-6 sm:gap-5 sm:pb-8">
          <h1 style={{ viewTransitionName: `var(--article-heading-${article.slug}, none)` }} className="w-fit [view-transition-class:article-heading] font-serif text-[clamp(1.85rem,1.3rem+1.75vw,2.85rem)] leading-[1.32] font-semibold tracking-tight text-balance">
            {article.title}
          </h1>
          <p className="text-[1.05rem] leading-[1.8] text-pretty text-ink-secondary sm:text-lg">
            {article.summary}
          </p>
          <div className="flex flex-wrap items-baseline gap-x-4 text-xs text-muted tabular-nums">
            <span>{article.publishedAt}</span>
            <span>{article.readingTime}</span>
          </div>
        </header>

        <div key={article.slug} className="article-reader-body grid min-w-0 grid-cols-[minmax(0,1fr)] gap-[1.45em] pt-7 text-base leading-[1.95] sm:pt-9 sm:text-[1.1rem]">
          {article.callout && (
            <blockquote className="my-2 min-w-0 border-l-2 border-rule pl-5 font-serif text-[1.05em] leading-[1.75] text-pretty text-ink-secondary sm:pl-6">
              <InlineRichText text={article.callout} />
            </blockquote>
          )}
          {article.paragraphs.map((paragraph, index) => (
            <p key={index} className="min-w-0">
              <InlineRichText text={paragraph} />
            </p>
          ))}
          {article.parts.length > 0 && (
            <ArticlePartsViewer key={article.slug} parts={article.parts} />
          )}
          {article.sections.map((section, sectionIndex) => (
            <section key={sectionIndex} className="mt-3 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-[1em] border-t border-rule pt-6">
              <h2 className="font-serif text-[1.28em] leading-snug font-semibold text-ink">
                {section.heading}
              </h2>
              <ArticleSectionRenderer
                paragraphs={section.paragraphs}
                blocks={section.blocks ?? []}
              />
            </section>
          ))}
        </div>

        {article.attachments.length > 0 && (
          <section aria-label="附件下載" className="mt-10 border-t border-rule pt-7">
            <div className="mb-4 flex items-center gap-2 text-xs tracking-wider text-muted uppercase">
              <AppIcon name="file-text" className="size-3.5" />
              <span>相關檔案下載</span>
            </div>
            <ul className="divide-y divide-rule border-y border-rule">
              {article.attachments.map((attachment, index) => (
                <li key={`${attachment.href}-${index}`}>
                  <a
                    href={resolveAssetUrl(attachment.href)}
                    download
                    className="article-sweep-row group relative flex min-h-12 items-center justify-between gap-4 py-3 text-sm transition-colors hover:text-ink"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      {attachment.group && (
                        <span className="shrink-0 font-mono text-[11px] text-muted uppercase">
                          {attachment.group}
                        </span>
                      )}
                      <span className="truncate font-medium text-ink-secondary group-hover:text-ink">
                        {attachment.label}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 font-mono text-xs text-muted group-hover:text-accent">
                      {attachment.format && <span className="uppercase">{attachment.format}</span>}
                      <AppIcon name="download" className="size-4" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

      </article>

      {(adjacent.prev || adjacent.next) && (
        <nav aria-label="文章導覽" className="mt-8 grid divide-y divide-rule border-y border-rule">
          {([['上一篇', adjacent.prev], ['下一篇', adjacent.next]] as const).map(([label, item]) =>
            item ? (
              <div key={label} className="article-sweep-row relative grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-5 py-4 sm:gap-x-8">
                <span className="text-xs text-muted">{label}</span>
                <div className="font-serif text-lg leading-relaxed">
                  <ArticleLink article={item} articlesFilter={articlesFilter}>{item.title}</ArticleLink>
                </div>
              </div>
            ) : null,
          )}
        </nav>
      )}
    </PageContainer>
  );
}

export const Route = createFileRoute('/articles/$slug')({
  loader: ({ params }) => {
    const article = getArticleBySlug(params.slug);
    if (!article) throw notFound();
    return { article, adjacent: getAdjacentArticles(params.slug) };
  },
  component: ArticleDetailPage,
  notFoundComponent: ArticleNotFound,
});
