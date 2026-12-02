import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalAction } from '@/components/ui/ActionLink';
import { site } from '@/content';
import { resolveAssetUrl } from '@/lib/assets';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';
import {
  buildSkyIslandModel,
  hashFriendSeed,
  renderSkyIslandsScene,
  type ProjectedIsland,
} from './sky-islands-engine';

function modIndex(n: number, count: number): number {
  if (count <= 0) return 0;
  return ((n % count) + count) % count;
}

function safeHostname(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch {
    return href;
  }
}

function FriendMedallion({ src, name }: { src?: string; name: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className="sky-island-avatar flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-solid font-brand text-lg font-semibold text-ink ring-1 ring-rule sm:size-16 sm:text-xl"
      aria-hidden="true"
    >
      {src && !failed ? (
        <img
          src={resolveAssetUrl(src)}
          alt=""
          width={64}
          height={64}
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span>{name.slice(0, 1)}</span>
      )}
    </span>
  );
}

export function FriendsWorld() {
  const { heading, items, emptyText } = site.friends;
  usePageTitle(heading);

  const count = items.length;
  const [activeIndex, setActiveIndex] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const beaconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const progressRef = useRef(0);
  const targetStepRef = useRef(0);
  const velocityRef = useRef(0);
  const draggingRef = useRef(false);
  const activeIndexRef = useRef(0);
  const wakeRef = useRef<() => void>(() => {});

  const models = useMemo(
    () => items.map((item, idx) => buildSkyIslandModel(hashFriendSeed(`${item.href}|${item.name}`, idx), idx)),
    [items],
  );

  const stepBy = (delta: number) => {
    if (count === 0) return;
    if (count === 1) {
      velocityRef.current = delta * 1.35;
      wakeRef.current();
      return;
    }
    targetStepRef.current = Math.round(targetStepRef.current) + delta;
    const nextIdx = modIndex(targetStepRef.current, count);
    activeIndexRef.current = nextIdx;
    setActiveIndex(nextIdx);
    wakeRef.current();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || count === 0) return;

    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionMedia.matches;
    let rafId: number | null = null;
    let lastFrameTs = performance.now();
    const startTs = lastFrameTs;

    const syncNearestActive = (progress: number) => {
      const idx = modIndex(Math.round(progress), count);
      if (idx !== activeIndexRef.current) {
        activeIndexRef.current = idx;
        setActiveIndex(idx);
      }
    };

    const applyProjectedOverlays = (projections: readonly ProjectedIsland[]) => {
      const vw = window.innerWidth;
      const isDesktop = vw >= 1024;
      const minSummitY = isDesktop ? 198 : 238;

      for (const proj of projections) {
        const beaconEl = beaconRefs.current[proj.index];
        if (beaconEl) {
          if (proj.focus <= 0.015) {
            beaconEl.style.opacity = '0';
            beaconEl.style.visibility = 'hidden';
            beaconEl.style.pointerEvents = 'none';
          } else {
            const lift = reducedMotion ? 0 : (1 - proj.focus) * 18;
            const scale = reducedMotion ? 1 : 0.92 + 0.08 * proj.focus;
            const anchorY = Math.max(minSummitY, proj.summitY - 8) + lift;
            beaconEl.style.visibility = 'visible';
            beaconEl.style.opacity = proj.focus.toFixed(3);
            beaconEl.style.pointerEvents = proj.focus > 0.55 ? 'auto' : 'none';
            beaconEl.style.transform = `translate3d(${proj.screenX.toFixed(1)}px, ${anchorY.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
          }
        }

        const nodeEl = nodeRefs.current[proj.index];
        if (nodeEl) {
          const sidebarClear = !isDesktop || proj.screenX > (vw >= 1280 ? 316 : 284);
          const showDistantNode = count > 1 && sidebarClear && proj.alpha > 0.16 && proj.focus < 0.42;
          if (!showDistantNode) {
            nodeEl.style.opacity = '0';
            nodeEl.style.visibility = 'hidden';
            nodeEl.style.pointerEvents = 'none';
          } else {
            const hitSize = Math.max(48, Math.min(168, proj.radiusPx * 1.55));
            const labelAlpha = Math.min(0.88, proj.alpha * (1 - proj.focus) * 0.95);
            nodeEl.style.visibility = 'visible';
            nodeEl.style.pointerEvents = 'auto';
            nodeEl.style.width = `${hitSize.toFixed(0)}px`;
            nodeEl.style.height = `${hitSize.toFixed(0)}px`;
            nodeEl.style.opacity = labelAlpha.toFixed(3);
            nodeEl.style.transform = `translate3d(${proj.screenX.toFixed(1)}px, ${proj.centerY.toFixed(1)}px, 0) translate(-50%, -50%)`;
          }
        }
      }
    };

    const drawOnce = (now: number) => {
      const elapsedSec = (now - startTs) / 1000;
      const projections = renderSkyIslandsScene(
        canvas,
        models,
        progressRef.current,
        elapsedSec,
        reducedMotion,
      );
      applyProjectedOverlays(projections);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
      lastFrameTs = now;

      if (!draggingRef.current) {
        if (reducedMotion) {
          progressRef.current = targetStepRef.current;
          velocityRef.current = 0;
        } else {
          // Critically-damped spring for smooth velocity-inheriting island transitions
          const stiffness = 148;
          const damping = 23;
          const displacement = progressRef.current - targetStepRef.current;
          const accel = -stiffness * displacement - damping * velocityRef.current;
          velocityRef.current += accel * dt;
          progressRef.current += velocityRef.current * dt;

          if (Math.abs(displacement) < 0.0008 && Math.abs(velocityRef.current) < 0.002) {
            progressRef.current = targetStepRef.current;
            velocityRef.current = 0;
          }
        }
      }

      syncNearestActive(progressRef.current);
      drawOnce(now);

      if (reducedMotion && !draggingRef.current && progressRef.current === targetStepRef.current) {
        rafId = null;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (document.hidden) return;
      if (reducedMotion && !draggingRef.current) {
        progressRef.current = targetStepRef.current;
        velocityRef.current = 0;
        syncNearestActive(progressRef.current);
        drawOnce(performance.now());
        return;
      }
      if (rafId === null) {
        lastFrameTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    wakeRef.current = ensureLoop;

    // Wheel interaction: push islands forward or backward one by one
    let wheelAccum = 0;
    let lastWheelTs = 0;
    let lastAbsDelta = 0;
    let lastStepTs = 0;
    let lastStepDir = 0;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      // Do not hijack wheel if a dialog/drawer popup is open
      if (document.querySelector('[role="dialog"][data-open]')) return;

      const primaryDelta = Math.abs(event.deltaY) >= Math.abs(event.deltaX)
        ? event.deltaY
        : event.deltaX;
      if (primaryDelta === 0) return;

      event.preventDefault();

      const now = performance.now();
      const unitScale = event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 36
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? 320
          : 1;
      const pxDelta = primaryDelta * unitScale;
      const absPx = Math.abs(pxDelta);

      if (now - lastWheelTs > 180) {
        wheelAccum = 0;
      }

      const dir = pxDelta > 0 ? 1 : -1;
      const isInertiaTail =
        dir === lastStepDir &&
        now - lastStepTs < 250 &&
        now - lastWheelTs < 65 &&
        absPx <= lastAbsDelta * 1.04;

      lastWheelTs = now;
      lastAbsDelta = absPx;

      if (isInertiaTail) {
        wheelAccum = 0;
        return;
      }

      wheelAccum += pxDelta;
      const threshold = 38;

      if (Math.abs(wheelAccum) >= threshold) {
        const stepDir = wheelAccum > 0 ? 1 : -1;
        wheelAccum = 0;
        lastStepTs = now;
        lastStepDir = stepDir;

        if (count === 1) {
          velocityRef.current = Math.max(-1.6, Math.min(1.6, velocityRef.current + stepDir * 1.15));
        } else {
          targetStepRef.current += stepDir;
        }
        ensureLoop();
      }
    };

    // Pointer / Touch 1:1 TRACK + velocity-seeded spring RELEASE
    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let startProgress = 0;
    let lastMoveAxis = 0;
    let lastMoveTs = 0;
    let pointerVelocity = 0;
    let moved = false;

    const onPointerDown = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('a, button')) return;

      activePointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startProgress = progressRef.current;
      lastMoveAxis = 0;
      lastMoveTs = performance.now();
      pointerVelocity = 0;
      moved = false;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      const dist = Math.hypot(dx, dy);

      if (!moved && dist > 6) {
        moved = true;
        draggingRef.current = true;
        stage.setPointerCapture(event.pointerId);
      }
      if (!moved) return;

      // Natural axis: swipe up or swipe left advances forward (+progress); down or right pulls back (-progress)
      const axisPx = Math.abs(dy) >= Math.abs(dx) ? -dy : -dx;
      const now = performance.now();
      const dtSec = Math.max(0.004, (now - lastMoveTs) / 1000);
      const pxPerIsland = 175;
      const deltaIslands = axisPx / pxPerIsland;

      pointerVelocity = ((axisPx - lastMoveAxis) / pxPerIsland) / dtSec;
      lastMoveAxis = axisPx;
      lastMoveTs = now;

      if (count === 1) {
        progressRef.current = deltaIslands * 0.22;
      } else {
        progressRef.current = startProgress + deltaIslands;
      }

      syncNearestActive(progressRef.current);
      ensureLoop();
    };

    const finishPointer = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      activePointerId = null;
      if (stage.hasPointerCapture(event.pointerId)) {
        stage.releasePointerCapture(event.pointerId);
      }
      if (!draggingRef.current) return;

      draggingRef.current = false;
      const clampedVel = Math.max(-4.5, Math.min(4.5, pointerVelocity));
      velocityRef.current = reducedMotion ? 0 : clampedVel;

      if (count === 1) {
        targetStepRef.current = 0;
      } else {
        const projected = progressRef.current + Math.max(-0.68, Math.min(0.68, clampedVel * 0.16));
        targetStepRef.current = Math.round(projected);
      }
      ensureLoop();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('[role="dialog"][data-open]')) return;

      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        stepBy(1);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        stepBy(-1);
      }
    };

    const onResize = () => {
      drawOnce(performance.now());
      ensureLoop();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        ensureLoop();
      }
    };

    const onMotionPrefChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      stopLoop();
      ensureLoop();
    };

    ensureLoop();

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionMedia.addEventListener('change', onMotionPrefChange);

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', finishPointer);
    stage.addEventListener('pointercancel', finishPointer);
    stage.addEventListener('lostpointercapture', finishPointer);

    return () => {
      wakeRef.current = () => {};
      stopLoop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionMedia.removeEventListener('change', onMotionPrefChange);

      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', finishPointer);
      stage.removeEventListener('pointercancel', finishPointer);
      stage.removeEventListener('lostpointercapture', finishPointer);
    };
  }, [count, models]);

  if (count === 0) {
    return (
      <div className="page-enter flex flex-1 flex-col justify-center py-12">
        <h1 className="m-0 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {heading}
        </h1>
        <p className="m-0 mt-4 text-ink-secondary">{emptyText}</p>
      </div>
    );
  }

  const currentFriend = items[activeIndex] ?? items[0]!;

  const skyLayers = typeof document !== 'undefined'
    ? createPortal(
        <>
          {/* Full-viewport seamless 3D sky islands canvas — blends directly into #0B0C11 behind SiteSidebar */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 size-full"
          />

          {/* Distant sky-island click targets */}
          {items.map((entry, index) => (
            <button
              key={`node-${entry.href}-${index}`}
              ref={(el) => {
                nodeRefs.current[index] = el;
              }}
              type="button"
              aria-label={`將 ${entry.name} 的浮島推進至前景`}
              onClick={() => {
                const backLimit = -Math.min(1.05, count * 0.42);
                const frontLimit = backLimit + count;
                let rel = (index - progressRef.current) % count;
                if (rel < backLimit) rel += count;
                if (rel >= frontLimit) rel -= count;
                targetStepRef.current = Math.round(progressRef.current + rel);
                const nextIdx = modIndex(targetStepRef.current, count);
                activeIndexRef.current = nextIdx;
                setActiveIndex(nextIdx);
                wakeRef.current();
              }}
              className="sky-island-distant-node fixed top-0 left-0 z-20 cursor-pointer border-0 bg-transparent p-0"
              style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
            >
              <span className="sky-island-distant-label font-mono text-[11px] text-muted">
                {entry.name}
              </span>
            </button>
          ))}

          {/* Floating Website Avatar & Name emerging above the active foreground island */}
          {items.map((entry, index) => {
            const hostname = safeHostname(entry.href);
            return (
              <div
                key={`beacon-${entry.href}-${index}`}
                ref={(el) => {
                  beaconRefs.current[index] = el;
                }}
                className="sky-island-beacon-wrap fixed top-0 left-0 z-20 will-change-transform"
                style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
              >
                <ExternalAction
                  href={entry.href}
                  aria-label={`造訪 ${entry.name}（${hostname}）`}
                  className="sky-island-beacon group flex flex-col items-center text-center no-underline"
                >
                  <FriendMedallion src={entry.avatar} name={entry.name} />

                  <span className="sky-island-title mt-2.5 inline-flex items-center gap-1.5 font-serif text-xl font-semibold tracking-tight text-ink transition-colors duration-150 group-hover:text-accent sm:text-2xl">
                    <span className="max-w-[20ch] truncate">{entry.name}</span>
                    <AppIcon
                      name="arrow-up-right"
                      className="sky-island-arrow size-4 shrink-0 text-muted transition-[transform,color] duration-150 ease-[var(--ease-out-strong)] group-hover:text-accent"
                    />
                  </span>

                  <span className="sky-island-domain mt-0.5 font-mono text-xs text-muted">
                    {hostname}
                  </span>

                  {entry.description ? (
                    <span className="sky-island-desc mt-1.5 line-clamp-2 max-w-[26ch] text-xs leading-relaxed text-ink-secondary sm:text-sm">
                      {entry.description}
                    </span>
                  ) : null}

                  <span className="sky-island-tether mt-2.5 block h-6 w-px" aria-hidden="true" />
                </ExternalAction>
              </div>
            );
          })}
        </>,
        document.body,
      )
    : null;

  return (
    <>
      {skyLayers}

      {/* Interactive gesture surface occupying the open sky stage beside SiteSidebar */}
      <section
        ref={stageRef}
        aria-label={`${heading}空中浮島世界`}
        className="sky-islands-stage relative flex min-h-[calc(100dvh-4.25rem)] w-full flex-1 flex-col justify-between py-4 select-none lg:h-full lg:min-h-0 lg:py-8"
      >
        {/* Whisper-light frameless heading */}
        <header className="pointer-events-none flex items-baseline justify-between gap-4">
          <h1 className="m-0 font-serif text-2xl font-semibold tracking-tight text-ink/90 sm:text-3xl">
            {heading}
          </h1>
          <span className="font-mono text-xs text-muted tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
        </header>

        {/* Screen-reader live status */}
        <p className="sr-only" aria-live="polite">
          目前浮島：{currentFriend.name}
        </p>
      </section>
    </>
  );
}
