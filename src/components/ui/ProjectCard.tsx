import { Link } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { useState } from 'react';
import { ExternalAction, InternalAction } from '@/components/ui/ActionLink';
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
  const [previewing, setPreviewing] = useState(false);
  const { media } = project;
  const cover = media.type === 'image' ? media.src : media.poster;

  const indexLabel = index !== undefined ? String(index + 1).padStart(2, '0') : undefined;

  const metaParts = [
    project.period,
    project.category,
    project.status === 'active' ? PROJECT_STATUS_LABELS[project.status] : undefined,
  ].filter(Boolean);

  return (
    <article
      data-project-slug={project.slug}
      className={cn(
        topRule && 'border-t border-rule pt-7 sm:pt-8',
        isWide
          ? 'grid grid-cols-1 items-center gap-7 pb-2 xl:grid-cols-12 xl:gap-10'
          : 'flex flex-col gap-5',
        className,
      )}
    >
      <div className={cn('relative', isWide && 'xl:col-span-7')}>
        {cover && !previewing ? (
          <>
            <Link to="/projects/$slug" params={{ slug: project.slug }} aria-label={`查看${project.title}`} className="block">
              <VideoStage media={{ ...media, type: 'image', src: cover }} layout={project.layout} projectSlug={project.slug} eager className="project-overview-stage" />
            </Link>
            {media.type === 'video' && (
              <button type="button" aria-label={`預覽${project.title}影片`} onClick={() => setPreviewing(true)}
                className="absolute right-2 bottom-2 grid size-11 cursor-pointer place-items-center rounded-full bg-surface-solid text-ink">
                <Play className="size-4" aria-hidden="true" />
              </button>
            )}
          </>
        ) : (
          <VideoStage media={media} layout={project.layout} projectSlug={project.slug} eager={previewing} autoPlay={previewing} className="project-overview-stage" />
        )}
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

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-rule/60 pt-3.5">
          <p className="m-0 text-xs text-muted">{project.tags.join(' · ')}</p>

          <div className="flex shrink-0 items-center gap-4">
            {project.links?.demo ? (
              <ExternalAction
                href={project.links.demo}
                className="group/ext inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-medium text-ink-secondary no-underline transition-colors duration-150 hover:text-accent"
              >
                <span>線上展示</span>
                <AppIcon
                  name="arrow-up-right"
                  className="size-3.5 transition-transform duration-150 ease-[var(--ease-out-strong)] group-hover/ext:translate-x-0.5 group-hover/ext:-translate-y-0.5"
                />
              </ExternalAction>
            ) : null}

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
          </div>
        </footer>
      </div>
    </article>
  );
}
