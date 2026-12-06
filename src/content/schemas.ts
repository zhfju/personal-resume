import { z } from 'zod';
import { ICON_KEYS } from '../lib/icon-keys.ts';

export const routePathSchema = z.enum(['/', '/about', '/projects', '/articles', '/friends', '/contact', '/sources']);
export type RoutePath = z.infer<typeof routePathSchema>;

export const iconKeySchema = z.enum(ICON_KEYS);

const nonEmptyString = z.string().trim().min(1);

const directoryItemSchema = z.object({
  name: nonEmptyString,
  href: z.httpUrl(),
  description: nonEmptyString.optional(),
  avatar: nonEmptyString.describe('頭像網址，或 public/ 下的相對路徑，例如 media/friend.webp').optional(),
});

const linkDirectorySchema = z.object({
  heading: nonEmptyString,
  emptyText: nonEmptyString,
  items: z.array(directoryItemSchema),
});

const sourcesSchema = linkDirectorySchema.extend({
  items: z.array(directoryItemSchema.extend({
    href: z.union([z.httpUrl(), z.enum(['third-party-notices.txt', 'asset-notices.txt'])]),
  })),
  musicCredits: z.object({ heading: nonEmptyString, note: nonEmptyString }).optional(),
  friendAvatarsHeading: nonEmptyString.optional(),
});

export type LinkDirectoryContent = z.infer<typeof linkDirectorySchema>;

const articleParagraphBlockSchema = z.object({
  type: z.literal('paragraph'),
  text: nonEmptyString,
});

const articleCodeBlockSchema = z.object({
  type: z.literal('code'),
  language: nonEmptyString.optional(),
  label: nonEmptyString.optional(),
  code: nonEmptyString,
});

const articleListBlockSchema = z.object({
  type: z.literal('list'),
  ordered: z.boolean().default(false),
  items: z
    .array(
      z.object({
        title: nonEmptyString.optional(),
        text: nonEmptyString,
      }),
    )
    .min(1),
});

const articleTableBlockSchema = z.object({
  type: z.literal('table'),
  caption: nonEmptyString.optional(),
  headers: z.array(nonEmptyString).min(1),
  rows: z.array(z.array(nonEmptyString).min(1)).min(1),
});

const articleNoteBlockSchema = z.object({
  type: z.literal('note'),
  title: nonEmptyString.optional(),
  text: nonEmptyString,
  tone: z.enum(['default', 'warm']).default('default'),
});

const articlePdfEofLabBlockSchema = z.object({
  type: z.literal('lab-pdf-eof'),
  title: nonEmptyString,
  description: nonEmptyString,
  fileName: nonEmptyString,
  cleanFileName: nonEmptyString,
  payloadHex: z.array(nonEmptyString).min(1),
  payloadAscii: nonEmptyString,
  paddingCount: z.number().int().min(1).max(24),
  errorText: nonEmptyString,
  successText: nonEmptyString,
  actionLabel: nonEmptyString,
  resetLabel: nonEmptyString,
});

const articlePdfHashLabBlockSchema = z.object({
  type: z.literal('lab-pdf-hash'),
  title: nonEmptyString,
  description: nonEmptyString,
  rawPrefixExample: nonEmptyString,
  samples: z
    .array(
      z.object({
        id: nonEmptyString,
        label: nonEmptyString,
        hash: nonEmptyString,
        version: nonEmptyString,
        cipher: nonEmptyString,
        mode: nonEmptyString,
        note: nonEmptyString,
      }),
    )
    .min(1),
});

const articleHashcatLabBlockSchema = z.object({
  type: z.literal('lab-hashcat-mask'),
  title: nonEmptyString,
  description: nonEmptyString,
  modes: z
    .array(
      z.object({
        mode: nonEmptyString,
        label: nonEmptyString,
      }),
    )
    .min(1),
  presets: z
    .array(
      z.object({
        id: nonEmptyString,
        label: nonEmptyString,
        mask: nonEmptyString,
        incrementMin: z.number().int().positive().optional(),
        incrementMax: z.number().int().positive().optional(),
        customCharset1: nonEmptyString.optional(),
        sampleCrack: nonEmptyString,
        note: nonEmptyString,
      }),
    )
    .min(1),
});

