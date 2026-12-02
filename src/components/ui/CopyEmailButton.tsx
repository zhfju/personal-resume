import { useEffect, useRef, useState } from 'react';
import { AppTooltip } from '@/components/ui/AppTooltip';
import { Button, type ButtonSize, type ButtonVariant } from '@/components/ui/Button';
import { useAppToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/cn';
import { AppIcon } from '@/lib/icons';

interface CopyEmailButtonProps {
  email: string;
  label?: string;
  copiedLabel?: string;
  iconOnly?: boolean;
  ariaLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CopyEmailButton({
  email,
  label = '複製信箱',
  copiedLabel = '已複製',
  iconOnly = false,
  ariaLabel,
  variant = 'secondary',
  size = 'md',
  className,
}: CopyEmailButtonProps) {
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
    const ok = await copyText(email);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
      toast.add({
        title: `已複製 ${email}`,
      });
    } else {
      toast.add({
        title: '無法自動存取剪貼簿',
        description: `請手動複製：${email}`,
      });
    }
  }

  const copiedClasses =
    copied &&
    (variant === 'primary'
      ? 'border-accent bg-accent text-on-accent hover:border-accent-hover hover:bg-accent-hover'
      : variant === 'ghost'
        ? 'text-accent'
        : 'border-accent/50 bg-accent-soft text-accent');

  const buttonNode = (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      aria-label={iconOnly ? (ariaLabel ?? (copied ? copiedLabel : label)) : ariaLabel}
      className={cn(copiedClasses, className)}
    >
      <AppIcon name={copied ? 'check' : 'copy'} className="size-4 shrink-0" />
      {iconOnly ? null : <span>{copied ? copiedLabel : label}</span>}
    </Button>
  );

  return iconOnly ? (
    <AppTooltip content={copied ? copiedLabel : label}>{buttonNode}</AppTooltip>
  ) : (
    buttonNode
  );
}
