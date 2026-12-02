import { useNavigate, useRouterState } from '@tanstack/react-router';
import type { ButtonHTMLAttributes, MouseEvent } from 'react';
import { site } from '@/content';
import { cn } from '@/lib/cn';

function resolveNavIndex(routeId: string): number {
  const index = site.nav.findIndex((item) =>
    item.to === '/' ? routeId === '/' : routeId === item.to || routeId.startsWith(`${item.to}/`),
  );
  return index;
}

interface InternalActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  to: string;
  params?: Record<string, string>;
}

export function InternalAction({
  to,
  params,
  className,
  onClick,
  children,
  ...rest
}: InternalActionProps) {
  const navigate = useNavigate();
  const activeRouteId = useRouterState({
    select: (state) => String(state.matches.at(-1)?.routeId ?? '/'),
  });

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) {
      const fromIndex = resolveNavIndex(activeRouteId);
      const toIndex = resolveNavIndex(to);
      if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
        document.documentElement.dataset.navDirection = toIndex > fromIndex ? 'forward' : 'backward';
      } else {
        document.documentElement.dataset.navDirection = 'neutral';
      }
      void navigate({ to, params } as never);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn('cursor-pointer bg-transparent text-left', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

interface ExternalActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  href: string;
  external?: boolean;
}

export function ExternalAction({
  href,
  external = true,
  className,
  onClick,
  children,
  ...rest
}: ExternalActionProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (external) {
      window.open(href, '_blank', 'noopener,noreferrer');
    } else {
      window.location.assign(href);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn('cursor-pointer bg-transparent text-left', className)}
      {...rest}
    >
      {children}
    </button>
  );
}
