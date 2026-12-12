import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = process.cwd();

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function isIsoDate(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

async function main() {
  const reposRaw = await readFile(resolve(ROOT, 'data/repos.json'), 'utf8');
  const radarRaw = await readFile(resolve(ROOT, 'public/data/radar.json'), 'utf8');
  const feedRaw = await readFile(resolve(ROOT, 'public/feed.xml'), 'utf8');
  const summaryBadgeRaw = await readFile(resolve(ROOT, 'public/badges/summary.json'), 'utf8');

  const reposRegistry = JSON.parse(reposRaw);
  const radar = JSON.parse(radarRaw);
  const summaryBadge = JSON.parse(summaryBadgeRaw);

  assert(
    Array.isArray(reposRegistry) && reposRegistry.length > 0,
    'data/repos.json deve conter uma lista não vazia.'
  );
  const seenRegistry = new Set();
  for (const entry of reposRegistry) {
    assert(entry.owner && entry.repo, `Entrada inválida em data/repos.json: ${JSON.stringify(entry)}`);
    const fullName = `${entry.owner}/${entry.repo}`;
    assert(!seenRegistry.has(fullName), `Repositório duplicado em data/repos.json: ${fullName}`);
    seenRegistry.add(fullName);
    assert(
      entry.category === 'codigo' || entry.category === 'documentacao',
      `Categoria inválida para ${fullName}`
    );
  }

  assert(isIsoDate(radar.generatedAt), 'radar.generatedAt precisa ser uma data ISO válida.');
  assert(Array.isArray(radar.repositories), 'radar.repositories deve ser um array.');
  assert(Array.isArray(radar.issues), 'radar.issues deve ser um array.');
  assert(
    Array.isArray(radar.dailyHistory) && radar.dailyHistory.length > 0,
    'radar.dailyHistory deve ser um array não vazio.'
  );

  const repoMap = new Map();
  let actualCuratedRepos = 0;
  let actualDiscoveredRepos = 0;

  for (const repo of radar.repositories) {
    assert(repo.fullName && !repoMap.has(repo.fullName), `Repositório inválido ou duplicado: ${repo.fullName}`);
    assert(repo.url.startsWith('https://github.com/'), `URL inválida para repositório ${repo.fullName}`);
    assert(isIsoDate(repo.pushedAt), `pushedAt inválido em ${repo.fullName}`);
    assert(
      repo.source === 'curado' || repo.source === 'descoberto',
      `source inválido em ${repo.fullName}`
    );
    assert(
      typeof repo.recentMergedPrsCount === 'number' && repo.recentMergedPrsCount >= 0,
      `recentMergedPrsCount inválido em ${repo.fullName}`
    );
    if (repo.source === 'curado') actualCuratedRepos += 1;
    else actualDiscoveredRepos += 1;
    repoMap.set(repo.fullName, repo);
  }

  const issueIds = new Set();
  const countsByRepo = new Map();
  let actualFree = 0;
  let actualClaimed = 0;
  let actualLinkedPr = 0;
  let actualDocs = 0;
  const languages = new Set();

  for (const issue of radar.issues) {
    assert(issue.id && !issueIds.has(issue.id), `Issue duplicada ou sem id: ${issue.id}`);
    issueIds.add(issue.id);
    assert(issue.url.startsWith('https://github.com/'), `URL inválida para issue ${issue.id}`);
    const parentRepo = repoMap.get(issue.repoFullName);
    assert(parentRepo, `Issue ${issue.id} referencia repositório ausente: ${issue.repoFullName}`);
    assert(
      issue.repoSource === parentRepo.source,
      `Issue ${issue.id} tem repoSource=${issue.repoSource}, diferente de ${parentRepo.source}`
    );
    assert(isIsoDate(issue.createdAt) && isIsoDate(issue.updatedAt), `Datas inválidas na issue ${issue.id}`);

    const expectedFree = !issue.hasLinkedPr && !issue.hasAssignee;
    assert(
      issue.isFree === expectedFree,
      `Issue ${issue.id} tem isFree=${issue.isFree}, mas hasLinkedPr=${issue.hasLinkedPr} e hasAssignee=${issue.hasAssignee}`
    );
    assert(typeof issue.hasRecentClaim === 'boolean', `hasRecentClaim deve ser boolean em ${issue.id}`);
    if (issue.hasRecentClaim) {
      assert(issue.isFree, `Issue ${issue.id} não pode ter hasRecentClaim=true quando isFree=false`);
      assert(typeof issue.claimAuthor === 'string' && issue.claimAuthor.length > 0, `claimAuthor ausente em ${issue.id}`);
    }

    if (issue.isFree) {
      actualFree += 1;
      if (issue.hasRecentClaim) actualClaimed += 1;
    }
    if (issue.hasLinkedPr) actualLinkedPr += 1;
    if (issue.category === 'documentacao') actualDocs += 1;
    if (issue.language) languages.add(issue.language);

    const prev = countsByRepo.get(issue.repoFullName) ?? { tracked: 0, free: 0 };
    prev.tracked += 1;
    if (issue.isFree) prev.free += 1;
    countsByRepo.set(issue.repoFullName, prev);
  }

  for (const repo of radar.repositories) {
    const actual = countsByRepo.get(repo.fullName) ?? { tracked: 0, free: 0 };
    assert(
      repo.trackedIssuesCount === actual.tracked,
      `${repo.fullName}: trackedIssuesCount=${repo.trackedIssuesCount} diverge de ${actual.tracked}`
    );
    assert(
      repo.freeIssuesCount === actual.free,
      `${repo.fullName}: freeIssuesCount=${repo.freeIssuesCount} diverge de ${actual.free}`
    );
  }

  const nowMs = Date.parse(radar.generatedAt);
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const actualActiveRepos = radar.repositories.filter(
    (repo) => !repo.isArchived && nowMs - Date.parse(repo.pushedAt) <= thirtyDaysMs
  ).length;

  assert(radar.summary.trackedRepos === radar.repositories.length, 'summary.trackedRepos divergente');
  assert(radar.summary.curatedRepos === actualCuratedRepos, 'summary.curatedRepos divergente');
  assert(radar.summary.discoveredRepos === actualDiscoveredRepos, 'summary.discoveredRepos divergente');
  assert(
    radar.summary.curatedRepos + radar.summary.discoveredRepos === radar.summary.trackedRepos,
    'curatedRepos + discoveredRepos diverge de trackedRepos'
  );
  assert(radar.summary.activeRepos === actualActiveRepos, `summary.activeRepos=${radar.summary.activeRepos} diverge de ${actualActiveRepos}`);
  assert(radar.summary.trackedIssues === radar.issues.length, 'summary.trackedIssues divergente');
  assert(radar.summary.freeIssues === actualFree, `summary.freeIssues=${radar.summary.freeIssues} diverge de ${actualFree}`);
  assert(radar.summary.claimedIssues === actualClaimed, `summary.claimedIssues=${radar.summary.claimedIssues} diverge de ${actualClaimed}`);
  assert(
    radar.summary.cleanFreeIssues === actualFree - actualClaimed,
    `summary.cleanFreeIssues=${radar.summary.cleanFreeIssues} diverge de ${actualFree - actualClaimed}`
  );
  assert(radar.summary.linkedPrIssues === actualLinkedPr, 'summary.linkedPrIssues divergente');
  assert(radar.summary.documentationIssues === actualDocs, 'summary.documentationIssues divergente');
  assert(radar.summary.languagesCount === languages.size, 'summary.languagesCount divergente');

  const lastSnapshot = radar.dailyHistory[radar.dailyHistory.length - 1];
  assert(
    lastSnapshot.freeIssues === radar.summary.freeIssues,
    `dailyHistory último ponto (${lastSnapshot.freeIssues}) diverge de summary.freeIssues (${radar.summary.freeIssues})`
  );
  assert(
    lastSnapshot.trackedIssues === radar.summary.trackedIssues,
    `dailyHistory último ponto (${lastSnapshot.trackedIssues}) diverge de summary.trackedIssues (${radar.summary.trackedIssues})`
  );

  assert(feedRaw.includes('<rss version="2.0"'), 'public/feed.xml inválido.');
  assert(summaryBadge.schemaVersion === 1 && summaryBadge.label === 'OpenDev', 'public/badges/summary.json inválido.');

  console.log(
    `OK: ${reposRegistry.length} no catálogo, ${radar.summary.trackedRepos} no snapshot (${radar.summary.curatedRepos} curados, ${radar.summary.discoveredRepos} descobertos), ${radar.summary.trackedIssues} issues (${radar.summary.freeIssues} livres; ${radar.summary.cleanFreeIssues} sem reserva).`
  );
}

main().catch((error) => {
  console.error(`Erro na validação do radar: ${error.message}`);
  process.exit(1);
});
