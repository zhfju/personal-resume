import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import type { z } from 'zod';
import { collectYamlEntries, loadArticleEntries } from './content-files.ts';
import {
  articleItemSchema,
  assertCrossReferences,
  changelogSchema,
  colophonSchema,
  guestbookSchema,
  homeSchema,
  musicTrackSchema,
  nowSchema,
  profileSchema,
  projectSchema,
  siteSchema,
  skillsSchema,
  timelineSchema,
  toolSchema,
  usesSchema,
  type ArticleItem,
  type ChangelogContent,
  type ColophonContent,
  type GuestbookContent,
  type HomeContent,
  type MusicTrack,
  type NowContent,
  type ProjectContent,
  type SiteContent,
  type SkillsContent,
  type TimelineContent,
  type ToolItem,
  type UsesContent,
} from '../src/content/schemas.ts';

function validateSchema<T extends z.ZodTypeAny>(schema: T, raw: unknown, sourceLabel: string): z.infer<T> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`[vite-yaml-plugin] Invalid ${sourceLabel}:\n${details}`);
  }
  return result.data;
}

function resolveSchemaForPath(normalizedPath: string): { schema: z.ZodTypeAny; label: string } | null {
  if (normalizedPath.endsWith('/content/site.yaml')) {
    return { schema: siteSchema, label: 'content/site.yaml' };
  }
  if (normalizedPath.endsWith('/content/home.yaml')) {
    return { schema: homeSchema, label: 'content/home.yaml' };
  }
  if (normalizedPath.endsWith('/content/profile.yaml')) {
    return { schema: profileSchema, label: 'content/profile.yaml' };
  }
  if (normalizedPath.endsWith('/content/skills.yaml')) {
    return { schema: skillsSchema, label: 'content/skills.yaml' };
  }
  if (normalizedPath.endsWith('/content/timeline.yaml')) {
    return { schema: timelineSchema, label: 'content/timeline.yaml' };
  }
  if (normalizedPath.endsWith('/content/colophon.yaml')) {
    return { schema: colophonSchema, label: 'content/colophon.yaml' };
  }
  if (normalizedPath.endsWith('/content/changelog.yaml')) {
    return { schema: changelogSchema, label: 'content/changelog.yaml' };
  }
  if (normalizedPath.endsWith('/content/now.yaml')) {
    return { schema: nowSchema, label: 'content/now.yaml' };
  }
  if (normalizedPath.endsWith('/content/uses.yaml')) {
    return { schema: usesSchema, label: 'content/uses.yaml' };
  }
  if (normalizedPath.endsWith('/content/guestbook.yaml')) {
    return { schema: guestbookSchema, label: 'content/guestbook.yaml' };
  }
  const projectMatch = normalizedPath.match(/\/content\/projects\/([^/]+\.ya?ml)$/);
  if (projectMatch) {
    const filename = projectMatch[1] ?? '';
    if (!filename.startsWith('_')) {
      return { schema: projectSchema, label: `content/projects/${filename}` };
    }
  }
  const musicMatch = normalizedPath.match(/\/content\/music\/([^/]+\.ya?ml)$/);
  if (musicMatch) {
    const filename = musicMatch[1] ?? '';
    if (!filename.startsWith('_')) {
      return { schema: musicTrackSchema, label: `content/music/${filename}` };
    }
  }
  const articleMatch = normalizedPath.match(/\/content\/articles\/(.+\.ya?ml)$/);
  if (articleMatch) {
    const relPath = articleMatch[1] ?? '';
    if (!relPath.split('/').some((seg) => seg.startsWith('_'))) {
      return { schema: articleItemSchema, label: `content/articles/${relPath}` };
    }
  }
  const toolMatch = normalizedPath.match(/\/content\/tools\/([^/]+\.ya?ml)$/);
  if (toolMatch) {
    const filename = toolMatch[1] ?? '';
    if (!filename.startsWith('_')) {
      return { schema: toolSchema, label: `content/tools/${filename}` };
    }
  }
  return null;
}

