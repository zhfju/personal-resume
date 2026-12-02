import { useEffect, useState } from 'react';

export interface SiteCounterStats {
  views: number | null;
  visitors: number | null;
  ready: boolean;
}

const UV_MARK_KEY = 'zhou_vercount_uv_v1';
const LOCAL_PV_KEY = 'zhou_preview_pv_v1';
const LOCAL_UV_KEY = 'zhou_preview_uv_v1';

// Shared across mounts for this document. A full page load creates a fresh request.
let visit: Promise<SiteCounterStats> | undefined;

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

async function recordVisit(endpoint: string): Promise<SiteCounterStats> {
  if (isLocalDevHost(window.location.hostname)) {
    try {
      const prevPv = Number.parseInt(window.localStorage.getItem(LOCAL_PV_KEY) ?? '0', 10);
      const prevUv = Number.parseInt(window.localStorage.getItem(LOCAL_UV_KEY) ?? '0', 10);
      const views = (Number.isFinite(prevPv) && prevPv > 0 ? prevPv : 0) + 1;
      const visitors = Number.isFinite(prevUv) && prevUv > 0 ? prevUv : 1;
      window.localStorage.setItem(LOCAL_PV_KEY, String(views));
      window.localStorage.setItem(LOCAL_UV_KEY, String(visitors));
      return { views, visitors, ready: true };
    } catch {
      return { views: 1, visitors: 1, ready: true };
    }
  }

  let isNewUv = false;
  try {
    isNewUv = !window.localStorage.getItem(UV_MARK_KEY);
  } catch {
    // Storage can be unavailable in private browsing.
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: window.location.origin + window.location.pathname, isNewUv }),
      keepalive: true,
    });
    const counts = response.ok ? extractNumbers(await response.json()) : null;
    if (counts) {
      if (isNewUv) {
        try {
          window.localStorage.setItem(UV_MARK_KEY, '1');
        } catch {
          // The server counts are still usable when storage is unavailable.
        }
      }
      return { ...counts, ready: true };
    }
  } catch {
    // A failed response may already have counted the visit on the server.
  }
  return { views: null, visitors: null, ready: true };
}

export function useSiteCounter(endpoint: string | undefined, enabled: boolean): SiteCounterStats {
  const [stats, setStats] = useState<SiteCounterStats>({ views: null, visitors: null, ready: false });

  useEffect(() => {
    if (!enabled || !endpoint) return;

    let mounted = true;
    visit ??= recordVisit(endpoint);
    void visit.then((result) => {
      if (mounted) setStats(result);
    });
    return () => {
      mounted = false;
    };
  }, [enabled, endpoint]);

  return stats;
}