export const articleBlockSchema = z.discriminatedUnion('type', [
  articleParagraphBlockSchema,
  articleCodeBlockSchema,
  articleListBlockSchema,
  articleTableBlockSchema,
  articleNoteBlockSchema,
  articlePdfEofLabBlockSchema,
  articlePdfHashLabBlockSchema,
  articleHashcatLabBlockSchema,
]);

export type ArticleBlock = z.infer<typeof articleBlockSchema>;

export const articleSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  order: z.number().int().default(0),
  draft: z.boolean().default(false),
  title: nonEmptyString,
  publishedAt: nonEmptyString,
  readingTime: nonEmptyString,
  summary: nonEmptyString,
  tags: z.array(nonEmptyString).default([]),
  paragraphs: z.array(nonEmptyString).min(1),
  sections: z
    .array(
      z
        .object({
          heading: nonEmptyString,
          paragraphs: z.array(nonEmptyString).default([]),
          blocks: z.array(articleBlockSchema).default([]),
        })
        .refine((section) => section.paragraphs.length > 0 || section.blocks.length > 0, {
          message: 'Article section must contain at least one paragraph or block.',
        }),
    )
    .default([]),
  attachments: z
    .array(
      z.object({
        label: nonEmptyString,
        href: nonEmptyString,
        format: nonEmptyString.optional(),
        group: nonEmptyString.optional(),
      }),
    )
    .default([]),
  callout: nonEmptyString.optional(),
  href: z.httpUrl().optional(),
});

const articleDirectorySchema = z.object({
  heading: nonEmptyString,
  emptyText: nonEmptyString,
  items: z.array(articleSchema).default([]),
});

export const articleItemSchema = articleSchema;
export type ArticleItem = z.infer<typeof articleSchema>;
export type ArticleDirectoryContent = z.infer<typeof articleDirectorySchema>;

export const siteSchema = z.object({
  brandWordmark: nonEmptyString,
  title: nonEmptyString,
  titleTemplate: nonEmptyString,
  description: nonEmptyString,
  favicon: nonEmptyString,
  lang: nonEmptyString.default('zh-Hant'),
  articles: articleDirectorySchema,
  friends: linkDirectorySchema,
  sources: sourcesSchema,
  nav: z
    .array(
      z.object({
        label: nonEmptyString,
        emoticon: nonEmptyString.optional(),
        to: routePathSchema,
      }),
    )
    .min(1),
  footer: z.object({
    copyright: nonEmptyString.optional(),
    note: nonEmptyString.optional(),
    counter: z
      .object({
        enabled: z.boolean().default(true),
        endpoint: nonEmptyString.default('https://events.vercount.one/api/v2/log'),
        viewsLabel: nonEmptyString.default('總瀏覽'),
        visitorsLabel: nonEmptyString.default('訪客'),
      })
      .optional(),
  }),
});

export type SiteContent = z.infer<typeof siteSchema>;

const heroActionSchema = z
  .object({
    label: nonEmptyString,
    variant: z.enum(['primary', 'secondary']),
    to: routePathSchema.optional(),
    href: nonEmptyString.optional(),
    external: z.boolean().optional(),
  })
  .refine((action) => Boolean(action.to) || Boolean(action.href), {
    message: 'Hero action must specify either `to` or `href`.',
  });

const heroMetricSchema = z
  .object({
    label: nonEmptyString,
    caption: nonEmptyString,
    value: nonEmptyString.optional(),
    countOf: z.enum(['projects', 'skills', 'timeline']).optional(),
    to: routePathSchema.optional(),
    href: nonEmptyString.optional(),
    external: z.boolean().optional(),
    tone: z.enum(['default', 'warm']).optional(),
  })
  .refine((metric) => Boolean(metric.value) || Boolean(metric.countOf), {
    message: 'Hero metric must specify either `value` or `countOf`.',
  });

export type HeroMetric = z.infer<typeof heroMetricSchema>;

