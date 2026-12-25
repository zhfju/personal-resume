import { z } from 'zod';
import { ICON_KEYS } from '../lib/icon-keys.ts';

export const routePathSchema = z.enum([
  '/',
  '/about',
  '/projects',
  '/articles',
  '/tools',
  '/friends',
  '/contact',
  '/sources',
  '/colophon',
  '/changelog',
  '/now',
  '/uses',
  '/guestbook',
]);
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

const articleListItemSchema = z.object({
  title: nonEmptyString.optional(),
  text: nonEmptyString,
});

const articleListBlockSchema = z.object({
  type: z.literal('list'),
  ordered: z.boolean().default(false),
  items: z.array(articleListItemSchema).min(1),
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

const articleRulesBlockSchema = z
  .object({
    type: z.literal('rules'),
    title: nonEmptyString.default('Rules'),
    tone: z.enum(['default', 'warm']).default('default'),
    text: nonEmptyString.optional(),
    ordered: z.boolean().default(true),
    items: z.array(articleListItemSchema).default([]),
    outro: nonEmptyString.optional(),
  })
  .refine((block) => Boolean(block.text) || block.items.length > 0 || Boolean(block.outro), {
    message: 'Rules block must contain `text`, `items`, or `outro`.',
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

const articleCollapsibleBlockSchema = z
  .object({
    type: z.literal('collapsible'),
    title: nonEmptyString,
    summary: nonEmptyString.optional(),
    defaultOpen: z.boolean().default(false),
    items: z.array(nonEmptyString).min(1).optional(),
    text: nonEmptyString.optional(),
  })
  .refine((block) => Boolean(block.items?.length) || Boolean(block.text), {
    message: 'Collapsible block must contain `items` or `text`.',
  });

const articleAudioSubtitleSchema = z.object({
  time: z.number().nonnegative(),
  primary: nonEmptyString,
  secondary: nonEmptyString.optional(),
});

const articleAudioBlockSchema = z.object({
  type: z.literal('audio'),
  src: nonEmptyString,
  title: nonEmptyString.optional(),
  caption: nonEmptyString.optional(),
  subtitles: z.array(articleAudioSubtitleSchema).default([]),
});

export const articleBlockSchema = z.discriminatedUnion('type', [
  articleParagraphBlockSchema,
  articleCodeBlockSchema,
  articleListBlockSchema,
  articleTableBlockSchema,
  articleNoteBlockSchema,
  articleRulesBlockSchema,
  articleCollapsibleBlockSchema,
  articleAudioBlockSchema,
  articlePdfEofLabBlockSchema,
  articlePdfHashLabBlockSchema,
  articleHashcatLabBlockSchema,
]);

export type ArticleBlock = z.infer<typeof articleBlockSchema>;

const articleCategorySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'Category id must be lowercase alphanumeric with hyphens'),
  label: nonEmptyString,
});

export type ArticleCategory = z.infer<typeof articleCategorySchema>;

const articleSectionSchema = z
  .object({
    heading: nonEmptyString,
    paragraphs: z.array(nonEmptyString).default([]),
    blocks: z.array(articleBlockSchema).default([]),
  })
  .refine((section) => section.paragraphs.length > 0 || section.blocks.length > 0, {
    message: 'Article section must contain at least one paragraph or block.',
  });

const articlePartSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'Part id must be lowercase alphanumeric with hyphens'),
    label: nonEmptyString,
    title: nonEmptyString,
    summary: nonEmptyString.optional(),
    paragraphs: z.array(nonEmptyString).default([]),
    blocks: z.array(articleBlockSchema).default([]),
    sections: z.array(articleSectionSchema).default([]),
  })
  .refine(
    (part) => part.paragraphs.length > 0 || part.blocks.length > 0 || part.sections.length > 0,
    {
      message: 'Article part must contain at least one paragraph, block, or section.',
    },
  );

export type ArticlePart = z.infer<typeof articlePartSchema>;

