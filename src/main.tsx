import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { routeTree } from './routeTree.gen';
import './styles/app.css';

const rawBase = import.meta.env.BASE_URL || '/';
const basepath = rawBase === '/' ? '/' : rawBase.replace(/\/+$/, '');

const restoredLists = new Set(['/articles'].flatMap((path) => [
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
