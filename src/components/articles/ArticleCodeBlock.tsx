import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useAppToast } from '@/components/ui/ToastProvider';
import { copyText } from '@/lib/copy';
import { AppIcon } from '@/lib/icons';

interface ArticleCodeBlockProps {
  code: string;
  language?: string;
  label?: string;
}

export function ArticleCodeBlock({ code, language, label }: ArticleCodeBlockProps) {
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
    const ok = await copyText(code);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
      toast.add({
        title: label ? `已複製「${label}」指令` : '已複製程式碼到剪貼簿',
      });
    } else {
      toast.add({
        title: '無法自動存取剪貼簿',
        description: '請手動選取程式碼區塊內容複製。',
      });
    }
  }

  return (
    <div className="my-1 min-w-0 max-w-full border-y border-rule bg-surface-subtle/60">
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-rule px-3.5 py-1.5">
        <div className="flex min-w-0 items-center gap-2 font-mono text-xs text-muted">
          <AppIcon name="terminal" className="size-3.5 shrink-0 text-accent" />
          <span className="truncate">{label ?? language ?? 'code'}</span>
          {label && language ? (
            <span className="hidden shrink-0 text-muted/70 uppercase sm:inline">· {language}</span>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          aria-label={copied ? '已複製' : `複製 ${label ?? '程式碼'}`}
          className={copied ? 'min-h-8 shrink-0 px-2.5 text-accent' : 'min-h-8 shrink-0 px-2.5 text-muted hover:text-ink'}
        >
          <AppIcon name={copied ? 'check' : 'copy'} className="size-3.5" />
          <span>{copied ? '已複製' : '複製'}</span>
        </Button>
      </div>
      <pre className="m-0 max-w-full overflow-x-auto px-3.5 py-3.5 font-mono text-[0.82rem] leading-[1.68] text-ink-secondary sm:text-[0.85rem]">
        <code className="select-text whitespace-pre">{code}</code>
      </pre>
    </div>
  );
}
