import { createFileRoute, notFound } from '@tanstack/react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { ExternalAction, InternalAction } from '@/components/ui/ActionLink';
import { Button } from '@/components/ui/Button';
import { VideoStage } from '@/components/ui/VideoStage';
import { getAdjacentProjects, getProjectBySlug, PROJECT_STATUS_LABELS } from '@/content';
import { AppIcon } from '@/lib/icons';
import { useOgImage, usePageTitle } from '@/lib/use-page-title';

function ProjectNotFound() {
  usePageTitle('找不到作品');

  return (
    <PageContainer className="py-20 sm:py-28">
      <div className="max-w-xl space-y-5 border-t border-rule pt-8">
        <p className="m-0 font-mono text-xs font-semibold text-muted">404</p>
        <h1 className="m-0 font-serif text-3xl font-bold text-ink">找不到這項作品</h1>
        <p className="m-0 text-sm leading-relaxed text-ink-secondary sm:text-base">
          這件作品可能尚未公開或網址有誤，你可以返回作品集總覽檢視其他專案。
        </p>
        <Button variant="primary" render={<InternalAction to="/projects" />}>
          <AppIcon name="arrow-left" className="size-4" />
          <span>返回作品集</span>
        </Button>
      </div>
    </PageContainer>
  );
}

