import type { ArticleItem } from '@/content/schemas';

export interface ArticlesSearch {
  category?: string;
  q?: string;
}

export function normalizeArticlesSearch(
  raw: Record<string, unknown>,
  validCategoryIds: ReadonlySet<string>,
): ArticlesSearch {
  const rawCategory = typeof raw.category === 'string' ? raw.category.trim() : '';
  const category =
    rawCategory && rawCategory !== 'all' && validCategoryIds.has(rawCategory)
      ? rawCategory
      : undefined;

  const rawQuery = typeof raw.q === 'string' ? raw.q.trim() : '';
  const q = rawQuery ? rawQuery : undefined;

  return {
    ...(category ? { category } : {}),
    ...(q ? { q } : {}),
  };
}

export function buildArticlesSearch(category: string, query: string): ArticlesSearch {
  const trimmedCategory = category.trim();
  const trimmedQuery = query.trim();

  return {
    ...(trimmedCategory && trimmedCategory !== 'all' ? { category: trimmedCategory } : {}),
    ...(trimmedQuery ? { q: trimmedQuery } : {}),
  };
}

export function hasActiveArticlesFilter(filter?: ArticlesSearch): boolean {
  return Boolean(filter?.category || filter?.q);
}

export function readArticlesFilterFromState(state: unknown): ArticlesSearch | undefined {
  if (typeof state !== 'object' || state === null || !('articlesFilter' in state)) {
    return undefined;
  }
  const candidate = (state as { articlesFilter?: unknown }).articlesFilter;
  if (typeof candidate !== 'object' || candidate === null) return undefined;
  const raw = candidate as Record<string, unknown>;
  const category = typeof raw.category === 'string' && raw.category ? raw.category : undefined;
  const q = typeof raw.q === 'string' && raw.q ? raw.q : undefined;
  if (!category && !q) return undefined;
  return { ...(category ? { category } : {}), ...(q ? { q } : {}) };
}

export function tokenizeSearchQuery(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function matchesArticleSearch(
  article: Pick<ArticleItem, 'title' | 'summary' | 'tags' | 'publishedAt'>,
  tokens: readonly string[],
): boolean {
  if (tokens.length === 0) return true;
  const haystack = [article.title, article.summary, ...article.tags, article.publishedAt]
    .join('\n')
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}
