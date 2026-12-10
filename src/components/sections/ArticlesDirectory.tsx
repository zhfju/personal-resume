import {
  type ChangeEvent,
  type CompositionEvent,
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ArticleLink } from '@/components/ui/ArticleLink';
import { FilterTabs, type FilterTabItem } from '@/components/ui/FilterTabs';
import type { ArticleCategory, ArticleDirectoryContent } from '@/content/schemas';
import {
  buildArticlesSearch,
  hasActiveArticlesFilter,
  matchesArticleSearch,
  tokenizeSearchQuery,
} from '@/lib/articles-filter';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

interface ArticlesDirectoryProps extends Omit<ArticleDirectoryContent, 'categories'> {
  categories?: readonly ArticleCategory[];
  activeCategory?: string;
  searchQuery?: string;
  onFilterChange?: (next: { category: string; q: string }) => void;
}

export function ArticlesDirectory({
  heading,
  items,
  emptyText,
  allLabel,
  searchLabel,
  searchPlaceholder,
  emptySearchText,
  categories = [],
  activeCategory = 'all',
  searchQuery = '',
  onFilterChange,
}: ArticlesDirectoryProps) {
  usePageTitle(heading);

  const searchInputId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isComposingRef = useRef(false);
  const [queryInput, setQueryInput] = useState(searchQuery);

  useEffect(() => {
    if (!isComposingRef.current) {
      setQueryInput(searchQuery);
    }
  }, [searchQuery]);

  const tokens = useMemo(() => tokenizeSearchQuery(queryInput), [queryInput]);

  const searchedItems = useMemo(
    () => items.filter((article) => matchesArticleSearch(article, tokens)),
    [items, tokens],
  );

  const visibleItems = useMemo(() => {
    if (activeCategory === 'all') return searchedItems;
    return searchedItems.filter((article) => article.category === activeCategory);
  }, [activeCategory, searchedItems]);

  const tabItems = useMemo<FilterTabItem[]>(() => {
    return [
      { value: 'all', label: allLabel, count: searchedItems.length },
      ...categories.map((category) => ({
        value: category.id,
        label: category.label,
        count: searchedItems.filter((article) => article.category === category.id).length,
      })),
    ];
  }, [allLabel, categories, searchedItems]);

  const showCategoryTabs = categories.length > 0 && items.length > 0;
  const currentFilter = useMemo(
    () => buildArticlesSearch(activeCategory, queryInput),
    [activeCategory, queryInput],
  );
  const articlesFilter = hasActiveArticlesFilter(currentFilter) ? currentFilter : undefined;

  const handleCategoryChange = (nextCategory: string) => {
    onFilterChange?.({ category: nextCategory, q: queryInput });
  };

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.currentTarget.value;
    setQueryInput(nextValue);
    if (!isComposingRef.current) {
      onFilterChange?.({ category: activeCategory, q: nextValue });
    }
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
    isComposingRef.current = false;
    const committedValue = event.currentTarget.value;
    setQueryInput(committedValue);
    onFilterChange?.({ category: activeCategory, q: committedValue });
  };

  const handleClearSearch = () => {
    isComposingRef.current = false;
    setQueryInput('');
    onFilterChange?.({ category: activeCategory, q: '' });
    searchInputRef.current?.focus();
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Escape' && queryInput.length > 0) {
      event.preventDefault();
      handleClearSearch();
    }
  };

  const searchControl =
    items.length > 0 ? (
      <search className="w-full sm:w-64">
        <form
          onSubmit={(event) => event.preventDefault()}
          className="relative flex items-center border-b border-rule transition-colors duration-150 focus-within:border-accent"
        >
          <label htmlFor={searchInputId} className="sr-only">
            {searchLabel}
          </label>
          <AppIcon name="search" className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={searchInputRef}
            id={searchInputId}
            type="search"
            name="q"
            value={queryInput}
            onChange={handleSearchChange}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            onKeyDown={handleSearchKeyDown}
            placeholder={searchPlaceholder}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            className="min-h-11 w-full min-w-0 appearance-none bg-transparent py-2 pr-2 pl-2.5 text-base text-ink placeholder:text-muted/75 focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
          />
          {queryInput.length > 0 ? (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="清除搜尋文字"
              className="-mr-2 inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <AppIcon name="x" className="size-4" />
            </button>
          ) : null}
        </form>
      </search>
    ) : undefined;

  return (
    <PageContainer className="max-w-[58rem] pt-8 pb-12 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageHeader
        title={heading}
        meta={searchControl}
        className={showCategoryTabs ? 'border-b-0 pb-5 sm:pb-6' : undefined}
      />

      {showCategoryTabs ? (
        <FilterTabs
          value={activeCategory}
          onValueChange={handleCategoryChange}
          ariaLabel="依分類篩選文章"
          items={tabItems}
        />
      ) : null}

      {items.length === 0 ? (
        <p className="py-6 text-ink-secondary">{emptyText}</p>
      ) : visibleItems.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="grid justify-items-start gap-3 border-b border-rule py-10"
        >
          <p className="m-0 text-ink-secondary">{emptySearchText}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            {activeCategory !== 'all' && searchedItems.length > 0 ? (
              <button
                type="button"
                onClick={() => handleCategoryChange('all')}
                className="cursor-pointer bg-transparent p-0 text-accent underline underline-offset-4 transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                在「{allLabel}」中查看（{searchedItems.length}）
              </button>
            ) : null}
            {tokens.length > 0 ? (
              <button
                type="button"
                onClick={handleClearSearch}
                className="cursor-pointer bg-transparent p-0 text-muted underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                清除搜尋條件
              </button>
            ) : activeCategory !== 'all' ? (
              <button
                type="button"
                onClick={() => handleCategoryChange('all')}
                className="cursor-pointer bg-transparent p-0 text-muted underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                查看{allLabel}
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <ul key={activeCategory} className="articles-list divide-y divide-rule border-b border-rule">
          {visibleItems.map((article, index) => (
            <li
              key={article.slug}
              style={{ '--article-index': index } as CSSProperties}
              className="articles-row article-sweep-row relative grid items-baseline gap-x-8 gap-y-2 py-6 sm:grid-cols-[5rem_minmax(0,1fr)] sm:py-8"
            >
              <span className="font-mono text-xs text-muted tabular-nums">{article.publishedAt}</span>
              <div className="grid gap-2">
                <h2 className="font-serif text-[clamp(1.3rem,1rem+0.85vw,1.75rem)] leading-snug font-semibold text-pretty">
                  <ArticleLink article={article} inDirectory articlesFilter={articlesFilter}>
                    {article.title}
                  </ArticleLink>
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
