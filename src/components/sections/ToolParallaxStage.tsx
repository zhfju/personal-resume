import { useEffect, useRef } from 'react';
import { resolveAssetUrl } from '@/lib/assets';
import { AppIcon } from '@/lib/icons';

interface ToolParallaxStageProps {
  src: string;
  width: number;
  height: number;
  alt: string;
  cueLabel?: string;
}

/**
 * Clean single-frame showcase stage with subtle pointer tilt, specular sheen,
 * and an unobtrusive interactive cue pill.
 */
export function ToolParallaxStage({
  src,
  width,
  height,
  alt,
  cueLabel = '互動體驗',
}: ToolParallaxStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === 'undefined') return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (motionQuery.matches) return;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId: number | null = null;

    const applyTransform = () => {
      const frame = frameRef.current;
      const sheen = sheenRef.current;
      if (frame) {
        frame.style.transform = `rotateY(${(curX * 2.8).toFixed(2)}deg) rotateX(${(-curY * 2.2).toFixed(2)}deg)`;
      }
      if (sheen) {
        const gx = 50 + curX * 28;
        const gy = 50 + curY * 28;
        sheen.style.background = `radial-gradient(58% 58% at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(157, 164, 255, 0.14) 0%, transparent 72%)`;
      }
    };

    const tick = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      applyTransform();

      if (Math.abs(targetX - curX) < 0.004 && Math.abs(targetY - curY) < 0.004) {
        curX = targetX;
        curY = targetY;
        applyTransform();
        rafId = null;
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !pointerQuery.matches) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
      wake();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      wake();
    };

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div ref={stageRef} className="tool-parallax-stage w-full">
      <div
        ref={frameRef}
        className="tool-stage-frame relative aspect-[16/10] w-full overflow-clip rounded-xl border border-rule/80 bg-[#090B11] will-change-transform"
      >
        <img
          src={resolveAssetUrl(src)}
          width={width}
          height={height}
          alt={alt}
          className="tool-stage-image size-full object-cover object-top"
        />
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen"
        />
        <span
          aria-hidden="true"
          className="tool-stage-cue pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090B11]/82 px-3 py-1 font-mono text-[11px] font-medium text-ink shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
        >
          <AppIcon name="sparkles" className="size-3 text-accent" />
          <span>{cueLabel}</span>
          <AppIcon name="arrow-up-right" className="tool-cue-arrow size-3 text-muted" />
        </span>
      </div>
    </div>
  );
}
