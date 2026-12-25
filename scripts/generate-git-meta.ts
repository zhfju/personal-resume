import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ContributionDay,
  ContributionLevel,
  GitChangelogData,
  GitCommitGroup,
  GitCommitItem,
  GitHubActivityData,
  LatestCommitPulse,
} from '../src/generated/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const generatedDir = path.join(rootDir, 'src', 'generated');

const GITHUB_USERNAME = process.env.GITHUB_USERNAME?.trim() || 'zhfju';
const GITHUB_REPO = process.env.GITHUB_REPO?.trim() || 'zhfju/personal-resume';
const MAX_CHANGELOG_COMMITS = 40;
const FETCH_TIMEOUT_MS = 6000;

const CONVENTIONAL_LABELS: Record<string, string> = {
  feat: '新功能',
  fix: '修復',
  perf: '效能優化',
  refactor: '重構',
  style: '樣式調整',
  docs: '文件',
  content: '內容更新',
  build: '建置流程',
  ci: '持續整合',
  test: '測試',
  chore: '雜項維護',
  revert: '回退',
  other: '其他變更',
};

const KNOWN_TYPES = new Set(Object.keys(CONVENTIONAL_LABELS).filter((t) => t !== 'other'));

function runGit(args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd: rootDir,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 4 * 1024 * 1024,
    }).trim();
  } catch {
    return null;
  }
}

function parseConventionalSubject(subject: string): {
  type: string;
  scope: string | null;
  description: string;
  breaking: boolean;
} {
  const match = subject.match(/^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/);
  if (!match) {
    return {
      type: 'other',
      scope: null,
      description: subject.trim(),
      breaking: false,
    };
  }

  const rawType = (match[1] ?? '').toLowerCase();
  const type = KNOWN_TYPES.has(rawType) ? rawType : 'other';
  const scope = match[2]?.trim() || null;
  const breaking = Boolean(match[3]);
  const description = (match[4] ?? subject).trim();

  return { type, scope, description, breaking };
}

function getLocalGitCommits(limit: number): GitCommitItem[] {
  const separator = '\x1f';
  const recordSeparator = '\x1e';
  const format = ['%H', '%h', '%aI', '%an', '%s'].join(separator) + recordSeparator;
  const raw = runGit(['log', `-n`, String(limit), `--format=${format}`]);
  if (!raw) return [];

  const commits: GitCommitItem[] = [];
  for (const record of raw.split(recordSeparator)) {
    const trimmed = record.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(separator);
    const hash = parts[0]?.trim() ?? '';
    const shortHash = parts[1]?.trim() ?? '';
    const date = parts[2]?.trim() ?? '';
    const author = parts[3]?.trim() ?? '';
    const subject = parts[4]?.trim() ?? '';
    if (!hash || !shortHash || !date) continue;

    const parsed = parseConventionalSubject(subject);
    commits.push({
      hash,
      shortHash,
      date,
      day: date.slice(0, 10),
      author,
      subject,
      type: parsed.type,
      scope: parsed.scope,
      description: parsed.description,
      breaking: parsed.breaking,
    });
  }

  return commits;
}

function groupCommits(commits: GitCommitItem[]): GitCommitGroup[] {
  const buckets = new Map<string, GitCommitItem[]>();
  for (const commit of commits) {
    const list = buckets.get(commit.type) ?? [];
    list.push(commit);
    buckets.set(commit.type, list);
  }

  const orderedTypes = Object.keys(CONVENTIONAL_LABELS);
  const groups: GitCommitGroup[] = [];
  for (const type of orderedTypes) {
    const list = buckets.get(type);
    if (!list || list.length === 0) continue;
    groups.push({
      type,
      label: CONVENTIONAL_LABELS[type] ?? type,
      count: list.length,
      commits: list,
    });
  }
  return groups;
}

function formatUtcDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toLevel(count: number, maxCount: number): ContributionLevel {
  if (count <= 0) return 0;
  if (maxCount <= 1) return 4;
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function buildWeeksMatrix(dayMap: Map<string, { count: number; level?: ContributionLevel }>): {
  weeks: ContributionDay[][];
  totalContributions: number;
  range: { start: string; end: string };
} {
  const now = new Date();
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // Align start to Sunday, 52 weeks before the Sunday of the current week (53 columns max)
  const endDayOfWeek = endDate.getUTCDay(); // 0 = Sun ... 6 = Sat
  const startDate = new Date(endDate);
  startDate.setUTCDate(endDate.getUTCDate() - endDayOfWeek - 52 * 7);

  // Determine max count for fallback level computation
  let maxCount = 0;
  for (const entry of dayMap.values()) {
    if (entry.count > maxCount) maxCount = entry.count;
  }

  const weeks: ContributionDay[][] = [];
  let currentWeek: ContributionDay[] = [];
  let totalContributions = 0;

  const cursor = new Date(startDate);
  while (cursor <= endDate) {
    const key = formatUtcDate(cursor);
    const found = dayMap.get(key);
    const count = found?.count ?? 0;
    const level: ContributionLevel =
      found?.level !== undefined ? found.level : toLevel(count, maxCount);

    totalContributions += count;
    currentWeek.push({ date: key, count, level });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  return {
    weeks,
    totalContributions,
    range: {
      start: formatUtcDate(startDate),
      end: formatUtcDate(endDate),
    },
  };
}

async function fetchTextWithTimeout(url: string, timeoutMs: number): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'personal-resume-build-script',
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGitHubHtmlContributions(
  username: string,
): Promise<Map<string, { count: number; level: ContributionLevel }> | null> {
  try {
    const html = await fetchTextWithTimeout(
      `https://github.com/users/${encodeURIComponent(username)}/contributions`,
      FETCH_TIMEOUT_MS,
    );

    // Map tooltip id -> count
    const tooltipCounts = new Map<string, number>();
    const tooltipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/gi;
    for (const match of html.matchAll(tooltipRegex)) {
      const id = match[1];
      const text = (match[2] ?? '').replace(/<[^>]+>/g, '').trim();
      if (!id) continue;
      const numMatch = text.match(/^(\d+)\s+contribution/i);
      if (numMatch) {
        tooltipCounts.set(id, Number.parseInt(numMatch[1] ?? '0', 10));
      } else if (/^No contributions/i.test(text)) {
        tooltipCounts.set(id, 0);
      }
    }

    const dayMap = new Map<string, { count: number; level: ContributionLevel }>();
    const tdRegex = /<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/gi;
    for (const match of html.matchAll(tdRegex)) {
      const tag = match[0];
      const date = match[1];
      if (!date) continue;

      const levelMatch = tag.match(/\bdata-level="([0-4])"/i);
      const idMatch = tag.match(/\bid="([^"]+)"/i);
      const rawLevel = Number.parseInt(levelMatch?.[1] ?? '0', 10);
      const level = (Math.min(4, Math.max(0, rawLevel)) as ContributionLevel);

      let count = 0;
      if (idMatch?.[1] && tooltipCounts.has(idMatch[1])) {
        count = tooltipCounts.get(idMatch[1]) ?? 0;
      } else if (level > 0) {
        // Estimate minimal count if tooltip markup changed
        count = level;
      }

      dayMap.set(date, { count, level });
    }

    if (dayMap.size < 30) {
      return null;
    }

    return dayMap;
  } catch {
    return null;
  }
}

async function fetchGitHubApiContributions(
  username: string,
): Promise<Map<string, { count: number; level: ContributionLevel }> | null> {
  try {
    const raw = await fetchTextWithTimeout(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`,
      FETCH_TIMEOUT_MS,
    );
    const data = JSON.parse(raw) as {
      contributions?: Array<{ date?: string; count?: number; level?: number }>;
    };
    if (!Array.isArray(data.contributions) || data.contributions.length < 30) {
      return null;
    }

    const dayMap = new Map<string, { count: number; level: ContributionLevel }>();
    for (const item of data.contributions) {
      if (!item.date || typeof item.count !== 'number') continue;
      const rawLevel = typeof item.level === 'number' ? item.level : 0;
      const level = Math.min(4, Math.max(0, Math.round(rawLevel))) as ContributionLevel;
      dayMap.set(item.date, { count: Math.max(0, item.count), level });
    }

    return dayMap.size >= 30 ? dayMap : null;
  } catch {
    return null;
  }
}

function getLocalGitDayMap(): Map<string, { count: number }> {
  const raw = runGit(['log', '--since=380 days ago', '--format=%ad', '--date=short']);
  const dayMap = new Map<string, { count: number }>();
  if (!raw) return dayMap;

  for (const line of raw.split(/\r?\n/)) {
    const day = line.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const prev = dayMap.get(day)?.count ?? 0;
    dayMap.set(day, { count: prev + 1 });
  }
  return dayMap;
}

async function main() {
  const generatedAt = new Date().toISOString();
  mkdirSync(generatedDir, { recursive: true });

  // 1. Local git changelog
  const branch = runGit(['rev-parse', '--abbrev-ref', 'HEAD']) ?? 'main';
  const totalCommitsRaw = runGit(['rev-list', '--count', 'HEAD']);
  const totalCommits = totalCommitsRaw ? Number.parseInt(totalCommitsRaw, 10) || 0 : 0;
  const commits = getLocalGitCommits(MAX_CHANGELOG_COMMITS);
  const latestCommit = commits[0] ?? null;

  const changelogData: GitChangelogData = {
    generatedAt,
    branch,
    totalCommits,
    latestCommit,
    commits,
    groups: groupCommits(commits),
  };

  const changelogPath = path.join(generatedDir, 'git-changelog.json');
  writeFileSync(changelogPath, `${JSON.stringify(changelogData, null, 2)}\n`, 'utf-8');

  // 2. GitHub activity heatmap (online -> fallback API -> local git)
  const offlineMode = process.env.OFFLINE_BUILD === '1';
  let source: GitHubActivityData['source'] = 'local-git';
  let dayMap: Map<string, { count: number; level?: ContributionLevel }> | null = null;

  if (!offlineMode) {
    const htmlMap = await fetchGitHubHtmlContributions(GITHUB_USERNAME);
    if (htmlMap) {
      dayMap = htmlMap;
      source = 'github';
    } else {
      const apiMap = await fetchGitHubApiContributions(GITHUB_USERNAME);
      if (apiMap) {
        dayMap = apiMap;
        source = 'github-api';
      }
    }
  }

  if (!dayMap) {
    dayMap = getLocalGitDayMap();
    source = 'local-git';
  }

  const matrix = buildWeeksMatrix(dayMap);
  const latestPulse: LatestCommitPulse | null = latestCommit
    ? {
        hash: latestCommit.hash,
        shortHash: latestCommit.shortHash,
        date: latestCommit.date,
        subject: latestCommit.subject,
        url: `https://github.com/${GITHUB_REPO}/commit/${latestCommit.hash}`,
      }
    : null;

  const activityData: GitHubActivityData = {
    generatedAt,
    username: GITHUB_USERNAME,
    profileUrl: `https://github.com/${GITHUB_USERNAME}`,
    source,
    totalContributions: matrix.totalContributions,
    range: matrix.range,
    weeks: matrix.weeks,
    latestCommit: latestPulse,
  };

  const activityPath = path.join(generatedDir, 'github-activity.json');
  writeFileSync(activityPath, `${JSON.stringify(activityData, null, 2)}\n`, 'utf-8');

  console.log(
    `[git:meta] OK — ${commits.length} commits (${branch}) -> src/generated/git-changelog.json; ${matrix.totalContributions} contributions (${source}, ${matrix.weeks.length}w) -> src/generated/github-activity.json`,
  );
}

main().catch((error) => {
  console.error(
    `[git:meta] ERROR: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
