import { createRootRoute, Outlet, useRouterState } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState } from 'react';
import { getInitialIntroPhase } from '@/components/home/intro-phase';
import { PageContainer } from '@/components/layout/PageContainer';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteSidebar } from '@/components/layout/SiteSidebar';
import { InternalAction } from '@/components/ui/ActionLink';
import { AmbientCursor } from '@/components/ui/AmbientCursor';
import { AppTooltipProvider } from '@/components/ui/AppTooltip';
import { Button } from '@/components/ui/Button';
import { AppToastProvider } from '@/components/ui/ToastProvider';
import { site } from '@/content';
import { AmbientAudioProvider } from '@/lib/ambient-audio-context';
import { AppIcon } from '@/lib/icons';
import { useSiteCounter } from '@/lib/use-site-counter';

const LazyIntroOrchestrator = lazy(() =>
  import('@/components/home/IntroOrchestrator').then((m) => ({ default: m.IntroOrchestrator })),
);

function RootNotFound() {
  return (
    <PageContainer className="py-20 sm:py-28">
      <div className="max-w-xl space-y-5 border-t border-rule pt-8">
        <p className="m-0 font-mono text-xs font-semibold text-muted">404</p>
        <h1 className="m-0 font-serif text-3xl font-bold text-ink">找不到這個頁面</h1>
        <p className="m-0 text-sm leading-relaxed text-ink-secondary sm:text-base">
          你開啟的網址可能已經移動或不存在。可以回到首頁或前往作品集瀏覽所有內容。
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button variant="primary" render={<InternalAction to="/" />}>
            <AppIcon name="arrow-left" className="size-4" />
            <span>回到首頁</span>
          </Button>
          <Button variant="secondary" render={<InternalAction to="/projects" />}>
            <span>瀏覽作品集</span>
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}

function RootLayout() {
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
        {!isArticleRoute && <AmbientCursor />}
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
