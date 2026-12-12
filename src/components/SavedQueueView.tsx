import { useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import type { RadarData, SavedIssueEntry, SavedStage } from '../types/radar';
import { formatInt } from '../utils/format';

interface SavedQueueViewProps {
  data: RadarData;
  entries: SavedIssueEntry[];
  onUpdateStage: (issueId: string, stage: SavedStage) => void;
  onUpdateNote: (issueId: string, note: string) => void;
  onRemove: (issueId: string) => void;
  onGoToIssues: () => void;
}

export function SavedQueueView({
  data,
  entries,
  onUpdateStage,
  onUpdateNote,
  onRemove,
  onGoToIssues,
}: SavedQueueViewProps) {
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const issueMap = new Map(data.issues.map((issue) => [issue.id, issue]));

  const handleNoteChange = (issueId: string, value: string) => {
    onUpdateNote(issueId, value);
    setSavedNoticeId(issueId);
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
                    <span className={`pill${issue.isFree ? ' pos' : ' warn'}`}>
                      {issue.isFree ? 'Ainda livre' : 'PR detectado'}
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
