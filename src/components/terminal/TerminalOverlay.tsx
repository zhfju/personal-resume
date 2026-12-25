import { Dialog } from '@base-ui/react/dialog';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  executeCommand,
  getAutocomplete,
  QUICK_HINT_COMMANDS,
  unlockAchievement,
  type TerminalAudioBridge,
  type TerminalLine,
  type TerminalLineTone,
} from '@/components/terminal/commands';
import { useAppToast } from '@/components/ui/ToastProvider';
import { profile, site } from '@/content';
import type { RoutePath } from '@/content/schemas';
import { useAmbientAudioContext } from '@/lib/ambient-audio-context';
import { cn } from '@/lib/cn';
import { copyText } from '@/lib/copy';
import { AppIcon } from '@/lib/icons';
import { OPEN_TERMINAL_EVENT, openTerminalOverlay } from './events';

export { OPEN_TERMINAL_EVENT, openTerminalOverlay };

interface TerminalEntry {
  id: number;
  command?: string;
  path?: string;
  lines: TerminalLine[];
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function toneClass(tone: TerminalLineTone | undefined): string {
  switch (tone) {
    case 'accent':
      return 'text-accent';
    case 'warm':
      return 'text-[#F5A3AC]';
    case 'error':
      return 'text-[#F87171]';
    case 'success':
      return 'text-[#7DD3A8]';
    case 'muted':
      return 'text-muted';
    case 'ascii':
      return 'text-ink-secondary';
    default:
      return 'text-ink';
  }
}

function createWelcomeEntry(firstBootUnlocked: boolean): TerminalEntry {
  const lines: TerminalLine[] = [
    {
      text: `${site.brandWordmark} terminal · ${profile.handle} (${profile.subtitle})`,
      tone: 'accent',
    },
    {
      text: '輸入 `help` 查看所有指令 · 按 Tab 自動補全 · ↑/↓ 切換歷史 · Esc 關閉',
      tone: 'muted',
    },
  ];
  if (firstBootUnlocked) {
    lines.push({
      text: '[ACHIEVEMENT UNLOCKED] Shell Awakened -- 開啟了隱藏終端機介面',
      tone: 'warm',
    });
  }
  return { id: 0, lines };
}

export function TerminalOverlay() {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const audio = useAmbientAudioContext();
  const toast = useAppToast();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [entries, setEntries] = useState<TerminalEntry[]>(() => [createWelcomeEntry(false)]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const draftRef = useRef('');
  const nextIdRef = useRef(1);
  const sessionStartRef = useRef<number>(Date.now());
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const streamTimerRef = useRef<number | null>(null);
  const bootedRef = useRef(false);

  const normalizedPath = pathname.replace(/\/+$/, '') || '/';

  const stopStream = useCallback(() => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (nextOpen) {
        if (!bootedRef.current) {
          bootedRef.current = true;
          const unlocked = unlockAchievement('first-boot');
          if (unlocked) {
            setEntries([createWelcomeEntry(true)]);
          }
        }
        window.requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
      } else {
        stopStream();
        setSuggestions([]);
      }
    },
    [stopStream],
  );

  // Global keyboard triggers (` and Ctrl/Cmd+Shift+K) + custom event zhou:open-terminal
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const isCtrlShiftK =
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === 'k';

      if (isCtrlShiftK) {
        event.preventDefault();
        handleOpenChange(!open);
        return;
      }

      if (
        !open &&
        event.key === '`' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        handleOpenChange(true);
      }
    };

