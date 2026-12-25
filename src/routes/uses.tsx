import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs, type FilterTabItem } from '@/components/ui/FilterTabs';
import { uses } from '@/content';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

const ALL_CATEGORY = 'all';

function UsesPage() {
  usePageTitle('裝備與工具');

  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORY);

  const tabItems = useMemo<FilterTabItem[]>(() => {
    const counts = new Map<string, number>();
    for (const item of uses.items) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return [
      {
        value: ALL_CATEGORY,
        label: uses.allLabel,
        count: uses.items.length,
      },
      ...uses.categories.map((category) => ({
        value: category.id,
        label: category.label,
        count: counts.get(category.id) ?? 0,
      })),
    ];
  }, []);

  const visibleGroups = useMemo(() => {
    const categoriesToShow =
      activeCategory === ALL_CATEGORY
        ? uses.categories
        : uses.categories.filter((category) => category.id === activeCategory);

    return categoriesToShow
      .map((category) => ({
        category,
        items: uses.items.filter((item) => item.category === category.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeCategory]);

  return (
    <div className="pt-8 pb-16 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageContainer className="space-y-12 sm:space-y-14">
        <PageHeader
          title={uses.heading}
          subtitle={uses.subtitle}
          description={uses.description}
          meta={
            <div className="flex flex-col items-start gap-1 text-left sm:items-end sm:text-right">
              <span className="font-mono text-xs text-ink-secondary tabular-nums">
                {uses.items.length} 項規格
              </span>
              {uses.updatedAt ? (
                <span className="font-mono text-xs text-muted tabular-nums">
                  更新於 {uses.updatedAt}
                </span>
              ) : null}
            </div>
          }
        />

        <FilterTabs
          value={activeCategory}
          onValueChange={setActiveCategory}
          ariaLabel="裝備與工具分類篩選"
          items={tabItems}
        />

        <div className="space-y-14 sm:space-y-16">
          {visibleGroups.map(({ category, items }, groupIndex) => (
            <section
              key={category.id}
              className={cn(
                'grid grid-cols-1 gap-6 xl:grid-cols-12 xl:gap-10',
                groupIndex > 0 && 'border-t border-rule pt-12 sm:pt-14',
              )}
            >
              <div className="space-y-2 xl:col-span-4">
                <div className="space-y-2 xl:sticky xl:top-10">
                  <div className="flex items-baseline justify-between gap-2 xl:block xl:space-y-1">
                    <h2 className="m-0 font-serif text-2xl font-bold text-ink">{category.label}</h2>
                    <span className="font-mono text-xs text-muted tabular-nums">
                      {items.length} items
                    </span>
                  </div>
                  {category.description ? (
                    <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                      {category.description}
                    </p>
                  ) : null}
                </div>
              </div>

              <dl className="m-0 divide-y divide-rule xl:col-span-8">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 gap-2 py-5 first:pt-0 last:pb-0 sm:grid-cols-[13.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-8"
                  >
                    <dt className="space-y-1">
                      {item.href ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex items-baseline gap-1.5 text-sm font-semibold text-ink no-underline transition-colors duration-150 hover:text-accent sm:text-[15px]"
                        >
                          <span>{item.name}</span>
                          <AppIcon
                            name="arrow-up-right"
                            className="size-3.5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                          />
                        </a>
                      ) : (
                        <span className="text-sm font-semibold text-ink sm:text-[15px]">
                          {item.name}
                        </span>
                      )}
                      {item.spec ? (
                        <p className="m-0 font-mono text-xs text-accent">{item.spec}</p>
                      ) : null}
                    </dt>

                    <dd className="m-0 space-y-2">
                      <p className="m-0 max-w-[60ch] text-sm leading-[1.8] text-pretty text-ink-secondary">
                        {item.description}
                      </p>
                      {item.note ? (
                        <p className="m-0 max-w-[60ch] text-xs leading-relaxed text-muted">
                          {item.note}
                        </p>
                      ) : null}
                      {item.tags.length > 0 ? (
                        <p className="m-0 font-mono text-[11px] text-muted/85">
                          {item.tags.join(' · ')}
                        </p>
                      ) : null}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </PageContainer>
    </div>
  );
}

export const Route = createFileRoute('/uses')({
  component: UsesPage,
});
