import { Button } from '@base-ui/react/button';
import { Pause, Play } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import type { ArticleBlock } from '@/content/schemas';
import { useAmbientAudioContext } from '@/lib/ambient-audio-context';
import { resolveAssetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { formatTrackTime } from '@/lib/use-ambient-audio';

type AudioBlock = Extract<ArticleBlock, { type: 'audio' }>;
type SubtitleCue = NonNullable<AudioBlock['subtitles']>[number];

const BAR_COUNT = 32;

const FALLBACK_PEAKS: readonly number[] = [
  0.32, 0.56, 0.4, 0.72, 0.94, 0.52, 0.66, 0.36,
  0.84, 0.98, 0.62, 0.78, 0.44, 0.3, 0.64, 0.88,
  0.54, 0.92, 0.68, 0.38, 0.76, 0.96, 0.6, 0.46,
  0.82, 0.58, 0.42, 0.74, 0.5, 0.34, 0.48, 0.28,
];

const waveformCache = new Map<string, readonly number[]>();

function getAudioContextConstructor(): typeof AudioContext | undefined {
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  );
}

async function extractWaveformPeaks(url: string, barCount: number): Promise<readonly number[]> {
  const cached = waveformCache.get(url);
  if (cached) return cached;

  const response = await fetch(url);
  if (!response.ok) return FALLBACK_PEAKS;
  const buffer = await response.arrayBuffer();

  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) return FALLBACK_PEAKS;

  const ctx = new AudioCtx();
  try {
    const audioBuffer = await ctx.decodeAudioData(buffer);
    const channel = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channel.length / barCount));
    const raw: number[] = [];

    for (let i = 0; i < barCount; i += 1) {
      const start = i * blockSize;
      const end = Math.min(channel.length, start + blockSize);
      let sumSquares = 0;
      const step = Math.max(1, Math.floor((end - start) / 256));
      let samples = 0;
      for (let j = start; j < end; j += step) {
        const val = channel[j] ?? 0;
        sumSquares += val * val;
        samples += 1;
      }
      raw.push(samples > 0 ? Math.sqrt(sumSquares / samples) : 0);
    }

    const max = Math.max(...raw, 0.001);
    const normalized = raw.map((v) => {
      const ratio = Math.pow(v / max, 0.72);
      return Math.max(0.18, Math.min(1, ratio));
    });

    waveformCache.set(url, normalized);
    return normalized;
  } finally {
    void ctx.close();
  }
}