    const handleCustomOpen = () => {
      handleOpenChange(true);
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener(OPEN_TERMINAL_EVENT, handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener(OPEN_TERMINAL_EVENT, handleCustomOpen);
    };
  }, [handleOpenChange, open]);

  // Auto-scroll to bottom when entries or suggestions change
  useEffect(() => {
    if (!open) return;
    const container = outputRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [entries, open, suggestions]);

  const audioBridge: TerminalAudioBridge = {
    isPlaying: audio.isPlaying,
    trackTitle: audio.track?.title ?? 'Untitled',
    trackArtist: audio.track?.artist,
    trackIndex: audio.trackIndex,
    trackCount: audio.tracks.length,
    currentTime: audio.currentTime,
    duration: audio.duration,
    muted: audio.muted,
    volume: audio.volume,
    playMode: audio.playMode,
    play: () => {
      if (!audio.isPlaying) audio.togglePlay();
    },
    pause: () => {
      if (audio.isPlaying) audio.togglePlay();
    },
    togglePlay: audio.togglePlay,
    nextTrack: audio.nextTrack,
    prevTrack: audio.prevTrack,
    selectTrack: audio.selectTrack,
  };

  const runCommand = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      setSuggestions([]);
      setInput('');
      setHistoryCursor(-1);
      draftRef.current = '';

      if (!trimmed) return;

      stopStream();
      const entryId = nextIdRef.current;
      nextIdRef.current += 1;

      const nextHistory = [...history, trimmed].slice(-80);
      setHistory(nextHistory);

      const result = await executeCommand(trimmed, {
        currentPath: normalizedPath,
        sessionStartMs: sessionStartRef.current,
        history,
        audio: audioBridge,
        navigateRoute: (to: RoutePath) => {
          void router.navigate({ to });
        },
        navigateProject: (slug: string) => {
          void router.navigate({ to: '/projects/$slug', params: { slug } });
        },
        navigateArticle: (slug: string) => {
          void router.navigate({ to: '/articles/$slug', params: { slug } });
        },
        navigateRawPath: (targetPath: string) => {
          const base = router.basepath === '/' ? '' : router.basepath.replace(/\/+$/, '');
          const cleanTarget = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
          void router.navigate({ href: `${base}${cleanTarget}` });
        },
        copyToClipboard: async (text: string, label: string) => {
          const ok = await copyText(text);
          if (ok) {
            toast.add({
              title: `已複製${label}`,
              description: text,
            });
          }
          return ok;
        },
      });

      if (result.clear) {
        setEntries([]);
        return;
      }

      if (result.close) {
        handleOpenChange(false);
        return;
      }

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (result.stream && result.stream.frames.length > 1 && !reducedMotion) {
        const { frames, intervalMs } = result.stream;
        const firstFrame = frames[0] ?? result.lines;
        // Preserve any trailing unlock notice appended to result.lines
        const finalFrameLen = frames[frames.length - 1]?.length ?? 0;
        const trailingLines =
          result.lines.length > finalFrameLen ? result.lines.slice(finalFrameLen) : [];

        setEntries((prev) => [
          ...prev,
          { id: entryId, command: trimmed, path: normalizedPath, lines: firstFrame },
        ]);

        let frameIndex = 1;
        streamTimerRef.current = window.setInterval(() => {
          const frame = frames[frameIndex];
          if (!frame) {
            stopStream();
            return;
          }
          const isLast = frameIndex >= frames.length - 1;
          const nextLines = isLast ? [...frame, ...trailingLines] : frame;
          setEntries((prev) =>
            prev.map((item) => (item.id === entryId ? { ...item, lines: nextLines } : item)),
          );
          frameIndex += 1;
          if (isLast) {
            stopStream();
          }
        }, intervalMs);
        return;
      }

      setEntries((prev) => [
        ...prev,
        { id: entryId, command: trimmed, path: normalizedPath, lines: result.lines },
      ]);
    },
    [audioBridge, handleOpenChange, history, normalizedPath, router, stopStream, toast],
  );

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      const { completed, suggestions: nextSuggestions } = getAutocomplete(input);
      setInput(completed);
      setSuggestions(nextSuggestions);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      void runCommand(input);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (history.length === 0) return;
      if (historyCursor === -1) {
        draftRef.current = input;
        const nextIdx = history.length - 1;
        setHistoryCursor(nextIdx);
        setInput(history[nextIdx] ?? '');
      } else if (historyCursor > 0) {
        const nextIdx = historyCursor - 1;
        setHistoryCursor(nextIdx);
        setInput(history[nextIdx] ?? '');
      }
      setSuggestions([]);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyCursor === -1) return;
      if (historyCursor < history.length - 1) {
        const nextIdx = historyCursor + 1;
        setHistoryCursor(nextIdx);
        setInput(history[nextIdx] ?? '');
      } else {
        setHistoryCursor(-1);
        setInput(draftRef.current);
      }
      setSuggestions([]);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      stopStream();
      setEntries([]);
      setSuggestions([]);
    }
  };

  const handleSuggestionClick = (candidate: string) => {
    const trimmedStart = input.trimStart();
    const spaceIdx = trimmedStart.search(/\s/);
    const nextValue =
      spaceIdx === -1 ? `${candidate} ` : `${trimmedStart.slice(0, spaceIdx)} ${candidate}`;
    setInput(nextValue);
    setSuggestions([]);
    inputRef.current?.focus();
  };

  const handleHintClick = (command: string) => {
    void runCommand(command);
    inputRef.current?.focus();
  };

  const handleSurfaceClick = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) return;
    inputRef.current?.focus();
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim/80 backdrop-blur-sm transition-opacity duration-200 ease-[var(--ease-out-strong)] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />

        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <Dialog.Popup
            data-allow-tab="true"
            aria-describedby={undefined}
            className="glass-surface pointer-events-auto flex h-[min(70dvh,560px)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-rule/60 bg-[#0D1019]/82 font-mono text-ink shadow-[0_24px_80px_rgba(3,5,10,0.65)] backdrop-blur-2xl transition-[opacity,transform] duration-200 ease-[var(--ease-out-strong)] data-[starting-style]:translate-y-2 data-[starting-style]:scale-[0.985] data-[starting-style]:opacity-0 data-[ending-style]:translate-y-2 data-[ending-style]:scale-[0.985] data-[ending-style]:opacity-0"
          >
            {/* Minimal top bar */}
            <header className="flex items-center justify-between gap-3 px-6 pt-5 pb-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Dialog.Title className="m-0 truncate text-xs font-normal tracking-wide text-muted">
                  ~{normalizedPath === '/' ? '' : normalizedPath}
                </Dialog.Title>
                {audio.isPlaying && audio.track ? (
                  <span className="hidden items-center gap-1.5 text-[11px] text-accent/85 sm:inline-flex">
                    <span className="size-1.5 rounded-full bg-accent/80" aria-hidden="true" />
                    <span className="max-w-[160px] truncate">{audio.track.title}</span>
                  </span>
                ) : null}
              </div>

              <Dialog.Close
                aria-label="關閉終端機"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full bg-transparent text-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
              >
                <AppIcon name="x" className="size-3.5" />
              </Dialog.Close>
            </header>

            {/* Scrollable output log */}
            <div
              ref={outputRef}
              onClick={handleSurfaceClick}
              className="dark-scrollbar flex-1 cursor-text overflow-y-auto px-6 py-2 text-[13px] leading-7 select-text"
            >
              <div className="space-y-4">
                {entries.map((entry) => (
                  <div key={entry.id} className="space-y-1">
                    {entry.command !== undefined ? (
                      <div className="flex flex-wrap items-baseline gap-x-2 text-ink">
                        <span className="text-accent/80">›</span>
                        <span className="break-all text-ink">{entry.command}</span>
                      </div>
                    ) : null}
                    {entry.lines.map((item, idx) => (
                      <pre
                        key={`${entry.id}-${idx}`}
                        className={cn(
                          'm-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-7',
                          item.text === '' ? 'h-2' : toneClass(item.tone),
                        )}
                      >
                        {item.text}
                      </pre>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Autocomplete suggestions */}
            {suggestions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-6 py-2 text-xs text-muted">
                {suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleSuggestionClick(item)}
                    className="cursor-pointer bg-transparent p-0 font-mono text-xs text-accent/90 transition-colors duration-150 hover:text-ink"
                  >
                    {item}
                  </button>
                ))}
              </div>
            ) : null}

            {/* Clean borderless input prompt */}
            <div className="flex items-center gap-2.5 border-t border-rule/45 px-6 py-4">
              <label
                htmlFor="zhou-terminal-input"
                className="shrink-0 text-sm text-accent/85 select-none"
              >
                ›
              </label>
              <input
                ref={inputRef}
                id="zhou-terminal-input"
                type="text"
                value={input}
                data-allow-tab="true"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="help · neofetch · meow · music"
                onChange={(event) => {
                  setInput(event.target.value);
                  setHistoryCursor(-1);
                  if (suggestions.length > 0) setSuggestions([]);
                }}
                onKeyDown={handleInputKeyDown}
                className="min-w-0 flex-1 border-0 bg-transparent font-mono text-[13.5px] text-ink placeholder:text-muted/50 focus:outline-none"
              />
            </div>

            {/* Quiet inline command links */}
            <div className="dark-scrollbar flex items-center gap-3 overflow-x-auto px-6 pb-4 text-[11px] text-muted/70">
              {QUICK_HINT_COMMANDS.slice(0, 6).map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => handleHintClick(cmd)}
                  className="shrink-0 cursor-pointer bg-transparent p-0 font-mono text-[11px] text-muted/70 transition-colors duration-150 hover:text-ink-secondary"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default TerminalOverlay;
