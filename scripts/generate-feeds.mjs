import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const RADAR_PATH = resolve(ROOT, 'public/data/radar.json');
const FEED_PATH = resolve(ROOT, 'public/feed.xml');
const BADGES_DIR = resolve(ROOT, 'public/badges');
const SITE_URL = 'https://leandrolopes13.github.io/opendev';

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function generateFeedsAndBadges(radarInput) {
  const radar =
    radarInput ?? JSON.parse(await readFile(RADAR_PATH, 'utf8'));

  const freeIssues = (radar.issues || [])
    .filter((issue) => issue.isFree)
    .slice(0, 25);

  const pubDate = new Date(radar.generatedAt || Date.now()).toUTCString();
  const itemsXml = freeIssues
    .map((issue) => {
      const claimInfo = issue.hasRecentClaim
        ? `Atenção: @${issue.claimAuthor || 'alguém'} demonstrou interesse recente.`
        : 'Sem PR aberto e sem reserva recente.';
      const description = `${issue.summary} (${issue.language} · ${claimInfo})`;
      return [
        '    <item>',
        `      <title>${escapeXml(`[${issue.repoFullName} #${issue.number}] ${issue.title}`)}</title>`,
        `      <link>${escapeXml(issue.url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(issue.url)}</guid>`,
        `      <pubDate>${escapeXml(new Date(issue.updatedAt).toUTCString())}</pubDate>`,
        `      <category>${escapeXml(issue.language)}</category>`,
        `      <description>${escapeXml(description)}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const feedXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>OpenDev — Radar de Issues Livres PT-BR</title>',
    `    <link>${SITE_URL}/</link>`,
    `    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />`,
    '    <description>Issues abertas e livres de PR em repositórios brasileiros e em português. Desenvolvido por Leandro Lopes (PublicidadeBH).</description>',
    '    <language>pt-BR</language>',
    '    <managingEditor>Leandro Lopes (PublicidadeBH)</managingEditor>',
    `    <lastBuildDate>${escapeXml(pubDate)}</lastBuildDate>`,
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');

  await writeFile(FEED_PATH, feedXml, 'utf8');

  await mkdir(BADGES_DIR, { recursive: true });
  const existingBadges = await readdir(BADGES_DIR);
  for (const file of existingBadges) {
    if (file.endsWith('.json')) {
      await rm(resolve(BADGES_DIR, file), { force: true });
    }
  }
  const summaryBadge = {
    schemaVersion: 1,
    label: 'OpenDev',
    message: `${radar.summary.freeIssues} issues livres`,
    color: radar.summary.freeIssues > 0 ? '146c43' : '5e6761',
  };
  await writeFile(
    resolve(BADGES_DIR, 'summary.json'),
    `${JSON.stringify(summaryBadge, null, 2)}\n`,
    'utf8'
  );

  for (const repo of radar.repositories || []) {
    const fileName = `${repo.owner}--${repo.repo}.json`;
    const repoBadge = {
      schemaVersion: 1,
      label: 'OpenDev',
      message:
        repo.freeIssuesCount === 1
          ? '1 issue livre'
          : `${repo.freeIssuesCount} issues livres`,
      color: repo.freeIssuesCount > 0 ? '146c43' : '5e6761',
    };
    await writeFile(
      resolve(BADGES_DIR, fileName),
      `${JSON.stringify(repoBadge, null, 2)}\n`,
      'utf8'
    );
  }

  return {
    feedItems: freeIssues.length,
    badgesCount: (radar.repositories || []).length + 1,
  };
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  generateFeedsAndBadges()
    .then((result) => {
      console.log(
        `Gerados public/feed.xml (${result.feedItems} itens) e ${result.badgesCount} badges em public/badges/.`
      );
    })
    .catch((error) => {
      console.error(`Erro ao gerar feeds e badges: ${error.message}`);
      process.exit(1);
    });
}
