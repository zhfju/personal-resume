import { Button } from '@base-ui/react/button';
import { useMemo } from 'react';
import type { MusicTrack } from '@/content/schemas';
import { MusicTimeline } from './MusicTimeline';

interface LyricTimelineProps {
  lines: MusicTrack['lyrics'];
  currentTime: number;
  duration: number;
  onSelect: (seconds: number) => void;
}

function LitLyric({ text, progress }: { text: string; progress: number }) {
  const glyphs = useMemo(() => Array.from(text), [text]);
  const feather = Math.min(glyphs.length, Math.max(2, glyphs.length * 0.14));
  const edge = progress * (glyphs.length - 1 + feather);

  return glyphs.map((glyph, index) => {
    const lit = Math.max(0, Math.min(1, (edge - index) / feather));
    return (
      <span key={index} style={{ color: `color-mix(in srgb, var(--theme-ink) ${lit * 100}%, var(--theme-ink-secondary))` }}>
        {glyph}
      </span>
    );
  });
}

export function LyricTimeline({ lines, currentTime, duration, onSelect }: LyricTimelineProps) {
  const active = lines.reduce((last, line, i) => line.time <= currentTime + 0.12 ? i : last, -1);
  const current = lines[active];
  const nextTime = lines[active + 1]?.time ?? Math.min(duration, (current?.time ?? 0) + 4);
  const progress = current
    ? Math.max(0, Math.min(1, (currentTime - current.time) / Math.max(0.01, nextTime - current.time)))
    : 0;

  if (lines.length === 0) {
    return <p className="grid h-full place-items-center text-sm text-muted">此曲目暫無歌詞</p>;
  }

  return (
    <MusicTimeline anchorIndex={Math.max(0, active)} followDelay={3000}>
      {lines.map((line, i) => (
        <Button
          key={`${line.time}-${i}`}
          type="button"
          className="music-timeline-row lyric-row"
          aria-label={line.text}
          aria-current={i === active ? 'true' : undefined}
          data-past={i < active || undefined}
          onClick={() => onSelect(line.time)}
        >
          <span aria-hidden="true" className="lyric-copy">
            {i === active ? <LitLyric text={line.text} progress={progress} /> : line.text}
          </span>
        </Button>
      ))}
    </MusicTimeline>
  );
}
