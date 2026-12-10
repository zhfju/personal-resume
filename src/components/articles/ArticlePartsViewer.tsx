import { Tabs } from '@base-ui/react/tabs';
import { useEffect, useRef, useState } from 'react';
import { ArticleSectionRenderer } from '@/components/articles/ArticleSectionRenderer';
import { InlineRichText } from '@/components/articles/InlineRichText';
import type { ArticlePart } from '@/content/schemas';
import { AppIcon } from '@/lib/icons';
import { scrollSelectedTabIntoView } from '@/lib/scroll-tab';

interface ArticlePartsViewerProps {
  parts: readonly ArticlePart[];
}

function getInitialPartId(parts: readonly ArticlePart[]): string {
  if (typeof window !== 'undefined' && window.location.hash.length > 1) {
    const hashId = window.location.hash.slice(1);
    if (parts.some((part) => part.id === hashId)) {
      return hashId;
    }
  }
  return parts[0]?.id ?? '';
}

export function ArticlePartsViewer({ parts }: ArticlePartsViewerProps) {
  const [activePartId, setActivePartId] = useState(() => getInitialPartId(parts));
  const containerRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollSelectedTabIntoView(listRef.current);
  }, [activePartId]);

  if (parts.length === 0) return null;

  const resolvedIndex = Math.max(
    0,
    parts.findIndex((part) => part.id === activePartId),
  );
  const activePart = parts[resolvedIndex]!;
  const prevPart = resolvedIndex > 0 ? parts[resolvedIndex - 1] : undefined;
  const nextPart = resolvedIndex < parts.length - 1 ? parts[resolvedIndex + 1] : undefined;

  const handlePartChange = (nextId: string, fromBottomNav = false) => {
    setActivePartId(nextId);

    if (fromBottomNav) {
      const container = containerRef.current;
      if (container && container.getBoundingClientRect().top < 72) {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        container.scrollIntoView({
          block: 'start',
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
      window.requestAnimationFrame(() => {
        panelRef.current?.focus({ preventScroll: true });
      });
    }
  };

  return (
    <section
      ref={containerRef}
      aria-label="文章分段切換"
      className="mt-2 grid min-w-0 scroll-mt-20 grid-cols-[minmax(0,1fr)] gap-5 border-t border-rule pt-7 lg:scroll-mt-8"
    >
      <Tabs.Root
        value={activePart.id}
        onValueChange={(nextValue) => handlePartChange(String(nextValue))}
        className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5"
      >
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-xs text-muted tabular-nums">
              Part {String(resolvedIndex + 1).padStart(2, '0')} / {String(parts.length).padStart(2, '0')}
            </span>
          </div>

          <Tabs.List
            ref={listRef}
            aria-label="切換文章不同區塊"
            className="relative flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {parts.map((part, index) => (
              <Tabs.Tab
                key={part.id}
                value={part.id}
                className="relative inline-flex min-h-11 flex-none cursor-pointer items-center gap-1.5 rounded-lg border border-rule bg-transparent px-3 py-2 text-sm font-medium text-ink-secondary transition-[border-color,background-color,color] duration-150 ease-[var(--ease-out-strong)] hover:border-[var(--glass-border-hover)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-selected:border-accent/55 aria-selected:bg-accent-soft aria-selected:text-ink after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:border-b-2 after:border-accent after:opacity-0 aria-selected:after:opacity-100"
              >
                <span className="font-mono text-xs text-muted tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{part.label}</span>
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </div>

        <Tabs.Panel
          key={activePart.id}
          ref={panelRef}
          value={activePart.id}
          tabIndex={-1}
          className="article-part-panel grid min-w-0 grid-cols-[minmax(0,1fr)] gap-[1.35em] border-t border-rule pt-6 focus:outline-none"
        >
          <header className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
            <h2 className="m-0 font-serif text-[1.3em] leading-snug font-semibold text-balance text-ink">
              {activePart.title}
            </h2>
            {activePart.summary ? (
              <p className="m-0 text-[0.95em] leading-[1.75] text-pretty text-ink-secondary">
                <InlineRichText text={activePart.summary} />
              </p>
            ) : null}
          </header>

          <ArticleSectionRenderer
            paragraphs={activePart.paragraphs}
            blocks={activePart.blocks}
          />

          {activePart.sections.map((section, sectionIndex) => (
            <section
              key={sectionIndex}
              className="mt-1 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-[1em] border-t border-rule pt-5"
            >
              <h3 className="m-0 font-serif text-[1.12em] leading-snug font-semibold text-ink">
                <InlineRichText text={section.heading} />
              </h3>
              <ArticleSectionRenderer
                paragraphs={section.paragraphs}
                blocks={section.blocks}
              />
            </section>
          ))}

          {(prevPart || nextPart) && (
            <div className="mt-2 grid grid-cols-1 gap-3 border-t border-rule pt-5 sm:grid-cols-2">
              <div>
                {prevPart ? (
                  <button
                    type="button"
                    onClick={() => handlePartChange(prevPart.id, true)}
                    className="group inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-left text-sm text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    <AppIcon
                      name="arrow-left"
                      className="size-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-1"
                    />
                    <span className="truncate">上一個區塊：{prevPart.label}</span>
                  </button>
                ) : null}
              </div>

              <div className="sm:justify-self-end">
                {nextPart ? (
                  <button
                    type="button"
                    onClick={() => handlePartChange(nextPart.id, true)}
                    className="group inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-right text-sm text-ink-secondary transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    <span className="truncate">下一個區塊：{nextPart.label}</span>
                    <AppIcon
                      name="arrow-right"
                      className="size-4 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-1 group-hover:text-accent"
                    />
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </Tabs.Panel>
      </Tabs.Root>
    </section>
  );
}
