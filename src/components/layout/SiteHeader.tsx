import { lazy, Suspense, useState } from 'react';
import { InternalAction } from '@/components/ui/ActionLink';
import { CatAvatar } from '@/components/ui/CatAvatar';
import { site } from '@/content';
import { AppIcon } from '@/lib/icons';

const LazyMobileDrawer = lazy(() => import('@/components/layout/MobileDrawer'));

export function SiteHeader() {
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleOpenDrawer = () => {
    setDrawerMounted(true);
    setDrawerOpen(true);
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[linear-gradient(to_bottom,var(--theme-canvas)_0%,var(--theme-canvas)_38%,rgba(11,12,17,0.88)_76%,transparent_100%)] px-4 pt-3 pb-1 sm:px-6 lg:hidden">
      <div className="glass-bar flex h-14 items-center justify-between gap-4 rounded-2xl px-3 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="開啟導覽選單"
            aria-expanded={drawerOpen}
            onClick={handleOpenDrawer}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-ink transition-[transform,background-color] duration-150 ease-[var(--ease-out-strong)] hover:bg-surface-subtle active:scale-95 lg:hidden"
          >
            <AppIcon name="menu" className="size-5" />
          </button>

          {drawerMounted ? (
            <Suspense fallback={null}>
              <LazyMobileDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
            </Suspense>
          ) : null}

          <InternalAction
            to="/"
            className="inline-flex min-h-11 items-center gap-2 font-brand text-[1.45rem] font-bold tracking-[-0.03em] text-ink no-underline transition-colors duration-150 hover:text-accent sm:text-[1.6rem]"
          >
            <CatAvatar size="sm" rounded="full" framed={false} className="size-7" />
            <span data-intro-target="header-brand">{site.brandWordmark}</span>
          </InternalAction>
        </div>
      </div>
    </header>
  );
}
