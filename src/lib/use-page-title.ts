import { useEffect } from 'react';
import { site } from '@/content';
import { resolveAssetUrl } from '@/lib/assets';

const DEFAULT_OG_IMAGE_PATH = 'og/default.png';

export function usePageTitle(pageTitle?: string): void {
  useEffect(() => {
    document.title = pageTitle
      ? site.titleTemplate.replace('%s', pageTitle)
      : site.title;
  }, [pageTitle]);
}

function setMetaContent(selector: string, content: string): void {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) {
    el.setAttribute('content', content);
  }
}

export function useOgImage(relativePath?: string): void {
  useEffect(() => {
    const resolved = resolveAssetUrl(relativePath ?? DEFAULT_OG_IMAGE_PATH);
    setMetaContent('meta[property="og:image"]', resolved);
    setMetaContent('meta[name="twitter:image"]', resolved);

    return () => {
      const fallback = resolveAssetUrl(DEFAULT_OG_IMAGE_PATH);
      setMetaContent('meta[property="og:image"]', fallback);
      setMetaContent('meta[name="twitter:image"]', fallback);
    };
  }, [relativePath]);
}
