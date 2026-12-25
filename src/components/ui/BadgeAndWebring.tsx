import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useAppToast } from '@/components/ui/ToastProvider';
import { site } from '@/content';
import { resolveAssetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { copyText } from '@/lib/copy';
import { AppIcon } from '@/lib/icons';

const SITE_CANONICAL_URL = 'https://zhfju.github.io/personal-resume/';
const BADGE_CANONICAL_URL = `${SITE_CANONICAL_URL}badge-88x31.svg`;
const BADGE_EMBED_HTML = `<a href="${SITE_CANONICAL_URL}" target="_blank" rel="noopener noreferrer"><img src="${BADGE_CANONICAL_URL}" alt="${site.brandWordmark}" width="88" height="31" /></a>`;

interface BadgeAndWebringProps {
  className?: string;
  showEmbedPreview?: boolean;
}

export function BadgeAndWebring({
  className,
  showEmbedPreview = true,
}: BadgeAndWebringProps) {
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

  async function handleCopyEmbed() {
    const ok = await copyText(BADGE_EMBED_HTML);
    if (ok) {
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
      toast.add({
        title: '已複製 88x31 徽章嵌入碼',
        description: '可直接貼入友站連結區或個人頁面 HTML。',
      });
    } else {
      toast.add({
        title: '無法自動存取剪貼簿',
        description: '請手動選取下方的 HTML 嵌入碼複製。',
      });
    }
  }

  return (
    <div className={cn('space-y-6', className)}>
      <div className="flex flex-col gap-4 border-t border-rule pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <a
            href={SITE_CANONICAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${site.brandWordmark} 88x31 站點徽章`}
            className="shrink-0 rounded-[4px] ring-1 ring-rule transition-[transform,box-shadow] duration-150 ease-[var(--ease-out-strong)] hover:-translate-y-0.5 hover:ring-accent/60"
          >
            <img
              src={resolveAssetUrl('badge-88x31.svg')}
              alt={`${site.brandWordmark} 88x31 站點徽章`}
              width={88}
              height={31}
              className="block h-[31px] w-[88px]"
            />
          </a>

          <div className="min-w-0 space-y-0.5">
            <p className="m-0 font-mono text-xs font-medium tracking-wide text-ink">
              88x31 站點徽章
            </p>
            <p className="m-0 text-xs text-muted">
              歡迎交換友站連結，點擊右側一鍵複製 HTML 嵌入碼。
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant={copied ? 'outline' : 'secondary'}
          size="sm"
          onClick={handleCopyEmbed}
          className="shrink-0 self-start sm:self-center"
        >
          <AppIcon name={copied ? 'check' : 'copy'} className="size-3.5 shrink-0" />
          <span>{copied ? '已複製嵌入碼' : '複製 HTML 嵌入碼'}</span>
        </Button>
      </div>

      {showEmbedPreview ? (
        <pre className="dark-scrollbar m-0 overflow-x-auto border-y border-rule/70 bg-surface-solid/60 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-ink-secondary select-all">
          <code>{BADGE_EMBED_HTML}</code>
        </pre>
      ) : null}
    </div>
  );
}
