import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import type { z } from 'zod';
import {
  articleItemSchema,
  assertCrossReferences,
  homeSchema,
  musicTrackSchema,
  profileSchema,
  projectSchema,
  siteSchema,
  skillsSchema,
  timelineSchema,
  type ArticleItem,
  type HomeContent,
  type MusicTrack,
  type ProjectContent,
  type SkillsContent,
  type TimelineContent,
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
  const articleMatch = normalizedPath.match(/\/content\/articles\/([^/]+\.ya?ml)$/);
  if (articleMatch) {
    const filename = articleMatch[1] ?? '';
    if (!filename.startsWith('_')) {
      return { schema: articleItemSchema, label: `content/articles/${filename}` };
    }
  }
  return null;
}

function validateAllCrossReferences(rootDir: string): void {
  const contentDir = path.join(rootDir, 'content');
  const homePath = path.join(contentDir, 'home.yaml');
  const skillsPath = path.join(contentDir, 'skills.yaml');
  const timelinePath = path.join(contentDir, 'timeline.yaml');
  const projectsDir = path.join(contentDir, 'projects');

  if (!existsSync(skillsPath) || !existsSync(timelinePath) || !existsSync(projectsDir)) {
    return;
  }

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

  const projects: ProjectContent[] = readdirSync(projectsDir)
    .filter((file) => (file.endsWith('.yaml') || file.endsWith('.yml')) && !file.startsWith('_'))
    .sort()
    .map((file) =>
      validateSchema(
        projectSchema,
        parse(readFileSync(path.join(projectsDir, file), 'utf-8')),
        `content/projects/${file}`,
      ) as ProjectContent,
    );

  const musicDir = path.join(contentDir, 'music');
  const musicTracks: MusicTrack[] = existsSync(musicDir)
    ? readdirSync(musicDir)
        .filter((file) => (file.endsWith('.yaml') || file.endsWith('.yml')) && !file.startsWith('_'))
        .sort()
        .map((file) =>
          validateSchema(
            musicTrackSchema,
            parse(readFileSync(path.join(musicDir, file), 'utf-8')),
            `content/music/${file}`,
          ) as MusicTrack,
        )
    : [];

  const articlesDir = path.join(contentDir, 'articles');
  const articles: ArticleItem[] = existsSync(articlesDir)
    ? readdirSync(articlesDir)
        .filter((file) => (file.endsWith('.yaml') || file.endsWith('.yml')) && !file.startsWith('_'))
        .sort()
        .map((file) =>
          validateSchema(
            articleItemSchema,
            parse(readFileSync(path.join(articlesDir, file), 'utf-8')),
            `content/articles/${file}`,
          ) as ArticleItem,
        )
    : [];

  assertCrossReferences({ skills, timeline, projects, musicTracks, articles, home });
}

export function yamlPlugin(): Plugin {
  let rootDir = process.cwd();

  return {
    name: 'vite-plugin-local-yaml',
    configResolved(config) {
      rootDir = config.root;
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
