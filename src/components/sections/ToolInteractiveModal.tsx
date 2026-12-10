import { Dialog } from '@base-ui/react/dialog';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buttonClasses } from '@/components/ui/Button';
import { useAppToast } from '@/components/ui/ToastProvider';
import type { ToolItem } from '@/content/schemas';
import { resolveAssetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';

type ComparePreset = 'before' | 'split' | 'after';

interface ToolInteractiveModalProps {
  tool: ToolItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function clampSplit(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function BeforeAfterStage({ tool }: { tool: ToolItem }) {
  const before = tool.beforeMedia;
  const stageRef = useRef<HTMLDivElement>(null);
  const afterLayerRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);

  const [splitPct, setSplitPct] = useState(54);
  const [dragging, setDragging] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(
    () => tool.hotspots[0]?.id ?? null,
  );
  const draggingRef = useRef(false);
  const liveSplitRef = useRef(54);

  const applyCurtainDom = useCallback((pct: number) => {
    const clamped = clampSplit(pct);
    liveSplitRef.current = clamped;
    if (afterLayerRef.current) {
      afterLayerRef.current.style.clipPath = `inset(0 ${(100 - clamped).toFixed(2)}% 0 0)`;
    }
    if (handleRef.current) {
      handleRef.current.style.left = `${clamped.toFixed(2)}%`;
    }
  }, []);

  useEffect(() => {
    setActiveHotspotId(tool.hotspots[0]?.id ?? null);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      applyCurtainDom(54);
      setSplitPct(54);
      return;
    }

    // Play a quick visual sweep from "Before" to 54% split so the curtain feels alive on open
    applyCurtainDom(10);
    setSplitPct(10);
    let innerRaf = 0;
    const outerRaf = window.requestAnimationFrame(() => {
      innerRaf = window.requestAnimationFrame(() => {
        applyCurtainDom(54);
        setSplitPct(54);
      });
    });
    return () => {
      window.cancelAnimationFrame(outerRaf);
      window.cancelAnimationFrame(innerRaf);
    };
  }, [tool.slug, tool.hotspots, applyCurtainDom]);

  const commitSplit = useCallback(
    (next: number) => {
      const clamped = Math.round(clampSplit(next));
      liveSplitRef.current = clamped;
      applyCurtainDom(clamped);
      setSplitPct(clamped);
    },
    [applyCurtainDom],
  );

  const readClientSplit = (clientX: number): number => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return liveSplitRef.current;
    return clampSplit(((clientX - rect.left) / rect.width) * 100);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('[data-hotspot-control]')) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setDragging(true);
    applyCurtainDom(readClientSplit(event.clientX));
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    applyCurtainDom(readClientSplit(event.clientX));
  };

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    let settled = liveSplitRef.current;
    if (settled <= 6) settled = 0;
    else if (settled >= 94) settled = 100;
    commitSplit(settled);
  };

  const currentPreset: ComparePreset =
    splitPct <= 5 ? 'before' : splitPct >= 95 ? 'after' : 'split';

  const selectPreset = (preset: ComparePreset) => {
    if (preset === 'before') commitSplit(0);
    else if (preset === 'after') commitSplit(100);
    else commitSplit(54);
  };

  const activeHotspot =
    tool.hotspots.find((item) => item.id === activeHotspotId) ?? null;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="顯示狀態切換"
          className="inline-flex items-center gap-1 rounded-xl border border-rule bg-surface-solid/90 p-1"
        >
          {(
            [
              { id: 'before', label: before?.label ?? '開啟前' },
              { id: 'split', label: '滑動對比' },
              { id: 'after', label: tool.media.label },
            ] as const
          ).map((option) => {
            const active = currentPreset === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectPreset(option.id)}
                className={cn(
                  'cursor-pointer rounded-lg border-0 px-3 py-1.5 text-xs font-semibold transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-strong)] active:scale-[0.97]',
                  active
                    ? 'bg-accent text-on-accent shadow-[0_4px_14px_rgba(157,164,255,0.28)]'
                    : 'bg-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {tool.hotspots.length > 0 ? (
          <button
            type="button"
            aria-pressed={showHotspots}
            onClick={() => setShowHotspots((prev) => !prev)}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-strong)] active:scale-[0.97]',
              showHotspots
                ? 'border-accent/45 bg-accent-soft text-accent'
                : 'border-rule bg-transparent text-muted hover:text-ink',
            )}
          >
            <AppIcon name="sparkles" className="size-3.5" />
            <span>{showHotspots ? '顯示改造亮點' : '隱藏亮點標記'}</span>
          </button>
        ) : null}
      </div>

      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        data-dragging={dragging || undefined}
        style={{ aspectRatio: `${tool.media.width} / ${tool.media.height}` }}
        className="tool-compare-stage relative w-full overflow-hidden rounded-xl border border-rule bg-[#090B11] select-none touch-none"
      >
        {before ? (
          <img
            src={resolveAssetUrl(before.src)}
            width={before.width}
            height={before.height}
            alt={before.alt}
            draggable={false}
            className="pointer-events-none block size-full object-cover"
          />
        ) : null}

        <div
          ref={afterLayerRef}
          className="tool-compare-clip pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <img
            src={resolveAssetUrl(tool.media.src)}
            width={tool.media.width}
            height={tool.media.height}
            alt={tool.media.alt}
            draggable={false}
            className="block size-full object-cover"
          />
        </div>

        {/* Left / Right corner state pills */}
        {splitPct > 14 ? (
          <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-full border border-accent/35 bg-[#0B0C11]/80 px-2.5 py-1 font-mono text-[11px] font-medium text-accent backdrop-blur-sm">
            {tool.media.label}
          </span>
        ) : null}
        {before && splitPct < 86 ? (
          <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-full border border-white/20 bg-white/85 px-2.5 py-1 font-mono text-[11px] font-medium text-[#181B24] shadow-sm backdrop-blur-sm">
            {before.label}
          </span>
        ) : null}

        {/* Interactive Curtain Divider Handle (hidden when snapped to 0% or 100%) */}
        {currentPreset === 'split' ? (
          <div
            ref={handleRef}
            role="slider"
            aria-label="拖曳調整開啟前後對比位置"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={splitPct}
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') {
                event.preventDefault();
                commitSplit(splitPct - 5);
              } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                commitSplit(splitPct + 5);
              }
            }}
            style={{ left: `${splitPct}%` }}
            className="tool-compare-divider absolute inset-y-0 z-20 -translate-x-1/2 cursor-ew-resize focus:outline-none"
          >
            <span className="block h-full w-px bg-accent shadow-[0_0_12px_rgba(157,164,255,0.8)]" />
            <span className="tool-compare-knob absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-0.5 rounded-full border border-accent/60 bg-[#0B0C11]/90 text-accent shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md">
              <AppIcon name="arrow-left" className="size-3" />
              <AppIcon name="arrow-right" className="size-3" />
            </span>
          </div>
        ) : null}

        {/* Interactive Feature Hotspots */}
        {showHotspots &&
          tool.hotspots.map((spot, index) => {
            const selected = spot.id === activeHotspotId;
            const visibleInReveal =
              spot.state === 'before' ? spot.x >= splitPct - 2 : spot.x <= Math.max(splitPct + 6, 18);

            return (
              <button
                key={spot.id}
                type="button"
                data-hotspot-control
                aria-label={spot.label}
                aria-pressed={selected}
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveHotspotId(spot.id);
                  if (spot.state === 'after' && splitPct < spot.x + 14) {
                    commitSplit(Math.min(100, Math.max(76, spot.x + 14)));
                  }
                }}
                style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                className={cn(
                  'tool-hotspot-pin absolute z-30 flex size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border p-0 font-mono text-[11px] font-bold transition-[transform,opacity,background-color,border-color,color] duration-200 ease-[var(--ease-out-strong)] active:scale-90',
                  visibleInReveal ? 'opacity-100' : 'opacity-35 hover:opacity-85',
                  selected
                    ? 'scale-110 border-accent bg-accent text-on-accent shadow-[0_0_0_4px_rgba(157,164,255,0.24)]'
                    : 'border-accent/60 bg-[#0B0C11]/88 text-accent hover:scale-105 hover:border-accent',
                )}
              >
                <span className="tool-hotspot-pulse" aria-hidden="true" />
                <span className="relative z-10">{index + 1}</span>
              </button>
            );
          })}
      </div>

      {/* Single compact animated caption bar for the selected hotspot */}
      {tool.hotspots.length > 0 ? (
        <div
          key={activeHotspot?.id ?? 'none'}
          className="tool-caption-enter flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rule/80 bg-surface-subtle/50 px-3.5 py-2.5 text-xs"
        >
          {activeHotspot ? (
            <p className="m-0 text-ink-secondary">
              <strong className="mr-2 font-semibold text-accent">{activeHotspot.label}</strong>
              <span>{activeHotspot.note}</span>
            </p>
          ) : (
            <p className="m-0 text-muted">左右拖曳對比線或點擊數字標記，即時查看擴充套件前後差異。</p>
          )}
          <div className="flex items-center gap-1" data-hotspot-control>
            {tool.hotspots.map((spot, idx) => (
              <button
                key={spot.id}
                type="button"
                aria-label={`跳至第 ${idx + 1} 個亮點：${spot.label}`}
                aria-pressed={spot.id === activeHotspotId}
                onClick={() => {
                  setActiveHotspotId(spot.id);
                  if (spot.state === 'after' && splitPct < spot.x + 14) {
                    commitSplit(Math.min(100, Math.max(76, spot.x + 14)));
                  }
                }}
                className={cn(
                  'size-6 cursor-pointer rounded-md border-0 font-mono text-[11px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-95',
                  spot.id === activeHotspotId
                    ? 'bg-accent text-on-accent'
                    : 'bg-surface-subtle text-muted hover:text-ink',
                )}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LiveDemoStage({ tool }: { tool: ToolItem }) {
  const [frameReady, setFrameReady] = useState(false);

  useEffect(() => {
    setFrameReady(false);
  }, [tool.slug]);

  const cueText =
    tool.demoCue ??
    (tool.interactiveMode === 'live-whiteboard'
      ? '可直接拖動畫布、點擊上方「演算法積木」或切換明暗底色'
      : tool.interactiveHint);
  const metaText =
    tool.demoMeta ??
    (tool.interactiveMode === 'live-whiteboard'
      ? 'Canvas 2D · Live Sandbox'
      : 'Extension · Live Sandbox');
  const loadingLabel =
    tool.interactiveMode === 'live-whiteboard' ? '正在載入互動白板…' : '正在載入互動工作台…';

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="inline-flex items-center gap-2 text-ink-secondary">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
          {cueText}
        </span>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-muted">{metaText}</span>
          {tool.demoSrc ? (
            <a
              href={resolveAssetUrl(tool.demoSrc)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-rule/80 bg-surface-subtle/60 px-2 py-0.5 font-mono text-[11px] text-ink-secondary no-underline transition-colors hover:border-accent/50 hover:text-accent"
            >
              <span>全螢幕開啟</span>
              <AppIcon name="arrow-up-right" className="size-3" />
            </a>
          ) : null}
        </div>
      </div>

      <div className="relative h-[min(64vh,550px)] min-h-[380px] w-full overflow-hidden rounded-xl border border-rule bg-[#090B11]">
        {!frameReady ? (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center bg-[#090B11]"
          >
            <div className="flex flex-col items-center gap-2 text-xs text-muted">
              <span className="size-5 animate-spin rounded-full border-2 border-rule border-t-accent" />
              <span>{loadingLabel}</span>
            </div>
          </div>
        ) : null}

        {tool.demoSrc ? (
          <iframe
            src={resolveAssetUrl(tool.demoSrc)}
            title={`${tool.title} 互動試玩視窗`}
            onLoad={() => setFrameReady(true)}
            className={cn(
              'block size-full border-0 transition-opacity duration-280 ease-[var(--ease-out-strong)]',
              frameReady ? 'opacity-100' : 'opacity-0',
            )}
          />
        ) : null}
      </div>
    </div>
  );
}

export default function ToolInteractiveModal({
  tool,
  open,
  onOpenChange,
}: ToolInteractiveModalProps) {
  const toast = useAppToast();

  const handleDownloadClick = () => {
    toast.add({
      title: '開始下載套件',
      description: `${tool.download.fileName}（${tool.download.sizeLabel}）`,
    });
  };

  const isLiveDemo = tool.interactiveMode !== 'before-after' && Boolean(tool.demoSrc);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="tool-modal-backdrop fixed inset-0 z-40 bg-scrim backdrop-blur-xs" />

        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
          <Dialog.Popup
            aria-describedby={undefined}
            className="tool-modal-popup pointer-events-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[1060px] flex-col overflow-hidden rounded-2xl border border-rule bg-[#10131D]/96 text-ink shadow-[0_28px_80px_rgba(3,5,10,0.78)] backdrop-blur-xl sm:max-h-[calc(100dvh-2.5rem)]"
          >
          <div className="flex items-start justify-between gap-4 border-b border-rule/80 px-5 py-3.5 sm:px-6">
            <div className="min-w-0 space-y-0.5">
              <p className="m-0 font-mono text-[11px] text-muted tabular-nums">
                {[tool.category, tool.version].filter(Boolean).join(' · ')}
              </p>
              <Dialog.Title className="m-0 font-serif text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {tool.title}
              </Dialog.Title>
            </div>

            <Dialog.Close
              aria-label="關閉互動體驗視窗"
              className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-rule/70 bg-transparent text-muted transition-[background-color,color,border-color,transform] duration-150 hover:border-rule hover:bg-surface-subtle hover:text-ink active:scale-95"
            >
              <AppIcon name="x" className="size-4.5" />
            </Dialog.Close>
          </div>

          <div className="dark-scrollbar flex-1 overflow-y-auto px-5 py-3.5 sm:px-6 sm:py-4">
            {isLiveDemo ? (
              <LiveDemoStage tool={tool} />
            ) : (
              <BeforeAfterStage tool={tool} />
            )}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-rule/80 bg-[#0B0D14]/90 px-5 py-3.5 sm:px-6">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-xs text-ink-secondary tabular-nums">
                {[tool.download.format, tool.download.sizeLabel].join(' · ')}
              </span>
              <span className="text-[11px] text-muted">
                下載 ZIP 後解壓縮，於 chrome://extensions 載入資料夾
              </span>
            </div>

            <a
              href={resolveAssetUrl(tool.download.href)}
              download={tool.download.fileName}
              onClick={handleDownloadClick}
              className={buttonClasses('primary', 'sm', 'group/dl shadow-[0_8px_22px_rgba(157,164,255,0.18)]')}
            >
              <AppIcon
                name="download"
                className="size-3.5 transition-transform duration-150 ease-[var(--ease-out-strong)] group-hover/dl:translate-y-0.5"
              />
              <span>{tool.download.label}</span>
            </a>
          </footer>
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
