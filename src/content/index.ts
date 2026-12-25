import rawChangelog from '../../content/changelog.yaml';
import rawColophon from '../../content/colophon.yaml';
import rawGuestbook from '../../content/guestbook.yaml';
import rawHome from '../../content/home.yaml';
import rawNow from '../../content/now.yaml';
import rawProfile from '../../content/profile.yaml';
import rawSite from '../../content/site.yaml';
import rawSkills from '../../content/skills.yaml';
import rawTimeline from '../../content/timeline.yaml';
import rawUses from '../../content/uses.yaml';
import type {
  ArticleCategory,
  ArticleItem,
  ChangelogContent,
  ChangelogMilestone,
  ColophonContent,
  GuestbookContent,
  HeroMetric,
  HomeContent,
  HomeStatCard,
  MusicTrack,
  NowContent,
  ProfileContent,
  ProjectContent,
  SiteContent,
  SkillItem,
  SkillsContent,
  TimelineContent,
  TimelineItem,
  ToolItem,
  UsesContent,
  UsesItem,
} from '@/content/schemas';

function loadFolderYaml<T>(
  modules: Record<string, unknown>,
  baseFolder: string,
  resolveItem?: (item: T, relativePath: string) => T,
): T[] {
  const prefix = `/content/${baseFolder}/`;
  const items: T[] = [];
  for (const [filePath, mod] of Object.entries(modules)) {
    const relativePath = filePath.startsWith(prefix)
      ? filePath.slice(prefix.length)
      : (filePath.split('/').pop() ?? filePath);
    if (relativePath.split('/').some((segment) => segment.startsWith('_'))) {
      continue;
    }
    const payload =
      typeof mod === 'object' && mod !== null && 'default' in mod
        ? (mod as { default: unknown }).default
        : mod;
    const item = payload as T;
    items.push(resolveItem ? resolveItem(item, relativePath) : item);
  }
  return items;
}

const parsedProjects = loadFolderYaml<ProjectContent>(
  import.meta.glob('/content/projects/*.yaml', { eager: true }),
  'projects',
);
const parsedMusicTracks = loadFolderYaml<MusicTrack>(
  import.meta.glob('/content/music/*.yaml', { eager: true }),
  'music',
);
const parsedArticles = loadFolderYaml<ArticleItem>(
  import.meta.glob('/content/articles/**/*.{yaml,yml}', { eager: true }),
  'articles',
  (article, relativePath) => {
    const segments = relativePath.split('/');
    const folderCategory = segments.length > 1 ? segments[0] : undefined;
    return article.category || !folderCategory ? article : { ...article, category: folderCategory };
  },
);
const parsedTools = loadFolderYaml<ToolItem>(
  import.meta.glob('/content/tools/*.yaml', { eager: true }),
  'tools',
);

const parsedSite = rawSite as SiteContent;
const parsedHome = rawHome as HomeContent;
const parsedProfile = rawProfile as ProfileContent;
const parsedSkills = rawSkills as SkillsContent;
const parsedTimeline = rawTimeline as TimelineContent;
const parsedColophon = rawColophon as ColophonContent;
const parsedChangelog = rawChangelog as ChangelogContent;
const parsedNow = rawNow as NowContent;
const parsedUses = rawUses as UsesContent;
const parsedGuestbook = rawGuestbook as GuestbookContent;

const visibleSkillItems: readonly SkillItem[] = parsedSkills.items.filter((item) => !item.hidden);
const visibleTimelineItems: readonly TimelineItem[] = parsedTimeline.items.filter((item) => !item.hidden);
const visibleChangelogMilestones: readonly ChangelogMilestone[] = parsedChangelog.milestones.filter(
  (milestone) => !milestone.hidden,
);
const visibleUsesItems: readonly UsesItem[] = parsedUses.items.filter((item) => !item.hidden);
const visibleProjects: readonly ProjectContent[] = parsedProjects
  .filter((project) => import.meta.env.DEV || !project.draft)
  .sort((a, b) => b.order - a.order);

const visibleMusicTracks: readonly MusicTrack[] = [...parsedMusicTracks, ...parsedHome.music.tracks]
  .filter((track) => !track.hidden)
  .sort((a, b) => a.order - b.order);

const visibleArticles: readonly ArticleItem[] = [...parsedArticles, ...parsedSite.articles.items]
  .filter((article) => import.meta.env.DEV || !article.draft)
  .sort((a, b) => {
    const dateDiff = b.publishedAt.localeCompare(a.publishedAt);
    if (dateDiff !== 0) return dateDiff;
    return b.order - a.order;
  });

const visibleTools: readonly ToolItem[] = [...parsedTools, ...parsedSite.tools.items]
  .filter((tool) => import.meta.env.DEV || !tool.draft)
  .sort((a, b) => a.order - b.order);

export const PROJECT_STATUS_LABELS: Record<ProjectContent['status'], string> = {
  active: '進行中',
  completed: '已完成',
  archived: '封存紀錄',
};