export const articleSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  order: z.number().int().default(0),
  draft: z.boolean().default(false),
  category: nonEmptyString.optional(),
  title: nonEmptyString,
  publishedAt: nonEmptyString,
  readingTime: nonEmptyString,
  summary: nonEmptyString,
  tags: z.array(nonEmptyString).default([]),
  paragraphs: z.array(nonEmptyString).min(1),
  parts: z.array(articlePartSchema).default([]),
  sections: z.array(articleSectionSchema).default([]),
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
  allLabel: nonEmptyString.default('全部'),
  searchLabel: nonEmptyString.default('搜尋文章'),
  searchPlaceholder: nonEmptyString.default('搜尋標題、摘要或關鍵字…'),
  emptySearchText: nonEmptyString.default('找不到符合條件的文章。'),
  categories: z.array(articleCategorySchema).default([]),
  items: z.array(articleSchema).default([]),
});

export const articleItemSchema = articleSchema;
export type ArticleItem = z.infer<typeof articleSchema>;
export type ArticleDirectoryContent = z.infer<typeof articleDirectorySchema>;

const toolHotspotSchema = z.object({
  id: nonEmptyString,
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  label: nonEmptyString,
  note: nonEmptyString,
  state: z.enum(['before', 'after']).default('after'),
});

export const toolSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  order: z.number().int().default(0),
  draft: z.boolean().default(false),
  title: nonEmptyString,
  subtitle: nonEmptyString.optional(),
  category: nonEmptyString,
  version: nonEmptyString,
  summary: nonEmptyString,
  interactiveMode: z.enum(['before-after', 'live-whiteboard', 'live-studio']).default('before-after'),
  interactiveCue: nonEmptyString.optional(),
  interactiveHint: nonEmptyString.default('點擊卡片體驗互動展示，按下下方按鈕才會下載擴充套件。'),
  demoCue: nonEmptyString.optional(),
  demoMeta: nonEmptyString.optional(),
  highlights: z.array(nonEmptyString).default([]),
  shortcuts: z
    .array(
      z.object({
        keys: nonEmptyString,
        label: nonEmptyString,
      }),
    )
    .default([]),
  installSteps: z.array(nonEmptyString).default([]),
  tags: z.array(nonEmptyString).default([]),
  media: z.object({
    type: z.literal('image').default('image'),
    src: nonEmptyString,
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: nonEmptyString,
    label: nonEmptyString.default('開啟後'),
  }),
  beforeMedia: z
    .object({
      type: z.literal('image').default('image'),
      src: nonEmptyString,
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      alt: nonEmptyString,
      label: nonEmptyString.default('開啟前'),
    })
    .optional(),
  demoSrc: nonEmptyString.optional(),
  hotspots: z.array(toolHotspotSchema).default([]),
  download: z.object({
    label: nonEmptyString,
    href: nonEmptyString,
    fileName: nonEmptyString,
    sizeLabel: nonEmptyString,
    format: nonEmptyString.default('ZIP'),
  }),
});

const toolsDirectorySchema = z.object({
  heading: nonEmptyString,
  description: nonEmptyString.optional(),
  emptyText: nonEmptyString,
  items: z.array(toolSchema).default([]),
});

export type ToolItem = z.infer<typeof toolSchema>;
export type ToolsDirectoryContent = z.infer<typeof toolsDirectorySchema>;

export const siteSchema = z.object({
  brandWordmark: nonEmptyString,
  title: nonEmptyString,
  titleTemplate: nonEmptyString,
  description: nonEmptyString,
  favicon: nonEmptyString,
  lang: nonEmptyString.default('zh-Hant'),
  articles: articleDirectorySchema,
  tools: toolsDirectorySchema,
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

const colophonTypographySpecimenSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  role: nonEmptyString,
  token: nonEmptyString,
  fontKey: z.enum(['brand', 'serif', 'sans', 'mono']),
  sample: nonEmptyString,
  secondarySample: nonEmptyString.optional(),
  note: nonEmptyString.optional(),
});

