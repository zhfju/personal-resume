import { Collapsible } from '@base-ui/react/collapsible';
import { ChevronDown } from 'lucide-react';
import { InlineRichText } from '@/components/articles/InlineRichText';
import type { ArticleBlock } from '@/content/schemas';

type CollapsibleBlock = Extract<ArticleBlock, { type: 'collapsible' }>;

export function ArticleCollapsibleBlock({
  title,
  summary,
  defaultOpen,
  items,
  text,
}: CollapsibleBlock) {
  const countLabel = summary ?? (items ? `${items.length} 項` : undefined);

  return (
    <Collapsible.Root
      defaultOpen={defaultOpen}
      className="my-1 min-w-0 max-w-full border-y border-rule bg-surface-subtle/40"
    >
      <Collapsible.Trigger className="group flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-subtle/80 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent">
        <span className="min-w-0 text-sm font-medium text-ink-secondary transition-colors group-hover:text-ink group-data-[panel-open]:text-ink">
          {title}
        </span>
        <span className="flex shrink-0 items-center gap-2.5 font-mono text-xs text-muted tabular-nums">
          {countLabel ? <span>{countLabel}</span> : null}
          <ChevronDown
            className="size-4 transition-transform duration-200 ease-[var(--ease-out-strong)] group-hover:text-ink group-data-[panel-open]:rotate-180"
            aria-hidden="true"
          />
        </span>
      </Collapsible.Trigger>

      <Collapsible.Panel className="overflow-hidden h-[var(--collapsible-panel-height)] motion-safe:transition-[height,opacity] motion-safe:duration-200 motion-safe:ease-[var(--ease-out-strong)] data-[starting-style]:h-0 data-[starting-style]:opacity-0 data-[ending-style]:h-0 data-[ending-style]:opacity-0">
        <div className="select-text [&_*]:select-text grid gap-3 border-t border-rule px-3.5 py-3.5 sm:px-4">
          {text ? (
            <p className="m-0 min-w-0 text-[0.94rem] leading-[1.8] text-ink-secondary">
              <InlineRichText text={text} />
            </p>
          ) : null}
          {items && items.length > 0 ? (
            <ul className="m-0 grid min-w-0 list-none grid-cols-1 gap-x-5 gap-y-1.5 p-0 font-mono text-xs leading-relaxed text-ink-secondary sm:grid-cols-2">
              {items.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex min-w-0 items-baseline gap-2 py-0.5 break-words"
                >
                  <span className="shrink-0 text-[11px] text-muted/75 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
