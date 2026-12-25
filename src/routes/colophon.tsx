import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { BadgeAndWebring } from '@/components/ui/BadgeAndWebring';
import { useAppToast } from '@/components/ui/ToastProvider';
import { colophon } from '@/content';
import type { ColophonGlassSurface, ColophonTypographySpecimen } from '@/content/schemas';
import { cn } from '@/lib/cn';
import { copyText } from '@/lib/copy';
import { AppIcon } from '@/lib/icons';
import { usePageTitle } from '@/lib/use-page-title';

const FONT_CLASS_MAP: Record<ColophonTypographySpecimen['fontKey'], string> = {
  brand: 'font-brand text-2xl sm:text-3xl font-bold tracking-[-0.02em]',
  serif: 'font-serif text-2xl sm:text-[1.75rem] font-semibold tracking-[-0.02em]',
  sans: 'font-sans text-base sm:text-lg leading-relaxed',
  mono: 'font-mono text-sm sm:text-[15px] tabular-nums',
};

const GLASS_CLASS_MAP: Record<ColophonGlassSurface['className'], string> = {
  'glass-bar': 'glass-bar',
  'glass-surface': 'glass-surface',
  'glass-surface-warm': 'glass-surface-warm',
  'glass-subtle': 'glass-subtle',
  'glass-drawer': 'glass-drawer',
};

