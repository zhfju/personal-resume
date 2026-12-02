import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { ArticleLink } from '@/components/ui/ArticleLink';
import { getAdjacentArticles, getArticleBySlug } from '@/content';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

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
  usePageTitle(article.title);

  return (
    <PageContainer className="article-page mx-auto max-w-[41rem] pt-5 pb-12 sm:pt-8 lg:pt-12">
      <Link to="/articles" viewTransition className="article-back article-link inline-flex min-h-11 items-center gap-2 text-sm text-muted">
        <AppIcon name="arrow-left" className="size-4" />
        <span className="article-link-text">返回文章列表</span>
      </Link>

      <article className="article-reader mt-6 sm:mt-9">
        <header className="grid gap-4 border-b border-rule pb-6 sm:gap-5 sm:pb-8">
          <h1 style={{ viewTransitionName: `article-${article.slug}` }} className="w-fit [view-transition-class:article-heading] font-serif text-[clamp(1.85rem,1.3rem+1.75vw,2.85rem)] leading-[1.32] font-semibold tracking-tight text-balance">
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

        <div key={article.slug} className="article-reader-body grid gap-[1.45em] pt-7 text-base leading-[1.95] sm:pt-9 sm:text-[1.1rem]">
          {article.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          {article.callout && (
            <blockquote className="my-2 border-l-2 border-rule pl-5 font-serif text-[1.12em] leading-[1.75] text-pretty sm:pl-6">
              {article.callout}
            </blockquote>
          )}
        </div>

      </article>

      {(adjacent.prev || adjacent.next) && (
        <nav aria-label="文章導覽" className="mt-8 grid divide-y divide-rule border-y border-rule">
          {([['上一篇', adjacent.prev], ['下一篇', adjacent.next]] as const).map(([label, item]) =>
            item ? (
              <div key={label} className="article-sweep-row relative grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-5 py-4 sm:gap-x-8">
                <span className="text-xs text-muted">{label}</span>
                <div className="font-serif text-lg leading-relaxed">
                  <ArticleLink article={item}>{item.title}</ArticleLink>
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