function ProjectDetailPage() {
  const { project, adjacent } = Route.useLoaderData();
  usePageTitle(project.title);
  useOgImage(`og/project-${project.slug}.png`);

  const hasLinks = Boolean(project.links?.demo || project.links?.repo || project.links?.more);
  const metaLine = [
    project.period,
    project.category,
    PROJECT_STATUS_LABELS[project.status],
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article key={project.slug} className="pt-8 pb-12 sm:pt-12 lg:pt-16 lg:pb-12 xl:pt-20">
      <PageContainer className="space-y-10 sm:space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <InternalAction
            to="/projects"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-muted no-underline transition-colors duration-150 hover:text-accent"
          >
            <AppIcon name="arrow-left" className="size-4" />
            <span>返回作品集</span>
          </InternalAction>

          <p className="m-0 text-xs font-medium text-muted tabular-nums">{metaLine}</p>
        </div>

        <header className="space-y-4 border-b border-rule pb-8">
          <h1 className="m-0 font-serif text-[clamp(2rem,1.5rem+2.2vw,3.25rem)] leading-[1.14] font-semibold tracking-[-0.025em] text-ink">
            {project.title}
          </h1>
          <p className="m-0 max-w-3xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            {project.summary}
          </p>

          {hasLinks ? (
            <div className="flex flex-wrap gap-3 pt-2">
              {project.links?.demo ? (
                <Button
                  variant="primary"
                  size="sm"
                  render={<ExternalAction href={project.links.demo} />}
                >
                  <span>線上展示</span>
                  <AppIcon name="arrow-up-right" className="size-3.5" />
                </Button>
              ) : null}
              {project.links?.repo ? (
                <Button
                  variant="secondary"
                  size="sm"
                  render={<ExternalAction href={project.links.repo} />}
                >
                  <AppIcon name="github" className="size-3.5" />
                  <span>原始碼 Repo</span>
                </Button>
              ) : null}
              {project.links?.more ? (
                <Button
                  variant="secondary"
                  size="sm"
                  render={<ExternalAction href={project.links.more} />}
                >
                  <span>延伸閱讀</span>
                  <AppIcon name="external-link" className="size-3.5" />
                </Button>
              ) : null}
            </div>
          ) : null}
        </header>

        <section className="scroll-parallax">
          <VideoStage
            projectSlug={project.slug}
            media={project.media}
            layout={project.layout}
            eager
            className={project.layout === 'portrait' ? 'py-6 sm:py-8' : undefined}
          />
        </section>

        <section className="grid grid-cols-1 gap-10 border-t border-rule pt-10 xl:grid-cols-12 xl:gap-12">
          <aside className="space-y-6 xl:col-span-4">
            <dl className="m-0 divide-y divide-rule border-b border-rule">
              <div className="space-y-1 pb-4">
                <dt className="text-xs font-medium text-muted">負責內容</dt>
                <dd className="m-0 text-sm font-semibold text-ink">{project.role}</dd>
              </div>

              <div className="space-y-1 py-4">
                <dt className="text-xs font-medium text-muted">關鍵字</dt>
                <dd className="m-0 text-sm text-ink-secondary">{project.tags.join(' · ')}</dd>
              </div>

              {project.details?.techStack && project.details.techStack.length > 0 ? (
                <div className="space-y-2 py-4">
                  <dt className="text-xs font-medium text-muted">技術構成</dt>
                  <dd className="m-0">
                    <ul className="m-0 list-disc space-y-1 pl-4 text-sm text-ink-secondary">
                      {project.details.techStack.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
            </dl>
          </aside>

          <div className="space-y-8 xl:col-span-8">
            {project.details?.overview ? (
              <div className="space-y-2">
                <h2 className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl">背景與目標</h2>
                <p className="m-0 text-base leading-[1.82] text-ink-secondary">
                  {project.details.overview}
                </p>
              </div>
            ) : null}

            {(project.details?.problem || project.details?.solution) ? (
              <div className="grid grid-cols-1 gap-6 border-t border-rule pt-6 sm:grid-cols-2">
                {project.details.problem ? (
                  <div className="space-y-1.5">
                    <h3 className="m-0 text-sm font-bold text-ink">面對的問題</h3>
                    <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                      {project.details.problem}
                    </p>
                  </div>
                ) : null}

                {project.details.solution ? (
                  <div className="space-y-1.5">
                    <h3 className="m-0 text-sm font-bold text-ink">解決方式</h3>
                    <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                      {project.details.solution}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {project.details?.highlights && project.details.highlights.length > 0 ? (
              <div className="space-y-3 border-t border-rule pt-6">
                <h2 className="m-0 font-serif text-xl font-bold text-ink sm:text-2xl">設計亮點</h2>
                <ul className="m-0 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                  {project.details.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>

        {(adjacent.prev || adjacent.next) ? (
          <nav
            aria-label="上下作品切換"
            className="grid grid-cols-1 gap-6 border-t border-rule pt-8 sm:grid-cols-2"
          >
            {adjacent.prev ? (
              <InternalAction
                to="/projects/$slug"
                params={{ slug: adjacent.prev.slug }}
                className="group flex flex-col gap-1 py-1 no-underline"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                  <AppIcon name="arrow-left" className="size-3.5" />
                  <span>上一件作品</span>
                </span>
                <span className="font-serif text-lg font-bold text-ink transition-colors duration-150 group-hover:text-accent">
                  {adjacent.prev.title}
                </span>
              </InternalAction>
            ) : (
              <div className="hidden sm:block" />
            )}

            {adjacent.next ? (
              <InternalAction
                to="/projects/$slug"
                params={{ slug: adjacent.next.slug }}
                className="group flex flex-col items-end gap-1 py-1 text-right no-underline"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                  <span>下一件作品</span>
                  <AppIcon name="arrow-right" className="size-3.5" />
                </span>
                <span className="font-serif text-lg font-bold text-ink transition-colors duration-150 group-hover:text-accent">
                  {adjacent.next.title}
                </span>
              </InternalAction>
            ) : null}
          </nav>
        ) : null}
      </PageContainer>
    </article>
  );
}

export const Route = createFileRoute('/projects/$slug')({
  loader: ({ params }) => {
    const project = getProjectBySlug(params.slug);
    if (!project) {
      throw notFound();
    }
    return {
      project,
      adjacent: getAdjacentProjects(params.slug),
    };
  },
  component: ProjectDetailPage,
  notFoundComponent: ProjectNotFound,
});
