import { Tabs } from '@base-ui/react/tabs';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import { scrollSelectedTabIntoView } from '@/lib/scroll-tab';

export interface FilterTabItem {
  value: string;
  label: string;
  count?: number;
}

interface FilterTabsProps {
  value: string;
  onValueChange: (value: string) => void;
  ariaLabel: string;
  items: readonly FilterTabItem[];
  className?: string;
}

export function FilterTabs({
  value,
  onValueChange,
  ariaLabel,
  items,
  className,
}: FilterTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollSelectedTabIntoView(listRef.current);
  }, [value]);

  return (
    <Tabs.Root
      value={value}
      onValueChange={(nextValue) => onValueChange(String(nextValue))}
      className={className}
    >
      <Tabs.List
        ref={listRef}
        aria-label={ariaLabel}
        className="relative flex flex-nowrap gap-6 overflow-x-auto border-b border-rule [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <Tabs.Tab
            key={item.value}
            value={item.value}
            className={cn(
              'relative inline-flex min-h-11 flex-none cursor-pointer items-center gap-1.5 pb-2.5 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink',
              'aria-selected:text-ink',
            )}
          >
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span className="font-mono text-xs text-muted/75 tabular-nums">{item.count}</span>
            ) : null}
          </Tabs.Tab>
        ))}
        <Tabs.Indicator className="pointer-events-none absolute bottom-0 left-0 h-0.5 w-[var(--active-tab-width)] translate-x-[var(--active-tab-left)] bg-ink transition-[transform,width] duration-200 ease-[var(--ease-out-strong)]" />
      </Tabs.List>
    </Tabs.Root>
  );
}
