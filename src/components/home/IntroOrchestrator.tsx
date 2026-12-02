import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CatAvatar } from '@/components/ui/CatAvatar';
import { profile, site } from '@/content';

export type IntroPhase = 'solo-cat' | 'brand' | 'splitting' | 'hero' | 'done';

let hasPlayedSessionIntro = false;

export function getInitialIntroPhase(isHomeRoute: boolean): IntroPhase {
  if (typeof window === 'undefined') return 'done';
  if (hasPlayedSessionIntro) return 'done';
  if (!isHomeRoute) return 'done';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done';
  return 'solo-cat';
}

interface IntroOrchestratorProps {
  phase: IntroPhase;
  onPhaseChange: (next: IntroPhase) => void;
}

function getVisibleRect(selector: string): DOMRect | null {
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLElement)) return null;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 ? rect : null;
}

function animateElementToTarget(
  el: HTMLElement | null,
  from: DOMRect,
  to: DOMRect,
  duration: number,
  delay = 0,
) {
  if (!el || typeof el.animate !== 'function') return null;

  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const scale = to.height / Math.max(1, from.height);

  el.style.position = 'fixed';
  el.style.left = `${from.left}px`;
  el.style.top = `${from.top}px`;
  el.style.width = `${from.width}px`;
  el.style.height = `${from.height}px`;
  el.style.margin = '0';
  el.style.transformOrigin = 'top left';

  return el.animate(
    [
      { transform: 'translate3d(0px, 0px, 0) scale(1)', opacity: 1, offset: 0 },
      {
        transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
        opacity: 1,
        offset: 0.78,
      },
      {
        transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
        opacity: 0,
        offset: 1,
      },
    ],
    {
      duration,
      delay,
      easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
      fill: 'forwards',
    },
  );
}

export function IntroOrchestrator({ phase, onPhaseChange }: IntroOrchestratorProps) {
  const centerCatRef = useRef<HTMLDivElement>(null);
  const centerBrandRef = useRef<HTMLDivElement>(null);
  const [flipStarted, setFlipStarted] = useState(false);

  useEffect(() => {
    hasPlayedSessionIntro = true;
    if (phase === 'done') return;

    if (phase === 'solo-cat') {
      const timer = window.setTimeout(() => onPhaseChange('brand'), 600);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'brand') {
      const timer = window.setTimeout(() => onPhaseChange('splitting'), 640);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'splitting') {
      const heroTimer = window.setTimeout(() => onPhaseChange('hero'), 460);
      return () => window.clearTimeout(heroTimer);
    }

    if (phase === 'hero') {
      const doneTimer = window.setTimeout(() => onPhaseChange('done'), 720);
      return () => window.clearTimeout(doneTimer);
    }
  }, [phase, onPhaseChange]);

  useLayoutEffect(() => {
    if (phase !== 'splitting' || flipStarted) return;

    const srcCat = centerCatRef.current?.getBoundingClientRect();
    const srcBrand = centerBrandRef.current?.getBoundingClientRect();
    const dstSidebarCat =
      getVisibleRect('[data-intro-target="sidebar-cat"]') ??
      getVisibleRect('[data-intro-target="hero-cat"]');
    const dstBrand =
      getVisibleRect('[data-intro-target="sidebar-brand"]') ??
      getVisibleRect('[data-intro-target="header-brand"]');

    setFlipStarted(true);

    if (srcCat && dstSidebarCat) {
      animateElementToTarget(centerCatRef.current, srcCat, dstSidebarCat, 660, 0);
    }
    if (srcBrand && dstBrand) {
      animateElementToTarget(centerBrandRef.current, srcBrand, dstBrand, 660, 20);
    }
  }, [phase, flipStarted]);

  if (phase === 'done') return null;

  const isPreSplit = phase === 'solo-cat' || phase === 'brand';

  return (
    <div
      aria-hidden="true"
      data-intro-veil={isPreSplit ? 'solid' : 'fading'}
      className="intro-orchestrator pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <div className="intro-veil absolute inset-0 bg-canvas" />
      <div className="intro-halo pointer-events-none absolute inset-0" />

      {/* Unified Center Stage -> Travels Directly to Top-Left Target */}
      <div className="absolute inset-0 flex items-center justify-center px-6">
        <div
          className="intro-center-lockup flex items-center gap-5 sm:gap-6"
          data-stage={phase}
        >
          <div ref={centerCatRef} className="intro-center-cat shrink-0">
            <CatAvatar size="xl" framed={false} className="size-20 sm:size-24" />
          </div>

          <div ref={centerBrandRef} className="intro-center-brand shrink-0">
            <p className="m-0 font-brand text-[2rem] leading-none font-bold tracking-[-0.035em] text-ink sm:text-[2.45rem]">
              {site.brandWordmark}
            </p>
            <span className="intro-center-rule mt-1.5 block h-px w-full bg-rule" />
            <p className="m-0 mt-1.5 font-mono text-xs text-muted sm:text-sm">@{profile.handle}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
