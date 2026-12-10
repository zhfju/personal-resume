import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { ArticleItem } from '../src/content/schemas.ts';

export interface YamlFileEntry {
  fullPath: string;
  relativePath: string;
}

/** Collect `.yaml` / `.yml` files inside `baseDir`, ignoring `_`-prefixed files or folders. */
export function collectYamlEntries(baseDir: string, recursive = false): YamlFileEntry[] {
  if (!existsSync(baseDir)) return [];

  const results: YamlFileEntry[] = [];

  const walk = (currentDir: string, prefix: string) => {
    const entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    for (const entry of entries) {
      if (entry.name.startsWith('_')) continue;

      const fullPath = path.join(currentDir, entry.name);
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        if (recursive) {
          walk(fullPath, relativePath);
        }
        continue;
      }

      if (entry.isFile() && (entry.name.endsWith('.yaml') || entry.name.endsWith('.yml'))) {
        results.push({ fullPath, relativePath });
      }
    }
  };

  walk(baseDir, '');
  return results;
}

export function resolveArticleFolderCategory(relativePath: string): string | undefined {
  const segments = relativePath.split('/');
  return segments.length > 1 ? segments[0] : undefined;
}

export function loadArticleEntries(
  articlesDir: string,
  parseArticle: (entry: YamlFileEntry) => ArticleItem,
): Array<{ article: ArticleItem; relativePath: string }> {
  return collectYamlEntries(articlesDir, true).map((entry) => {
    const parsed = parseArticle(entry);
    const folderCategory = resolveArticleFolderCategory(entry.relativePath);
    const article: ArticleItem =
      parsed.category || !folderCategory ? parsed : { ...parsed, category: folderCategory };
    return { article, relativePath: entry.relativePath };
  });
}
