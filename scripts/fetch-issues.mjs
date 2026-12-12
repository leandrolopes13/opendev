import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { generateFeedsAndBadges } from './generate-feeds.mjs';

const ROOT = process.cwd();
const REPOS_PATH = resolve(ROOT, 'data/repos.json');
const BLOCKLIST_PATH = resolve(ROOT, 'data/blocklist.json');
const RADAR_PATH = resolve(ROOT, 'public/data/radar.json');
const GRAPHQL_URL = 'https://api.github.com/graphql';
const MAX_DISCOVERED_REPOS = 60;

const TARGET_LABELS = [
  'good first issue',
  'help wanted',
  'iniciante',
  'primeira-contribuicao',
  'primeira contribuição',
  'beginner',
  'documentation',
  'docs',
  'easy',
  'first-timers-only',
  'hacktoberfest',
];

const CLAIM_PATTERNS = [
  /\bposso\s+(pegar|assumir|resolver|fazer|tentar|trabalhar)\b/i,
  /\bvou\s+(pegar|assumir|resolver|fazer|trabalhar)\b/i,
  /\bestou\s+trabalhando\b/i,
  /\bme\s+atribu[ia]\b/i,
  /\b(can|may|could)\s+i\s+(work|take|pick|handle|solve)\b/i,
  /\bi('d|\s+would)?\s+like\s+to\s+(work|take|pick)\b/i,
  /\bi('m|\s+am)\s+working\s+on\b/i,
  /\bassign\s+(this\s+)?to\s+me\b/i,
  /\bi\s+can\s+(take|work\s+on|solve)\s+this\b/i,
];

const REPO_QUERY = `
  query RepoRadar($owner: String!, $name: String!, $labels: [String!]) {
    repository(owner: $owner, name: $name) {
      nameWithOwner
      description
      url
      stargazerCount
      pushedAt
      isArchived
      primaryLanguage {
        name
      }
      licenseInfo {
        spdxId
      }
      contributingGuidelines {
        url
      }
      pullRequests(
        states: MERGED
        first: 5
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        nodes {
          mergedAt
        }
      }
      issues(
        states: OPEN
        first: 25
        labels: $labels
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        nodes {
          number
          title
          bodyText
          url
          createdAt
          updatedAt
          comments(last: 5) {
            totalCount
            nodes {
              bodyText
              createdAt
              author {
                login
              }
            }
          }
          assignees(first: 1) {
            totalCount
          }
          labels(first: 8) {
            nodes {
              name
            }
          }
          timelineItems(
            first: 20
            itemTypes: [CROSS_REFERENCED_EVENT, CONNECTED_EVENT]
          ) {
            nodes {
              ... on CrossReferencedEvent {
                isCrossRepository
                source {
                  __typename
                  ... on PullRequest {
                    state
                  }
                }
              }
              ... on ConnectedEvent {
                subject {
                  __typename
                  ... on PullRequest {
                    state
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

const DISCOVER_QUERY = `
  query DiscoverRepos($q: String!, $first: Int!) {
    search(query: $q, type: REPOSITORY, first: $first) {
      nodes {
        ... on Repository {
          nameWithOwner
          owner {
            login
          }
          name
          description
          stargazerCount
          pushedAt
          isArchived
          isFork
          isPrivate
          primaryLanguage {
            name
          }
        }
      }
    }
  }
`;

function summarizeBody(bodyText) {
  const clean = String(bodyText || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) {
    return 'Consulte a descrição completa diretamente na issue do GitHub.';
  }
  return clean.length > 170 ? `${clean.slice(0, 167).trimEnd()}...` : clean;
}

function hasActiveLinkedPr(timelineNodes) {
  for (const node of timelineNodes || []) {
    const pr = node?.source || node?.subject;
    if (pr && pr.__typename === 'PullRequest' && (pr.state === 'OPEN' || pr.state === 'MERGED')) {
      return true;
    }
  }
  return false;
}

function detectRecentClaim(commentNodes, nowMs) {
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  for (let i = (commentNodes || []).length - 1; i >= 0; i -= 1) {
    const comment = commentNodes[i];
    if (!comment?.bodyText || !comment?.createdAt) continue;
    const ageMs = nowMs - Date.parse(comment.createdAt);
    if (Number.isNaN(ageMs) || ageMs > fourteenDaysMs) continue;
    const login = comment.author?.login || '';
    if (login.endsWith('[bot]') || login.includes('github-actions')) continue;
    if (CLAIM_PATTERNS.some((pattern) => pattern.test(comment.bodyText))) {
      return {
        hasRecentClaim: true,
        claimAuthor: login || 'colaborador',
      };
    }
  }
  return {
    hasRecentClaim: false,
    claimAuthor: null,
  };
}

function classifyIssue(repoCategory, labels) {
  const lower = labels.map((l) => l.toLowerCase());
  if (
    repoCategory === 'documentacao' ||
    lower.some((l) => l.includes('doc') || l.includes('tradu'))
  ) {
    return 'documentacao';
  }
  return 'codigo';
}

function inferDiscoveredCategory(language, description) {
  const lang = String(language || '').toLowerCase();
  const desc = String(description || '').toLowerCase();
  if (
    lang === 'markdown' ||
    lang === 'mdx' ||
    /\b(tradu[çc][aã]o|documenta[çc][aã]o|guia|awesome|handbook|wiki)\b/i.test(desc)
  ) {
    return 'documentacao';
  }
  return 'codigo';
}

async function graphqlRequest(token, query, variables) {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'opendev-radar-bot',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub GraphQL retornou ${response.status}: ${text}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((e) => e.message).join('; '));
  }
  return payload.data;
}

async function queryGitHub(token, variables) {
  const data = await graphqlRequest(token, REPO_QUERY, variables);
  return data.repository;
}

async function discoverBrazilianRepos(token, curatedSlugs, blocklistSlugs, nowMs) {
  const cutoffDate = new Date(nowMs - 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const queries = [
    `topic:brasil good-first-issues:>=1 archived:false fork:false stars:>=15 pushed:>=${cutoffDate} sort:updated-desc`,
    `topic:brazil good-first-issues:>=1 archived:false fork:false stars:>=15 pushed:>=${cutoffDate} sort:updated-desc`,
    `topic:pt-br good-first-issues:>=1 archived:false fork:false stars:>=10 pushed:>=${cutoffDate} sort:updated-desc`,
    `topic:portugues good-first-issues:>=1 archived:false fork:false stars:>=10 pushed:>=${cutoffDate} sort:updated-desc`,
    `topic:brasil help-wanted-issues:>=1 archived:false fork:false stars:>=20 pushed:>=${cutoffDate} sort:updated-desc`,
    `topic:brazil help-wanted-issues:>=1 archived:false fork:false stars:>=20 pushed:>=${cutoffDate} sort:updated-desc`,
    `topic:dados-abertos good-first-issues:>=1 archived:false fork:false stars:>=10 pushed:>=${cutoffDate} sort:updated-desc`,
    `brasil in:description,topics good-first-issues:>=1 archived:false fork:false stars:>=25 pushed:>=${cutoffDate} sort:updated-desc`,
  ];

  const discoveredMap = new Map();

  for (const q of queries) {
    try {
      const data = await graphqlRequest(token, DISCOVER_QUERY, { q, first: 25 });
      for (const node of data?.search?.nodes || []) {
        if (!node?.nameWithOwner || node.isArchived || node.isFork || node.isPrivate) continue;
        const lower = node.nameWithOwner.toLowerCase();
        if (curatedSlugs.has(lower) || blocklistSlugs.has(lower)) continue;

        if (!discoveredMap.has(lower)) {
          discoveredMap.set(lower, {
            owner: node.owner?.login || node.nameWithOwner.split('/')[0],
            repo: node.name || node.nameWithOwner.split('/')[1],
            category: inferDiscoveredCategory(node.primaryLanguage?.name, node.description),
            locale: 'pt-BR',
            notes: node.description || '',
            stars: node.stargazerCount || 0,
            source: 'descoberto',
          });
        }
      }
    } catch (error) {
      console.warn(`Aviso na descoberta (${q.slice(0, 40)}...): ${error.message}`);
    }
  }

  return Array.from(discoveredMap.values())
    .sort((a, b) => b.stars - a.stars)
    .slice(0, MAX_DISCOVERED_REPOS);
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const token = process.env.GITHUB_TOKEN;

  if (!token) {
    if (dryRun) {
      console.log('Modo --dry-run sem GITHUB_TOKEN: mantendo public/data/radar.json atual.');
      return;
    }
    console.error(
      'Defina GITHUB_TOKEN antes de rodar npm run fetch:data (no GitHub Actions ele é fornecido automaticamente).'
    );
    process.exit(1);
  }

  const curatedRegistry = JSON.parse(await readFile(REPOS_PATH, 'utf8')).map((entry) => ({
    ...entry,
    source: 'curado',
  }));

  let blocklistSlugs = new Set();
  try {
    const blocklist = JSON.parse(await readFile(BLOCKLIST_PATH, 'utf8'));
    if (Array.isArray(blocklist)) {
      blocklistSlugs = new Set(blocklist.map((item) => String(item).toLowerCase()));
    }
  } catch {
    blocklistSlugs = new Set();
  }

  let previousHistory = [];
  try {
    const previousRadar = JSON.parse(await readFile(RADAR_PATH, 'utf8'));
    if (Array.isArray(previousRadar.dailyHistory)) {
      previousHistory = previousRadar.dailyHistory;
    }
  } catch {
    previousHistory = [];
  }

  const nowIso = new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  const curatedSlugs = new Set(
    curatedRegistry.map((entry) => `${entry.owner}/${entry.repo}`.toLowerCase())
  );

  const discoveredRegistry = await discoverBrazilianRepos(
    token,
    curatedSlugs,
    blocklistSlugs,
    nowMs
  );
  console.log(
    `Catálogo: ${curatedRegistry.length} curados + ${discoveredRegistry.length} descobertos candidatos.`
  );

  const combinedRegistry = [...curatedRegistry, ...discoveredRegistry];

  const repositories = [];
  const issues = [];
  const seenRepos = new Set();
  const seenIssueIds = new Set();

  for (const entry of combinedRegistry) {
    let repoData;
    try {
      repoData = await queryGitHub(token, {
        owner: entry.owner,
        name: entry.repo,
        labels: TARGET_LABELS,
      });
    } catch (error) {
      console.warn(
        `Aviso: falha ao consultar ${entry.owner}/${entry.repo} (${error.message}). Pulando.`
      );
      continue;
    }

    if (!repoData) {
      console.warn(`Aviso: repositório ${entry.owner}/${entry.repo} não encontrado. Pulando.`);
      continue;
    }

    const canonicalLower = repoData.nameWithOwner.toLowerCase();
    if (blocklistSlugs.has(canonicalLower)) {
      continue;
    }
    if (seenRepos.has(canonicalLower)) {
      console.warn(
        `Aviso: ${entry.owner}/${entry.repo} redireciona para ${repoData.nameWithOwner} (já coletado). Pulando.`
      );
      continue;
    }
    seenRepos.add(canonicalLower);
    const [canonicalOwner, canonicalRepo] = repoData.nameWithOwner.split('/');

    const pushedAt = repoData.pushedAt || nowIso;
    const isActiveRecent = !repoData.isArchived && nowMs - Date.parse(pushedAt) <= thirtyDaysMs;
    const contributingUrl = repoData.contributingGuidelines?.url || null;
    const hasContributing = Boolean(contributingUrl);
    const mergedNodes = (repoData.pullRequests?.nodes || []).filter((pr) => Boolean(pr?.mergedAt));
    const recentMergedPrsCount = mergedNodes.filter(
      (pr) => nowMs - Date.parse(pr.mergedAt) <= thirtyDaysMs
    ).length;
    const lastMergedPrAt = mergedNodes.length
      ? mergedNodes.map((pr) => pr.mergedAt).sort().at(-1) || null
      : null;

    const language =
      repoData.primaryLanguage?.name ||
      (entry.category === 'documentacao' ? 'Markdown' : 'Outros');

    let trackedForRepo = 0;
    let freeForRepo = 0;
    const repoIssues = [];

    for (const node of repoData.issues?.nodes || []) {
      const labelNames = (node.labels?.nodes || []).map((l) => l.name);
      const hasLinkedPr = hasActiveLinkedPr(node.timelineItems?.nodes);
      const hasAssignee = (node.assignees?.totalCount || 0) > 0;
      const isFree = !hasLinkedPr && !hasAssignee;
      const claim = isFree
        ? detectRecentClaim(node.comments?.nodes, nowMs)
        : { hasRecentClaim: false, claimAuthor: null };

      const issueId = `${repoData.nameWithOwner}#${node.number}`;
      if (seenIssueIds.has(issueId)) continue;
      seenIssueIds.add(issueId);

      trackedForRepo += 1;
      if (isFree) freeForRepo += 1;

      repoIssues.push({
        id: issueId,
        number: node.number,
        title: node.title,
        summary: summarizeBody(node.bodyText),
        url: node.url,
        repoFullName: repoData.nameWithOwner,
        repoUrl: repoData.url,
        repoSource: entry.source,
        language,
        category: classifyIssue(entry.category, labelNames),
        labels: labelNames.slice(0, 4),
        commentsCount: node.comments?.totalCount || 0,
        hasLinkedPr,
        hasAssignee,
        hasRecentClaim: claim.hasRecentClaim,
        claimAuthor: claim.claimAuthor,
        isFree,
        repoActiveRecent: isActiveRecent,
        repoHasContributing: hasContributing,
        contributingUrl,
        repoRecentMergedPrs: recentMergedPrsCount,
        repoLastMergedPrAt: lastMergedPrAt,
        repoStars: repoData.stargazerCount || 0,
        repoPushedAt: pushedAt,
        createdAt: node.createdAt,
        updatedAt: node.updatedAt,
      });
    }

    if (entry.source === 'descoberto' && trackedForRepo === 0) {
      continue;
    }

    issues.push(...repoIssues);

    repositories.push({
      fullName: repoData.nameWithOwner,
      owner: canonicalOwner || entry.owner,
      repo: canonicalRepo || entry.repo,
      description: repoData.description || entry.notes || '',
      url: repoData.url,
      language,
      category: entry.category,
      source: entry.source,
      locale: entry.locale || 'pt-BR',
      stars: repoData.stargazerCount || 0,
      license: repoData.licenseInfo?.spdxId || 'Sem licença',
      pushedAt,
      hasContributing,
      contributingUrl,
      recentMergedPrsCount,
      lastMergedPrAt,
      isArchived: Boolean(repoData.isArchived),
      trackedIssuesCount: trackedForRepo,
      freeIssuesCount: freeForRepo,
    });
  }

  if (repositories.length === 0) {
    throw new Error('Nenhum repositório da lista pôde ser consultado com sucesso.');
  }

  issues.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  const languagesSet = new Set(issues.map((i) => i.language).filter(Boolean));
  const freeIssuesList = issues.filter((i) => i.isFree);
  const claimedCount = freeIssuesList.filter((i) => i.hasRecentClaim).length;
  const curatedReposCount = repositories.filter((r) => r.source === 'curado').length;
  const discoveredReposCount = repositories.filter((r) => r.source === 'descoberto').length;

  const summary = {
    trackedRepos: repositories.length,
    curatedRepos: curatedReposCount,
    discoveredRepos: discoveredReposCount,
    activeRepos: repositories.filter(
      (r) => !r.isArchived && nowMs - Date.parse(r.pushedAt) <= thirtyDaysMs
    ).length,
    trackedIssues: issues.length,
    freeIssues: freeIssuesList.length,
    claimedIssues: claimedCount,
    cleanFreeIssues: freeIssuesList.length - claimedCount,
    linkedPrIssues: issues.filter((i) => i.hasLinkedPr).length,
    documentationIssues: issues.filter((i) => i.category === 'documentacao').length,
    languagesCount: languagesSet.size,
  };

  const today = nowIso.slice(0, 10);
  const filteredHistory = previousHistory.filter((item) => item.date !== today);
  filteredHistory.push({
    date: today,
    freeIssues: summary.freeIssues,
    trackedIssues: summary.trackedIssues,
  });
  const dailyHistory = filteredHistory.slice(-14);

  const output = {
    generatedAt: nowIso,
    generatedSource: 'github-actions',
    summary,
    repositories,
    issues,
    dailyHistory,
  };

  await writeFile(RADAR_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  const feedResult = await generateFeedsAndBadges(output);
  console.log(
    `Atualizado public/data/radar.json: ${summary.trackedRepos} repositórios (${summary.curatedRepos} curados, ${summary.discoveredRepos} descobertos), ${summary.freeIssues} issues livres (${summary.cleanFreeIssues} sem reserva), ${feedResult.badgesCount} badges.`
  );
}

main().catch((error) => {
  console.error(`Falha ao coletar issues: ${error.message}`);
  process.exit(1);
});