export const profileSchema = z.object({
  name: nonEmptyString,
  handle: nonEmptyString,
  subtitle: nonEmptyString,
  location: nonEmptyString.optional(),
  statusBadge: nonEmptyString.optional(),
  avatar: nonEmptyString.optional(),
  hero: z.object({
    eyebrow: nonEmptyString.optional(),
    headline: nonEmptyString,
    headlineLines: z
      .array(
        z.object({
          text: nonEmptyString,
          accent: z.boolean().optional(),
        }),
      )
      .min(1)
      .max(4)
      .optional(),
    subtitle: nonEmptyString.optional(),
    lead: nonEmptyString,
    statusLabel: nonEmptyString.optional(),
    metrics: z.array(heroMetricSchema).default([]),
    highlights: z
      .array(
        z.object({
          label: nonEmptyString,
          value: nonEmptyString,
          href: nonEmptyString.optional(),
          external: z.boolean().optional(),
        }),
      )
      .default([]),
    actions: z.array(heroActionSchema).min(1),
  }),
  about: z.object({
    heading: nonEmptyString,
    introParagraphs: z.array(nonEmptyString).min(1),
    principles: z
      .array(
        z.object({
          title: nonEmptyString,
          description: nonEmptyString,
        }),
      )
      .default([]),
  }),
  contact: z.object({
    heading: nonEmptyString,
    lead: nonEmptyString.optional(),
    availability: nonEmptyString.optional(),
    topics: z.array(nonEmptyString).default([]),
    channels: z
      .array(
        z.object({
          id: nonEmptyString,
          label: nonEmptyString,
          displayText: nonEmptyString,
          description: nonEmptyString.optional(),
          href: nonEmptyString.optional(),
          copyValue: nonEmptyString.optional(),
          icon: iconKeySchema,
          external: z.boolean().optional(),
        }),
      )
      .min(1),
  }),
});

export type ProfileContent = z.infer<typeof profileSchema>;

export const skillsSchema = z.object({
  heading: nonEmptyString,
  description: nonEmptyString.optional(),
  allLabel: nonEmptyString,
  categories: z
    .array(
      z.object({
        id: nonEmptyString,
        label: nonEmptyString,
      }),
    )
    .min(1),
  items: z
    .array(
      z.object({
        id: nonEmptyString,
        name: nonEmptyString,
        category: nonEmptyString,
        icon: iconKeySchema,
        accentBg: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color').optional(),
        accentFg: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color').optional(),
        featured: z.boolean().optional(),
        note: nonEmptyString.optional(),
        url: nonEmptyString.optional(),
        hidden: z.boolean().optional(),
      }),
    )
    .min(1),
});

export type SkillsContent = z.infer<typeof skillsSchema>;
export type SkillItem = SkillsContent['items'][number];

export const timelineSchema = z.object({
  heading: nonEmptyString,
  description: nonEmptyString.optional(),
  items: z
    .array(
      z.object({
        id: nonEmptyString,
        period: nonEmptyString,
        stage: nonEmptyString,
        title: nonEmptyString,
        summary: nonEmptyString,
        highlights: z.array(nonEmptyString).optional(),
        tags: z.array(nonEmptyString).optional(),
        links: z
          .array(
            z.object({
              label: nonEmptyString,
              href: nonEmptyString,
            }),
          )
          .optional(),
        hidden: z.boolean().optional(),
      }),
    )
    .min(1),
});

export type TimelineContent = z.infer<typeof timelineSchema>;
export type TimelineItem = TimelineContent['items'][number];

export const projectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  order: z.number().int(),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  title: nonEmptyString,
  period: nonEmptyString.optional(),
  status: z.enum(['active', 'completed', 'archived']).default('completed'),
  category: nonEmptyString,
  summary: nonEmptyString,
  role: nonEmptyString,
  tags: z.array(nonEmptyString).min(1),
  layout: z.enum(['landscape', 'portrait']),
  media: z.object({
    type: z.enum(['video', 'image']),
    src: nonEmptyString,
    poster: nonEmptyString.optional(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: nonEmptyString,
  }),
  links: z
    .object({
      demo: nonEmptyString.optional(),
      repo: nonEmptyString.optional(),
      more: nonEmptyString.optional(),
    })
    .optional(),
  details: z
    .object({
      overview: nonEmptyString.optional(),
      problem: nonEmptyString.optional(),
      solution: nonEmptyString.optional(),
      highlights: z.array(nonEmptyString).optional(),
      techStack: z.array(nonEmptyString).optional(),
    })
    .optional(),
});

export type ProjectContent = z.infer<typeof projectSchema>;

