import { useRouterState } from '@tanstack/react-router';
import { NavLabel } from '@/components/layout/NavLabel';
import { SidebarAudioBar } from '@/components/layout/SidebarAudioBar';
import { InternalAction } from '@/components/ui/ActionLink';
import { InteractiveCatAvatar } from '@/components/ui/InteractiveCatAvatar';
import { profile, site } from '@/content';
import { cn } from '@/lib/cn';

function isNavItemActive(itemTo: string, activeRouteId: string): boolean {
  if (itemTo === '/') {
    return activeRouteId === '/';
  }
  return activeRouteId === itemTo || activeRouteId.startsWith(`${itemTo}/`);
}

export function SiteSidebar() {
  const activeRouteId = useRouterState({
    select: (state) => String(state.matches.at(-1)?.routeId ?? '/'),
  });

  return (
    <aside
      aria-label="網站側邊導覽"
      className="site-sidebar-shell hidden lg:sticky lg:top-6 lg:z-30 lg:my-6 lg:flex lg:h-[calc(100svh-3rem)] lg:w-[228px] lg:shrink-0 lg:flex-col xl:w-[248px]"
    >
      <div className="flex h-full flex-col py-4 pr-4">
        <div className="flex items-center gap-3">
          <span data-intro-target="sidebar-cat" className="inline-flex shrink-0">
            <InteractiveCatAvatar size="sm" rounded="full" framed={false} />
          </span>
          <InternalAction to="/" className="group flex min-w-0 flex-1 flex-col no-underline">
            <div data-intro-target="sidebar-brand">
              <p className="m-0 font-brand text-[1.45rem] leading-none font-bold tracking-[-0.035em] text-ink transition-colors duration-150 group-hover:text-accent">
                {site.brandWordmark}
              </p>
              <p className="m-0 mt-1 font-mono text-xs text-muted">@{profile.handle}</p>
            </div>
          </InternalAction>
        </div>

        <div data-intro-target="sidebar-nav" className="mt-7">
          <nav aria-label="主導覽" className="sidebar-nav relative space-y-1">
            {site.nav.map((item) => {
              const isActive = isNavItemActive(item.to, activeRouteId);
              return (
                <InternalAction
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'sidebar-nav-item flex min-h-11 w-full items-center border-l-2 pl-3.5 text-sm no-underline transition-[border-color,color] duration-150',
                    isActive
                      ? 'sidebar-nav-item-active border-accent font-semibold text-ink'
                      : 'border-transparent font-medium text-muted hover:border-rule hover:text-ink',
                  )}
                >
                  <NavLabel label={item.label} emoticon={item.emoticon} active={isActive} />
                </InternalAction>
              );
            })}
          </nav>
        </div>

        <SidebarAudioBar />
      </div>
    </aside>
  );
}
