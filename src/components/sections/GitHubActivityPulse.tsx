import { useMemo, useState } from 'react';
import { ExternalAction } from '@/components/ui/ActionLink';
import githubActivityRaw from '@/generated/github-activity.json';
import type {
  ContributionDay,
  ContributionLevel,
  GitHubActivityData,
} from '@/generated/types';
import { cn } from '@/lib/cn';

const activityData = githubActivityRaw as GitHubActivityData;

const LEVEL_CLASSES: Record<ContributionLevel, string> = {
  0: 'bg-surface-subtle/75 ring-1 ring-inset ring-rule/60',
  1: 'bg-accent/25 ring-1 ring-inset ring-accent/20',
  2: 'bg-accent/45 ring-1 ring-inset ring-accent/35',
  3: 'bg-accent/72 ring-1 ring-inset ring-accent/55',
  4: 'bg-accent ring-1 ring-inset ring-accent-hover/80',
};

const WEEKDAY_LABELS: Array<{ row: number; label: string }> = [
  { row: 1, label: '一' },
  { row: 3, label: '三' },
  { row: 5, label: '五' },
];

const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

function formatRelativeTime(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return isoDate.slice(0, 10);

  const diffSeconds = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSeconds < 60) return '剛剛';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} 分鐘前`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} 小時前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} 天前`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} 個月前`;
  return isoDate.slice(0, 10);
}

function formatDayTooltip(day: ContributionDay): string {
  if (day.count <= 0) {
    return `${day.date} · 無提交紀錄`;
  }
  return `${day.date} · ${day.count} 次貢獻`;
}

export interface GitHubActivityPulseProps {
  className?: string;
  heading?: string;
}

export function GitHubActivityPulse({
  className,
  heading = 'GitHub 活躍脈動',
}: GitHubActivityPulseProps) {
  const [hovered, setHovered] = useState<{
    day: ContributionDay;
    weekIndex: number;
    dayIndex: number;
  } | null>(null);

  const monthMarkers = useMemo(() => {
    const markers: Array<{ weekIndex: number; label: string }> = [];
    let lastMonth = -1;

    activityData.weeks.forEach((week, weekIndex) => {
      const firstDay = week[0];
      if (!firstDay) return;
      const month = Number.parseInt(firstDay.date.slice(5, 7), 10) - 1;
      if (month !== lastMonth && month >= 0 && month < 12) {
        if (markers.length === 0 || weekIndex - (markers[markers.length - 1]?.weekIndex ?? -4) >= 3) {
          markers.push({ weekIndex, label: MONTH_NAMES[month] ?? '' });
          lastMonth = month;
        }
      }
    });

    return markers;
  }, []);

  const totalWeeks = activityData.weeks.length;
  const sourceCaption =
    activityData.source === 'local-git' ? '本地 Git 紀錄' : `@${activityData.username}`;

  return (
    <section
      aria-label={heading}
      className={cn('border-t border-rule py-6 sm:py-8', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex items-baseline gap-3">
          <h2 className="m-0 text-xs font-medium tracking-wide text-muted sm:text-sm">
            {heading}
          </h2>
          <span className="tabular-nums text-xs text-ink-secondary">
            近一年 {activityData.totalContributions.toLocaleString('en-US')} 次貢獻
          </span>
        </div>

        <ExternalAction
          href={activityData.profileUrl}
          className="font-mono text-xs text-muted no-underline transition-colors duration-150 hover:text-accent"
        >
          {sourceCaption}
        </ExternalAction>
      </div>

      <div className="relative mt-4 overflow-x-auto pb-2 dark-scrollbar">
        <div className="inline-flex min-w-max flex-col gap-1.5">
          {/* Month labels */}
          <div className="relative ml-6 h-4 text-[10px] leading-none text-muted">
            {monthMarkers.map((marker) => (
              <span
                key={`${marker.weekIndex}-${marker.label}`}
                style={{ left: `${marker.weekIndex * 14}px` }}
                className="absolute top-0 whitespace-nowrap"
              >
                {marker.label}
              </span>
            ))}
          </div>

          {/* Heatmap grid */}
          <div className="relative flex items-start gap-2">
            {/* Weekday labels */}
            <div
              className="relative w-4 shrink-0 text-[10px] leading-none text-muted"
              style={{ height: `${7 * 14 - 3}px` }}
              aria-hidden="true"
            >
              {WEEKDAY_LABELS.map((item) => (
                <span
                  key={item.row}
                  style={{ top: `${item.row * 14 + 1}px` }}
                  className="absolute left-0"
                >
                  {item.label}
                </span>
              ))}
            </div>

            {/* 52-week columns */}
            <div
              className="relative flex gap-[3px]"
              role="grid"
              aria-label="近 52 週貢獻熱度圖"
              onMouseLeave={() => setHovered(null)}
            >
              {activityData.weeks.map((week, weekIndex) => (
                <div key={week[0]?.date ?? weekIndex} className="flex flex-col gap-[3px]" role="row">
                  {week.map((day, dayIndex) => {
                    const isActive =
                      hovered?.weekIndex === weekIndex && hovered?.dayIndex === dayIndex;
                    return (
                      <button
                        key={day.date}
                        type="button"
                        role="gridcell"
                        aria-label={formatDayTooltip(day)}
                        onMouseEnter={() => setHovered({ day, weekIndex, dayIndex })}
                        onFocus={() => setHovered({ day, weekIndex, dayIndex })}
                        onBlur={() => setHovered(null)}
                        className={cn(
                          'size-[11px] rounded-[2px] border-0 p-0 transition-transform duration-100 ease-[var(--ease-out-strong)] focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-canvas',
                          LEVEL_CLASSES[day.level],
                          isActive && 'scale-125 ring-1 ring-ink/70',
                        )}
                      />
                    );
                  })}
                </div>
              ))}

              {/* Floating tooltip */}
              {hovered ? (
                <div
                  role="tooltip"
                  style={{
                    left: `${Math.min(
                      Math.max(hovered.weekIndex * 14 + 5, 56),
                      Math.max(56, totalWeeks * 14 - 84),
                    )}px`,
                    top: `${hovered.dayIndex * 14 - 8}px`,
                  }}
                  className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-rule bg-surface-solid px-2.5 py-1 text-xs font-medium tracking-wide text-ink shadow-[0_10px_28px_rgba(3,5,10,0.52)]"
                >
                  {formatDayTooltip(hovered.day)}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Footer: hover readout + legend + latest commit pulse */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-rule/60 pt-3 text-xs">
        <div className="flex min-w-0 items-center gap-2.5 text-ink-secondary">
          {activityData.latestCommit ? (
            <>
              <span
                className="relative flex size-2 shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                <span className="absolute inline-flex size-full rounded-full bg-accent/55 motion-safe:animate-ping" />
                <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
              </span>
              <span className="shrink-0 text-muted">最近提交</span>
              <ExternalAction
                href={activityData.latestCommit.url}
                className="shrink-0 font-mono text-accent no-underline transition-colors duration-150 hover:text-accent-hover"
              >
                {activityData.latestCommit.shortHash}
              </ExternalAction>
              <span className="min-w-0 truncate text-ink-secondary">
                {activityData.latestCommit.subject}
              </span>
              <span className="shrink-0 tabular-nums text-muted">
                · {formatRelativeTime(activityData.latestCommit.date)}
              </span>
            </>
          ) : (
            <span className="text-muted">尚無提交脈動資料</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 text-[11px] text-muted">
          <span className="tabular-nums text-ink-secondary" aria-live="polite">
            {hovered ? formatDayTooltip(hovered.day) : '少'}
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {([0, 1, 2, 3, 4] as const).map((level) => (
              <span
                key={level}
                className={cn('size-[10px] rounded-[2px]', LEVEL_CLASSES[level])}
              />
            ))}
          </div>
          {!hovered ? <span>多</span> : null}
        </div>
      </div>
    </section>
  );
}
