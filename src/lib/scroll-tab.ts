/** Horizontally scroll the active tab button into view inside a scrollable tablist without scrolling the page. */
export function scrollSelectedTabIntoView(listEl: HTMLElement | null): void {
  if (!listEl) return;
  const activeTab = listEl.querySelector<HTMLElement>('[aria-selected="true"]');
  if (!activeTab) return;

  const listRect = listEl.getBoundingClientRect();
  const tabRect = activeTab.getBoundingClientRect();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

  if (tabRect.left < listRect.left) {
    listEl.scrollBy({ left: tabRect.left - listRect.left - 16, behavior });
  } else if (tabRect.right > listRect.right) {
    listEl.scrollBy({ left: tabRect.right - listRect.right + 16, behavior });
  }
}
