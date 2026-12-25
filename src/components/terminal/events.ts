export const OPEN_TERMINAL_EVENT = 'zhou:open-terminal';

export function openTerminalOverlay(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_TERMINAL_EVENT));
}