const homeStatCardSchema = z
  .object({
    id: nonEmptyString,
    label: nonEmptyString,
    caption: nonEmptyString.optional(),
    value: nonEmptyString.optional(),
    unit: nonEmptyString.optional(),
    countOf: z.enum(['projects', 'skills', 'skillCategories', 'timeline', 'articles']).optional(),
    to: routePathSchema.optional(),
    href: nonEmptyString.optional(),
    external: z.boolean().optional(),
    tone: z.enum(['default', 'warm']).optional(),
    hidden: z.boolean().optional(),
  })
  .refine((card) => Boolean(card.value) || Boolean(card.countOf), {
    message: 'Home stat card must specify either `value` or `countOf`.',
  });

const lyricLineSchema = z.object({
  time: z.number().nonnegative(),
  text: nonEmptyString,
});

export const musicTrackSchema = z.object({
  order: z.number().int().default(0),
  hidden: z.boolean().default(false),
  id: nonEmptyString,
  title: nonEmptyString,
  artist: nonEmptyString.optional(),
  sourceUrl: z.httpUrl().describe('曲目發行資訊或原始影音頁面').optional(),
  durationLabel: nonEmptyString,
  durationSec: z.number().int().positive(),
  src: nonEmptyString.optional(),
  cover: nonEmptyString.optional(),
  bpm: z.number().int().positive().default(72),
  chordRoot: z.enum(['C4', 'F3', 'A3', 'G3']).default('C4'),
  lyrics: z.array(lyricLineSchema).default([]),
});

export type HomeStatCard = z.infer<typeof homeStatCardSchema>;
export type MusicTrack = z.infer<typeof musicTrackSchema>;

export const homeSchema = z.object({
  title: nonEmptyString,
  titleLines: z.array(nonEmptyString).min(1).optional(),
  intro: nonEmptyString,
  avatar: z.object({
    alt: nonEmptyString,
    mode: z.enum(['emblem', 'image']).default('emblem'),
    src: nonEmptyString.optional(),
  }),
  cards: z.array(homeStatCardSchema).min(1),
  music: z.object({
    heading: nonEmptyString,
    tracks: z.array(musicTrackSchema).default([]),
  }),
});

export type HomeContent = z.infer<typeof homeSchema>;

export function assertCrossReferences(input: {
  skills: SkillsContent;
  timeline: TimelineContent;
  projects: ProjectContent[];
  musicTracks?: MusicTrack[];
  articles?: ArticleItem[];
  home?: HomeContent;
}): void {
  const categoryIds = new Set<string>();
  for (const cat of input.skills.categories) {
    if (categoryIds.has(cat.id)) {
      throw new Error(`skills.yaml: duplicate category id "${cat.id}".`);
    }
    categoryIds.add(cat.id);
  }

  const skillIds = new Set<string>();
  for (const item of input.skills.items) {
    if (skillIds.has(item.id)) {
      throw new Error(`skills.yaml: duplicate skill id "${item.id}".`);
    }
    skillIds.add(item.id);
    if (!categoryIds.has(item.category)) {
      throw new Error(`skills.yaml: skill "${item.id}" references unknown category "${item.category}".`);
    }
  }

  const timelineIds = new Set<string>();
  for (const item of input.timeline.items) {
    if (timelineIds.has(item.id)) {
      throw new Error(`timeline.yaml: duplicate timeline id "${item.id}".`);
    }
    timelineIds.add(item.id);
  }

  const projectSlugs = new Set<string>();
  for (const project of input.projects) {
    if (projectSlugs.has(project.slug)) {
      throw new Error(`projects: duplicate slug "${project.slug}".`);
    }
    projectSlugs.add(project.slug);
  }

  if (input.articles) {
    const articleSlugs = new Set<string>();
    for (const article of input.articles) {
      if (articleSlugs.has(article.slug)) {
        throw new Error(`articles: duplicate slug "${article.slug}".`);
      }
      articleSlugs.add(article.slug);
    }
  }

  const allTracks = [...(input.musicTracks ?? []), ...(input.home?.music.tracks ?? [])];
  const trackIds = new Set<string>();
  for (const track of allTracks) {
    if (trackIds.has(track.id)) {
      throw new Error(`music: duplicate track id "${track.id}".`);
    }
    trackIds.add(track.id);
  }

  if (input.home) {
    const cardIds = new Set<string>();
    for (const card of input.home.cards) {
      if (cardIds.has(card.id)) {
        throw new Error(`home.yaml: duplicate card id "${card.id}".`);
      }
      cardIds.add(card.id);
    }
  }
}
