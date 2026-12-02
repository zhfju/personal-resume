import { Tooltip } from '@base-ui/react/tooltip';
import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function AppTooltipProvider({ children }: { children: ReactNode }) {
  return (
    <Tooltip.Provider delay={260} closeDelay={80}>
      {children}
    </Tooltip.Provider>
  );
}

interface AppTooltipProps {
  content?: string | null;
  side?: 'top' | 'bottom' | 'left' | 'right';
  sideOffset?: number;
  className?: string;
  children: ReactElement;
}

export function AppTooltip({
  content,
  side = 'top',
  sideOffset = 8,
  className,
  children,
}: AppTooltipProps) {
  if (!content) {
    return children;
  }

  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={side} sideOffset={sideOffset} className="z-50 pointer-events-none">
          <Tooltip.Popup
            className={cn(
              'app-tooltip-popup pointer-events-none rounded-lg border border-rule bg-surface-solid px-2.5 py-1 text-xs font-medium tracking-wide text-ink shadow-[0_10px_28px_rgba(3,5,10,0.52)]',
              className,
            )}
          >
            {content}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
