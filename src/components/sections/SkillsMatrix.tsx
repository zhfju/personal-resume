import { useMemo, useState } from 'react';
import { ExternalAction } from '@/components/ui/ActionLink';
import { FilterTabs, type FilterTabItem } from '@/components/ui/FilterTabs';
import { skills } from '@/content';
import { AppIcon } from '@/lib/icons';

export function SkillsMatrix() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const tabItems = useMemo<FilterTabItem[]>(() => {
    return [
      { value: 'all', label: skills.allLabel, count: skills.items.length },
      ...skills.categories.map((category) => ({
        value: category.id,
        label: category.label,
        count: skills.items.filter((item) => item.category === category.id).length,
      })),
    ];
  }, []);

  const visibleGroups = useMemo(() => {
    const targetCategories =
      selectedCategory === 'all'
        ? skills.categories
        : skills.categories.filter((category) => category.id === selectedCategory);

    return targetCategories
      .map((category) => ({
        category,
        items: skills.items.filter((item) => item.category === category.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [selectedCategory]);

  return (
    <div>
      <FilterTabs
        value={selectedCategory}
        onValueChange={setSelectedCategory}
        ariaLabel="依領域篩選技能與工具"
        items={tabItems}
      />

      <div key={selectedCategory} className="skills-results divide-y divide-rule border-b border-rule" aria-live="polite">
        {visibleGroups.map(({ category, items }) => (
          <div
            key={category.id}
            className="skills-group grid grid-cols-1 gap-4 py-5 sm:grid-cols-12 sm:items-start sm:gap-6 sm:py-6"
          >
            <h3 className="m-0 pt-1 text-xs font-medium tracking-wide text-muted sm:col-span-3 sm:text-sm">
              {category.label}
            </h3>

            <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-4 pl-0 sm:col-span-9 md:grid-cols-3 lg:grid-cols-4">
              {items.map((skill) => {
                const iconTile = (
                  <span
                    className="skill-icon-tile flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-ink-secondary ring-1 ring-rule/70 transition-[color,border-color,transform] duration-150 ease-[var(--ease-out-strong)]"
                    aria-hidden="true"
                  >
                    <AppIcon name={skill.icon} className="size-4" />
                  </span>
                );

                return (
                  <li key={skill.id} className="min-w-0">
                    {skill.url ? (
                      <ExternalAction
                        href={skill.url}
                        className="skill-item group flex max-w-full items-center gap-2.5 text-sm font-medium text-ink no-underline transition-colors duration-150 hover:text-accent"
                      >
                        {iconTile}
                        <span className="min-w-0 truncate">{skill.name}</span>
                        <AppIcon
                          name="arrow-up-right"
                          className="skill-ext-arrow size-3 shrink-0 text-muted transition-[transform,color] duration-150 ease-[var(--ease-out-strong)] group-hover:text-accent"
                        />
                      </ExternalAction>
                    ) : (
                      <div className="skill-item flex items-center gap-2.5">
                        {iconTile}
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-medium text-ink">
                            {skill.name}
                          </span>
                          {skill.note ? (
                            <span className="block truncate text-xs text-muted">{skill.note}</span>
                          ) : null}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