const colophonColorTokenSchema = z.object({
  name: nonEmptyString,
  cssVar: nonEmptyString,
  tailwindToken: nonEmptyString,
  role: nonEmptyString,
});

const colophonColorGroupSchema = z.object({
  id: nonEmptyString,
  label: nonEmptyString,
  items: z.array(colophonColorTokenSchema).min(1),
});

const colophonGlassSurfaceSchema = z.object({
  id: nonEmptyString,
  className: z.enum(['glass-bar', 'glass-surface', 'glass-surface-warm', 'glass-subtle', 'glass-drawer']),
  label: nonEmptyString,
  usage: nonEmptyString,
  specs: nonEmptyString,
});

const colophonDesignNoteSchema = z.object({
  id: nonEmptyString,
  title: nonEmptyString,
  summary: nonEmptyString,
  details: nonEmptyString,
});

const colophonStackItemSchema = z.object({
  label: nonEmptyString,
  value: nonEmptyString,
  note: nonEmptyString.optional(),
});

export const colophonSchema = z.object({
  heading: nonEmptyString,
  subtitle: nonEmptyString.optional(),
  description: nonEmptyString,
  typography: z.object({
    heading: nonEmptyString,
    description: nonEmptyString.optional(),
    specimens: z.array(colophonTypographySpecimenSchema).min(1),
  }),
  tokens: z.object({
    heading: nonEmptyString,
    description: nonEmptyString.optional(),
    groups: z.array(colophonColorGroupSchema).min(1),
  }),
  surfaces: z.object({
    heading: nonEmptyString,
    description: nonEmptyString.optional(),
    items: z.array(colophonGlassSurfaceSchema).min(1),
  }),
  notes: z.object({
    heading: nonEmptyString,
    description: nonEmptyString.optional(),
    items: z.array(colophonDesignNoteSchema).min(1),
  }),
  stack: z
    .object({
      heading: nonEmptyString,
      items: z.array(colophonStackItemSchema).min(1),
    })
    .optional(),
});

export type ColophonContent = z.infer<typeof colophonSchema>;
export type ColophonTypographySpecimen = z.infer<typeof colophonTypographySpecimenSchema>;
export type ColophonColorToken = z.infer<typeof colophonColorTokenSchema>;
export type ColophonGlassSurface = z.infer<typeof colophonGlassSurfaceSchema>;

const changelogMilestoneSchema = z.object({
  id: nonEmptyString,
  version: nonEmptyString,
  period: nonEmptyString,
  era: nonEmptyString,
  title: nonEmptyString,
  summary: nonEmptyString,
  changes: z.array(nonEmptyString).min(1),
  tags: z.array(nonEmptyString).default([]),
  hidden: z.boolean().optional(),
});

export const changelogSchema = z.object({
  heading: nonEmptyString,
  subtitle: nonEmptyString.optional(),
  description: nonEmptyString,
  milestonesHeading: nonEmptyString.default('演進里程碑'),
  commitsHeading: nonEmptyString.default('近期提交紀錄'),
  commitsDescription: nonEmptyString.optional(),
  commitsEmptyText: nonEmptyString.default('目前尚未產生自動提交紀錄，建置時將從 Git 歷史同步。'),
  milestones: z.array(changelogMilestoneSchema).min(1),
});

export type ChangelogContent = z.infer<typeof changelogSchema>;
export type ChangelogMilestone = z.infer<typeof changelogMilestoneSchema>;

const nowFocusItemSchema = z.object({
  title: nonEmptyString,
  detail: nonEmptyString,
  meta: nonEmptyString.optional(),
  status: nonEmptyString.optional(),
  href: z.httpUrl().optional(),
});

const nowFocusSectionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'Section id must be lowercase alphanumeric with hyphens'),
  label: nonEmptyString,
  heading: nonEmptyString,
  items: z.array(nowFocusItemSchema).min(1),
});

