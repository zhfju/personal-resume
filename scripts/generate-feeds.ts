import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { collectYamlEntries, loadArticleEntries } from './content-files.ts';
import type {
  ArticleItem,
  ProfileContent,
  ProjectContent,
  SiteContent,
  ToolItem,
} from '../src/content/schemas.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const contentDir = path.join(rootDir, 'content');
const publicDir = path.join(rootDir, 'public');

const DEFAULT_SITE_URL = 'https://zhfju.github.io/personal-resume/';

interface CorePageSpec {
  path: string;
  label: string;
  description: string;
  priority: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
}

const CORE_PAGES: CorePageSpec[] = [
  {
    path: '/',
    label: 'Home',
    description: 'Landing page with introduction, highlights, and interactive music player.',
    priority: '1.0',
    changefreq: 'weekly',
  },
  {
    path: '/about',
    label: 'About',
    description: 'Background, skills matrix, and learning timeline.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/projects',
    label: 'Projects',
    description: 'Selected software, web, and mobile engineering projects.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/articles',
    label: 'Articles',
    description: 'Technical guides, AI workflow logs, and university coursework notes.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/tools',
    label: 'Tools',
    description: 'Browser extensions and interactive developer utilities.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/friends',
    label: 'Friends',
    description: 'Directory of friends and linked personal websites.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/contact',
    label: 'Contact',
    description: 'Email, GitHub, Instagram, and contact channels.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/sources',
    label: 'Sources',
    description: 'Open-source licenses, font attributions, and asset credits.',
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    path: '/colophon',
    label: 'Colophon',
    description: 'Design system documentation covering typography, color tokens, and surfaces.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/changelog',
    label: 'Changelog',
    description: 'Site evolution milestones and recent Git commit history.',
    priority: '0.6',
    changefreq: 'weekly',
  },
  {
    path: '/now',
    label: 'Now',
    description: 'What zhou is currently working on, studying, and exploring.',
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    path: '/uses',
    label: 'Uses',
    description: 'Hardware, software, editor setup, and daily tools.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/guestbook',
    label: 'Guestbook',
    description: 'Public visitor guestbook and notes.',
    priority: '0.6',
    changefreq: 'weekly',
  },
];

function resolveSiteUrl(): string {
  const raw = process.env.VITE_SITE_URL?.trim() || DEFAULT_SITE_URL;
  return `${raw.replace(/\/+$/, '')}/`;
}

function toAbsoluteUrl(siteUrl: string, routePath: string): string {
  const cleanPath = routePath.replace(/^\/+/, '');
  return cleanPath ? `${siteUrl}${cleanPath}` : siteUrl;
}