function findActiveCueIndex(cues: readonly SubtitleCue[], seconds: number): number {
  if (cues.length === 0) return -1;
  let active = 0;
  for (let i = 0; i < cues.length; i += 1) {
    if ((cues[i]?.time ?? 0) <= seconds + 0.05) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

interface LiveAudioGraph {
  ctx: AudioContext;
  analyser: AnalyserNode;
  freqData: Uint8Array<ArrayBuffer>;
  timeData: Uint8Array<ArrayBuffer>;
}

export function ArticleAudioBlock({ src, title, subtitles }: AudioBlock) {
  const ambientAudio = useAmbientAudioContext();
  const audioRef = useRef<HTMLAudioElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const liveGraphRef = useRef<LiveAudioGraph | null>(null);
  const smoothScalesRef = useRef<number[]>(Array.from(FALLBACK_PEAKS));
  const smoothEnergyRef = useRef(0);
  const draggingRef = useRef(false);
  const resolvedSrc = resolveAssetUrl(src);

  const sortedSubtitles = useMemo(
    () => [...(subtitles ?? [])].sort((a, b) => a.time - b.time),
    [subtitles],
  );

  const [peaks, setPeaks] = useState<readonly number[]>(
    () => waveformCache.get(resolvedSrc) ?? FALLBACK_PEAKS,
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [exitingCue, setExitingCue] = useState<{ index: number; cue: SubtitleCue } | null>(null);

  const peaksRef = useRef(peaks);
  peaksRef.current = peaks;

  const activeCueIndex = useMemo(
    () => findActiveCueIndex(sortedSubtitles, currentTime),
    [sortedSubtitles, currentTime],
  );
  const activeCue = activeCueIndex >= 0 ? sortedSubtitles[activeCueIndex] : undefined;

  const prevCueRef = useRef<{ index: number; cue: SubtitleCue } | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying || !activeCue) {
      prevCueRef.current = activeCue ? { index: activeCueIndex, cue: activeCue } : null;
      setExitingCue(null);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      return;
    }

    const previous = prevCueRef.current;
    if (previous && previous.index !== activeCueIndex) {
      setExitingCue(previous);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      exitTimerRef.current = window.setTimeout(() => {
        setExitingCue(null);
        exitTimerRef.current = null;
      }, 220);
    }
    prevCueRef.current = { index: activeCueIndex, cue: activeCue };
  }, [activeCue, activeCueIndex, isPlaying]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (waveformCache.has(resolvedSrc)) {
      setPeaks(waveformCache.get(resolvedSrc)!);
      return;
    }

    void extractWaveformPeaks(resolvedSrc, BAR_COUNT)
      .then((result) => {
        if (active) setPeaks(result);
      })
      .catch(() => {
        // Keep fallback waveform if AudioContext decoding fails.
      });

    return () => {
      active = false;
    };
  }, [resolvedSrc]);

  useEffect(() => {
    smoothScalesRef.current = Array.from(peaks);
    if (!isPlaying) {
      for (let i = 0; i < peaks.length; i += 1) {
        const bar = barRefs.current[i];
        if (bar) {
          bar.style.transform = `scaleY(${(peaks[i] ?? 0.25).toFixed(3)})`;
        }
      }
    }
  }, [peaks, isPlaying]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const syncDuration = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
    };
    const onTimeUpdate = () => {
      if (!draggingRef.current) setCurrentTime(el.currentTime);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onError = () => {
      setHasError(true);
      setIsPlaying(false);
    };

    syncDuration();
    el.addEventListener('loadedmetadata', syncDuration);
    el.addEventListener('durationchange', syncDuration);
    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('ended', onEnded);
    el.addEventListener('error', onError);

    return () => {
      el.pause();
      el.removeEventListener('loadedmetadata', syncDuration);
      el.removeEventListener('durationchange', syncDuration);
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('ended', onEnded);
      el.removeEventListener('error', onError);
    };
  }, [resolvedSrc]);

  useEffect(() => {
    return () => {
      const graph = liveGraphRef.current;
      if (graph) {
        liveGraphRef.current = null;
        void graph.ctx.close();
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      smoothEnergyRef.current = 0;
      pillRef.current?.style.setProperty('--voice-energy', '0');
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastStateSync = 0;

    const tick = (now: number) => {
      const el = audioRef.current;
      if (el && !draggingRef.current && now - lastStateSync >= 66) {
        lastStateSync = now;
        setCurrentTime(el.currentTime);
      }

      if (!reducedMotion) {
        const graph = liveGraphRef.current;
        const basePeaks = peaksRef.current;
        const scales = smoothScalesRef.current;

        if (graph) {
          graph.analyser.getByteFrequencyData(graph.freqData);
          graph.analyser.getByteTimeDomainData(graph.timeData);

          let sumSq = 0;
          for (let i = 0; i < graph.timeData.length; i += 1) {
            const centered = ((graph.timeData[i] ?? 128) - 128) / 128;
            sumSq += centered * centered;
          }
          const rms = Math.sqrt(sumSq / Math.max(1, graph.timeData.length));
          const speechGate = Math.min(1, rms * 5.2);

          const prevEnergy = smoothEnergyRef.current;
          const nextEnergy =
            prevEnergy + (speechGate - prevEnergy) * (speechGate > prevEnergy ? 0.35 : 0.16);
          smoothEnergyRef.current = nextEnergy;
          pillRef.current?.style.setProperty('--voice-energy', nextEnergy.toFixed(3));

          // Map human vocal frequency range (bins 2..44 of 128) across the 32 bars symmetrically.
          const usableBins = Math.min(44, graph.freqData.length - 1);
          const half = (BAR_COUNT - 1) / 2;

          for (let i = 0; i < BAR_COUNT; i += 1) {
            const distFromCenter = Math.abs(i - half) / half;
            const binPos = 2 + Math.pow(distFromCenter, 1.15) * (usableBins - 2);
            const binLow = Math.floor(binPos);
            const binHigh = Math.min(usableBins, binLow + 1);
            const frac = binPos - binLow;
            const mag =
              ((graph.freqData[binLow] ?? 0) * (1 - frac) +
                (graph.freqData[binHigh] ?? 0) * frac) /
              255;

            const base = basePeaks[i] ?? 0.3;
            const ripple = 0.5 + 0.5 * Math.sin(now * 0.013 - i * 0.65);
            const shapedMag = Math.pow(mag, 1.35);
            const activeTarget = Math.min(
              1,
              0.15 +
                shapedMag * 0.72 +
                speechGate * base * 0.28 * (0.45 + ripple * 0.55),
            );
            const target = speechGate < 0.035 ? 0.16 + base * 0.18 : activeTarget;

            const prev = scales[i] ?? base;
            const alpha = target > prev ? 0.48 : 0.24;
            const next = prev + (target - prev) * alpha;
            scales[i] = next;

            const bar = barRefs.current[i];
            if (bar) {
              bar.style.transform = `scaleY(${next.toFixed(3)})`;
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      smoothEnergyRef.current = 0;
      pillRef.current?.style.setProperty('--voice-energy', '0');
      const basePeaks = peaksRef.current;
      smoothScalesRef.current = Array.from(basePeaks);
      for (let i = 0; i < basePeaks.length; i += 1) {
        const bar = barRefs.current[i];
        if (bar) {
          bar.style.transform = `scaleY(${(basePeaks[i] ?? 0.25).toFixed(3)})`;
        }
      }
    };
  }, [isPlaying]);

  const ensureLiveAudioGraph = async (el: HTMLAudioElement) => {
    if (!liveGraphRef.current) {
      const AudioCtx = getAudioContextConstructor();
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;

      source.connect(analyser);
      analyser.connect(ctx.destination);

      liveGraphRef.current = {
        ctx,
        analyser,
        freqData: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
        timeData: new Uint8Array(new ArrayBuffer(analyser.fftSize)),
      };
    }

    if (liveGraphRef.current.ctx.state === 'suspended') {
      await liveGraphRef.current.ctx.resume();
    }
  };

  const togglePlayback = async () => {
    const el = audioRef.current;
    if (!el || hasError) return;

    if (!el.paused) {
      el.pause();
      return;
    }

    if (ambientAudio.isPlaying) {
      ambientAudio.togglePlay();
    }

    try {
      await ensureLiveAudioGraph(el);
      await el.play();
    } catch {
      setIsPlaying(false);
    }
  };

  const seekByClientX = (clientX: number) => {
    const track = trackRef.current;
    const el = audioRef.current;
    if (!track || !el || duration <= 0) return;

    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const nextTime = ratio * duration;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (duration <= 0 || hasError) return;
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    seekByClientX(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    seekByClientX(event.clientX);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    if (!el || duration <= 0 || hasError) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = Math.min(duration, el.currentTime + 2);
      el.currentTime = next;
      setCurrentTime(next);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = Math.max(0, el.currentTime - 2);
      el.currentTime = next;
      setCurrentTime(next);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      void togglePlayback();
    }
  };

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const shownSeconds = isPlaying || currentTime > 0 ? currentTime : duration;
  const hasSubtitles = sortedSubtitles.length > 0;
  const showSubtitles = hasSubtitles && isPlaying && Boolean(activeCue);

  return (
    <div className="my-1 flex min-w-0 max-w-full flex-col sm:flex-row sm:items-center sm:gap-5">
      <div
        ref={pillRef}
        role="group"
        aria-label={title ? `語音播放：${title}` : '語音訊息'}
        data-playing={isPlaying || undefined}
        className="voice-pill inline-flex w-fit max-w-full shrink-0 items-center gap-3 rounded-full py-2 pr-4 pl-2 hover:border-[var(--glass-border-hover)]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        >
          <span
            style={{ transform: `scaleX(${progress.toFixed(4)})` }}
            className="block h-full w-full origin-left bg-gradient-to-r from-accent/14 via-accent/8 to-transparent transition-transform duration-100 ease-linear"
          />
        </span>

        <audio ref={audioRef} src={resolvedSrc} preload="metadata" />

        <span className="relative z-10 inline-flex shrink-0">
          <span aria-hidden="true" className="voice-play-halo" />
          <Button
            type="button"
            onClick={() => void togglePlayback()}
            disabled={hasError}
            data-playing={isPlaying || undefined}
            aria-label={isPlaying ? '暫停語音' : '播放語音'}
            className={cn(
              'relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out-strong)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40',
              isPlaying
                ? 'bg-accent text-on-accent'
                : 'bg-ink text-on-ink hover:bg-accent hover:text-on-accent',
            )}
          >
            {isPlaying ? (
              <Pause className="size-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Play className="size-3.5 translate-x-[1px] fill-current" aria-hidden="true" />
            )}
          </Button>
        </span>

        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label="語音播放進度"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          aria-valuetext={`${formatTrackTime(currentTime)} / ${duration > 0 ? formatTrackTime(duration) : '0:00'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="relative z-10 flex h-7 w-[168px] shrink touch-none cursor-pointer items-center gap-[3px] select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:w-[192px]"
        >
          {peaks.map((peak, index) => {
            const barRatio = (index + 0.5) / peaks.length;
            const isPlayed = progress > 0 && barRatio <= progress;

            return (
              <span
                key={index}
                ref={(node) => {
                  barRefs.current[index] = node;
                  if (node && !node.style.transform) {
                    node.style.transform = `scaleY(${(smoothScalesRef.current[index] ?? peak).toFixed(3)})`;
                  }
                }}
                aria-hidden="true"
                className={cn(
                  'h-full flex-1 origin-center rounded-full will-change-transform',
                  isPlaying
                    ? 'transition-colors duration-100'
                    : 'transition-[transform,background-color] duration-200 ease-[var(--ease-out-strong)]',
                  isPlayed ? 'bg-accent' : 'bg-muted/35',
                )}
              />
            );
          })}
        </div>

        <span className="relative z-10 min-w-[2.4rem] shrink-0 text-right font-mono text-xs text-ink-secondary tabular-nums">
          {hasError ? '--:--' : formatTrackTime(shownSeconds)}
        </span>
      </div>

      {hasSubtitles ? (
        <div
          aria-live="polite"
          aria-atomic="true"
          data-open={showSubtitles || undefined}
          className="voice-subtitle-shell"
        >
          <div className="voice-subtitle-clip">
            <div className="relative mt-3 border-l border-accent/35 pl-3 sm:mt-0 sm:pl-3.5">
              {exitingCue ? (
                <div
                  key={`exit-${exitingCue.index}`}
                  aria-hidden="true"
                  className="voice-subtitle-exit pointer-events-none absolute inset-x-0 top-0 pl-3 sm:pl-3.5"
                >
                  <p className="m-0 text-[0.875rem] leading-[1.45] font-medium text-pretty text-ink">
                    {exitingCue.cue.primary}
                  </p>
                  {exitingCue.cue.secondary ? (
                    <p className="m-0 mt-0.5 text-[0.78rem] leading-[1.45] text-pretty text-muted">
                      {exitingCue.cue.secondary}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {activeCue ? (
                <div key={`cue-${activeCueIndex}`} className="voice-subtitle-enter">
                  <p className="m-0 text-[0.875rem] leading-[1.45] font-medium text-pretty text-ink">
                    {activeCue.primary}
                  </p>
                  {activeCue.secondary ? (
                    <p className="m-0 mt-0.5 text-[0.78rem] leading-[1.45] text-pretty text-muted">
                      {activeCue.secondary}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