function ColophonPage() {
  usePageTitle('設計與製作說明');

  const toast = useAppToast();
  const [computedValues, setComputedValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const styles = window.getComputedStyle(document.documentElement);
    const nextValues: Record<string, string> = {};
    for (const group of colophon.tokens.groups) {
      for (const item of group.items) {
        const value = styles.getPropertyValue(item.cssVar).trim();
        if (value) {
          nextValues[item.cssVar] = value;
        }
      }
    }
    setComputedValues(nextValues);
  }, []);

  async function handleCopyToken(cssVar: string, name: string) {
    const snippet = `var(${cssVar})`;
    const ok = await copyText(snippet);
    if (ok) {
      toast.add({
        title: `已複製 ${name}`,
        description: snippet,
      });
    }
  }

  return (
    <div className="pt-8 pb-16 sm:pt-12 lg:pt-16 xl:pt-20">
      <PageContainer className="space-y-16 sm:space-y-20 lg:space-y-16">
        <PageHeader
          title={colophon.heading}
          subtitle={colophon.subtitle}
          description={colophon.description}
          meta="Dark-Only · 1px Rules"
        />

        {/* Typography Specimen */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:gap-10">
          <div className="space-y-2 xl:col-span-4">
            <div className="space-y-2 xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                {colophon.typography.heading}
              </h2>
              {colophon.typography.description ? (
                <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                  {colophon.typography.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="divide-y divide-rule xl:col-span-8">
            {colophon.typography.specimens.map((specimen) => (
              <article key={specimen.id} className="space-y-3 py-6 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="m-0 text-sm font-semibold text-ink">{specimen.name}</h3>
                    <span className="text-xs text-muted">{specimen.role}</span>
                  </div>
                  <code className="font-mono text-xs text-accent">{specimen.token}</code>
                </div>

                <p className={cn('m-0 text-ink', FONT_CLASS_MAP[specimen.fontKey])}>
                  {specimen.sample}
                </p>

                {specimen.secondarySample ? (
                  <p
                    className={cn(
                      'm-0 text-sm text-ink-secondary',
                      specimen.fontKey === 'brand' && 'font-brand',
                      specimen.fontKey === 'serif' && 'font-serif',
                      specimen.fontKey === 'sans' && 'font-sans',
                      specimen.fontKey === 'mono' && 'font-mono tabular-nums',
                    )}
                  >
                    {specimen.secondarySample}
                  </p>
                ) : null}

                {specimen.note ? (
                  <p className="m-0 max-w-[62ch] text-xs leading-relaxed text-muted">
                    {specimen.note}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        {/* Semantic Color Token Swatches */}
        <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
          <div className="space-y-2 xl:col-span-4">
            <div className="space-y-2 xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                {colophon.tokens.heading}
              </h2>
              {colophon.tokens.description ? (
                <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                  {colophon.tokens.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-10 xl:col-span-8">
            {colophon.tokens.groups.map((group) => (
              <div key={group.id} className="space-y-4">
                <h3 className="m-0 font-mono text-xs font-semibold tracking-wider text-muted uppercase">
                  {group.label}
                </h3>

                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  {group.items.map((item) => {
                    const resolved = computedValues[item.cssVar];
                    return (
                      <button
                        key={item.cssVar}
                        type="button"
                        onClick={() => void handleCopyToken(item.cssVar, item.name)}
                        className="group flex w-full cursor-pointer items-start gap-3.5 border-t border-rule/80 pt-3.5 text-left transition-colors duration-150 hover:border-accent/60"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 size-9 shrink-0 rounded-lg border border-rule shadow-inner"
                          style={{ backgroundColor: `var(${item.cssVar})` }}
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                              {item.name}
                            </span>
                            <AppIcon
                              name="copy"
                              className="size-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-muted">
                            <span className="text-accent">{item.cssVar}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.tailwindToken}</span>
                          </div>
                          {resolved ? (
                            <p className="m-0 font-mono text-[11px] text-ink-secondary tabular-nums">
                              {resolved}
                            </p>
                          ) : null}
                          <p className="m-0 text-xs leading-relaxed text-muted">{item.role}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Liquid Glass Surface Demos */}
        <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
          <div className="space-y-2 xl:col-span-4">
            <div className="space-y-2 xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                {colophon.surfaces.heading}
              </h2>
              {colophon.surfaces.description ? (
                <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                  {colophon.surfaces.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="xl:col-span-8">
            <div
              className="relative overflow-hidden rounded-2xl border border-rule p-5 sm:p-7"
              style={{
                backgroundImage:
                  'radial-gradient(60% 65% at 15% 20%, var(--ambient-glow-warm), transparent 70%), radial-gradient(55% 65% at 85% 30%, var(--ambient-glow-indigo), transparent 68%), radial-gradient(65% 65% at 50% 95%, var(--ambient-glow-teal), transparent 72%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-35"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, var(--theme-rule) 1px, transparent 1px), linear-gradient(to bottom, var(--theme-rule) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />

              <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-3">
                {colophon.surfaces.items.map((surface) => (
                  <div
                    key={surface.id}
                    className={cn(
                      'flex flex-col justify-between gap-4 rounded-xl p-4 sm:p-5',
                      GLASS_CLASS_MAP[surface.className],
                    )}
                  >
                    <div className="space-y-1.5">
                      <code className="font-mono text-xs font-semibold text-accent">
                        {surface.label}
                      </code>
                      <p className="m-0 text-sm leading-relaxed text-ink">{surface.usage}</p>
                    </div>
                    <p className="m-0 border-t border-rule/70 pt-2.5 font-mono text-[11px] leading-relaxed text-muted">
                      {surface.specs}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Editorial Design Notes */}
        <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
          <div className="space-y-2 xl:col-span-4">
            <div className="space-y-2 xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                {colophon.notes.heading}
              </h2>
              {colophon.notes.description ? (
                <p className="m-0 text-sm leading-relaxed text-ink-secondary">
                  {colophon.notes.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="divide-y divide-rule xl:col-span-8">
            {colophon.notes.items.map((note, index) => (
              <article key={note.id} className="space-y-2.5 py-6 first:pt-0 last:pb-0">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-accent tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="m-0 font-serif text-lg font-semibold text-ink sm:text-[1.2rem]">
                    {note.title}
                  </h3>
                </div>
                <p className="m-0 text-sm font-medium text-ink">{note.summary}</p>
                <p className="m-0 max-w-[64ch] text-sm leading-[1.82] text-ink-secondary">
                  {note.details}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Architecture Stack */}
        {colophon.stack ? (
          <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
            <div className="xl:col-span-4">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">
                {colophon.stack.heading}
              </h2>
            </div>

            <dl className="m-0 divide-y divide-rule xl:col-span-8">
              {colophon.stack.items.map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-1 gap-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-baseline sm:gap-6"
                >
                  <dt className="font-mono text-xs font-medium text-muted">{item.label}</dt>
                  <dd className="m-0 space-y-1">
                    <p className="m-0 text-sm font-semibold text-ink">{item.value}</p>
                    {item.note ? <p className="m-0 text-xs text-ink-secondary">{item.note}</p> : null}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {/* 88x31 Badge & Mini Webring */}
        <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
          <div className="space-y-2 xl:col-span-4">
            <h2 className="m-0 font-serif text-2xl font-bold text-ink">站點徽章與友站串連</h2>
            <p className="m-0 text-sm leading-relaxed text-ink-secondary">
              原創 88x31 暗色線條貓徽章與極簡 Webring 導覽列。
            </p>
          </div>
          <div className="xl:col-span-8">
            <BadgeAndWebring className="[&>div:first-child]:border-t-0 [&>div:first-child]:pt-0" />
          </div>
        </section>
      </PageContainer>
    </div>
  );
}

export const Route = createFileRoute('/colophon')({
  component: ColophonPage,
});
