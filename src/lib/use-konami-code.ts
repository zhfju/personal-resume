import { useEffect, useRef } from 'react';
import { useAppToast } from '@/components/ui/ToastProvider';

export const EASTER_EGGS_STORAGE_KEY = 'zhou:easter-eggs:v1';

const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const;

const KONAMI_GLOW_CLASS = 'konami-accent-glow';
const KONAMI_STYLE_ATTR = 'data-konami-accent-glow';
const GLOW_DURATION_MS = 1800;

interface EasterEggsRecord {
  konami?: boolean;
  konamiUnlockedAt?: string;
  catPet?: boolean;
  catPetUnlockedAt?: string;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
}

function normalizeKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

function readEasterEggs(): EasterEggsRecord {
  try {
    const raw = window.localStorage.getItem(EASTER_EGGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null) {
      return parsed as EasterEggsRecord;
    }
    return {};
  } catch {
    return {};
  }
}

function recordKonamiUnlock(): boolean {
  try {
    const current = readEasterEggs();
    const isFirstUnlock = !current.konami;
    const next: EasterEggsRecord = {
      ...current,
      konami: true,
      konamiUnlockedAt: current.konamiUnlockedAt ?? new Date().toISOString(),
    };
    window.localStorage.setItem(EASTER_EGGS_STORAGE_KEY, JSON.stringify(next));
    return isFirstUnlock;
  } catch {
    return true;
  }
}

function ensureGlowStyle(): void {
  if (typeof document === 'undefined') return;
  if (document.head.querySelector(`style[${KONAMI_STYLE_ATTR}]`)) return;

  const style = document.createElement('style');
  style.setAttribute(KONAMI_STYLE_ATTR, 'true');
  style.textContent = [
    `@media (prefers-reduced-motion: no-preference) {`,
    `  html.${KONAMI_GLOW_CLASS}::after {`,
    `    content: "";`,
    `    position: fixed;`,
    `    inset: 0;`,
    `    z-index: 60;`,
    `    pointer-events: none;`,
    `    box-shadow: inset 0 0 0 1.5px var(--theme-accent), inset 0 0 42px var(--theme-accent-soft);`,
    `    transition: opacity 420ms var(--ease-out-strong);`,
    `  }`,
    `}`,
  ].join('\n');
  document.head.appendChild(style);
}

export function useKonamiCode(): void {
  const toast = useAppToast();
  const bufferRef = useRef<string[]>([]);
  const glowTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const triggerAccentGlow = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      ensureGlowStyle();
      document.documentElement.classList.add(KONAMI_GLOW_CLASS);

      if (glowTimerRef.current !== null) {
        window.clearTimeout(glowTimerRef.current);
      }
      glowTimerRef.current = window.setTimeout(() => {
        document.documentElement.classList.remove(KONAMI_GLOW_CLASS);
        glowTimerRef.current = null;
      }, GLOW_DURATION_MS);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }

      const key = normalizeKey(event.key);
      const buffer = bufferRef.current;
      buffer.push(key);
      if (buffer.length > KONAMI_SEQUENCE.length) {
        buffer.shift();
      }

      if (buffer.length !== KONAMI_SEQUENCE.length) {
        return;
      }

      const matched = KONAMI_SEQUENCE.every((expected, index) => buffer[index] === expected);
      if (!matched) {
        return;
      }

      bufferRef.current = [];
      const isFirstUnlock = recordKonamiUnlock();
      triggerAccentGlow();

      toast.add({
        title: isFirstUnlock
          ? '秘技解鎖 ( •̀ ω •́ )✧'
          : '老玩家重溫秘技 ٩( ๑╹ ꇴ╹)۶',
        description: isFirstUnlock
          ? '經典方向鍵 + B A 依然有效，你找到隱藏彩蛋了。'
          : '這組指令已經記錄在你的瀏覽器裡了。',
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (glowTimerRef.current !== null) {
        window.clearTimeout(glowTimerRef.current);
        glowTimerRef.current = null;
      }
      document.documentElement.classList.remove(KONAMI_GLOW_CLASS);
    };
  }, [toast]);
}