const nowSnapshotSchema = z.object({
  id: nonEmptyString,
  date: nonEmptyString,
  period: nonEmptyString,
  title: nonEmptyString,
  summary: nonEmptyString,
  highlights: z.array(nonEmptyString).min(1),
  tags: z.array(nonEmptyString).default([]),
});

export const nowSchema = z.object({
  heading: nonEmptyString,
  subtitle: nonEmptyString.optional(),
  description: nonEmptyString,
  updatedAt: nonEmptyString,
  location: nonEmptyString.optional(),
  status: nonEmptyString.optional(),
  sections: z.array(nowFocusSectionSchema).min(1),
  snapshotsHeading: nonEmptyString.default('歷史快照'),
  snapshotsDescription: nonEmptyString.optional(),
  snapshots: z.array(nowSnapshotSchema).default([]),
});

export type NowContent = z.infer<typeof nowSchema>;
export type NowFocusSection = z.infer<typeof nowFocusSectionSchema>;
export type NowSnapshot = z.infer<typeof nowSnapshotSchema>;

const usesCategorySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'Category id must be lowercase alphanumeric with hyphens'),
  label: nonEmptyString,
  description: nonEmptyString.optional(),
});

const usesItemSchema = z.object({
  id: nonEmptyString,
  category: nonEmptyString,
  name: nonEmptyString,
  spec: nonEmptyString.optional(),
  description: nonEmptyString,
  note: nonEmptyString.optional(),
  href: z.httpUrl().optional(),
  tags: z.array(nonEmptyString).default([]),
  hidden: z.boolean().optional(),
});

export const usesSchema = z.object({
  heading: nonEmptyString,
  subtitle: nonEmptyString.optional(),
  description: nonEmptyString,
  allLabel: nonEmptyString.default('全部'),
  updatedAt: nonEmptyString.optional(),
  categories: z.array(usesCategorySchema).min(1),
  items: z.array(usesItemSchema).min(1),
});

export type UsesContent = z.infer<typeof usesSchema>;
export type UsesCategory = z.infer<typeof usesCategorySchema>;
export type UsesItem = z.infer<typeof usesItemSchema>;

export const guestbookSchema = z.object({
  heading: nonEmptyString,
  subtitle: nonEmptyString.optional(),
  description: nonEmptyString,
  prompt: nonEmptyString.optional(),
  guidelines: z.array(nonEmptyString).default([]),
  giscus: z.object({
    repo: nonEmptyString,
    repoId: z.string().trim().default(''),
    category: nonEmptyString.default('General'),
    categoryId: z.string().trim().default(''),
    mapping: z
      .enum(['pathname', 'url', 'title', 'og:title', 'specific', 'number'])
      .default('specific'),
    term: nonEmptyString.default('guestbook'),
    strict: z.enum(['0', '1']).default('0'),
    reactionsEnabled: z.enum(['0', '1']).default('1'),
    emitMetadata: z.enum(['0', '1']).default('0'),
    inputPosition: z.enum(['top', 'bottom']).default('top'),
    theme: z
      .enum(['transparent_dark', 'noborder_dark', 'dark', 'dark_dimmed', 'dark_high_contrast'])
      .default('transparent_dark'),
    lang: nonEmptyString.default('zh-TW'),
    discussionsUrl: z.httpUrl(),
  }),
  setupNotice: z.object({
    heading: nonEmptyString,
    description: nonEmptyString,
    steps: z.array(nonEmptyString).min(1),
    actionLabel: nonEmptyString,
    giscusAppUrl: z.httpUrl().default('https://giscus.app/zh-TW'),
    giscusAppLabel: nonEmptyString.default('開啟 Giscus 設定頁'),
  }),
});

export type GuestbookContent = z.infer<typeof guestbookSchema>;

