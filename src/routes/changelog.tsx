import { createFileRoute } from '@tanstack/react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { changelog } from '@/content';
import rawGitChangelog from '@/generated/git-changelog.json';
import { cn } from '@/lib/cn';
import { usePageTitle } from '@/lib/use-page-title';

interface NormalizedGitCommit {
  hash: string;
  shortHash: string;
  date: string;
  subject: string;
  type?: string;
  scope?: string;
}

function normalizeGitCommits(raw: unknown): {
  generatedAt: string;
  commits: NormalizedGitCommit[];
} {
  if (!raw || typeof raw !== 'object') {
    return { generatedAt: '', commits: [] };
  }
  const record = raw as Record<string, unknown>;
  const generatedAt = typeof record.generatedAt === 'string' ? record.generatedAt : '';
  const rawCommits = Array.isArray(record.commits) ? record.commits : [];

  const commits: NormalizedGitCommit[] = [];
  for (const entry of rawCommits) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const fullHash =
      typeof item.hash === 'string'
        ? item.hash
        : typeof item.shortHash === 'string'
          ? item.shortHash
          : '';
    const shortHash =
      typeof item.shortHash === 'string' && item.shortHash.length > 0
        ? item.shortHash
        : fullHash.slice(0, 7);
    const subject =
      typeof item.subject === 'string' && item.subject.trim().length > 0
        ? item.subject.trim()
        : typeof item.message === 'string' && item.message.trim().length > 0
          ? item.message.trim()
          : '';
    const date = typeof item.date === 'string' ? item.date : '';
    const type = typeof item.type === 'string' && item.type.length > 0 ? item.type : undefined;
    const scope = typeof item.scope === 'string' && item.scope.length > 0 ? item.scope : undefined;

    if (!shortHash || !subject) continue;
    commits.push({
      hash: fullHash || shortHash,
      shortHash,
      date,
      subject,
      type,
      scope,
    });
  }

  return { generatedAt, commits };
}

function formatCommitDate(rawDate: string): string {
  if (!rawDate) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
    return rawDate.slice(0, 10);
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return rawDate;
  }
  return parsed.toISOString().slice(0, 10);
}

function ChangelogPage() {
  usePageTitle('演進紀錄');

  const { generatedAt, commits } = normalizeGitCommits(rawGitChangelog);
  const lastIndex = changelog.milestones.length - 1;

  return (
    <div className="pt-8 pb-16 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageContainer className="space-y-16 sm:space-y-20 lg:space-y-16">
        <PageHeader
          title={changelog.heading}
          subtitle={changelog.subtitle}
          description={changelog.description}
          meta={`${changelog.milestones.length} 個階段`}
        />

        {/* Curated Site Evolution Milestones */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:gap-10">
          <div className="xl:col-span-4">
            <div className="xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                {changelog.milestonesHeading}
              </h2>
            </div>
          </div>

          <div className="xl:col-span-8">
            <ol className="relative m-0 list-none p-0">
              {changelog.milestones.map((milestone, index) => {
                const isCurrent = index === 0;
                const isFirst = index === 0;
                const isLast = index === lastIndex;

                return (
                  <li
                    key={milestone.id}
                    className={cn(
                      'relative pl-7 sm:pl-9',
                      !isFirst && 'pt-8 sm:pt-9',
                      !isLast && 'pb-8 sm:pb-9',
                    )}
                  >
                    {changelog.milestones.length > 1 ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'pointer-events-none absolute left-[5px] w-px bg-rule',
                          isFirst && 'top-3.5 bottom-0',
                          !isFirst && !isLast && 'inset-y-0',
                          isLast && 'top-0 h-[44px] sm:h-[49px]',
                        )}
                      />
                    ) : null}

                    {!isFirst ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 right-0 left-7 border-t border-rule/60 sm:left-9"
                      />
                    ) : null}

                    <div className="sm:grid sm:grid-cols-[8.75rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-8">
                      <div className="relative space-y-1">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute top-[5px] -left-7 z-10 size-[11px] rounded-full border sm:-left-9',
                            isCurrent
                              ? 'border-accent bg-accent shadow-[0_0_10px_rgba(157,164,255,0.45)]'
                              : 'border-muted/60 bg-canvas',
                          )}
                        />
                        <p
                          className={cn(
                            'm-0 font-mono text-sm font-semibold tracking-tight tabular-nums',
                            isCurrent ? 'text-accent' : 'text-ink',
                          )}
                        >
                          {milestone.version} · {milestone.period}
                        </p>
                        <p className="m-0 text-xs font-medium text-muted">{milestone.era}</p>
                      </div>

                      <div className="mt-3 max-w-[58ch] space-y-3 sm:mt-0">
                        <h3 className="m-0 font-serif text-lg leading-snug font-semibold text-pretty text-ink sm:text-[1.22rem]">
                          {milestone.title}
                        </h3>

                        <p className="m-0 text-sm leading-[1.82] text-pretty text-ink-secondary sm:text-[15px]">
                          {milestone.summary}
                        </p>

                        <ul className="m-0 list-none space-y-2 pt-0.5 pl-0 text-sm leading-[1.75] text-ink-secondary">
                          {milestone.changes.map((change) => (
                            <li key={change} className="flex items-baseline gap-2.5">
                              <span
                                aria-hidden="true"
                                className="shrink-0 font-mono text-xs text-muted/70"
                              >
                                —
                              </span>
                              <span className="min-w-0 text-pretty">{change}</span>
                            </li>
                          ))}
                        </ul>

                        {milestone.tags.length > 0 ? (
                          <p className="m-0 pt-1 font-mono text-xs text-muted">
                            {milestone.tags.join(' · ')}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Auto-Generated Git Commits */}
        <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
          <div className="space-y-2 xl:col-span-4">
            <div className="space-y-2 xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                {changelog.commitsHeading}
              </h2>
              {changelog.commitsDescription ? (
                <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                  {changelog.commitsDescription}
                </p>
              ) : null}
              {generatedAt ? (
                <p className="m-0 font-mono text-xs text-muted tabular-nums">
                  同步時間：{formatCommitDate(generatedAt)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="xl:col-span-8">
            {commits.length > 0 ? (
              <ol className="m-0 list-none divide-y divide-rule/70 p-0">
                {commits.map((commit) => (
                  <li
                    key={`${commit.hash}-${commit.subject}`}
                    className="grid grid-cols-1 gap-1.5 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[5.5rem_minmax(0,1fr)_6.5rem] sm:items-baseline sm:gap-4"
                  >
                    <code className="font-mono text-xs font-medium text-accent tabular-nums">
                      {commit.shortHash}
                    </code>
                    <div className="min-w-0 text-sm text-ink">
                      {commit.type ? (
                        <span className="mr-2 inline-block font-mono text-xs text-muted">
                          [{commit.type}
                          {commit.scope ? `(${commit.scope})` : ''}]
                        </span>
                      ) : null}
                      <span className="break-words text-ink-secondary">{commit.subject}</span>
                    </div>
                    <span className="font-mono text-xs text-muted tabular-nums sm:text-right">
                      {formatCommitDate(commit.date)}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="m-0 border-t border-rule/60 pt-4 text-sm text-muted">
                {changelog.commitsEmptyText}
              </p>
            )}
          </div>
        </section>
      </PageContainer>
    </div>
  );
}

export const Route = createFileRoute('/changelog')({
  component: ChangelogPage,
});
