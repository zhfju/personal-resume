import { Dialog } from '@base-ui/react/dialog';
import { useRouterState } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { NavLabel } from '@/components/layout/NavLabel';
import { InternalAction } from '@/components/ui/ActionLink';
import { site } from '@/content';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';

function isNavItemActive(itemTo: string, activeRouteId: string): boolean {
  if (itemTo === '/') {
    return activeRouteId === '/';
  }
  return activeRouteId === itemTo || activeRouteId.startsWith(`${itemTo}/`);
}

export function MobileDrawer() {
  const [open, setOpen] = useState(false);
  const activeRouteId = useRouterState({
    select: (state) => String(state.matches.at(-1)?.routeId ?? '/'),
  });

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpen(false);
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label="開啟導覽選單"
        className="inline-flex size-11 items-center justify-center rounded-lg text-ink transition-[transform,background-color] duration-150 ease-[var(--ease-out-strong)] hover:bg-surface-subtle active:scale-95 lg:hidden"
      >
        <AppIcon name="menu" className="size-5" />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-scrim backdrop-blur-xs transition-opacity duration-240 ease-[var(--ease-out-strong)] data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 lg:hidden" />

        <Dialog.Popup className="glass-drawer fixed inset-y-0 left-0 z-50 flex h-[100svh] w-[min(300px,84vw)] flex-col transition-transform duration-280 ease-[var(--ease-drawer)] data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full lg:hidden">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-rule px-5">
            <Dialog.Title className="m-0 font-brand text-[1.4rem] font-bold tracking-[-0.03em] text-ink">
              {site.brandWordmark}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              網站主要頁面選單
            </Dialog.Description>
            <Dialog.Close
              aria-label="關閉導覽選單"
              className="inline-flex size-11 items-center justify-center rounded-lg text-muted transition-[transform,background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink active:scale-95"
            >
              <AppIcon name="x" className="size-5" />
            </Dialog.Close>
          </div>

          <nav aria-label="行動版頁面導覽" className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-5">
            {site.nav.map((item) => {
              const isActive = isNavItemActive(item.to, activeRouteId);
              return (
                <InternalAction
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-4 text-base font-semibold no-underline transition-[background-color,color,transform] duration-150 active:scale-[0.98]',
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink',
                  )}
                >
                  <NavLabel label={item.label} emoticon={item.emoticon} active={isActive} />
                  <AppIcon name="arrow-right" className="size-4 shrink-0 opacity-60" />
                </InternalAction>
              );
            })}
          </nav>

        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