function validateAllCrossReferences(rootDir: string): void {
  const contentDir = path.join(rootDir, 'content');
  const sitePath = path.join(contentDir, 'site.yaml');
  const homePath = path.join(contentDir, 'home.yaml');
  const skillsPath = path.join(contentDir, 'skills.yaml');
  const timelinePath = path.join(contentDir, 'timeline.yaml');
  const colophonPath = path.join(contentDir, 'colophon.yaml');
  const changelogPath = path.join(contentDir, 'changelog.yaml');
  const nowPath = path.join(contentDir, 'now.yaml');
  const usesPath = path.join(contentDir, 'uses.yaml');
  const guestbookPath = path.join(contentDir, 'guestbook.yaml');
  const projectsDir = path.join(contentDir, 'projects');

  if (!existsSync(skillsPath) || !existsSync(timelinePath) || !existsSync(projectsDir)) {
    return;
  }

  const site = existsSync(sitePath)
    ? (validateSchema(
        siteSchema,
        parse(readFileSync(sitePath, 'utf-8')),
        'content/site.yaml',
      ) as SiteContent)
    : undefined;

  const home = existsSync(homePath)
    ? (validateSchema(
        homeSchema,
        parse(readFileSync(homePath, 'utf-8')),
        'content/home.yaml',
      ) as HomeContent)
    : undefined;

  const skills = validateSchema(
    skillsSchema,
    parse(readFileSync(skillsPath, 'utf-8')),
    'content/skills.yaml',
  ) as SkillsContent;

  const timeline = validateSchema(
    timelineSchema,
    parse(readFileSync(timelinePath, 'utf-8')),
    'content/timeline.yaml',
  ) as TimelineContent;

  const colophon = existsSync(colophonPath)
    ? (validateSchema(
        colophonSchema,
        parse(readFileSync(colophonPath, 'utf-8')),
        'content/colophon.yaml',
      ) as ColophonContent)
    : undefined;

  const changelog = existsSync(changelogPath)
    ? (validateSchema(
        changelogSchema,
        parse(readFileSync(changelogPath, 'utf-8')),
        'content/changelog.yaml',
      ) as ChangelogContent)
    : undefined;

  const now = existsSync(nowPath)
    ? (validateSchema(
        nowSchema,
        parse(readFileSync(nowPath, 'utf-8')),
        'content/now.yaml',
      ) as NowContent)
    : undefined;

  const uses = existsSync(usesPath)
    ? (validateSchema(
        usesSchema,
        parse(readFileSync(usesPath, 'utf-8')),
        'content/uses.yaml',
      ) as UsesContent)
    : undefined;

  const guestbook = existsSync(guestbookPath)
    ? (validateSchema(
        guestbookSchema,
        parse(readFileSync(guestbookPath, 'utf-8')),
        'content/guestbook.yaml',
      ) as GuestbookContent)
    : undefined;

  const projects: ProjectContent[] = collectYamlEntries(projectsDir).map(({ fullPath, relativePath }) =>
    validateSchema(
      projectSchema,
      parse(readFileSync(fullPath, 'utf-8')),
      `content/projects/${relativePath}`,
    ) as ProjectContent,
  );

  const musicDir = path.join(contentDir, 'music');
  const musicTracks: MusicTrack[] = collectYamlEntries(musicDir).map(({ fullPath, relativePath }) =>
    validateSchema(
      musicTrackSchema,
      parse(readFileSync(fullPath, 'utf-8')),
      `content/music/${relativePath}`,
    ) as MusicTrack,
  );

  const articlesDir = path.join(contentDir, 'articles');
  const articles: ArticleItem[] = loadArticleEntries(
    articlesDir,
    ({ fullPath, relativePath }) =>
      validateSchema(
        articleItemSchema,
        parse(readFileSync(fullPath, 'utf-8')),
        `content/articles/${relativePath}`,
      ) as ArticleItem,
  ).map((entry) => entry.article);

  const toolsDir = path.join(contentDir, 'tools');
  const tools: ToolItem[] = collectYamlEntries(toolsDir).map(({ fullPath, relativePath }) =>
    validateSchema(
      toolSchema,
      parse(readFileSync(fullPath, 'utf-8')),
      `content/tools/${relativePath}`,
    ) as ToolItem,
  );

  assertCrossReferences({
    site,
    skills,
    timeline,
    projects,
    musicTracks,
    articles,
    tools,
    home,
    colophon,
    changelog,
    now,
    uses,
    guestbook,
  });
}

export function yamlPlugin(): Plugin {
  let rootDir = process.cwd();

  return {
    name: 'vite-plugin-local-yaml',
    configResolved(config) {
      rootDir = config.root;
    },
    configureServer(server) {
      const schemaFiles = new Set([
        path.resolve(rootDir, 'src/content/schemas.ts').replace(/\\/g, '/').toLowerCase(),
        path.resolve(rootDir, 'src/lib/icon-keys.ts').replace(/\\/g, '/').toLowerCase(),
      ]);
      server.watcher.on('change', (changedPath) => {
        if (schemaFiles.has(path.resolve(changedPath).replace(/\\/g, '/').toLowerCase())) {
          void server.restart();
        }
      });
    },
    buildStart() {
      validateAllCrossReferences(rootDir);
    },
    transformIndexHtml(html) {
      const filename = 'content/site.yaml';
      const site = validateSchema(siteSchema, parse(readFileSync(path.join(rootDir, filename), 'utf8')), filename);
      return html.replace(/\{\{site\.(title|description)\}\}/g, (_, field: 'title' | 'description') =>
        site[field].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
      );
    },
    handleHotUpdate(ctx) {
      const normalized = ctx.file.replace(/\\/g, '/');
      if (normalized.includes('/content/') && (normalized.endsWith('.yaml') || normalized.endsWith('.yml'))) {
        validateAllCrossReferences(rootDir);
      }
    },
    transform(code, id) {
      const cleanId = id.split('?')[0] ?? id;
      if (!cleanId.endsWith('.yaml') && !cleanId.endsWith('.yml')) {
        return null;
      }

      const parsed = parse(code);
      const normalized = cleanId.replace(/\\/g, '/');
      const target = resolveSchemaForPath(normalized);
      const validated = target ? validateSchema(target.schema, parsed, target.label) : parsed;

      return {
        code: `export default ${JSON.stringify(validated)};\n`,
        map: null,
      };
    },
  };
}
