import { MobileDrawer } from '@/components/layout/MobileDrawer';
import { InternalAction } from '@/components/ui/ActionLink';
import { CatAvatar } from '@/components/ui/CatAvatar';
import { site } from '@/content';

export function SiteHeader() {
  return (
    <header className="sticky top-3 z-30 mt-3 w-full px-4 sm:px-6 lg:hidden">
      <div className="glass-bar flex h-14 items-center justify-between gap-4 rounded-2xl px-3 sm:px-5">
        <div className="flex items-center gap-2">
          <MobileDrawer />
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
