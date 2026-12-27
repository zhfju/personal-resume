import { openCommandPalette } from '@/components/command/events';
import { PageContainer } from '@/components/layout/PageContainer';
import { openTerminalOverlay } from '@/components/terminal/events';
import { site } from '@/content';
import type { SiteCounterStats } from '@/lib/use-site-counter';

function formatCount(value: number | null, ready: boolean): string {
  if (value !== null) {
    return value.toLocaleString('en-US');
  }
  return ready ? '—' : '···';
}

interface SiteFooterProps {
  stats: SiteCounterStats;
}

export function SiteFooter({ stats }: SiteFooterProps) {
  const counter = site.footer.counter;

  return (
    <footer className="mt-20 border-t border-rule py-7">
      <PageContainer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 text-xs text-muted">
        <nav aria-label="頁尾延伸入口" className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label="開啟指令面板（快捷鍵 Ctrl+K）"
              className="inline-flex cursor-pointer items-center gap-1.5 bg-transparent p-0 text-xs text-muted transition-colors duration-150 hover:text-ink"
            >
              <kbd className="rounded border border-rule px-1.5 py-0.5 font-mono text-[10px] leading-none text-ink-secondary">
                Ctrl+K
              </kbd>
              <span>指令</span>
            </button>
            <button
              type="button"
              onClick={openTerminalOverlay}
              aria-label="開啟終端機（快捷鍵 `）"
              className="inline-flex cursor-pointer items-center gap-1.5 bg-transparent p-0 text-xs text-muted transition-colors duration-150 hover:text-ink"
            >
              <kbd className="rounded border border-rule px-1.5 py-0.5 font-mono text-[10px] leading-none text-ink-secondary">
                `
              </kbd>
              <span>終端機</span>
            </button>
          </div>
        </nav>

        {counter?.enabled ? (
          <div
            aria-label="網站瀏覽統計"
            className="flex flex-wrap items-center gap-3.5 tabular-nums"
          >
            <span className="inline-flex items-baseline gap-1.5">
              <span>{counter.viewsLabel}</span>
              <span className="font-mono font-medium text-ink-secondary">
                {formatCount(stats.views, stats.ready)}
              </span>
            </span>

            <span className="h-3 w-px bg-rule" aria-hidden="true" />

            <span className="inline-flex items-baseline gap-1.5">
              <span>{counter.visitorsLabel}</span>
              <span className="font-mono font-medium text-ink-secondary">
                {formatCount(stats.visitors, stats.ready)}
              </span>
            </span>
          </div>
        ) : null}
      </PageContainer>
    </footer>
  );
}