export function assertCrossReferences(input: {
  site?: SiteContent;
  skills: SkillsContent;
  timeline: TimelineContent;
  projects: ProjectContent[];
  musicTracks?: MusicTrack[];
  articles?: ArticleItem[];
  tools?: ToolItem[];
  home?: HomeContent;
  colophon?: ColophonContent;
  changelog?: ChangelogContent;
  now?: NowContent;
  uses?: UsesContent;
  guestbook?: GuestbookContent;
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

  const articleCategoryIds = new Set<string>();
  if (input.site) {
    for (const cat of input.site.articles.categories) {
      if (articleCategoryIds.has(cat.id)) {
        throw new Error(`site.yaml: duplicate article category id "${cat.id}".`);
      }
      articleCategoryIds.add(cat.id);
    }
  }

  const allArticles = [...(input.articles ?? []), ...(input.site?.articles.items ?? [])];
  const articleSlugs = new Set<string>();
  for (const article of allArticles) {
    if (articleSlugs.has(article.slug)) {
      throw new Error(`articles: duplicate slug "${article.slug}".`);
    }
    articleSlugs.add(article.slug);

    if (articleCategoryIds.size > 0) {
      if (!article.category) {
        throw new Error(
          `articles: article "${article.slug}" is missing a category (set \`category\` or place it under content/articles/<category>/).`,
        );
      }
      if (!articleCategoryIds.has(article.category)) {
        throw new Error(
          `articles: article "${article.slug}" references unknown category "${article.category}".`,
        );
      }
    }

    const partIds = new Set<string>();
    for (const part of article.parts) {
      if (partIds.has(part.id)) {
        throw new Error(`articles: article "${article.slug}" has duplicate part id "${part.id}".`);
      }
      partIds.add(part.id);
    }
  }

  if (input.tools) {
    const toolSlugs = new Set<string>();
    for (const tool of input.tools) {
      if (toolSlugs.has(tool.slug)) {
        throw new Error(`tools: duplicate slug "${tool.slug}".`);
      }
      toolSlugs.add(tool.slug);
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

  if (input.changelog) {
    const milestoneIds = new Set<string>();
    for (const milestone of input.changelog.milestones) {
      if (milestoneIds.has(milestone.id)) {
        throw new Error(`changelog.yaml: duplicate milestone id "${milestone.id}".`);
      }
      milestoneIds.add(milestone.id);
    }
  }

  if (input.colophon) {
    const specimenIds = new Set<string>();
    for (const specimen of input.colophon.typography.specimens) {
      if (specimenIds.has(specimen.id)) {
        throw new Error(`colophon.yaml: duplicate typography specimen id "${specimen.id}".`);
      }
      specimenIds.add(specimen.id);
    }
  }

  if (input.now) {
    const sectionIds = new Set<string>();
    for (const section of input.now.sections) {
      if (sectionIds.has(section.id)) {
        throw new Error(`now.yaml: duplicate section id "${section.id}".`);
      }
      sectionIds.add(section.id);
    }

    const snapshotIds = new Set<string>();
    for (const snapshot of input.now.snapshots) {
      if (snapshotIds.has(snapshot.id)) {
        throw new Error(`now.yaml: duplicate snapshot id "${snapshot.id}".`);
      }
      snapshotIds.add(snapshot.id);
    }
  }

  if (input.uses) {
    const usesCategoryIds = new Set<string>();
    for (const cat of input.uses.categories) {
      if (usesCategoryIds.has(cat.id)) {
        throw new Error(`uses.yaml: duplicate category id "${cat.id}".`);
      }
      usesCategoryIds.add(cat.id);
    }

    const usesItemIds = new Set<string>();
    for (const item of input.uses.items) {
      if (usesItemIds.has(item.id)) {
        throw new Error(`uses.yaml: duplicate item id "${item.id}".`);
      }
      usesItemIds.add(item.id);
      if (!usesCategoryIds.has(item.category)) {
        throw new Error(
          `uses.yaml: item "${item.id}" references unknown category "${item.category}".`,
        );
      }
    }
  }
}
