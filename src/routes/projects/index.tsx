import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProjectCard } from '@/components/ui/ProjectCard';
import { projects } from '@/content';
import { usePageTitle } from '@/lib/use-page-title';

function ProjectsIndexPage() {
  usePageTitle('作品集');
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    let targetLeft = el.scrollLeft;
    let rafId: number | null = null;
    let snapTimer: number | undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = Array.from(el.children).filter((card): card is HTMLElement => card instanceof HTMLElement);

    function nearestCardLeft(left: number) {
      if (cards.length === 0) return left;
      const maxScroll = Math.max(0, el!.scrollWidth - el!.clientWidth);
      let best = cards[0]!.offsetLeft;
      for (const card of cards) {
        const clamped = Math.min(maxScroll, card.offsetLeft);
        if (Math.abs(clamped - left) < Math.abs(best - left)) {
          best = clamped;
        }
      }
      return best;
    }

    const stopLerp = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.clearTimeout(snapTimer);
      el.style.scrollSnapType = '';
    };

    const startLerp = () => {
      if (reducedMotion.matches) {
        el.scrollLeft = targetLeft;
        el.style.scrollSnapType = '';
        return;
      }
      if (rafId !== null) return;
      el.style.scrollSnapType = 'none';
      let lastTime = performance.now();
      let position = el.scrollLeft;

      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const diff = targetLeft - position;
        if (Math.abs(diff) < 0.4) {
          el.scrollLeft = targetLeft;
          el.style.scrollSnapType = '';
          rafId = null;
          return;
        }
        position += diff * (1 - Math.exp(-13 * dt));
        el.scrollLeft = position;
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    };

    const onWheel = (event: WheelEvent) => {
      if (window.innerWidth < 1024) return;
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.deltaY === 0) {
        return;
      }
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 2 || (el.scrollLeft <= 1 && event.deltaY < 0) || (el.scrollLeft >= maxScroll - 1 && event.deltaY > 0)) return;
      event.preventDefault();

      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 28
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? el.clientWidth * 0.85
            : 1;

      if (rafId === null) {
        targetLeft = el.scrollLeft;
      }
      targetLeft = Math.max(0, Math.min(maxScroll, targetLeft + event.deltaY * unit));
      startLerp();

      // After wheel settles, snap cleanly to the nearest project card
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        targetLeft = nearestCardLeft(targetLeft);
        startLerp();
      }, 110);
    };

    let dragging = false;
    let pointerId: number | null = null;
    let startX = 0;
    let startScrollLeft = 0;

    const onPointerDown = (event: PointerEvent) => {
      if (window.innerWidth < 1024 || event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('a, button, video, input, select, textarea')) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startScrollLeft = el.scrollLeft;
      dragging = false;
      stopLerp();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      if (!dragging && Math.abs(dx) > 6) {
        dragging = true;
        el.style.scrollSnapType = 'none';
        el.setPointerCapture(event.pointerId);
      }
      if (!dragging) return;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const next = Math.max(0, Math.min(maxScroll, startScrollLeft - dx));
      el.scrollLeft = next;
      targetLeft = next;
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      if (el.hasPointerCapture(event.pointerId)) {
        el.releasePointerCapture(event.pointerId);
      }
      if (dragging) {
        dragging = false;
        targetLeft = nearestCardLeft(el.scrollLeft);
        startLerp();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);

    return () => {
      stopLerp();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  return (
    <div className="pt-8 pb-12 sm:pt-12 lg:flex lg:h-full lg:flex-col lg:py-14 xl:py-16">
      <PageContainer className="project-gallery flex flex-1 flex-col space-y-8 lg:min-h-0 lg:justify-between lg:space-y-6">
        <PageHeader title="作品集" />

        <div
          ref={trackRef}
          data-scroll-restoration-id="projects-gallery"
          className="project-overview relative grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:flex lg:min-h-0 lg:flex-1 lg:flex-row lg:flex-nowrap lg:items-center lg:gap-14 lg:overflow-x-auto lg:snap-x lg:snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {projects.map((project, index) => (
            <ProjectCard
              key={project.slug}
              project={project}
              index={index}
              variant="grid"
              topRule={index > 0}
              className="scroll-reveal lg:w-[min(540px,46vw)] lg:shrink-0 lg:snap-start"
            />
          ))}
        </div>
      </PageContainer>
    </div>
  );
}

export const Route = createFileRoute('/projects/')({
  component: ProjectsIndexPage,
});