export const site: Readonly<SiteContent> = {
  ...parsedSite,
  articles: {
    ...parsedSite.articles,
    items: [...visibleArticles],
  },
  tools: {
    ...parsedSite.tools,
    items: [...visibleTools],
  },
};
export const home: Readonly<HomeContent> = {
  ...parsedHome,
  music: {
    ...parsedHome.music,
    tracks: [...visibleMusicTracks],
  },
};
export const musicTracks: readonly MusicTrack[] = visibleMusicTracks;
export const friendsWithAvatars = site.friends.items.filter((friend) => friend.avatar);
export const articles: readonly ArticleItem[] = visibleArticles;
export const articleCategories: readonly ArticleCategory[] = parsedSite.articles.categories.filter(
  (category) => visibleArticles.some((article) => article.category === category.id),
);
export const tools: readonly ToolItem[] = visibleTools;
export const profile: Readonly<ProfileContent> = parsedProfile;
export const skills: Readonly<SkillsContent> = {
  ...parsedSkills,
  items: [...visibleSkillItems],
};
export const timeline: Readonly<TimelineContent> = {
  ...parsedTimeline,
  items: [...visibleTimelineItems],
};
export const colophon: Readonly<ColophonContent> = parsedColophon;
export const changelog: Readonly<ChangelogContent> = {
  ...parsedChangelog,
  milestones: [...visibleChangelogMilestones],
};
export const now: Readonly<NowContent> = parsedNow;
export const uses: Readonly<UsesContent> = {
  ...parsedUses,
  items: [...visibleUsesItems],
};
export const guestbook: Readonly<GuestbookContent> = parsedGuestbook;
export const projects: readonly ProjectContent[] = visibleProjects;

export const featuredProjects: readonly ProjectContent[] = visibleProjects.filter((p) => p.featured);

export interface ResolvedHeroMetric extends Omit<HeroMetric, 'value' | 'countOf'> {
  value: string;
}

function resolveHeroMetricValue(metric: HeroMetric): string {
  switch (metric.countOf) {
    case 'projects':
      return String(visibleProjects.length);
    case 'skills':
      return String(visibleSkillItems.length);
    case 'timeline':
      return String(visibleTimelineItems.length);
    default:
      return metric.value ?? '';
  }
}

export const heroMetrics: readonly ResolvedHeroMetric[] = (parsedProfile.hero.metrics ?? []).map(
  (metric) => ({
    label: metric.label,
    caption: metric.caption,
    to: metric.to,
    href: metric.href,
    external: metric.external,
    tone: metric.tone,
    value: resolveHeroMetricValue(metric),
  }),
);

export interface ResolvedHomeStatCard extends Omit<HomeStatCard, 'value' | 'countOf' | 'hidden'> {
  value: string;
}

function resolveHomeStatCardValue(card: HomeStatCard): string {
  switch (card.countOf) {
    case 'projects':
      return String(visibleProjects.length);
    case 'skills':
      return String(visibleSkillItems.length);
    case 'skillCategories':
      return String(parsedSkills.categories.length);
    case 'timeline':
      return String(visibleTimelineItems.length);
    case 'articles':
      return String(visibleArticles.length);
    default:
      return card.value ?? '';
  }
}

export const homeStatCards: readonly ResolvedHomeStatCard[] = parsedHome.cards
  .filter((card) => !card.hidden)
  .map((card) => ({
    id: card.id,
    label: card.label,
    caption: card.caption,
    unit: card.unit,
    to: card.to,
    href: card.href,
    external: card.external,
    tone: card.tone,
    value: resolveHomeStatCardValue(card),
  }));

const explicitFeaturedSkills = visibleSkillItems.filter((item) => item.featured);
export const featuredSkills: readonly SkillItem[] =
  explicitFeaturedSkills.length > 0 ? explicitFeaturedSkills : visibleSkillItems.slice(0, 8);

export const recentTimeline: readonly TimelineItem[] = visibleTimelineItems.slice(0, 2);

export const projectCategories: readonly string[] = (() => {
  const seen = new Set<string>();
  const categories: string[] = [];
  for (const project of visibleProjects) {
    if (!seen.has(project.category)) {
      seen.add(project.category);
      categories.push(project.category);
    }
  }
  return categories;
})();

export const primaryEmailChannel = parsedProfile.contact.channels.find((channel) =>
  Boolean(channel.copyValue),
);

export const otherContactChannels = parsedProfile.contact.channels.filter(
  (channel) => channel.id !== primaryEmailChannel?.id,
);

export const externalContactChannels = parsedProfile.contact.channels.filter(
  (channel) => channel.id !== primaryEmailChannel?.id && Boolean(channel.href && channel.external),
);

export function getProjectBySlug(slug: string): ProjectContent | undefined {
  return visibleProjects.find((project) => project.slug === slug);
}

export function getAdjacentProjects(slug: string): {
  prev: ProjectContent | undefined;
  next: ProjectContent | undefined;
} {
  const index = visibleProjects.findIndex((project) => project.slug === slug);
  if (index === -1) {
    return { prev: undefined, next: undefined };
  }
  return {
    prev: index > 0 ? visibleProjects[index - 1] : undefined,
    next: index < visibleProjects.length - 1 ? visibleProjects[index + 1] : undefined,
  };
}

export function getArticleBySlug(slug: string): ArticleItem | undefined {
  return visibleArticles.find((article) => article.slug === slug);
}

export function getAdjacentArticles(slug: string): {
  prev: ArticleItem | undefined;
  next: ArticleItem | undefined;
  index: number;
  total: number;
} {
  const index = visibleArticles.findIndex((article) => article.slug === slug);
  if (index === -1) {
    return { prev: undefined, next: undefined, index: -1, total: visibleArticles.length };
  }
  return {
    prev: index > 0 ? visibleArticles[index - 1] : undefined,
    next: index < visibleArticles.length - 1 ? visibleArticles[index + 1] : undefined,
    index,
    total: visibleArticles.length,
  };
}

export function getToolBySlug(slug: string): ToolItem | undefined {
  return visibleTools.find((tool) => tool.slug === slug);
}

export function getAdjacentTools(slug: string): {
  prev: ToolItem | undefined;
  next: ToolItem | undefined;
} {
  const index = visibleTools.findIndex((tool) => tool.slug === slug);
  if (index === -1) {
    return { prev: undefined, next: undefined };
  }
  return {
    prev: index > 0 ? visibleTools[index - 1] : undefined,
    next: index < visibleTools.length - 1 ? visibleTools[index + 1] : undefined,
  };
}
