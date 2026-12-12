import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Copy, ExternalLink, Trash2 } from 'lucide-react';
import type { RadarData, SavedIssueEntry, SavedStage } from '../types/radar';
import { getSiteBaseUrl } from '../config';
import { buildSharePost, formatInt } from '../utils/format';

interface SavedQueueViewProps {
  data: RadarData;
  entries: SavedIssueEntry[];
  onUpdateStage: (issueId: string, stage: SavedStage) => void;
  onUpdateNote: (issueId: string, note: string) => void;
  onRemove: (issueId: string) => void;
  onGoToIssues: () => void;
  onNotify: (message: string) => void;
}

const STAGE_STEPS: { id: SavedStage; label: string }[] = [
  { id: 'salva', label: '1. Fork e clone' },
  { id: 'fork-local', label: '2. Ajuste e testes' },
  { id: 'pr-aberto', label: '3. PR aberto' },
];

const STAGE_ORDER: Record<SavedStage, number> = {
  salva: 0,
  'fork-local': 1,
  'pr-aberto': 2,
};

export function SavedQueueView({
  data,
  entries,
  onUpdateStage,
  onUpdateNote,
  onRemove,
  onGoToIssues,
  onNotify,
}: SavedQueueViewProps) {
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const issueMap = useMemo(
    () => new Map(data.issues.map((issue) => [issue.id, issue])),
    [data.issues]
  );

  const stageCounts = useMemo(() => {
    let salva = 0;
    let forkLocal = 0;
    let prAberto = 0;
    for (const entry of entries) {
      if (entry.stage === 'pr-aberto') prAberto += 1;
      else if (entry.stage === 'fork-local') forkLocal += 1;
      else salva += 1;
    }
    return { salva, forkLocal, prAberto };
  }, [entries]);

  const handleNoteChange = (issueId: string, value: string) => {
    onUpdateNote(issueId, value);
    setSavedNoticeId(issueId);
  };

  const handleCopyShare = async (repoFullName: string, issueNumber: number, title: string) => {
    const text = buildSharePost(repoFullName, issueNumber, title, getSiteBaseUrl());
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Texto para divulgação do seu PR copiado.');
    } catch {
      onNotify('Copie o texto diretamente da caixa abaixo.');
    }
  };

  return (
    <section aria-labelledby="saved-heading">
      <div className="title-row">
        <div>
          <h1 id="saved-heading">Minha fila</h1>
          <p className="title-sub">
            <span className="num">{formatInt(entries.length)}</span>{' '}
            {entries.length === 1 ? 'issue salva' : 'issues salvas'} localmente no seu navegador,
            sem login nem servidor externo.
          </p>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="kpis" role="region" aria-label="Progresso da fila pessoal">
          <div className="kpi">
            <div className="kpi-label">Na fila</div>
            <div className="kpi-value num">{formatInt(stageCounts.salva)}</div>
            <div className="kpi-note">Prontas para começar</div>
          </div>
          <div className="kpi">
            <div className="kpi-label">Em desenvolvimento</div>
            <div className="kpi-value num">{formatInt(stageCounts.forkLocal)}</div>
            <div className="kpi-note">Fork ou branch local</div>
          </div>
          <div className="kpi">
            <div className="kpi-label">PRs abertos</div>
            <div className="kpi-value num">{formatInt(stageCounts.prAberto)}</div>
            <div className="kpi-note positive">Contribuições enviadas</div>
          </div>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="empty-state">
          <h3>Sua fila pessoal está vazia</h3>
          <p>
            Salve issues livres para acompanhar seu progresso entre fork local e abertura do Pull
            Request.
          </p>
          <button type="button" className="btn primary" onClick={onGoToIssues}>
            Explorar fila de issues
          </button>
        </div>
      ) : (
        <div className="saved-list">
          {entries.map((entry) => {
            const issue = issueMap.get(entry.issueId);
            if (!issue) {
              return (
                <article key={entry.issueId} className="saved-card">
                  <div className="saved-card-head">
                    <div>
                      <div className="inspector-id">{entry.issueId}</div>
                      <p className="title-sub">
                        Esta issue não apareceu no snapshot atual (pode ter sido fechada ou concluída).
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => onRemove(entry.issueId)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Remover</span>
                    </button>
                  </div>
                </article>
              );
            }

            const currentOrder = STAGE_ORDER[entry.stage];
            const shareText = buildSharePost(
              issue.repoFullName,
              issue.number,
              issue.title,
              getSiteBaseUrl()
            );

            return (
              <article key={entry.issueId} className="saved-card">
                <div className="saved-card-head">
                  <div className="issue-identity">
                    <span className="repo-slug">
                      {issue.repoFullName} #{issue.number}
                    </span>
                    <h2 className="inspector-title">{issue.title}</h2>
                  </div>

                  <div className="saved-controls">
                    <span
                      className={`pill${
                        !issue.isFree ? ' warn' : issue.hasRecentClaim ? ' warn' : ' pos'
                      }`}
                    >
                      {!issue.isFree
                        ? 'PR detectado'
                        : issue.hasRecentClaim
                          ? 'Interesse recente'
                          : 'Ainda livre'}
                    </span>
                    <select
                      className="select-control"
                      aria-label={`Etapa de ${issue.repoFullName} #${issue.number}`}
                      value={entry.stage}
                      onChange={(e) => onUpdateStage(entry.issueId, e.target.value as SavedStage)}
                    >
                      <option value="salva">Na fila</option>
                      <option value="fork-local">Fork / local</option>
                      <option value="pr-aberto">PR aberto</option>
                    </select>
                    <a
                      className="btn sm"
                      href={issue.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>GitHub</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      className="btn ghost sm"
                      aria-label={`Remover ${issue.id} da fila`}
                      onClick={() => onRemove(entry.issueId)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="stage-steps" role="group" aria-label="Etapas da contribuição">
                  {STAGE_STEPS.map((step, index) => {
                    const isDone = currentOrder >= index;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        className={`stage-step${isDone ? ' done' : ''}`}
                        onClick={() => onUpdateStage(entry.issueId, step.id)}
                      >
                        {isDone ? (
                          <CheckCircle2 size={14} aria-hidden="true" />
                        ) : (
                          <Circle size={14} aria-hidden="true" />
                        )}
                        <span>{step.label}</span>
                      </button>
                    );
                  })}
                </div>

                {entry.stage === 'pr-aberto' && (
                  <div className="share-box">
                    <div className="share-head">
                      <span>Compartilhar contribuição na comunidade</span>
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() =>
                          void handleCopyShare(issue.repoFullName, issue.number, issue.title)
                        }
                      >
                        <Copy size={13} aria-hidden="true" />
                        <span>Copiar texto</span>
                      </button>
                    </div>
                    <p className="share-preview">{shareText}</p>
                  </div>
                )}

                <div className="note-row">
                  <div className="note-label-line">
                    <label htmlFor={`note-${entry.issueId}`}>Anotação pessoal</label>
                    {savedNoticeId === entry.issueId && <span>Salvo no navegador</span>}
                  </div>
                  <input
                    id={`note-${entry.issueId}`}
                    type="text"
                    className="note-input"
                    placeholder="Ex.: branch criada, falta rodar testes unitários..."
                    value={entry.note}
                    onChange={(e) => handleNoteChange(entry.issueId, e.target.value)}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
