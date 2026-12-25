import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  type MusicTrack,
  type ProjectContent,
  type ToolItem,
} from '../src/content/schemas.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const contentDir = path.join(rootDir, 'content');
const publicDir = path.join(rootDir, 'public');

function readAndValidateYaml<T extends z.ZodTypeAny>(
  filePath: string,
  schema: T,
  displayName: string,
): z.infer<T> {
  if (!existsSync(filePath)) {
    throw new Error(`Missing required content file: ${displayName}`);
  }
  const raw = readFileSync(filePath, 'utf-8');
  const parsed = parse(raw);
  const result = schema.safeParse(parsed);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Validation failed in ${displayName}:\n${formatted}`);
  }
  return result.data;
}

function assertPublicAssetExists(assetPath: string | undefined, ownerLabel: string): void {
  if (!assetPath) return;
  if (/^(https?:)?\/\//i.test(assetPath) || assetPath.startsWith('data:')) {
    return;
  }
  const normalized = assetPath.replace(/^\/+/, '');
  const fullPath = path.join(publicDir, normalized);
  if (!existsSync(fullPath)) {
    throw new Error(`Missing public asset referenced by ${ownerLabel}: public/${normalized}`);
  }
}

function main() {
  const site = readAndValidateYaml(path.join(contentDir, 'site.yaml'), siteSchema, 'content/site.yaml');
  const home = readAndValidateYaml(path.join(contentDir, 'home.yaml'), homeSchema, 'content/home.yaml');
  const profile = readAndValidateYaml(
    path.join(contentDir, 'profile.yaml'),
    profileSchema,
    'content/profile.yaml',
  );
  const skills = readAndValidateYaml(
    path.join(contentDir, 'skills.yaml'),
    skillsSchema,
    'content/skills.yaml',
  );
  const timeline = readAndValidateYaml(
    path.join(contentDir, 'timeline.yaml'),
    timelineSchema,
    'content/timeline.yaml',
  );
  const colophon = readAndValidateYaml(
    path.join(contentDir, 'colophon.yaml'),
    colophonSchema,
    'content/colophon.yaml',
  );
  const changelog = readAndValidateYaml(
    path.join(contentDir, 'changelog.yaml'),
    changelogSchema,
    'content/changelog.yaml',
  );
  const now = readAndValidateYaml(
    path.join(contentDir, 'now.yaml'),
    nowSchema,
    'content/now.yaml',
  );
  const uses = readAndValidateYaml(
    path.join(contentDir, 'uses.yaml'),
    usesSchema,
    'content/uses.yaml',
  );
  const guestbook = readAndValidateYaml(
    path.join(contentDir, 'guestbook.yaml'),
    guestbookSchema,
    'content/guestbook.yaml',
  );

  const projectsDir = path.join(contentDir, 'projects');
  if (!existsSync(projectsDir)) {
    throw new Error('Missing content/projects/ directory.');
  }

  const projectFiles = collectYamlEntries(projectsDir);

  const projects: ProjectContent[] = projectFiles.map(({ fullPath, relativePath }) =>
    readAndValidateYaml(fullPath, projectSchema, `content/projects/${relativePath}`),
  );

  const musicDir = path.join(contentDir, 'music');
  const musicTracks: MusicTrack[] = collectYamlEntries(musicDir).map(({ fullPath, relativePath }) =>
    readAndValidateYaml(fullPath, musicTrackSchema, `content/music/${relativePath}`),
  );

  const articlesDir = path.join(contentDir, 'articles');
  const articleEntries = loadArticleEntries(articlesDir, ({ fullPath, relativePath }) =>
    readAndValidateYaml(fullPath, articleItemSchema, `content/articles/${relativePath}`),
  );
  const articles: ArticleItem[] = articleEntries.map((entry) => entry.article);

  const toolsDir = path.join(contentDir, 'tools');
  const tools: ToolItem[] = collectYamlEntries(toolsDir).map(({ fullPath, relativePath }) =>
    readAndValidateYaml(fullPath, toolSchema, `content/tools/${relativePath}`),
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

  assertPublicAssetExists(site.favicon, 'content/site.yaml (favicon)');
  for (const [index, source] of site.sources.items.entries()) {
    assertPublicAssetExists(source.href, `content/site.yaml (sources.items.${index}.href)`);
  }
  for (const [index, friend] of site.friends.items.entries()) {
    assertPublicAssetExists(friend.avatar, `content/site.yaml (friends.items.${index}.avatar)`);
  }
  assertPublicAssetExists(profile.avatar, 'content/profile.yaml (avatar)');
  assertPublicAssetExists(home.avatar.src, 'content/home.yaml (avatar.src)');
  for (const track of [...musicTracks, ...home.music.tracks]) {
    assertPublicAssetExists(track.src, `music track ${track.id} (src)`);
    assertPublicAssetExists(track.cover, `music track ${track.id} (cover)`);
  }

  for (const project of projects) {
    assertPublicAssetExists(project.media.src, `content/projects/${project.slug}.yaml (media.src)`);
    assertPublicAssetExists(project.media.poster, `content/projects/${project.slug}.yaml (media.poster)`);
  }

  for (const { article, relativePath } of articleEntries) {
    for (const [index, attachment] of article.attachments.entries()) {
      assertPublicAssetExists(
        attachment.href,
        `content/articles/${relativePath} (attachments.${index}.href)`,
      );
    }

    const articleBlocks = [
      ...article.sections.flatMap((section) => section.blocks),
      ...article.parts.flatMap((part) => [
        ...part.blocks,
        ...part.sections.flatMap((section) => section.blocks),
      ]),
    ];
    for (const [index, block] of articleBlocks.entries()) {
      if (block.type === 'audio') {
        assertPublicAssetExists(
          block.src,
          `content/articles/${relativePath} (audio block #${index}.src)`,
        );
      }
    }
  }

  for (const tool of tools) {
    assertPublicAssetExists(tool.media.src, `content/tools/${tool.slug} (media.src)`);
    assertPublicAssetExists(tool.beforeMedia?.src, `content/tools/${tool.slug} (beforeMedia.src)`);
    if (tool.demoSrc) {
      const demoPath = tool.demoSrc.split('?')[0]?.split('#')[0];
      assertPublicAssetExists(demoPath, `content/tools/${tool.slug} (demoSrc)`);
    }
    assertPublicAssetExists(tool.download.href, `content/tools/${tool.slug} (download.href)`);
  }

  console.log(
    `[content:check] OK — site.yaml, profile.yaml, colophon.yaml, changelog.yaml (${changelog.milestones.length} milestones), now.yaml (${now.sections.length} sections, ${now.snapshots.length} snapshots), uses.yaml (${uses.items.length} items, ${uses.categories.length} categories), guestbook.yaml, ${skills.items.length} skills (${skills.categories.length} categories), ${timeline.items.length} timeline items, ${projects.length} projects, ${musicTracks.length} music tracks, ${articles.length} articles, ${tools.length} tools verified.`,
  );
}

try {
  main();
} catch (error) {
  console.error(`[content:check] ERROR:\n${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
