import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const REPOS_PATH = resolve(ROOT, 'data/repos.json');

function extractField(body, heading) {
  const regex = new RegExp(`###\\s+${heading}\\s*\\r?\\n([\\s\\S]*?)(?=\\r?\\n###\\s+|$)`, 'i');
  const match = body.match(regex);
  return match ? match[1].trim() : '';
}

async function setOutputs(values) {
  const outPath = process.env.GITHUB_OUTPUT;
  const lines = Object.entries(values).map(([k, v]) => `${k}=${String(v).replace(/\r?\n/g, ' ')}`);
  if (outPath) {
    await appendFile(outPath, `${lines.join('\n')}\n`, 'utf8');
  } else {
    console.log(lines.join('\n'));
  }
}

async function main() {
  const body = process.env.ISSUE_BODY || '';
  const token = process.env.GITHUB_TOKEN || '';

  const rawRepo = extractField(body, 'Repositório no GitHub \\(owner/repo\\)')
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');

  const categoryRaw = extractField(body, 'Categoria principal das contribuições').toLowerCase();
  const category = categoryRaw === 'documentacao' ? 'documentacao' : 'codigo';
  const notes = extractField(body, 'Por que este projeto é bom para iniciantes\\?')
    .replace(/\s+/g, ' ')
    .slice(0, 180);

  const slugMatch = rawRepo.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!slugMatch) {
    await setOutputs({
      status: 'invalid',
      slug: rawRepo || 'desconhecido',
      reason: 'Formato inválido. Informe exatamente no padrão owner/repo (ex.: BrasilAPI/BrasilAPI).',
    });
    return;
  }

  const [, inputOwner, inputRepo] = slugMatch;
  const headers = {
    'User-Agent': 'opendev-auto-pr-bot',
    Accept: 'application/vnd.github+json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`https://api.github.com/repos/${inputOwner}/${inputRepo}`, {
    headers,
  });

  if (!response.ok) {
    await setOutputs({
      status: 'invalid',
      slug: `${inputOwner}/${inputRepo}`,
      reason: `Repositório não encontrado ou inacessível na API do GitHub (HTTP ${response.status}).`,
    });
    return;
  }

  const repoMeta = await response.json();
  if (repoMeta.archived || repoMeta.disabled || repoMeta.private) {
    await setOutputs({
      status: 'invalid',
      slug: repoMeta.full_name || `${inputOwner}/${inputRepo}`,
      reason: 'O repositório está arquivado, desabilitado ou privado.',
    });
    return;
  }

  const [canonicalOwner, canonicalRepo] = String(repoMeta.full_name).split('/');
  const registry = JSON.parse(await readFile(REPOS_PATH, 'utf8'));

  const alreadyExists = registry.some(
    (item) => `${item.owner}/${item.repo}`.toLowerCase() === `${canonicalOwner}/${canonicalRepo}`.toLowerCase()
  );

  if (alreadyExists) {
    await setOutputs({
      status: 'invalid',
      slug: `${canonicalOwner}/${canonicalRepo}`,
      reason: 'Este repositório já está cadastrado em data/repos.json.',
    });
    return;
  }

  registry.push({
    owner: canonicalOwner,
    repo: canonicalRepo,
    category,
    locale: 'pt-BR',
    notes: notes || repoMeta.description || 'Projeto brasileiro sugerido pela comunidade.',
  });

  await writeFile(REPOS_PATH, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');

  await setOutputs({
    status: 'ok',
    slug: `${canonicalOwner}/${canonicalRepo}`,
    branch: `repo/${canonicalOwner.toLowerCase()}-${canonicalRepo.toLowerCase()}`.replace(/[^a-z0-9/_-]/g, '-'),
  });
}

main().catch(async (error) => {
  await setOutputs({
    status: 'invalid',
    slug: 'erro',
    reason: error.message,
  });
  process.exit(1);
});
