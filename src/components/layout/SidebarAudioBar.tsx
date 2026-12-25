import { Button } from '@base-ui/react/button';
import { useRouterState } from '@tanstack/react-router';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useAmbientAudioContext } from '@/lib/ambient-audio-context';
import { cn } from '@/lib/cn';

export interface SidebarAudioBarProps {
  className?: string;
}

export function SidebarAudioBar({ className }: SidebarAudioBarProps) {
  const { track, isPlaying, currentTime, muted, togglePlay, toggleMute } = useAmbientAudioContext();
  const isHomeRoute = useRouterState({
    select: (state) => {
      const routeId = state.matches.at(-1)?.routeId;
      const cleanPath = state.location.pathname.replace(/\/+$/, '');
      return cleanPath === '' || routeId === '/';
    },
  });

  if (isHomeRoute || !track || (!isPlaying && currentTime === 0)) {
    return null;
  }

  const playLabel = isPlaying ? '暫停背景音樂' : '播放背景音樂';
  const muteLabel = muted ? '取消靜音' : '靜音';

  return (
    <div
      role="region"
      aria-label="背景音樂微控制"
      className={cn(
        'mt-auto flex items-center gap-2 border-t border-rule pt-3',
        className,
      )}
    >
      <span
        className="min-w-0 flex-1 truncate text-xs text-muted"
        title={track.title}
      >
        {track.title}
      </span>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          onClick={togglePlay}
          aria-label={playLabel}
          className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink motion-reduce:transition-none"
        >
          {isPlaying ? (
            <Pause className="size-3.5" aria-hidden="true" />
          ) : (
            <Play className="size-3.5" aria-hidden="true" />
          )}
        </Button>
        <Button
          type="button"
          onClick={toggleMute}
          aria-label={muteLabel}
          className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink motion-reduce:transition-none"
        >
          {muted ? (
            <VolumeX className="size-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="size-3.5" aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  );
}
