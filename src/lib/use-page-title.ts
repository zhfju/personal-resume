import { useEffect } from 'react';
import { site } from '@/content';

export function usePageTitle(pageTitle?: string): void {
  useEffect(() => {
    document.title = pageTitle
      ? site.titleTemplate.replace('%s', pageTitle)
      : site.title;
  }, [pageTitle]);
}
