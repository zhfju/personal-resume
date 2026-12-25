import { createRootRoute, Outlet, useRouterState } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState } from 'react';
import { getInitialIntroPhase } from '@/components/home/intro-phase';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteSidebar } from '@/components/layout/SiteSidebar';
import { AmbientCursor } from '@/components/ui/AmbientCursor';
import { AppTooltipProvider } from '@/components/ui/AppTooltip';
import { NotFoundSnake } from '@/components/ui/NotFoundSnake';
import { AppToastProvider } from '@/components/ui/ToastProvider';
import { site } from '@/content';
import { AmbientAudioProvider } from '@/lib/ambient-audio-context';
import { initConsoleEasterEgg } from '@/lib/console-easter-egg';
import { useKonamiCode } from '@/lib/use-konami-code';
import { useSiteCounter } from '@/lib/use-site-counter';
import { useVisibilityTitle } from '@/lib/use-visibility-title';

const LazyIntroOrchestrator = lazy(() =>
  import('@/components/home/IntroOrchestrator').then((m) => ({ default: m.IntroOrchestrator })),
);

const LazyTerminalOverlay = lazy(() =>
  import('@/components/terminal/TerminalOverlay').then((m) => ({ default: m.TerminalOverlay })),
);

const LazyCommandPalette = lazy(() =>
  import('@/components/command/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);

function EasterEggHost() {
  useKonamiCode();
  useEffect(() => {
    initConsoleEasterEgg();
  }, []);
  return null;
}

function RootNotFound() {
  return <NotFoundSnake />;
}

function RootLayout() {
  useVisibilityTitle();

  const { isHomeRoute, isSingleScreenRoute, isArticleRoute } = useRouterState({
    select: (state) => {
      const routeId = state.matches.at(-1)?.routeId;
      const cleanPath = state.location.pathname.replace(/\/+$/, '');
      const home = cleanPath === '' || routeId === '/';
      const projects = routeId === '/projects/';
      const friends = routeId === '/friends';
      return {
        isHomeRoute: home,
        isArticleRoute: routeId?.startsWith('/articles/'),
        isSingleScreenRoute: home || projects || friends,
      };
    },
  });
  const counterStats = useSiteCounter(
    site.footer.counter?.endpoint,
    Boolean(site.footer.counter?.enabled),
  );
  const [introPhase, setIntroPhase] = useState(() => getInitialIntroPhase(isHomeRoute));

  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        if (event.target instanceof HTMLElement && event.target.closest('[data-allow-tab]')) {
          return;
        }
        event.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  return (
    <AppToastProvider>
      <AppTooltipProvider>
        <AmbientAudioProvider>
        <EasterEggHost />
        {!isArticleRoute && <AmbientCursor />}
        <Suspense fallback={null}>
          <LazyTerminalOverlay />
          <LazyCommandPalette />
        </Suspense>
        {introPhase !== 'done' ? (
          <Suspense fallback={null}>
            <LazyIntroOrchestrator phase={introPhase} onPhaseChange={setIntroPhase} />
          </Suspense>
        ) : null}
        <div
          data-intro-phase={introPhase !== 'done' ? introPhase : undefined}
          className="flex min-h-dvh w-full flex-col text-ink"
        >
        <SiteHeader />

        <div className="relative z-10 flex w-full flex-1 flex-col px-5 sm:px-8 lg:flex-row lg:items-stretch lg:gap-10 lg:pl-10 lg:[--shell-end:4rem] lg:pr-(--shell-end) xl:gap-14 xl:pl-12 xl:[--shell-end:6rem] 2xl:[--shell-end:8rem]">
          <SiteSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <main
              id="main-content"
              tabIndex={-1}
              className={
                isHomeRoute
                  ? 'page-content-main flex flex-1 flex-col py-8 focus:outline-none lg:py-6'
                  : isSingleScreenRoute
                    ? 'page-content-main flex flex-1 flex-col focus:outline-none lg:h-dvh lg:overflow-hidden'
                    : 'page-content-main flex-1 focus:outline-none'
              }
            >
              <Outlet />
            </main>
            {!isSingleScreenRoute ? <SiteFooter stats={counterStats} /> : null}
          </div>
        </div>
        </div>
        </AmbientAudioProvider>
      </AppTooltipProvider>
    </AppToastProvider>
  );
}

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: RootNotFound,
});
