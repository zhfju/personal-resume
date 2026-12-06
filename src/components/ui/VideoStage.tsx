import { useEffect, useRef } from 'react';
import type { ProjectContent } from '@/content/schemas';
import { resolveAssetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';

interface VideoStageProps {
  media: ProjectContent['media'];
  layout: ProjectContent['layout'];
  eager?: boolean;
  autoPlay?: boolean;
  projectSlug?: string;
  className?: string;
}

export function VideoStage({ media, layout, eager = false, autoPlay, projectSlug, className }: VideoStageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const resolvedSrc = resolveAssetUrl(media.src);
  const resolvedPoster = media.poster ? resolveAssetUrl(media.poster) : undefined;
  const isPortrait = layout === 'portrait';
  const mediaStyle = projectSlug
    ? { viewTransitionName: `var(--project-cover-${projectSlug}, none)` }
    : undefined;

  useEffect(() => {
    if (eager || media.type !== 'video') return;
    const video = videoRef.current;
    if (!video) return;

    const supportsNativeLazy = Object.hasOwn(HTMLMediaElement.prototype, 'loading');
    if (supportsNativeLazy || !('IntersectionObserver' in window)) {
      return;
    }

    const originalPoster = video.getAttribute('poster');
    const originalPreload = video.getAttribute('preload');
    if (originalPoster) {
      video.dataset.poster = originalPoster;
      video.removeAttribute('poster');
    }
    if (originalPreload && originalPreload !== 'none') {
      video.dataset.preload = originalPreload;
    }
    video.preload = 'none';

    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLVideoElement;
          if (el.dataset.poster) {
            el.poster = el.dataset.poster;
            delete el.dataset.poster;
          }
          if (el.dataset.preload !== undefined) {
            const savedPreload = el.dataset.preload;
            if (
              savedPreload === '' ||
              savedPreload === 'none' ||
              savedPreload === 'metadata' ||
              savedPreload === 'auto'
            ) {
              el.preload = savedPreload;
            }
            delete el.dataset.preload;
          }
          el.load();
          obs.unobserve(el);
        }
      },
      { rootMargin: '200px 0px' },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [eager, media.type, resolvedSrc]);

  if (media.type === 'image') {
    return (
      <div
        className={cn(
          'overflow-clip rounded-xl',
          isPortrait ? 'flex items-center justify-center py-2' : 'bg-[#090B11]',
          className,
        )}
      >
        <img
          style={mediaStyle}
          src={resolvedSrc}
          width={media.width}
          height={media.height}
          alt={media.alt}
          loading={eager ? undefined : 'lazy'}
          className={cn(
            'object-contain',
            isPortrait ? 'max-h-[400px] w-auto rounded-xl' : 'aspect-video w-full',
          )}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'overflow-clip rounded-xl',
        isPortrait
          ? 'flex items-center justify-center py-2'
          : 'flex items-center justify-center bg-[#090B11]',
        className,
      )}
    >
      <video
        style={mediaStyle}
        autoPlay={autoPlay}
        key={resolvedSrc}
        ref={videoRef}
        src={resolvedSrc}
        controls
        playsInline
        preload="metadata"
        width={media.width}
        height={media.height}
        poster={resolvedPoster}
        aria-label={media.alt}
        {...(!eager ? ({ loading: 'lazy' } as Record<string, string>) : {})}
        className={cn(
          'object-contain',
          isPortrait
            ? 'max-h-[400px] w-auto rounded-xl'
            : 'aspect-video h-auto w-full',
        )}
      />
    </div>
  );
}
