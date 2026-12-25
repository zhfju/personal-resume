import { createFileRoute } from '@tanstack/react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { GitHubActivityPulse } from '@/components/sections/GitHubActivityPulse';
import { SkillsMatrix } from '@/components/sections/SkillsMatrix';
import { TimelineList } from '@/components/sections/TimelineList';
import { profile } from '@/content';
import { usePageTitle } from '@/lib/use-page-title';

function AboutPage() {
  usePageTitle('關於');

  return (
    <div className="pt-8 pb-12 sm:pt-12 lg:pt-16 lg:pb-12 xl:pt-20">
      <PageContainer className="about-layout space-y-16 sm:space-y-20 lg:space-y-14">
        <PageHeader title={profile.about.heading} />

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:gap-10">
          <div className="xl:col-span-4">
            <h2 className="m-0 font-serif text-2xl font-bold text-ink">個人簡介</h2>
          </div>

          <div className="space-y-4 text-base leading-[1.82] text-ink-secondary xl:col-span-8 lg:max-w-[64ch]">
            {profile.about.introParagraphs.map((paragraph) => (
              <p key={paragraph} className="m-0">
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
          <div className="xl:col-span-4">
            <div className="xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">學習與經歷</h2>
            </div>
          </div>

          <div className="xl:col-span-8">
            <TimelineList />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 border-t border-rule pt-12 sm:pt-14 xl:grid-cols-12 xl:gap-10">
          <div className="xl:col-span-4">
            <div className="xl:sticky xl:top-10">
              <h2 className="m-0 font-serif text-2xl font-bold text-ink">技能與工具</h2>
            </div>
          </div>

          <div className="xl:col-span-8">
            <SkillsMatrix />
          </div>
        </section>

        <GitHubActivityPulse className="pt-12 pb-0 sm:pt-14 sm:pb-0" />
      </PageContainer>
    </div>
  );
}

export const Route = createFileRoute('/about')({
  component: AboutPage,
});
