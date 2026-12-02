import { InternalAction } from '@/components/ui/ActionLink';
import { VideoStage } from '@/components/ui/VideoStage';
import { PROJECT_STATUS_LABELS } from '@/content';
import type { ProjectContent } from '@/content/schemas';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';

interface ProjectCardProps {
  project: ProjectContent;
  index?: number;
  variant?: 'wide' | 'grid';
  topRule?: boolean;
  className?: string;
}

export function ProjectCard({
  project,
  index,
  variant = 'grid',
  topRule = false,
  className,
}: ProjectCardProps) {
  const isWide = variant === 'wide';

  const indexLabel = index !== undefined ? String(index + 1).padStart(2, '0') : undefined;

  const metaParts = [
    project.period,
    project.category,
    project.status === 'active' ? PROJECT_STATUS_LABELS[project.status] : undefined,
  ].filter(Boolean);

  return (
    <article
      className={cn(
        topRule && 'border-t border-rule pt-7 sm:pt-8',
        isWide
          ? 'grid grid-cols-1 items-center gap-7 pb-2 xl:grid-cols-12 xl:gap-10'
          : 'flex flex-col gap-5',
        className,
      )}
    >
      <div className={cn('project-h-parallax', isWide && 'xl:col-span-7')}>
        <VideoStage media={project.media} layout={project.layout} className="project-overview-stage" />
      </div>

      <div className={cn('flex min-w-0 flex-1 flex-col gap-3', isWide && 'xl:col-span-5')}>
        {indexLabel || metaParts.length > 0 ? (
          <p className="m-0 flex items-center gap-2.5 text-xs font-medium text-muted tabular-nums">
            {indexLabel ? <span className="font-mono text-accent/80">{indexLabel}</span> : null}
            {metaParts.length > 0 ? <span>{metaParts.join(' · ')}</span> : null}
          </p>
        ) : null}

        <h2 className="m-0 font-serif text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          <InternalAction
            to="/projects/$slug"
            params={{ slug: project.slug }}
            className="text-ink no-underline transition-colors duration-150 hover:text-accent"
          >
            {project.title}
          </InternalAction>
        </h2>

        <p className="m-0 text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
          {project.summary}
        </p>

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-rule/60 pt-3.5">
          <p className="m-0 text-xs text-muted">{project.tags.join(' · ')}</p>

          <InternalAction
            to="/projects/$slug"
            params={{ slug: project.slug }}
            className="group/btn inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-semibold text-accent no-underline transition-colors duration-150 hover:text-accent-hover"
          >
            <span>查看詳情</span>
            <AppIcon
              name="arrow-right"
              className="size-3.5 transition-transform duration-150 ease-[var(--ease-out-strong)] group-hover/btn:translate-x-0.5"
            />
          </InternalAction>
        </footer>
      </div>
    </article>
  );
}
