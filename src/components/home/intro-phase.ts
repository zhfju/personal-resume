export type IntroPhase = 'solo-cat' | 'brand' | 'splitting' | 'hero' | 'done';

let hasPlayedSessionIntro = false;

export function markSessionIntroPlayed(): void {
  hasPlayedSessionIntro = true;
}

export function getInitialIntroPhase(isHomeRoute: boolean): IntroPhase {
  if (typeof window === 'undefined') return 'done';
  if (hasPlayedSessionIntro) return 'done';
  if (!isHomeRoute) return 'done';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done';
  return 'solo-cat';
}
