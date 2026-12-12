import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import type { RadarData } from '../types/radar';
import { formatCompact, formatInt, formatRelativeAge } from '../utils/format';
import { DailyBarsChart, LanguageBarList, type LanguageItem } from './Charts';

interface OverviewViewProps {
  data: RadarData;
  onOpenIssuesWithLanguage: (language: string) => void;
  onOpenIssuesWithRepo: (repoFullName: string) => void;
  onOpenAllRepos: () => void;
}

export function OverviewView({
  data,
  onOpenIssuesWithLanguage,
  onOpenIssuesWithRepo,
  onOpenAllRepos,
}: OverviewViewProps) {
  const languageItems: LanguageItem[] = useMemo(() => {
    const map = new Map<string, { free: number; total: number }>();
    for (const issue of data.issues) {
      const current = map.get(issue.language) ?? { free: 0, total: 0 };
      current.total += 1;
      if (issue.isFree) current.free += 1;
      map.set(issue.language, current);
    }
    return Array.from(map.entries())
      .map(([language, counts]) => ({
        language,
        freeCount: counts.free,
        totalCount: counts.total,
      }))
      .sort((a, b) => b.freeCount - a.freeCount || b.totalCount - a.totalCount);
  }, [data.issues]);

  const topRepositories = useMemo(
    () =>
      [...data.repositories]
        .sort((a, b) => b.freeIssuesCount - a.freeIssuesCount || b.stars - a.stars)
        .slice(0, 5),
    [data.repositories]
  );

  const freeRatioPct =
    data.summary.trackedIssues > 0
      ? Math.round((data.summary.freeIssues / data.summary.trackedIssues) * 100)
      : 0;

  return (
    <section aria-labelledby="panorama-heading">
      <div className="title-row">
        <div>
          <h1 id="panorama-heading">Panorama da comunidade</h1>
          <p className="title-sub">
            <span className="num">{formatInt(freeRatioPct)}%</span> das issues monitoradas estão
            prontas para receber um primeiro PR sem disputa de PR aberto.
          </p>
        </div>
      </div>

      <div className="kpis" role="region" aria-label="Indicadores gerais do radar">
        <div className="kpi">
          <div className="kpi-label">Issues livres agora</div>
          <div className="kpi-value num">{formatInt(data.summary.freeIssues)}</div>
          <div className="kpi-note positive">Sem PR nem responsável</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Com PR em andamento</div>
          <div className="kpi-value num">{formatInt(data.summary.linkedPrIssues)}</div>
          <div className="kpi-note">Detectadas via timeline</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Repositórios ativos (&lt;30d)</div>
          <div className="kpi-value num">
            {formatInt(data.summary.activeRepos)}
            <small>/ {formatInt(data.summary.trackedRepos)}</small>
          </div>
          <div className="kpi-note">
            <span className="num">{formatInt(data.summary.curatedRepos)}</span> curados ·{' '}
            <span className="num">{formatInt(data.summary.discoveredRepos)}</span> descobertos
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Linguagens cobertas</div>
          <div className="kpi-value num">{formatInt(data.summary.languagesCount)}</div>
          <div className="kpi-note">Código e documentação</div>
        </div>
      </div>

      <div className="grid-12">
        <div className="panel span-7">
          <div className="panel-header">
            <h2>Issues livres nos últimos 14 dias</h2>
            <span className="panel-meta">Snapshot diário</span>
          </div>
          <DailyBarsChart history={data.dailyHistory} />
        </div>

        <div className="panel span-5">
          <div className="panel-header">
            <h2>Distribuição por linguagem</h2>
            <span className="panel-meta">Clique para filtrar</span>
          </div>
          <LanguageBarList
            items={languageItems}
            onSelectLanguage={onOpenIssuesWithLanguage}
          />
        </div>

        <div className="panel span-12">
          <div className="panel-header">
            <h2>Repositórios com mais issues livres</h2>
            <button type="button" className="card-link" onClick={onOpenAllRepos}>
              <span>Ver todos ({formatInt(data.repositories.length)})</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="table-wrap">
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>Repositório</th>
                  <th className="hide-mobile">Linguagem</th>
                  <th className="n hide-mobile">Estrelas</th>
                  <th className="n hide-mobile">Último push</th>
                  <th className="n">Livres</th>
                </tr>
              </thead>
              <tbody>
                {topRepositories.map((repo) => (
                  <tr
                    key={repo.fullName}
                    className="issue-row"
                    onClick={() => onOpenIssuesWithRepo(repo.fullName)}
                  >
                    <td>
                      <div className="issue-identity">
                        <span className="repo-slug">{repo.fullName}</span>
                        <span className="issue-meta-line">{repo.description}</span>
                      </div>
                    </td>
                    <td className="hide-mobile">{repo.language}</td>
                    <td className="n num hide-mobile">{formatCompact(repo.stars)}</td>
                    <td className="n hide-mobile">
                      {formatRelativeAge(repo.pushedAt, data.generatedAt)}
                    </td>
                    <td className="n num cell-status">
                      <span className="pill pos">{formatInt(repo.freeIssuesCount)} livres</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
