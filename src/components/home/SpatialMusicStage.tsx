import { Button } from '@base-ui/react/button';
import { useId, useState } from 'react';
import type { useAmbientAudio } from '@/lib/use-ambient-audio';
import { LyricTimeline } from './LyricTimeline';
import { MusicTimeline } from './MusicTimeline';
import { MusicTransport } from './MusicTransport';

export function SpatialMusicStage({ audio }: { audio: ReturnType<typeof useAmbientAudio> }) {
  const [showLyrics, setShowLyrics] = useState(false);
  const stageId = useId();

  return (
    <aside
      aria-label="首頁音樂播放器"
      data-playing={audio.isPlaying || undefined}
      data-intro-target="hero-stage"
      className="spatial-player-zone relative flex min-w-0 flex-col"
    >
      <div
        id={stageId}
        role="group"
        aria-label={showLyrics ? '歌詞' : '歌單'}
        data-playlist={!showLyrics || undefined}
        className="spatial-viewport relative h-[340px] overflow-clip sm:h-[380px]"
      >
        {showLyrics && audio.track ? (
          <div key={`lyrics-${audio.track.id}`} className="spatial-view-enter absolute inset-0">
            <LyricTimeline
              lines={audio.track.lyrics}
              currentTime={audio.currentTime}
              duration={audio.duration}
              onSelect={audio.playFrom}
            />
          </div>
        ) : (
          <div key="playlist" className="spatial-view-enter absolute inset-0">
            <MusicTimeline anchorIndex={audio.trackIndex}>
              {audio.tracks.map((track, index) => {
                const isCurrent = index === audio.trackIndex;

                return (
                  <Button
                    key={track.id}
                    type="button"
                    className="music-timeline-row playlist-row"
                    aria-current={isCurrent ? 'true' : undefined}
                    onClick={() => isCurrent ? audio.togglePlay() : audio.selectTrack(index, true)}
                  >
                    <span className="playlist-title">{track.title}</span>
                    <span className="playlist-duration">{track.durationLabel}</span>
                  </Button>
                );
              })}
            </MusicTimeline>
          </div>
        )}
      </div>

      <div className="mt-2 px-2 lg:mt-3">
        <div className="flex justify-end">
          <Button
            type="button"
            aria-controls={stageId}
            onClick={() => setShowLyrics((visible) => !visible)}
            className="music-control spatial-mode-toggle px-2 font-serif text-base"
          >
            {showLyrics ? 'Playlist' : 'Lyrics'}
          </Button>
        </div>
        <MusicTransport audio={audio} />
      </div>
    </aside>
  );
}
