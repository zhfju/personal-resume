import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { routeTree } from './routeTree.gen';
import './styles/app.css';

const rawBase = import.meta.env.BASE_URL || '/';
const basepath = rawBase === '/' ? '/' : rawBase.replace(/\/+$/, '');

const restoredLists = new Set(['/articles', '/projects'].flatMap((path) => [
  path, basepath.replace(/\/$/, '') + path,
]));

const router = createRouter({
  routeTree,
  basepath,
  scrollRestoration: true,
  getScrollRestorationKey: (location) => {
    const path = location.pathname.replace(/\/+$/, '');
    if (restoredLists.has(path)) return `${path}${location.searchStr}`;
    return location.state.__TSR_key ?? location.href;
  },
  defaultViewTransition: true,
});

// Give only the selected cover or article heading a snapshot during list <-> detail transitions.
let coverProperty: string | undefined;
let articleProperty: string | undefined;
let returningSlug: string | undefined;
router.subscribe('onBeforeLoad', ({ fromLocation, toLocation }) => {
  const style = document.documentElement.style;
  if (coverProperty) style.removeProperty(coverProperty);
  if (articleProperty) style.removeProperty(articleProperty);
  coverProperty = undefined;
  articleProperty = undefined;
  returningSlug = undefined;

  const from = fromLocation?.pathname.replace(/\/+$/, '');
  const to = toLocation.pathname.replace(/\/+$/, '');

  const projectList = [from, to].find((path) => path?.endsWith('/projects'));
  if (projectList) {
    const detail = from === projectList ? to : from;
    if (detail?.startsWith(projectList + '/')) {
      const slug = detail.slice(projectList.length + 1);
      if (/^[a-z0-9-]+$/.test(slug)) {
        if (to === projectList) returningSlug = slug;
        coverProperty = `--project-cover-${slug}`;
        style.setProperty(coverProperty, 'project-cover');
      }
    }
  }

  const articleList = [from, to].find((path) => path?.endsWith('/articles'));
  if (articleList) {
    const detail = from === articleList ? to : from;
    if (detail?.startsWith(articleList + '/')) {
      const slug = detail.slice(articleList.length + 1);
      if (/^[a-z0-9-]+$/.test(slug)) {
        articleProperty = `--article-heading-${slug}`;
        style.setProperty(articleProperty, 'article-heading');
      }
    }
  }
});

router.subscribe('onRendered', () => {
  if (!returningSlug) return;
  const card = document.querySelector<HTMLElement>(`[data-project-slug="${returningSlug}"]`);
  returningSlug = undefined;
  const cover = card?.querySelector('img, video');
  if (!cover) return;
  const rect = cover.getBoundingClientRect();
  const track = card?.parentElement?.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= window.innerHeight ||
    (track && (rect.right <= track.left || rect.left >= track.right))) {
    cover.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' });
  }
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
