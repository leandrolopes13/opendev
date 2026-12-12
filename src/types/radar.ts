export type ViewId = 'issues' | 'panorama' | 'repositorios' | 'salvas';

export type IssueCategory = 'codigo' | 'documentacao';

export type RepoSource = 'curado' | 'descoberto';

export type SortOption = 'recentes' | 'menos-comentarios' | 'mais-estrelas';

export type SavedStage = 'salva' | 'fork-local' | 'pr-aberto';

export interface RadarSummary {
  trackedRepos: number;
  curatedRepos: number;
  discoveredRepos: number;
  activeRepos: number;
  trackedIssues: number;
  freeIssues: number;
  claimedIssues: number;
  cleanFreeIssues: number;
  linkedPrIssues: number;
  documentationIssues: number;
  languagesCount: number;
}

export interface RadarRepository {
  fullName: string;
  owner: string;
  repo: string;
  description: string;
  url: string;
  language: string;
  category: IssueCategory;
  source: RepoSource;
  locale: string;
  stars: number;
  license: string;
  pushedAt: string;
  hasContributing: boolean;
  contributingUrl: string | null;
  recentMergedPrsCount: number;
  lastMergedPrAt: string | null;
  isArchived: boolean;
  trackedIssuesCount: number;
  freeIssuesCount: number;
}

export interface RadarIssue {
  id: string;
  number: number;
  title: string;
  summary: string;
  url: string;
  repoFullName: string;
  repoUrl: string;
  repoSource: RepoSource;
  language: string;
  category: IssueCategory;
  labels: string[];
  commentsCount: number;
  hasLinkedPr: boolean;
  hasAssignee: boolean;
  hasRecentClaim: boolean;
  claimAuthor: string | null;
  isFree: boolean;
  repoActiveRecent: boolean;
  repoHasContributing: boolean;
  contributingUrl: string | null;
  repoRecentMergedPrs: number;
  repoLastMergedPrAt: string | null;
  repoStars: number;
  repoPushedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailySnapshot {
  date: string;
  freeIssues: number;
  trackedIssues: number;
}

export interface RadarData {
  generatedAt: string;
  generatedSource: 'seed' | 'github-actions' | string;
  summary: RadarSummary;
  repositories: RadarRepository[];
  issues: RadarIssue[];
  dailyHistory: DailySnapshot[];
}

export interface SavedIssueEntry {
  issueId: string;
  stage: SavedStage;
  note: string;
  savedAt: string;
}
