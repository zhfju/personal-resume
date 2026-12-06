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
    if (restoredLists.has(path)) return path;
    return location.state.__TSR_key ?? location.href;
  },
  defaultViewTransition: true,
});

// Give only the selected cover a snapshot, including during history navigation.
let coverProperty: string | undefined;
let returningSlug: string | undefined;
router.subscribe('onBeforeLoad', ({ fromLocation, toLocation }) => {
  const style = document.documentElement.style;
  if (coverProperty) style.removeProperty(coverProperty);
  coverProperty = undefined;
  returningSlug = undefined;

  const from = fromLocation?.pathname.replace(/\/+$/, '');
  const to = toLocation.pathname.replace(/\/+$/, '');
  const list = [from, to].find((path) => path?.endsWith('/projects'));
  if (!list) return;
  const detail = from === list ? to : from;
  if (!detail?.startsWith(list + '/')) return;
  const slug = detail.slice(list.length + 1);
  if (!/^[a-z0-9-]+$/.test(slug)) return;
  if (to === list) returningSlug = slug;
  coverProperty = `--project-cover-${slug}`;
  style.setProperty(coverProperty, 'project-cover');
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
