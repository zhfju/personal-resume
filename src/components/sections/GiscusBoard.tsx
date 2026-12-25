import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { GuestbookContent } from '@/content/schemas';
import { AppIcon } from '@/lib/icons';

interface GiscusBoardProps {
  config: GuestbookContent['giscus'];
  setupNotice: GuestbookContent['setupNotice'];
}

const PLACEHOLDER_PATTERN = /^(your[_-]|todo|placeholder|<|\[|changeme|example)/i;

function isValidGiscusId(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_PATTERN.test(trimmed);
}

export function isGiscusConfigured(config: GuestbookContent['giscus']): boolean {
  return isValidGiscusId(config.repoId) && isValidGiscusId(config.categoryId);
}

export function GiscusBoard({ config, setupNotice }: GiscusBoardProps) {
  const configured = isGiscusConfigured(config);
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    if (!configured) return;

    const container = containerRef.current;
    if (!container) return;

    setStatus('loading');
    container.replaceChildren();

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';

    script.setAttribute('data-repo', config.repo);
    script.setAttribute('data-repo-id', config.repoId);
    script.setAttribute('data-category', config.category);
    script.setAttribute('data-category-id', config.categoryId);
    script.setAttribute('data-mapping', config.mapping);
    if (config.mapping === 'specific' || config.mapping === 'number') {
      script.setAttribute('data-term', config.term);
    }
    script.setAttribute('data-strict', config.strict);
    script.setAttribute('data-reactions-enabled', config.reactionsEnabled);
    script.setAttribute('data-emit-metadata', config.emitMetadata);
    script.setAttribute('data-input-position', config.inputPosition);
    script.setAttribute('data-theme', config.theme);
    script.setAttribute('data-lang', config.lang);
    script.setAttribute('data-loading', 'lazy');

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://giscus.app') return;
      if (typeof event.data === 'object' && event.data !== null && 'giscus' in event.data) {
        setStatus('ready');
      }
    };

    const handleError = () => {
      setStatus('error');
    };

    window.addEventListener('message', handleMessage);
    script.addEventListener('error', handleError);
    container.appendChild(script);

    return () => {
      window.removeEventListener('message', handleMessage);
      script.removeEventListener('error', handleError);
      container.replaceChildren();
    };
  }, [
    configured,
    config.repo,
    config.repoId,
    config.category,
    config.categoryId,
    config.mapping,
    config.term,
    config.strict,
    config.reactionsEnabled,
    config.emitMetadata,
    config.inputPosition,
    config.theme,
    config.lang,
  ]);

  if (!configured) {
    return (
      <div className="space-y-8 border-t border-rule pt-6 sm:border-t-0 sm:pt-0">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-muted">
            <span className="inline-block size-2 rounded-full bg-accent" aria-hidden="true" />
            <span>GISCUS · NOT CONFIGURED</span>
            <span aria-hidden="true">·</span>
            <span className="text-ink-secondary">{config.repo}</span>
          </div>
          <h2 className="m-0 font-serif text-xl font-semibold text-ink sm:text-2xl">
            {setupNotice.heading}
          </h2>
          <p className="m-0 max-w-[64ch] text-sm leading-[1.82] text-ink-secondary">
            {setupNotice.description}
          </p>
        </div>

        <ol className="m-0 list-none divide-y divide-rule border-y border-rule p-0">
          {setupNotice.steps.map((step, index) => (
            <li
              key={step}
              className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[3rem_minmax(0,1fr)] sm:items-baseline sm:gap-4"
            >
              <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <p className="m-0 text-sm leading-[1.78] text-pretty text-ink-secondary">{step}</p>
            </li>
          ))}
        </ol>

        <dl className="m-0 grid grid-cols-1 gap-4 border-b border-rule pb-6 font-mono text-xs sm:grid-cols-3">
          <div className="space-y-1">
            <dt className="text-muted">Repository</dt>
            <dd className="m-0 text-ink">{config.repo}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted">Category / Mapping</dt>
            <dd className="m-0 text-ink">
              {config.category} · {config.mapping} ({config.term})
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted">Theme / Lang</dt>
            <dd className="m-0 text-ink">
              {config.theme} · {config.lang}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="md"
            render={
              <a href={config.discussionsUrl} target="_blank" rel="noopener noreferrer" />
            }
          >
            <AppIcon name="github" className="size-4 shrink-0" />
            <span>{setupNotice.actionLabel}</span>
            <AppIcon name="arrow-up-right" className="size-3.5 shrink-0" />
          </Button>

          <Button
            variant="secondary"
            size="md"
            render={
              <a href={setupNotice.giscusAppUrl} target="_blank" rel="noopener noreferrer" />
            }
          >
            <span>{setupNotice.giscusAppLabel}</span>
            <AppIcon name="arrow-up-right" className="size-3.5 shrink-0" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {status === 'loading' ? (
        <p className="m-0 font-mono text-xs text-muted">正在載入 GitHub Discussions 留言區…</p>
      ) : null}

      {status === 'error' ? (
        <div className="space-y-3 border-y border-rule py-5">
          <p className="m-0 text-sm text-ink-secondary">
            無法載入 Giscus 腳本（可能是網路封鎖或瀏覽器隱私擴充套件阻擋）。你可以直接前往
            GitHub Discussions 瀏覽或留言。
          </p>
          <Button
            variant="secondary"
            size="sm"
            render={
              <a href={config.discussionsUrl} target="_blank" rel="noopener noreferrer" />
            }
          >
            <AppIcon name="github" className="size-3.5 shrink-0" />
            <span>{setupNotice.actionLabel}</span>
            <AppIcon name="arrow-up-right" className="size-3.5 shrink-0" />
          </Button>
        </div>
      ) : null}

      <div ref={containerRef} className="giscus min-h-[220px]" />
    </div>
  );
}
