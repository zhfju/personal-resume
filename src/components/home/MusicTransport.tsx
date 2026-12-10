import { Button } from '@base-ui/react/button';
import { Slider } from '@base-ui/react/slider';
import { ListOrdered, Pause, Play, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AppTooltip } from '@/components/ui/AppTooltip';
import { formatTrackTime, type useAmbientAudio } from '@/lib/use-ambient-audio';

const LazyMusicVolumePopover = lazy(() => import('@/components/home/MusicVolumePopover'));

const playModes = {
  sequence: { label: '依序播放', Icon: ListOrdered },
  repeat: { label: '單曲循環', Icon: Repeat1 },
  shuffle: { label: '隨機播放', Icon: Shuffle },
};

export function MusicTransport({ audio }: { audio: ReturnType<typeof useAmbientAudio> }) {
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [volumePopoverMounted, setVolumePopoverMounted] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);

  useEffect(() => {
    setScrubTime(null);
  }, [audio.trackIndex]);

  const { label: modeLabel, Icon: ModeIcon } = playModes[audio.playMode];
  const playLabel = audio.isPlaying ? '暫停音樂' : '播放音樂';
  const displayedTime = Math.min(scrubTime ?? audio.currentTime, audio.duration);

  const idleVolumeButton = (
    <AppTooltip content="音量">
      <Button
        className="music-control"
        aria-label="開啟音量控制"
        aria-expanded={volumeOpen}
        onClick={() => {
          setVolumePopoverMounted(true);
          setVolumeOpen(true);
        }}
      >
        {audio.muted
          ? <VolumeX className="music-icon-enter" size={16} aria-hidden="true" />
          : <Volume2 className="music-icon-enter" size={16} aria-hidden="true" />}
      </Button>
    </AppTooltip>
  );

  return (
    <div className="spatial-transport" role="group" aria-label="播放控制">
      <div className="music-scrub">
        <span aria-hidden="true">{formatTrackTime(displayedTime)}</span>
        <Slider.Root
          max={audio.duration}
          step={0.1}
          value={displayedTime}
          onValueChange={(value) => setScrubTime(value)}
          onValueCommitted={(value) => {
            setScrubTime(null);
            audio.seekTo(value);
          }}
        >
          <Slider.Control className="music-slider-control">
            <Slider.Track className="music-slider-track">
              <Slider.Indicator className="music-slider-indicator" />
              <Slider.Thumb
                className="music-slider-thumb"
                getAriaLabel={() => '調整播放進度'}
                getAriaValueText={(_, val) => `${formatTrackTime(val)} / ${formatTrackTime(audio.duration)}`}
              />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <span aria-hidden="true">{formatTrackTime(audio.duration)}</span>
      </div>

      <div className="music-controls">
        <AppTooltip content="上一首">
          <Button className="music-control" onClick={audio.prevTrack} aria-label="上一首">
            <SkipBack size={16} aria-hidden="true" />
          </Button>
        </AppTooltip>
        <AppTooltip content={playLabel}>
          <Button
            className="music-control music-play"
            data-playing={audio.isPlaying || undefined}
            onClick={audio.togglePlay}
            aria-label={playLabel}
          >
            {audio.isPlaying
              ? <Pause className="music-icon-enter" size={16} aria-hidden="true" />
              : <Play className="music-icon-enter" size={16} aria-hidden="true" />}
          </Button>
        </AppTooltip>
        <AppTooltip content="下一首">
          <Button className="music-control" onClick={audio.nextTrack} aria-label="下一首">
            <SkipForward size={16} aria-hidden="true" />
          </Button>
        </AppTooltip>
        <AppTooltip content={modeLabel}>
          <Button
            className="music-control"
            data-active={audio.playMode !== 'sequence' || undefined}
            onClick={audio.cyclePlayMode}
            aria-label={`切換播放模式，目前為${modeLabel}`}
          >
            <ModeIcon className="music-icon-enter" size={16} aria-hidden="true" />
          </Button>
        </AppTooltip>
        {volumePopoverMounted ? (
          <Suspense fallback={idleVolumeButton}>
            <LazyMusicVolumePopover audio={audio} open={volumeOpen} onOpenChange={setVolumeOpen} />
          </Suspense>
        ) : (
          idleVolumeButton
        )}
      </div>
    </div>
  );
}
