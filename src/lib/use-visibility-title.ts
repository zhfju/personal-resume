import { useEffect, useRef } from 'react';

export const DEFAULT_AWAY_TITLE = '你為什麼要走 ( ;ᯅ; )';

/**
 * Updates `document.title` when the browser tab becomes hidden via the
 * Page Visibility API, and restores the active page title upon return.
 *
 * Tracks `<title>` mutations so route-level updates from `usePageTitle`
 * remain synchronized whether they happen while visible or hidden.
 */
export function useVisibilityTitle(awayTitle: string = DEFAULT_AWAY_TITLE): void {
  const savedTitleRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const syncVisibility = () => {
      if (document.hidden) {
        if (document.title !== awayTitle) {
          savedTitleRef.current = document.title;
        }
        document.title = awayTitle;
      } else if (document.title === awayTitle && savedTitleRef.current !== null) {
        document.title = savedTitleRef.current;
      }
    };

    const titleElement = document.querySelector('title');
    let observer: MutationObserver | null = null;

    if (titleElement && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        if (document.title === awayTitle) {
          return;
        }
        savedTitleRef.current = document.title;
        if (document.hidden) {
          document.title = awayTitle;
        }
      });
      observer.observe(titleElement, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }

    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);

    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      observer?.disconnect();
      if (document.title === awayTitle && savedTitleRef.current !== null) {
        document.title = savedTitleRef.current;
      }
    };
  }, [awayTitle]);
}
