export interface GitCommitItem {
  hash: string;
  shortHash: string;
  date: string;
  day: string;
  author: string;
  subject: string;
  type: string;
  scope: string | null;
  description: string;
  breaking: boolean;
}

export interface GitCommitGroup {
  type: string;
  label: string;
  count: number;
  commits: GitCommitItem[];
}

export interface GitChangelogData {
  generatedAt: string;
  branch: string;
  totalCommits: number;
  latestCommit: GitCommitItem | null;
  commits: GitCommitItem[];
  groups: GitCommitGroup[];
}

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface LatestCommitPulse {
  hash: string;
  shortHash: string;
  date: string;
  subject: string;
  url: string;
}

export interface GitHubActivityData {
  generatedAt: string;
  username: string;
  profileUrl: string;
  source: 'github' | 'github-api' | 'local-git';
  totalContributions: number;
  range: {
    start: string;
    end: string;
  };
  weeks: ContributionDay[][];
  latestCommit: LatestCommitPulse | null;
}
