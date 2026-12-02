import { PageContainer } from '@/components/layout/PageContainer';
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
  if (!counter?.enabled) {
    return null;
  }

  return (
    <footer className="mt-20 border-t border-rule py-7">
      <PageContainer className="flex items-center justify-end text-xs text-muted">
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
      </PageContainer>
    </footer>
  );
}
