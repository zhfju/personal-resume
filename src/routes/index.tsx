import { createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { SpatialMusicStage } from '@/components/home/SpatialMusicStage';
import { ExternalAction, InternalAction } from '@/components/ui/ActionLink';
import { CatAvatar } from '@/components/ui/CatAvatar';
import { home, homeStatCards } from '@/content';
import { useAmbientAudioContext } from '@/lib/ambient-audio-context';
import { cn } from '@/lib/cn';
import { usePageTitle } from '@/lib/use-page-title';

const LazyVoxelWaveCanvas = lazy(() =>
  import('@/components/home/VoxelWaveCanvas').then((m) => ({ default: m.VoxelWaveCanvas })),
);

function HomePage() {
  usePageTitle();

  const audio = useAmbientAudioContext();
  const [waveMounted, setWaveMounted] = useState(() => audio.isPlaying);

  useEffect(() => {
    if (audio.isPlaying) {
      setWaveMounted(true);
    }
  }, [audio.isPlaying]);

  return (
    <>
      {waveMounted ? (
        <Suspense fallback={null}>
          <LazyVoxelWaveCanvas
            isPlaying={audio.isPlaying}
            readAudioTelemetry={audio.readAudioTelemetry}
            consumeImpulses={audio.consumeImpulses}
          />
        </Suspense>
      ) : null}

      <div className="home-spread grid flex-1 grid-cols-1 gap-10 lg:items-center">
        <div className="home-intro flex min-w-0 flex-col justify-center gap-12">
          <section
            aria-label="個人介紹"
            className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-7 lg:flex-col lg:gap-6"
          >
            <span data-intro-target="hero-cat" className="mt-1 inline-flex shrink-0 lg:mt-0">
              <CatAvatar size="xl" framed={false} className="opacity-90 lg:size-14" />
            </span>

            <div data-intro-target="hero-body" className="min-w-0 space-y-3">
              <h1 aria-label={home.title} className="home-title m-0 font-serif text-[clamp(2.1rem,1.5rem+2vw,3.25rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-ink">
                <span className="block overflow-hidden lg:hidden">
                  <span className="hero-line-reveal block">{home.title}</span>
                </span>
                <span className="hidden lg:block">
                  {(home.titleLines ?? [home.title]).map((line, index) => (
                    <span key={line} className="block overflow-hidden">
                      <span
                        data-line-index={index}
                        className="hero-line-reveal block"
                      >
                        {line}
                      </span>
                    </span>
                  ))}
                </span>
              </h1>
              <p className="hero-intro-copy m-0 max-w-[46ch] text-base leading-[1.82] text-ink-secondary">
                {home.intro}
              </p>
            </div>
          </section>

          <section
            aria-label="能力與實績索引"
            data-intro-target="hero-stats"
            className="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2"
          >
            {homeStatCards.map((card, index) => {
              const inner = (
                <div
                  data-stat-index={index}
                  className="stat-hairline relative pt-4"
                >
                  <div className="stat-card-content flex items-baseline justify-between gap-4">
                    <div className="min-w-0 space-y-0.5">
                      <p className="m-0 flex items-center gap-2 text-sm font-semibold text-ink transition-transform duration-200 ease-[var(--ease-out-strong)] group-hover:translate-x-1">
                        {card.tone === 'warm' ? (
                          <span
                            className="size-1.5 shrink-0 rounded-full bg-[var(--glass-warm-ink)]"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span>{card.label}</span>
                      </p>
                      {card.caption ? <p className="m-0 text-xs text-muted">{card.caption}</p> : null}
                    </div>

                    <div className="flex shrink-0 items-baseline gap-1">
                      <span
                        className={cn(
                          'font-serif text-3xl leading-none font-semibold tabular-nums',
                          card.tone === 'warm' ? 'text-[var(--glass-warm-ink)]' : 'text-ink',
                        )}
                      >
                        {card.value}
                      </span>
                      {card.unit ? <span className="text-xs text-muted">{card.unit}</span> : null}
                      {card.to || card.href ? (
                        <ArrowUpRight
                          className="stat-arrow ml-1 size-3.5 text-muted opacity-60"
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              );

              if (card.to) {
                return (
                  <InternalAction
                    key={card.id}
                    to={card.to}
                    className="group block w-full no-underline transition-transform duration-150 ease-[var(--ease-out-strong)] active:scale-[0.985]"
                  >
                    {inner}
                  </InternalAction>
                );
              }
              if (card.href) {
                return (
                  <ExternalAction
                    key={card.id}
                    href={card.href}
                    external={Boolean(card.external)}
                    className="group block w-full no-underline transition-transform duration-150 ease-[var(--ease-out-strong)] active:scale-[0.985]"
                  >
                    {inner}
                  </ExternalAction>
                );
              }
              return (
                <div key={card.id} className="group">
                  {inner}
                </div>
              );
            })}
          </section>
        </div>

        <SpatialMusicStage audio={audio} />
      </div>
    </>
  );
}

export const Route = createFileRoute('/')({
  component: HomePage,
});
