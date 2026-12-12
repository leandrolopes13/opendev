import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, RotateCcw } from 'lucide-react';
import type { IssueCategory, RadarData, RadarIssue, SortOption } from '../types/radar';
import { getSuggestRepoUrl } from '../config';
import { formatInt, formatRelativeAge } from '../utils/format';
import { IssueInspector } from './IssueInspector';

interface IssuesViewProps {
  data: RadarData;
  searchQuery: string;
  selectedLanguage: string;
  selectedRepo: string;
  onLanguageChange: (language: string) => void;
  onClearGlobalFilters: () => void;
  isSaved: (issueId: string) => boolean;
  onToggleSave: (issueId: string) => void;
  onNotify: (message: string) => void;
}

export function IssuesView({
  data,
  searchQuery,
  selectedLanguage,
  selectedRepo,
  onLanguageChange,
  onClearGlobalFilters,
  isSaved,
  onToggleSave,
  onNotify,
}: IssuesViewProps) {
  const [category, setCategory] = useState<'todas' | IssueCategory>('todas');
  const [onlyFree, setOnlyFree] = useState(true);
  const [onlyZeroComments, setOnlyZeroComments] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recentes');
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const issue of data.issues) {
      if (issue.language) set.add(issue.language);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [data.issues]);

  const filteredIssues = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = data.issues.filter((issue) => {
      if (onlyFree && !issue.isFree) return false;
      if (onlyZeroComments && issue.commentsCount > 0) return false;
      if (category !== 'todas' && issue.category !== category) return false;
      if (selectedLanguage !== 'todas' && issue.language !== selectedLanguage) return false;
      if (selectedRepo && issue.repoFullName !== selectedRepo) return false;

      if (query) {
        const haystack = [
          issue.title,
          issue.summary,
          issue.repoFullName,
          issue.language,
          ...issue.labels,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'menos-comentarios') {
        return a.commentsCount - b.commentsCount || Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      }
      if (sortBy === 'mais-estrelas') {
        return b.repoStars - a.repoStars || Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      }
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });
  }, [
    data.issues,
    onlyFree,
    onlyZeroComments,
    category,
    selectedLanguage,
    selectedRepo,
    searchQuery,
    sortBy,
  ]);

  useEffect(() => {
    if (!filteredIssues.length) {
      setSelectedIssueId(null);
      return;
    }
    if (!selectedIssueId || !filteredIssues.some((i) => i.id === selectedIssueId)) {
      setSelectedIssueId(filteredIssues[0].id);
    }
  }, [filteredIssues, selectedIssueId]);

  const selectedIssue: RadarIssue | null = useMemo(
    () => filteredIssues.find((i) => i.id === selectedIssueId) ?? filteredIssues[0] ?? null,
    [filteredIssues, selectedIssueId]
  );

  const scopeCleanFreeCount = useMemo(
    () => filteredIssues.filter((i) => i.isFree && !i.hasRecentClaim).length,
    [filteredIssues]
  );

  const scopeClaimedCount = useMemo(
    () => filteredIssues.filter((i) => i.isFree && i.hasRecentClaim).length,
    [filteredIssues]
  );

  const scopeDocsCount = useMemo(
    () => filteredIssues.filter((i) => i.category === 'documentacao').length,
    [filteredIssues]
  );

  const scopeReposCount = useMemo(() => {
    const repos = new Set(filteredIssues.map((i) => i.repoFullName));
    return repos.size;
  }, [filteredIssues]);

  const hasActiveFilters =
    !onlyFree ||
    onlyZeroComments ||
    category !== 'todas' ||
    selectedLanguage !== 'todas' ||
    Boolean(selectedRepo) ||
    Boolean(searchQuery.trim());

  const handleResetFilters = () => {
    setCategory('todas');
    setOnlyFree(true);
    setOnlyZeroComments(false);
    setSortBy('recentes');
    onClearGlobalFilters();
  };

  const handleSelectRow = (issueId: string) => {
    setSelectedIssueId(issueId);
    if (window.matchMedia('(max-width: 1120px)').matches) {
      setMobileInspectorOpen(true);
    }
  };

  const handleRowKeyDown = (event: React.KeyboardEvent<HTMLTableRowElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = filteredIssues[Math.min(filteredIssues.length - 1, index + 1)];
      if (next) setSelectedIssueId(next.id);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = filteredIssues[Math.max(0, index - 1)];
      if (prev) setSelectedIssueId(prev.id);
    } else if (event.key === 'Enter' && window.matchMedia('(max-width: 1120px)').matches) {
      setMobileInspectorOpen(true);
    }
  };

  return (
    <section aria-labelledby="issues-heading">
      <div className="title-row">
        <div>
          <h1 id="issues-heading">Fila de issues</h1>
          <p className="title-sub">
            <span className="num">{formatInt(data.summary.cleanFreeIssues)}</span> issues sem PR e
            sem reserva recente em{' '}
            <span className="num">{formatInt(data.summary.activeRepos)}</span> repositórios ativos
            no último mês.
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

      <div className="kpis" role="region" aria-label="Resumo da fila atual">
        <div className="kpi">
          <div className="kpi-label">Livres sem reserva</div>
          <div className="kpi-value num">{formatInt(scopeCleanFreeCount)}</div>
          <div className="kpi-note positive">Sem PR, assignee ou pedido</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Com interesse recente</div>
          <div className="kpi-value num">{formatInt(scopeClaimedCount)}</div>
          <div className="kpi-note">Comentário pedindo a tarefa</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Repositórios visíveis</div>
          <div className="kpi-value num">
            {formatInt(scopeReposCount)}
            <small>/ {formatInt(data.summary.trackedRepos)}</small>
          </div>
          <div className="kpi-note">
            <span className="num">{formatInt(data.summary.linkedPrIssues)}</span> com PR ocultas
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Documentação e guias</div>
          <div className="kpi-value num">{formatInt(scopeDocsCount)}</div>
          <div className="kpi-note">Ótimas para primeiro PR</div>
        </div>
      </div>

      <div className="filters-bar" role="region" aria-label="Filtros da fila de issues">
        <select
          className="select-control"
          aria-label="Filtrar por linguagem"
          value={selectedLanguage}
          onChange={(e) => onLanguageChange(e.target.value)}
        >
          <option value="todas">Todas as linguagens</option>
          {languages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        <div className="segmented" role="group" aria-label="Categoria da contribuição">
          <button
            type="button"
            aria-pressed={category === 'todas'}
            onClick={() => setCategory('todas')}
          >
            Todas
          </button>
          <button
            type="button"
            aria-pressed={category === 'codigo'}
            onClick={() => setCategory('codigo')}
          >
            Código
          </button>
          <button
            type="button"
            aria-pressed={category === 'documentacao'}
            onClick={() => setCategory('documentacao')}
          >
            Documentação
          </button>
        </div>

        <label className="switch-label">
          <input
            type="checkbox"
            className="switch"
            checked={onlyFree}
            onChange={(e) => setOnlyFree(e.target.checked)}
          />
          <span>Somente sem PR</span>
        </label>

        <label className="switch-label">
          <input
            type="checkbox"
            className="switch"
            checked={onlyZeroComments}
            onChange={(e) => setOnlyZeroComments(e.target.checked)}
          />
          <span>Zero comentários</span>
        </label>

        {selectedRepo && (
          <span className="pill">
            Repo: <span className="mono">{selectedRepo}</span>
          </span>
        )}

        <div className="filters-spacer" />

        <span className="results-count num">
          {formatInt(filteredIssues.length)}{' '}
          {filteredIssues.length === 1 ? 'resultado' : 'resultados'}
        </span>

        <select
          className="select-control"
          aria-label="Ordenar issues"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
        >
          <option value="recentes">Mais recentes</option>
          <option value="menos-comentarios">Menos comentários</option>
          <option value="mais-estrelas">Mais estrelas</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn ghost" onClick={handleResetFilters}>
            <RotateCcw size={13} aria-hidden="true" />
            <span>Limpar</span>
          </button>
        )}
      </div>

      <div className="grid-12">
        <div className="span-8">
          {filteredIssues.length === 0 ? (
            <div className="empty-state">
              <h3>Nenhuma issue corresponde a estes filtros</h3>
              <p>
                Tente remover o filtro de repositório, desativar "Zero comentários" ou exibir issues
                que já possuem PR em andamento.
              </p>
              <button type="button" className="btn" onClick={handleResetFilters}>
                Restaurar filtros padrão
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="responsive-table">
                <thead>
                  <tr>
                    <th>Issue e repositório</th>
                    <th className="n">Coment.</th>
                    <th className="n">Atualizada</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIssues.map((issue, idx) => {
                    const isSelected = selectedIssue?.id === issue.id;
                    const pillClass = !issue.isFree
                      ? 'pill'
                      : issue.hasRecentClaim
                        ? 'pill warn'
                        : 'pill pos';
                    const pillText = !issue.isFree
                      ? 'PR aberto'
                      : issue.hasRecentClaim
                        ? 'Interesse recente'
                        : 'Livre';

                    return (
                      <tr
                        key={issue.id}
                        className="issue-row"
                        aria-selected={isSelected}
                        tabIndex={0}
                        onClick={() => handleSelectRow(issue.id)}
                        onKeyDown={(e) => handleRowKeyDown(e, idx)}
                      >
                        <td>
                          <div className="issue-identity">
                            <span className="issue-title-line">{issue.title}</span>
                            <span className="issue-meta-line">
                              <span className="repo-slug">
                                {issue.repoFullName} #{issue.number}
                              </span>
                              <span>·</span>
                              <span
                                className={`lang-dot${issue.isFree && !issue.hasRecentClaim ? '' : ' muted'}`}
                                aria-hidden="true"
                              />
                              <span>{issue.language}</span>
                            </span>
                          </div>
                        </td>
                        <td className="n num hide-mobile">{formatInt(issue.commentsCount)}</td>
                        <td className="n hide-mobile">
                          {formatRelativeAge(issue.updatedAt, data.generatedAt)}
                        </td>
                        <td className="cell-status">
                          <span className={pillClass}>{pillText}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="span-4">
          <IssueInspector
            issue={selectedIssue}
            referenceIso={data.generatedAt}
            isSaved={selectedIssue ? isSaved(selectedIssue.id) : false}
            onToggleSave={onToggleSave}
            onCopySuccess={onNotify}
            mobileOpen={mobileInspectorOpen}
            onCloseMobile={() => setMobileInspectorOpen(false)}
          />
        </div>
      </div>
    </section>
  );
}
