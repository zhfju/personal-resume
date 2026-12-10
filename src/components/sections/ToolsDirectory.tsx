import { lazy, Suspense, useState, type CSSProperties } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ToolParallaxStage } from '@/components/sections/ToolParallaxStage';
import { useAppToast } from '@/components/ui/ToastProvider';
import type { ToolItem, ToolsDirectoryContent } from '@/content/schemas';
import { resolveAssetUrl } from '@/lib/assets';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

const LazyToolInteractiveModal = lazy(() => import('./ToolInteractiveModal'));

function ModalSuspenseBackdrop() {
  return (
    <div
      role="status"
      aria-label="正在載入互動視窗"
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim backdrop-blur-xs"
    >
      <div className="flex items-center gap-2.5 rounded-xl border border-rule bg-[#10131D]/92 px-4 py-2.5 text-xs text-ink-secondary shadow-xl">
        <span className="size-4 animate-spin rounded-full border-2 border-rule border-t-accent" />
        <span>載入互動展示…</span>
      </div>
    </div>
  );
}

export function ToolsDirectory({ heading, description, items, emptyText }: ToolsDirectoryContent) {
  usePageTitle(heading);
  const toast = useAppToast();
  const [selectedTool, setSelectedTool] = useState<ToolItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleOpenTool = (tool: ToolItem) => {
    setSelectedTool(tool);
    setModalOpen(true);
  };

  const handleDownloadNotify = (tool: ToolItem) => {
    toast.add({
      title: '開始下載套件',
      description: `${tool.download.fileName}（${tool.download.sizeLabel}）`,
    });
  };

  return (
    <PageContainer className="page-enter pt-8 pb-12 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageHeader title={heading} description={description} />

      {items.length === 0 ? (
        <p className="m-0 py-8 text-ink-secondary">{emptyText}</p>
      ) : (
        <div className="grid grid-cols-1 gap-x-12 gap-y-12 pt-8 md:grid-cols-2 lg:gap-x-14 lg:pt-10">
          {items.map((tool, index) => {
            const cueLabel =
              tool.interactiveCue ??
              (tool.interactiveMode === 'live-whiteboard'
                ? '點擊試畫白板'
                : tool.interactiveMode === 'live-studio'
                  ? '點擊體驗工作台'
                  : '點擊比較開啟前後');

            return (
              <article
                key={tool.slug}
                style={{ '--tool-stagger': index } as CSSProperties}
                className="tool-card-enter flex flex-col gap-5"
              >
                <button
                  type="button"
                  onClick={() => handleOpenTool(tool)}
                  aria-label={`開啟 ${tool.title} 互動體驗`}
                  className="group/card flex cursor-pointer flex-col gap-5 border-0 bg-transparent p-0 text-left transition-transform duration-150 ease-[var(--ease-out-strong)] active:scale-[0.985]"
                >
                  <ToolParallaxStage
                    src={tool.media.src}
                    width={tool.media.width}
                    height={tool.media.height}
                    alt={tool.media.alt}
                    cueLabel={cueLabel}
                  />

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="m-0 font-mono text-xs text-muted tabular-nums">
                      {[tool.category, tool.version].filter(Boolean).join(' · ')}
                    </p>

                    <h2 className="m-0 font-serif text-xl font-semibold tracking-tight text-ink transition-colors duration-150 group-hover/card:text-accent sm:text-2xl">
                      {tool.title}
                    </h2>

                    <p className="m-0 text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                      {tool.summary}
                    </p>
                  </div>
                </button>

                <footer className="mt-auto flex items-center justify-between gap-4 border-t border-rule/60 pt-3.5">
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {[tool.download.format, tool.download.sizeLabel].join(' · ')}
                  </span>

                  <a
                    href={resolveAssetUrl(tool.download.href)}
                    download={tool.download.fileName}
                    onClick={() => handleDownloadNotify(tool)}
                    className="group/dl inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-accent/35 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent no-underline transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-strong)] hover:border-accent/65 hover:bg-accent hover:text-on-accent active:scale-[0.97]"
                  >
                    <AppIcon
                      name="download"
                      className="size-3.5 transition-transform duration-150 ease-[var(--ease-out-strong)] group-hover/dl:translate-y-0.5"
                    />
                    <span>{tool.download.label}</span>
                  </a>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {selectedTool ? (
        <Suspense fallback={modalOpen ? <ModalSuspenseBackdrop /> : null}>
          <LazyToolInteractiveModal
            tool={selectedTool}
            open={modalOpen}
            onOpenChange={setModalOpen}
          />
        </Suspense>
      ) : null}
    </PageContainer>
  );
}
