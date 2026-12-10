import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { ArticleItem } from '@/content/schemas';
import type { ArticlesSearch } from '@/lib/articles-filter';
import { AppIcon } from '@/lib/icons';

export function ArticleLink({
  article,
  children,
  inDirectory = false,
  articlesFilter,
}: {
  article: ArticleItem;
  children: ReactNode;
  inDirectory?: boolean;
  articlesFilter?: ArticlesSearch;
}) {
  if (article.href) {
    return (
      <a className="article-link article-title-link" href={article.href} target="_blank" rel="noopener noreferrer">
        <span className="article-link-text">{children}</span>
        <AppIcon name="arrow-up-right" className="size-[0.75em]" />
        <span className="sr-only">（另開分頁）</span>
      </a>
    );
  }

  return (
    <Link
      className="article-link article-title-link"
      to="/articles/$slug"
      params={{ slug: article.slug }}
      state={(prev) => ({ ...prev, articlesFilter })}
      viewTransition={inDirectory}
    >
      <span
        className="article-link-text inline-block [view-transition-class:article-heading]"
        style={inDirectory ? { viewTransitionName: `var(--article-heading-${article.slug}, none)` } : undefined}
      >{children}</span>
      <AppIcon name="arrow-right" className="size-[0.7em] text-muted" />
    </Link>
  );
}