function readYamlFile<T>(filePath: string): T {
  return parse(readFileSync(filePath, 'utf-8')) as T;
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function parseDateTimestamp(dateStr: string): number {
  const trimmed = dateStr.trim();
  const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00Z` : trimmed;
  const ts = Date.parse(isoCandidate);
  return Number.isNaN(ts) ? 0 : ts;
}

function toRfc822Date(dateStr: string): string {
  const ts = parseDateTimestamp(dateStr);
  const date = ts > 0 ? new Date(ts) : new Date(0);
  return date.toUTCString();
}

function toIsoDate(dateStr: string): string | null {
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const ts = parseDateTimestamp(trimmed);
  if (ts <= 0) return null;
  return new Date(ts).toISOString().slice(0, 10);
}

function buildLlmsTxt(params: {
  siteUrl: string;
  site: SiteContent;
  profile: ProfileContent;
  projects: ProjectContent[];
  tools: ToolItem[];
  articles: ArticleItem[];
  categoryLabels: Map<string, string>;
}): string {
  const { siteUrl, site, profile, projects, tools, articles, categoryLabels } = params;
  const lines: string[] = [];

  lines.push(`# ${profile.name}`);
  lines.push('');
  lines.push(`> ${site.description} ${profile.hero.lead}`.trim());
  lines.push('');

  for (const paragraph of profile.about.introParagraphs) {
    lines.push(paragraph.trim());
    lines.push('');
  }

  lines.push('## Profile');
  lines.push('');
  lines.push(`- Name: ${profile.name} (${profile.handle})`);
  lines.push(`- Role: ${profile.subtitle}`);
  if (profile.location) {
    lines.push(`- Location: ${profile.location}`);
  }
  lines.push(`- Website: ${siteUrl}`);
  for (const channel of profile.contact.channels) {
    const target = channel.href ? `${channel.displayText} (${channel.href})` : channel.displayText;
    lines.push(`- ${channel.label}: ${target}`);
  }
  lines.push('');

  lines.push('## Core Pages');
  lines.push('');
  for (const page of CORE_PAGES) {
    lines.push(`- [${page.label}](${toAbsoluteUrl(siteUrl, page.path)}): ${page.description}`);
  }
  lines.push('');

  lines.push('## Projects');
  lines.push('');
  if (projects.length === 0) {
    lines.push('- No published projects yet.');
  } else {
    for (const project of projects) {
      const url = toAbsoluteUrl(siteUrl, `/projects/${project.slug}`);
      const metaParts = [project.category, project.period, project.status].filter(Boolean);
      const metaSuffix = metaParts.length > 0 ? ` [${metaParts.join(' | ')}]` : '';
      const tagSuffix = project.tags.length > 0 ? ` (Tags: ${project.tags.join(', ')})` : '';
      lines.push(`- [${project.title.trim()}](${url}): ${project.summary.trim()}${metaSuffix}${tagSuffix}`);
    }
  }
  lines.push('');

  lines.push('## Tools');
  lines.push('');
  if (tools.length === 0) {
    lines.push('- No published tools yet.');
  } else {
    const toolsUrl = toAbsoluteUrl(siteUrl, '/tools');
    for (const tool of tools) {
      const metaParts = [tool.category, tool.version].filter(Boolean);
      const metaSuffix = metaParts.length > 0 ? ` [${metaParts.join(' | ')}]` : '';
      const tagSuffix = tool.tags.length > 0 ? ` (Tags: ${tool.tags.join(', ')})` : '';
      lines.push(`- [${tool.title.trim()}](${toolsUrl}): ${tool.summary.trim()}${metaSuffix}${tagSuffix}`);
    }
  }
  lines.push('');

  lines.push('## Articles');
  lines.push('');
  if (articles.length === 0) {
    lines.push('- No published articles yet.');
  } else {
    for (const article of articles) {
      const url = toAbsoluteUrl(siteUrl, `/articles/${article.slug}`);
      const catLabel = article.category
        ? (categoryLabels.get(article.category) ?? article.category)
        : undefined;
      const metaParts = [article.publishedAt, catLabel, article.readingTime].filter(Boolean);
      const metaSuffix = metaParts.length > 0 ? ` [${metaParts.join(' | ')}]` : '';
      lines.push(`- [${article.title.trim()}](${url}): ${article.summary.trim()}${metaSuffix}`);
    }
  }
  lines.push('');

  lines.push('## Feeds & Discovery');
  lines.push('');
  lines.push(`- [RSS 2.0 Feed](${toAbsoluteUrl(siteUrl, '/rss.xml')}): Latest published articles.`);
  lines.push(`- [XML Sitemap](${toAbsoluteUrl(siteUrl, '/sitemap.xml')}): Complete list of public URLs.`);
  lines.push(`- [Robots Policy](${toAbsoluteUrl(siteUrl, '/robots.txt')}): Crawler directives and sitemap location.`);
  lines.push('');

  return `${lines.join('\n')}`;
}

function buildRssXml(params: {
  siteUrl: string;
  site: SiteContent;
  articles: ArticleItem[];
  categoryLabels: Map<string, string>;
}): string {
  const { siteUrl, site, articles, categoryLabels } = params;
  const feedUrl = toAbsoluteUrl(siteUrl, '/rss.xml');
  const latestArticle = articles[0];
  const lastBuildDate = latestArticle ? toRfc822Date(latestArticle.publishedAt) : new Date().toUTCString();

  const itemsXml = articles
    .map((article) => {
      const articleUrl = toAbsoluteUrl(siteUrl, `/articles/${article.slug}`);
      const catLabel = article.category
        ? (categoryLabels.get(article.category) ?? article.category)
        : undefined;
      const categoryTag = catLabel ? `\n      <category>${escapeXml(catLabel)}</category>` : '';

      return [
        '    <item>',
        `      <title>${escapeXml(article.title.trim())}</title>`,
        `      <link>${escapeXml(articleUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(articleUrl)}</guid>`,
        `      <pubDate>${escapeXml(toRfc822Date(article.publishedAt))}</pubDate>${categoryTag}`,
        `      <description>${escapeXml(article.summary.trim())}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?xml-stylesheet type="text/xsl" href="rss.xsl"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(site.title)}</title>`,
    `    <link>${escapeXml(siteUrl)}</link>`,
    `    <description>${escapeXml(site.description)}</description>`,
    `    <language>${escapeXml(site.lang || 'zh-Hant')}</language>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    '    <generator>scripts/generate-feeds.ts</generator>',
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

function buildRssXsl(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes" />
  <xsl:template match="/">
    <html lang="zh-Hant">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="color-scheme" content="dark" />
        <title><xsl:value-of select="/rss/channel/title" /> — RSS Feed</title>
        <style>
          :root {
            --bg: #0B0C11;
            --surface: rgba(255, 255, 255, 0.032);
            --surface-hover: rgba(157, 164, 255, 0.06);
            --border: rgba(255, 255, 255, 0.10);
            --border-accent: rgba(157, 164, 255, 0.36);
            --ink: #F2F4FA;
            --ink-secondary: #B7BECE;
            --ink-muted: #8891A7;
            --accent: #9DA4FF;
            --accent-soft: rgba(157, 164, 255, 0.12);
          }

          * {
            box-sizing: border-box;
          }

          html, body {
            margin: 0;
            padding: 0;
            background-color: var(--bg);
            color: var(--ink);
            font-family: 'Plus Jakarta Sans', 'Noto Sans TC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            -webkit-font-smoothing: antialiased;
            line-height: 1.65;
          }

          body {
            min-height: 100vh;
            background-image:
              radial-gradient(circle at 86% 10%, rgba(157, 164, 255, 0.15), transparent 46%),
              radial-gradient(circle at 12% 88%, rgba(186, 114, 72, 0.09), transparent 44%);
            padding: 48px 20px 72px;
          }

          .page {
            max-width: 780px;
            margin: 0 auto;
          }

          .banner {
            background: var(--accent-soft);
            border: 1px solid var(--border-accent);
            border-radius: 12px;
            padding: 14px 18px;
            margin-bottom: 32px;
            font-size: 14px;
            color: var(--ink-secondary);
          }

          .banner strong {
            color: var(--accent);
            font-weight: 600;
            margin-right: 6px;
          }

          .header {
            padding-bottom: 24px;
            margin-bottom: 28px;
            border-bottom: 1px solid var(--border);
          }

          .kicker {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--accent);
            margin-bottom: 12px;
          }

          .kicker-dot {
            width: 7px;
            height: 7px;
            border-radius: 999px;
            background: var(--accent);
            display: inline-block;
          }

          h1 {
            margin: 0 0 10px;
            font-family: 'Newsreader', 'Noto Serif TC', Georgia, serif;
            font-size: clamp(28px, 4.5vw, 38px);
            font-weight: 600;
            line-height: 1.25;
            letter-spacing: -0.02em;
            color: var(--ink);
          }

          .description {
            margin: 0 0 18px;
            font-size: 16px;
            color: var(--ink-secondary);
          }

          .header-meta {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px 20px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 13px;
            color: var(--ink-muted);
          }

          .header-meta a {
            color: var(--accent);
            text-decoration: none;
            border-bottom: 1px solid rgba(157, 164, 255, 0.35);
            padding-bottom: 1px;
          }

          .header-meta a:hover {
            border-bottom-color: var(--accent);
          }

          .section-label {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin: 0 0 16px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--ink-muted);
          }

          .entries {
            display: flex;
            flex-direction: column;
            gap: 14px;
            list-style: none;
            margin: 0;
            padding: 0;
          }

          .entry {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 20px 22px;
            transition: border-color 160ms ease, background-color 160ms ease;
          }

          .entry:hover {
            border-color: var(--border-accent);
            background: var(--surface-hover);
          }

          .entry-meta {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
            margin-bottom: 8px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            color: var(--ink-muted);
          }

          .pill {
            color: var(--accent);
            background: var(--accent-soft);
            border: 1px solid rgba(157, 164, 255, 0.25);
            border-radius: 999px;
            padding: 2px 10px;
            font-size: 11px;
          }

          .entry-title {
            margin: 0 0 8px;
            font-size: 19px;
            font-weight: 600;
            line-height: 1.4;
          }

          .entry-title a {
            color: var(--ink);
            text-decoration: none;
          }

          .entry-title a:hover {
            color: var(--accent);
          }

          .entry-desc {
            margin: 0;
            font-size: 14.5px;
            color: var(--ink-secondary);
          }

          .footer {
            margin-top: 36px;
            padding-top: 20px;
            border-top: 1px solid var(--border);
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 8px 16px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            color: var(--ink-muted);
          }

          .footer a {
            color: var(--ink-secondary);
            text-decoration: none;
          }

          .footer a:hover {
            color: var(--accent);
          }
        </style>
      </head>
      <body>
        <main class="page">
          <aside class="banner">
            <strong>RSS 2.0 Feed</strong>
            Copy this page URL from your browser address bar and paste it into any RSS reader (NetNewsWire, Feedly, Inoreader, Miniflux) to subscribe.
          </aside>

          <header class="header">
            <div class="kicker">
              <span class="kicker-dot"></span>
              <span>WEB FEED / ARTICLES</span>
            </div>
            <h1><xsl:value-of select="/rss/channel/title" /></h1>
            <p class="description"><xsl:value-of select="/rss/channel/description" /></p>
            <div class="header-meta">
              <a>
                <xsl:attribute name="href">
                  <xsl:value-of select="/rss/channel/link" />
                </xsl:attribute>
                Visit website
              </a>
              <span>Updated: <xsl:value-of select="/rss/channel/lastBuildDate" /></span>
            </div>
          </header>

          <div class="section-label">
            <span>Published Articles</span>
            <span><xsl:value-of select="count(/rss/channel/item)" /> items</span>
          </div>

          <ul class="entries">
            <xsl:for-each select="/rss/channel/item">
              <li class="entry">
                <div class="entry-meta">
                  <xsl:if test="category">
                    <span class="pill"><xsl:value-of select="category" /></span>
                  </xsl:if>
                  <time><xsl:value-of select="pubDate" /></time>
                </div>
                <h2 class="entry-title">
                  <a>
                    <xsl:attribute name="href">
                      <xsl:value-of select="link" />
                    </xsl:attribute>
                    <xsl:value-of select="title" />
                  </a>
                </h2>
                <p class="entry-desc"><xsl:value-of select="description" /></p>
              </li>
            </xsl:for-each>
          </ul>

          <footer class="footer">
            <span>zhou — Keep it simple, keep it real.</span>
            <a>
              <xsl:attribute name="href">
                <xsl:value-of select="/rss/channel/link" />
              </xsl:attribute>
              <xsl:value-of select="/rss/channel/link" />
            </a>
          </footer>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
`;
}

function buildSitemapXml(params: {
  siteUrl: string;
  projects: ProjectContent[];
  articles: ArticleItem[];
}): string {
  const { siteUrl, projects, articles } = params;
  const entries: string[] = [];

  const pushUrl = (url: string, opts: { lastmod?: string | null; changefreq: string; priority: string }) => {
    const lines = ['  <url>', `    <loc>${escapeXml(url)}</loc>`];
    if (opts.lastmod) {
      lines.push(`    <lastmod>${escapeXml(opts.lastmod)}</lastmod>`);
    }
    lines.push(`    <changefreq>${opts.changefreq}</changefreq>`);
    lines.push(`    <priority>${opts.priority}</priority>`);
    lines.push('  </url>');
    entries.push(lines.join('\n'));
  };

  for (const page of CORE_PAGES) {
    pushUrl(toAbsoluteUrl(siteUrl, page.path), {
      changefreq: page.changefreq,
      priority: page.priority,
    });
  }

  for (const project of projects) {
    pushUrl(toAbsoluteUrl(siteUrl, `/projects/${project.slug}`), {
      changefreq: 'monthly',
      priority: '0.7',
    });
  }

  for (const article of articles) {
    pushUrl(toAbsoluteUrl(siteUrl, `/articles/${article.slug}`), {
      lastmod: toIsoDate(article.publishedAt),
      changefreq: 'monthly',
      priority: '0.8',
    });
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entries.join('\n'),
    '</urlset>',
    '',
  ].join('\n');
}

function buildRobotsTxt(siteUrl: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${toAbsoluteUrl(siteUrl, '/sitemap.xml')}`,
    '',
  ].join('\n');
}

function main() {
  const siteUrl = resolveSiteUrl();
  const site = readYamlFile<SiteContent>(path.join(contentDir, 'site.yaml'));
  const profile = readYamlFile<ProfileContent>(path.join(contentDir, 'profile.yaml'));

  const categoryLabels = new Map(
    (site.articles?.categories ?? []).map((cat) => [cat.id, cat.label]),
  );

  const projects = collectYamlEntries(path.join(contentDir, 'projects'))
    .map(({ fullPath }) => readYamlFile<ProjectContent>(fullPath))
    .filter((project) => !project.draft && Boolean(project.slug))
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  const tools = collectYamlEntries(path.join(contentDir, 'tools'))
    .map(({ fullPath }) => readYamlFile<ToolItem>(fullPath))
    .filter((tool) => !tool.draft && Boolean(tool.slug))
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  const articles = loadArticleEntries(path.join(contentDir, 'articles'), ({ fullPath }) =>
    readYamlFile<ArticleItem>(fullPath),
  )
    .map((entry) => entry.article)
    .filter((article) => !article.draft && Boolean(article.slug))
    .sort((a, b) => {
      const dateDiff = parseDateTimestamp(b.publishedAt) - parseDateTimestamp(a.publishedAt);
      if (dateDiff !== 0) return dateDiff;
      const orderDiff = (a.order ?? 0) - (b.order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return a.slug.localeCompare(b.slug);
    });

  mkdirSync(publicDir, { recursive: true });

  writeFileSync(
    path.join(publicDir, 'llms.txt'),
    buildLlmsTxt({ siteUrl, site, profile, projects, tools, articles, categoryLabels }),
    'utf-8',
  );
  writeFileSync(
    path.join(publicDir, 'rss.xml'),
    buildRssXml({ siteUrl, site, articles, categoryLabels }),
    'utf-8',
  );
  writeFileSync(path.join(publicDir, 'rss.xsl'), buildRssXsl(), 'utf-8');
  writeFileSync(
    path.join(publicDir, 'sitemap.xml'),
    buildSitemapXml({ siteUrl, projects, articles }),
    'utf-8',
  );
  writeFileSync(path.join(publicDir, 'robots.txt'), buildRobotsTxt(siteUrl), 'utf-8');

  console.log(
    `[feeds:generate] OK — llms.txt, rss.xml (${articles.length} articles), rss.xsl, sitemap.xml (${CORE_PAGES.length + projects.length + articles.length} URLs), robots.txt -> public/ (base=${siteUrl})`,
  );
}

try {
  main();
} catch (error) {
  console.error(
    `[feeds:generate] ERROR: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
}
