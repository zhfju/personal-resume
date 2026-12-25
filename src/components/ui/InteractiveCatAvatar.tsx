import { useRef, type MouseEvent } from 'react';
import { CatAvatar } from '@/components/ui/CatAvatar';
import { useAppToast } from '@/components/ui/ToastProvider';
import { useAmbientAudioContext } from '@/lib/ambient-audio-context';
import { cn } from '@/lib/cn';
import { EASTER_EGGS_STORAGE_KEY } from '@/lib/use-konami-code';

const WITTY_CAT_MESSAGES = [
  {
    title: '/ᐠ ◝ ˕ ◜マ Ⳋ',
    description: '夠了喔，毛都快被你撸平了。',
  },
  {
    title: '(=^･ω･^=)',
    description: '再點一次也不會變成雙倍貓咪。',
  },
  {
    title: '/ᐠ｡‸｡ᐟ\\',
    description: '貓咪正在假裝沒看到你在偷摸牠。',
  },
  {
    title: '(˶• ֊ •˶)',
    description: '呼嚕呼嚕……好吧，准許你再摸一下。',
  },
  {
    title: 'ദ്ദി/ᐠ｡‸｡ᐟ\\',
    description: '這隻線條貓已通過極限點擊測試。',
  },
] as const;

interface EasterEggsRecord {
  konami?: boolean;
  konamiUnlockedAt?: string;
  catPet?: boolean;
  catPetUnlockedAt?: string;
}

function recordCatPetAchievement(): boolean {
  try {
    const raw = window.localStorage.getItem(EASTER_EGGS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    const current: EasterEggsRecord =
      typeof parsed === 'object' && parsed !== null ? (parsed as EasterEggsRecord) : {};
    const isFirstUnlock = !current.catPet;
    const next: EasterEggsRecord = {
      ...current,
      catPet: true,
      catPetUnlockedAt: current.catPetUnlockedAt ?? new Date().toISOString(),
    };
    window.localStorage.setItem(EASTER_EGGS_STORAGE_KEY, JSON.stringify(next));
    return isFirstUnlock;
  } catch {
    return true;
  }
}

export interface InteractiveCatAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'full' | 'squircle';
  framed?: boolean;
  className?: string;
  wrapperClassName?: string;
  enableTrackSwitch?: boolean;
  onPet?: (clickCount: number) => void;
}

export function InteractiveCatAvatar({
  size = 'md',
  rounded = 'full',
  framed = true,
  className,
  wrapperClassName,
  enableTrackSwitch = true,
  onPet,
}: InteractiveCatAvatarProps) {
  const clickCountRef = useRef(0);
  const toast = useAppToast();
  const audio = useAmbientAudioContext();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    clickCountRef.current += 1;
    const count = clickCountRef.current;
    onPet?.(count);

    if (count === 3) {
      toast.add({
        title: '/ᐠ｡ꞈ｡ᐟ\\ 喵？',
        description: '被你發現可以摸貓了。',
      });
      return;
    }

    if (count === 5) {
      const isFirstUnlock = recordCatPetAchievement();
      const switchedTrack = enableTrackSwitch && audio.isPlaying;
      if (switchedTrack) {
        audio.nextTrack();
      }

      toast.add({
        title: isFirstUnlock
          ? '解鎖成就：資深撸貓員 ദ്ദി/ᐠ｡‸｡ᐟ\\'
          : '熟練撸貓員回歸 (=^･ω･^=)',
        description: switchedTrack
          ? '貓咪心情很好，順手幫你切了下一首歌。'
          : '貓咪發出滿意的呼嚕聲。',
      });
      return;
    }

    if (count >= 7) {
      const message = WITTY_CAT_MESSAGES[(count - 7) % WITTY_CAT_MESSAGES.length];
      if (message) {
        toast.add({
          title: message.title,
          description: message.description,
        });
      }
    }
  };

  const radiusClass = rounded === 'full' ? 'rounded-full' : 'rounded-[22px]';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="摸摸 zhou 的線條貓"
      className={cn(
        'inline-flex shrink-0 cursor-pointer appearance-none border-0 bg-transparent p-0 transition-transform duration-150 ease-[var(--ease-out-strong)] active:scale-95 focus-visible:ring-1 focus-visible:ring-accent/60 motion-reduce:transition-none motion-reduce:active:scale-100',
        radiusClass,
        wrapperClassName,
      )}
    >
      <CatAvatar size={size} rounded={rounded} framed={framed} className={className} />
    </button>
  );
}
