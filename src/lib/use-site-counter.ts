import { useRouterState } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

export interface SiteCounterStats {
  views: number | null;
  visitors: number | null;
  ready: boolean;
}

const UV_MARK_KEY = 'zhou_vercount_uv_v1';
const LOCAL_PV_KEY = 'zhou_preview_pv_v1';
const LOCAL_UV_KEY = 'zhou_preview_uv_v1';

let lastLoggedHref: string | null = null;
let cachedStats: { views: number; visitors: number } | null = null;

function isLocalDevHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname.endsWith('.local')
  );
}

function extractNumbers(payload: unknown): { views: number; visitors: number } | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  const inner =
    record.data && typeof record.data === 'object'
      ? (record.data as Record<string, unknown>)
      : record;

  const pv = inner.site_pv;
  const uv = inner.site_uv;
  if (typeof pv === 'number' && Number.isFinite(pv) && typeof uv === 'number' && Number.isFinite(uv)) {
    return { views: Math.max(0, Math.floor(pv)), visitors: Math.max(0, Math.floor(uv)) };
  }
  return null;
}

export function useSiteCounter(endpoint: string | undefined, enabled: boolean): SiteCounterStats {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [stats, setStats] = useState<SiteCounterStats>(() => ({
    views: cachedStats?.views ?? null,
    visitors: cachedStats?.visitors ?? null,
    ready: cachedStats !== null,
  }));

  useEffect(() => {
    if (!enabled || !endpoint || typeof window === 'undefined') {
      return;
    }

    const currentHref = `${window.location.origin}${pathname}`;
    if (lastLoggedHref === currentHref && cachedStats) {
      setStats({ views: cachedStats.views, visitors: cachedStats.visitors, ready: true });
      return;
    }
    lastLoggedHref = currentHref;

    // Localhost preview: simulate clean local PV/UV without spamming public Vercount Redis
    if (isLocalDevHost(window.location.hostname)) {
      try {
        const prevPv = Number.parseInt(window.localStorage.getItem(LOCAL_PV_KEY) ?? '0', 10);
        const prevUv = Number.parseInt(window.localStorage.getItem(LOCAL_UV_KEY) ?? '0', 10);
        const nextPv = (Number.isFinite(prevPv) && prevPv > 0 ? prevPv : 0) + 1;
        const nextUv = Number.isFinite(prevUv) && prevUv > 0 ? prevUv : 1;
        window.localStorage.setItem(LOCAL_PV_KEY, String(nextPv));
        window.localStorage.setItem(LOCAL_UV_KEY, String(nextUv));
        cachedStats = { views: nextPv, visitors: nextUv };
        setStats({ views: nextPv, visitors: nextUv, ready: true });
      } catch {
        cachedStats = { views: 1, visitors: 1 };
        setStats({ views: 1, visitors: 1, ready: true });
      }
      return;
    }

    const controller = new AbortController();
    let isNewUv = false;
    try {
      if (!window.localStorage.getItem(UV_MARK_KEY)) {
        isNewUv = true;
      }
    } catch {
      isNewUv = false;
    }

    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: currentHref, isNewUv }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: unknown) => {
        const parsed = extractNumbers(json);
        if (parsed) {
          if (isNewUv) {
            try {
              window.localStorage.setItem(UV_MARK_KEY, '1');
            } catch {
              // Ignore storage quota errors
            }
          }
          cachedStats = parsed;
          setStats({ views: parsed.views, visitors: parsed.visitors, ready: true });
        } else {
          setStats((prev) => ({ ...prev, ready: true }));
        }
      })
      .catch(() => {
        if (controller.signal.aborted) {
          if (lastLoggedHref === currentHref) {
            lastLoggedHref = null;
          }
          return;
        }
        setStats((prev) => ({ ...prev, ready: true }));
      });

    return () => {
      controller.abort();
    };
  }, [enabled, endpoint, pathname]);

  return stats;
}
