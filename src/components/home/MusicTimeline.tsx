import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

interface MusicTimelineProps {
  anchorIndex: number;
  followDelay?: number;
  children: ReactNode;
}

function rowCenter(row: Element | null) {
  return row instanceof HTMLElement ? row.offsetTop + row.offsetHeight / 2 : 0;
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function MusicTimeline({ anchorIndex, followDelay, children }: MusicTimelineProps) {
  const cameraRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const boundsRef = useRef({ first: 0, last: 0, anchor: 0 });
  const currentYRef = useRef(0);
  const targetYRef = useRef(0);
  const manualModeRef = useRef(false);
  const initializedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const speedRef = useRef(12);
  const followTimerRef = useRef<number | undefined>(undefined);

  const applyTransform = (y: number) => {
    const list = listRef.current;
    if (list) {
      list.style.transform = `translate3d(0, ${-y.toFixed(2)}px, 0)`;
    }
  };

  const stopAnimation = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const startAnimation = (speed: number) => {
    speedRef.current = speed;
    if (prefersReducedMotion()) {
      stopAnimation();
      currentYRef.current = targetYRef.current;
      applyTransform(currentYRef.current);
      return;
    }
    if (rafRef.current !== null) return;

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const diff = targetYRef.current - currentYRef.current;
      if (Math.abs(diff) < 0.25) {
        currentYRef.current = targetYRef.current;
        applyTransform(currentYRef.current);
        rafRef.current = null;
        return;
      }

      const factor = 1 - Math.exp(-speedRef.current * dt);
      currentYRef.current += diff * factor;
      applyTransform(currentYRef.current);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const clampOffset = (value: number) => {
    const { first, last } = boundsRef.current;
    return Math.max(first, Math.min(value, last));
  };

  const scheduleAutoReturn = () => {
    if (followDelay === undefined) return;
    window.clearTimeout(followTimerRef.current);
    followTimerRef.current = window.setTimeout(() => {
      manualModeRef.current = false;
      targetYRef.current = boundsRef.current.anchor;
      startAnimation(9);
    }, followDelay);
  };

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const anchor = list.children.item(anchorIndex);

    // Track changes recenter the playlist; lyrics keep manual browsing position until followDelay.
    if (followDelay === undefined) {
      manualModeRef.current = false;
    }

    const measureAndAlign = () => {
      const first = rowCenter(list.firstElementChild);
      const last = rowCenter(list.lastElementChild);
      const anchorCenter = rowCenter(anchor);
      boundsRef.current = { first, last, anchor: anchorCenter };

      if (!initializedRef.current) {
        initializedRef.current = true;
        currentYRef.current = anchorCenter;
        targetYRef.current = anchorCenter;
        applyTransform(anchorCenter);
        return;
      }

      if (manualModeRef.current) {
        targetYRef.current = clampOffset(targetYRef.current);
      } else {
        targetYRef.current = anchorCenter;
        startAnimation(9);
      }
    };

    measureAndAlign();
    const observer = new ResizeObserver(measureAndAlign);
    observer.observe(list);
    if (anchor) observer.observe(anchor);
    return () => observer.disconnect();
  }, [anchorIndex, followDelay]);

  useEffect(() => {
    const camera = cameraRef.current;
    const list = listRef.current;
    if (!camera || !list) return;

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.deltaY === 0) {
        return;
      }
      if (list.childElementCount < 2) return;
      event.preventDefault();

      const units =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 24
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? camera.clientHeight
            : 1;

      manualModeRef.current = true;
      targetYRef.current = clampOffset(targetYRef.current + event.deltaY * units);
      startAnimation(18);
      scheduleAutoReturn();
    };

    let activePointerId: number | null = null;
    let startY = 0;
    let startTargetY = 0;
    let lastMoveY = 0;
    let lastMoveTime = 0;
    let velocityY = 0;
    let dragged = false;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || list.childElementCount < 2) return;
      activePointerId = event.pointerId;
      startY = event.clientY;
      lastMoveY = event.clientY;
      lastMoveTime = performance.now();
      startTargetY = currentYRef.current;
      targetYRef.current = currentYRef.current;
      velocityY = 0;
      dragged = false;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      const now = performance.now();
      const dy = event.clientY - startY;
      if (!dragged && Math.abs(dy) > 5) {
        dragged = true;
        camera.setPointerCapture(event.pointerId);
        manualModeRef.current = true;
      }
      if (!dragged) return;

      const dt = Math.max(1, now - lastMoveTime);
      velocityY = (lastMoveY - event.clientY) / dt;
      lastMoveY = event.clientY;
      lastMoveTime = now;

      const nextY = clampOffset(startTargetY - dy);
      targetYRef.current = nextY;
      currentYRef.current = nextY;
      stopAnimation();
      applyTransform(nextY);
    };

    const finishDrag = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      activePointerId = null;
      if (camera.hasPointerCapture(event.pointerId)) {
        camera.releasePointerCapture(event.pointerId);
      }
      if (!dragged) return;

      const momentum = Math.abs(velocityY) > 0.08 ? velocityY * 160 : 0;
      targetYRef.current = clampOffset(currentYRef.current + momentum);
      startAnimation(14);
      scheduleAutoReturn();
    };

    const onClickCapture = (event: MouseEvent) => {
      if (dragged) {
        event.preventDefault();
        event.stopPropagation();
        dragged = false;
      }
    };

    camera.addEventListener('wheel', onWheel, { passive: false });
    camera.addEventListener('pointerdown', onPointerDown);
    camera.addEventListener('pointermove', onPointerMove);
    camera.addEventListener('pointerup', finishDrag);
    camera.addEventListener('pointercancel', finishDrag);
    camera.addEventListener('click', onClickCapture, true);

    return () => {
      window.clearTimeout(followTimerRef.current);
      stopAnimation();
      camera.removeEventListener('wheel', onWheel);
      camera.removeEventListener('pointerdown', onPointerDown);
      camera.removeEventListener('pointermove', onPointerMove);
      camera.removeEventListener('pointerup', finishDrag);
      camera.removeEventListener('pointercancel', finishDrag);
      camera.removeEventListener('click', onClickCapture, true);
    };
  }, [followDelay]);

  useEffect(() => {
    const camera = cameraRef.current;
    const plane = planeRef.current;
    if (!camera || !plane || typeof window === 'undefined') return;

    const media = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    const BASE_RY = -26;
    const BASE_RX = 4;
    let currentRY = BASE_RY;
    let currentRX = BASE_RX;
    let targetRY = BASE_RY;
    let targetRX = BASE_RX;
    let rafId: number | null = null;

    const stopTilt = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tickTilt = () => {
      currentRY += (targetRY - currentRY) * 0.14;
      currentRX += (targetRX - currentRX) * 0.14;

      if (Math.abs(targetRY - currentRY) < 0.02 && Math.abs(targetRX - currentRX) < 0.02) {
        currentRY = targetRY;
        currentRX = targetRX;
        if (targetRY === BASE_RY && targetRX === BASE_RX) {
          plane.style.transform = '';
        } else {
          plane.style.transform = `rotateY(${currentRY.toFixed(2)}deg) rotateX(${currentRX.toFixed(2)}deg)`;
        }
        rafId = null;
        return;
      }

      plane.style.transform = `rotateY(${currentRY.toFixed(2)}deg) rotateX(${currentRX.toFixed(2)}deg)`;
      rafId = window.requestAnimationFrame(tickTilt);
    };

    const startTilt = () => {
      if (!media.matches || prefersReducedMotion()) return;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tickTilt);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !media.matches || prefersReducedMotion()) return;
      const rect = camera.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      targetRY = BASE_RY + Math.max(-1, Math.min(1, nx)) * 2.2;
      targetRX = BASE_RX - Math.max(-1, Math.min(1, ny)) * 1.6;
      startTilt();
    };

    const onPointerLeave = () => {
      targetRY = BASE_RY;
      targetRX = BASE_RX;
      startTilt();
    };

    const onMediaChange = () => {
      if (!media.matches) {
        stopTilt();
        currentRY = BASE_RY;
        currentRX = BASE_RX;
        targetRY = BASE_RY;
        targetRX = BASE_RX;
        plane.style.transform = '';
      }
    };

    camera.addEventListener('pointermove', onPointerMove, { passive: true });
    camera.addEventListener('pointerleave', onPointerLeave);
    media.addEventListener('change', onMediaChange);

    return () => {
      stopTilt();
      plane.style.transform = '';
      camera.removeEventListener('pointermove', onPointerMove);
      camera.removeEventListener('pointerleave', onPointerLeave);
      media.removeEventListener('change', onMediaChange);
    };
  }, []);

  return (
    <div ref={cameraRef} className="music-camera">
      <div ref={planeRef} className="music-plane">
        <div ref={listRef} className="music-timeline">
          {children}
        </div>
      </div>
    </div>
  );
}
