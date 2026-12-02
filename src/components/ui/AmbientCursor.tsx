import { useEffect, useRef } from 'react';

export function AmbientCursor() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    let visible = false;
    let targetX = -200;
    let targetY = -200;
    let glowX = -200;
    let glowY = -200;
    let lastTime = 0;
    let rafId: number | null = null;

    const render = () => {
      const glow = glowRef.current;
      if (glow) {
        glow.style.opacity = visible ? '1' : '0';
        glow.style.transform = `translate3d(${glowX.toFixed(1)}px, ${glowY.toFixed(1)}px, 0)`;
      }
    };

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const factor = 1 - Math.exp(-10 * dt);
      glowX += (targetX - glowX) * factor;
      glowY += (targetY - glowY) * factor;
      render();

      if (Math.abs(targetX - glowX) < 0.35 && Math.abs(targetY - glowY) < 0.35) {
        glowX = targetX;
        glowY = targetY;
        render();
        rafId = null;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (rafId === null && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        glowX = targetX;
        glowY = targetY;
      }
      ensureLoop();
    };

    const onLeave = () => {
      visible = false;
      render();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return <div ref={glowRef} aria-hidden="true" className="ambient-cursor-glow" />;
}
