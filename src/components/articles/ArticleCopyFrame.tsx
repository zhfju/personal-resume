import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { useAppToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/cn';
import { copyText } from '@/lib/copy';
import { AppIcon, type IconKey } from '@/lib/icons';

interface ArticleCopyFrameProps {
  icon: IconKey;
  title: string;
  meta?: string;
  tone?: 'default' | 'warm';
  accentBorder?: boolean;
  titleClassName?: string;
  copyValue: string;
  copyLabel: string;
  toastSuccessTitle: string;
  toastErrorDescription: string;
  children: ReactNode;
}

/** Shared header, copy action, and toast feedback frame for copyable article blocks. */
export function ArticleCopyFrame({
  icon,
  title,
  meta,
  tone = 'default',
  accentBorder = false,
  titleClassName,
  copyValue,
  copyLabel,
  toastSuccessTitle,
  toastErrorDescription,
  children,
}: ArticleCopyFrameProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const toast = useAppToast();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    const ok = await copyText(copyValue);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
      toast.add({
        title: toastSuccessTitle,
      });
    } else {
      toast.add({
        title: '無法自動存取剪貼簿',
        description: toastErrorDescription,
      });
    }
  }

  return (
    <div
      className={cn(
        'my-1 min-w-0 max-w-full border-y border-rule bg-surface-subtle/60',
        accentBorder &&
          (tone === 'warm'
            ? 'border-l-2 border-l-[var(--glass-warm-border)]'
            : 'border-l-2 border-l-accent/50'),
      )}
    >
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-rule px-3.5 py-1.5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-xs text-muted">
          <AppIcon
            name={icon}
            className={cn(
              'size-3.5 shrink-0',
              tone === 'warm' ? 'text-[var(--glass-warm-ink)]' : 'text-accent',
            )}
          />
          <span className={cn('truncate', titleClassName)}>{title}</span>
          {meta ? (
            <span className="hidden shrink-0 text-muted/70 uppercase sm:inline">· {meta}</span>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          aria-label={copied ? '已複製' : copyLabel}
          className={
            copied
              ? 'min-h-8 shrink-0 px-2.5 text-accent'
              : 'min-h-8 shrink-0 px-2.5 text-muted hover:text-ink'
          }
        >
          <AppIcon name={copied ? 'check' : 'copy'} className="size-3.5" />
          <span>{copied ? '已複製' : '複製'}</span>
        </Button>
      </div>
      {children}
    </div>
  );
}
