import { createFileRoute } from '@tanstack/react-router';
import { ArticlesDirectory } from '@/components/sections/ArticlesDirectory';
import { articleCategories, site } from '@/content';
import { buildArticlesSearch, normalizeArticlesSearch } from '@/lib/articles-filter';

const validCategoryIds = new Set(articleCategories.map((category) => category.id));

function ArticlesIndexPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const activeCategory = search.category ?? 'all';
  const searchQuery = search.q ?? '';

  const handleFilterChange = ({ category, q }: { category: string; q: string }) => {
    void navigate({
      search: buildArticlesSearch(category, q),
      replace: true,
      resetScroll: false,
      viewTransition: false,
    });
  };

  return (
    <ArticlesDirectory
      {...site.articles}
      categories={articleCategories}
      activeCategory={activeCategory}
      searchQuery={searchQuery}
      onFilterChange={handleFilterChange}
    />
  );
}

export const Route = createFileRoute('/articles/')({
  validateSearch: (search) => normalizeArticlesSearch(search, validCategoryIds),
  component: ArticlesIndexPage,
});
