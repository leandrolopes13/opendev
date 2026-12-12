import { useMemo, useState } from 'react';
import { Award, ExternalLink, RotateCcw } from 'lucide-react';
import type { RadarData, RepoSource } from '../types/radar';
import { getBadgeMarkdown, getSuggestRepoUrl } from '../config';
import { formatCompact, formatInt, formatRelativeAge } from '../utils/format';

interface ReposViewProps {
  data: RadarData;
  searchQuery: string;
  onOpenRepoIssues: (repoFullName: string) => void;
  onNotify: (message: string) => void;
}

export function ReposView({
  data,
  searchQuery,
  onOpenRepoIssues,
  onNotify,
}: ReposViewProps) {
  const [languageFilter, setLanguageFilter] = useState('todas');
  const [sourceFilter, setSourceFilter] = useState<'todos' | RepoSource>('todos');

  const languages = useMemo(() => {
    const set = new Set(data.repositories.map((r) => r.language));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [data.repositories]);

  const repositories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return data.repositories
      .filter((repo) => {
        if (sourceFilter !== 'todos' && repo.source !== sourceFilter) return false;
        if (languageFilter !== 'todas' && repo.language !== languageFilter) return false;
        if (query) {
          const text = `${repo.fullName} ${repo.description} ${repo.language}`.toLowerCase();
          if (!text.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.freeIssuesCount - a.freeIssuesCount || b.stars - a.stars);
  }, [data.repositories, languageFilter, sourceFilter, searchQuery]);

  const handleCopyBadge = async (owner: string, repo: string) => {
    const markdown = getBadgeMarkdown(owner, repo);
    try {
      await navigator.clipboard.writeText(markdown);
      onNotify(`Badge Markdown de ${owner}/${repo} copiado para o README.`);
    } catch {
      onNotify('Não foi possível copiar o badge automaticamente.');
    }
  };

  const hasFilters = languageFilter !== 'todas' || sourceFilter !== 'todos';

  return (
    <section aria-labelledby="repos-heading">
      <div className="title-row">
        <div>
          <h1 id="repos-heading">Repositórios monitorados</h1>
          <p className="title-sub">
            <span className="num">{formatInt(data.summary.curatedRepos)}</span> curados pela
            comunidade e <span className="num">{formatInt(data.summary.discoveredRepos)}</span>{' '}
            descobertos automaticamente via radar de tópicos PT-BR.
          </p>
        </div>
        <div className="title-actions">
          <a
            className="btn primary"
            href={getSuggestRepoUrl()}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Sugerir repositório</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="filters-bar">
        <select
          className="select-control"
          aria-label="Filtrar repositórios por linguagem"
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
        >
          <option value="todas">Todas as linguagens</option>
          {languages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        <div className="segmented" role="group" aria-label="Origem do repositório">
          <button
            type="button"
            aria-pressed={sourceFilter === 'todos'}
            onClick={() => setSourceFilter('todos')}
          >
            Todos
          </button>
          <button
            type="button"
            aria-pressed={sourceFilter === 'curado'}
            onClick={() => setSourceFilter('curado')}
          >
            Curados
          </button>
          <button
            type="button"
            aria-pressed={sourceFilter === 'descoberto'}
            onClick={() => setSourceFilter('descoberto')}
          >
            Descobertos
          </button>
        </div>

        <div className="filters-spacer" />

        <span className="results-count num">
          {formatInt(repositories.length)}{' '}
          {repositories.length === 1 ? 'repositório' : 'repositórios'}
        </span>

        {hasFilters && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setLanguageFilter('todas');
              setSourceFilter('todos');
            }}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Limpar</span>
          </button>
        )}
      </div>

      {repositories.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhum repositório encontrado</h3>
          <p>Ajuste a busca na barra superior ou limpe os filtros de origem e linguagem.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setLanguageFilter('todas');
              setSourceFilter('todos');
            }}
          >
            Mostrar todos
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="responsive-table">
            <thead>
              <tr>
                <th>Repositório</th>
                <th className="hide-mobile">Linguagem</th>
                <th className="n hide-mobile">Estrelas</th>
                <th className="n hide-mobile">PRs/30d</th>
                <th className="n hide-mobile">Último push</th>
                <th className="n">Livres</th>
                <th className="n hide-mobile">Ações</th>
              </tr>
            </thead>
            <tbody>
              {repositories.map((repo) => (
                <tr key={repo.fullName}>
                  <td>
                    <div className="issue-identity">
                      <a
                        className="repo-slug"
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {repo.fullName}
                      </a>
                      <span className="issue-meta-line">
                        <span>{repo.source === 'curado' ? 'Curado' : 'Descoberto'}</span>
                        <span>·</span>
                        <span>{repo.description}</span>
                      </span>
                    </div>
                  </td>
                  <td className="hide-mobile">{repo.language}</td>
                  <td className="n num hide-mobile">{formatCompact(repo.stars)}</td>
                  <td className="n num hide-mobile">{formatInt(repo.recentMergedPrsCount)}</td>
                  <td className="n hide-mobile">
                    {formatRelativeAge(repo.pushedAt, data.generatedAt)}
                  </td>
                  <td className="n num cell-status">
                    <span className={`pill${repo.freeIssuesCount > 0 ? ' pos' : ''}`}>
                      {formatInt(repo.freeIssuesCount)} livres
                    </span>
                  </td>
                  <td className="n hide-mobile">
                    <div className="repo-actions-cell">
                      <button
                        type="button"
                        className="btn ghost sm"
                        title="Copiar badge Markdown para README"
                        onClick={() => void handleCopyBadge(repo.owner, repo.repo)}
                      >
                        <Award size={13} aria-hidden="true" />
                        <span>Badge</span>
                      </button>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => onOpenRepoIssues(repo.fullName)}
                      >
                        Ver issues
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
