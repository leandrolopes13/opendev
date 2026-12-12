import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  AlertCircle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  X,
  XCircle,
} from 'lucide-react';
import type { RadarIssue } from '../types/radar';
import {
  buildClaimComment,
  buildGitCommands,
  buildPrTemplate,
  formatCompact,
  formatInt,
  formatRelativeAge,
} from '../utils/format';

gsap.registerPlugin(useGSAP);

interface IssueInspectorProps {
  issue: RadarIssue | null;
  referenceIso: string;
  isSaved: boolean;
  onToggleSave: (issueId: string) => void;
  onCopySuccess: (message: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

type StarterTab = 'git' | 'templates';

export function IssueInspector({
  issue,
  referenceIso,
  isSaved,
  onToggleSave,
  onCopySuccess,
  mobileOpen,
  onCloseMobile,
}: IssueInspectorProps) {
  const panelRef = useRef<HTMLElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [starterTab, setStarterTab] = useState<StarterTab>('git');

  useGSAP(
    () => {
      if (!panelRef.current || !issue) return;
      const el = panelRef.current;
      const mm = gsap.matchMedia();

      mm.add(
        {
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const reduceMotion = Boolean(context.conditions?.reduceMotion);
          if (reduceMotion) return;
          gsap.fromTo(
            el.querySelectorAll('.inspector-animate'),
            { autoAlpha: 0.72, y: 4 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.18,
              stagger: 0.025,
              ease: 'power2.out',
              clearProps: 'transform,opacity,visibility',
            }
          );
        }
      );
    },
    { dependencies: [issue?.id], scope: panelRef }
  );

  if (!issue) {
    return (
      <aside className="inspector" aria-label="Inspetor de issue">
        <div className="empty-state">
          <h3>Nenhuma issue selecionada</h3>
          <p>Escolha uma linha da tabela para verificar prontidão e comandos iniciais.</p>
        </div>
      </aside>
    );
  }

  const gitCommands = buildGitCommands(issue.repoUrl, issue.repoFullName, issue.number);
  const claimComment = buildClaimComment(issue.number);
  const prTemplate = buildPrTemplate(issue.number, issue.title);

  const handleCopy = async (key: string, value: string, successText: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onCopySuccess(successText);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onCopySuccess('Não foi possível copiar automaticamente. Selecione o texto abaixo.');
    }
  };

  const noReservationStatus =
    !issue.hasAssignee && !issue.hasRecentClaim
      ? 'ok'
      : issue.hasRecentClaim
        ? 'warn'
        : 'no';

  const noReservationLabel = issue.hasAssignee
    ? 'Com responsável'
    : issue.hasRecentClaim
      ? `Interesse: @${issue.claimAuthor}`
      : 'Sem reserva recente';

  const prsLabel =
    issue.repoRecentMergedPrs > 0
      ? `${formatInt(issue.repoRecentMergedPrs)} PRs aceitos (<30d)`
      : 'Sem merge recente';

  return (
    <>
      {mobileOpen && (
        <div
          className="inspector-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        ref={panelRef}
        className={`inspector${mobileOpen ? ' inspector-drawer' : ''}`}
        aria-label="Detalhes e prontidão da issue selecionada"
      >
        <div className="inspector-top inspector-animate">
          <div>
            <div className="inspector-id">
              {issue.repoFullName} #{issue.number}
            </div>
            <h2 className="inspector-title">{issue.title}</h2>
          </div>
          <button
            type="button"
            className="btn ghost sm inspector-close"
            onClick={onCloseMobile}
            aria-label="Fechar painel da issue"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="inspector-summary inspector-animate">{issue.summary}</p>

        <div className="readiness-block inspector-animate">
          <div className="block-label">Prontidão para contribuir</div>
          <div className="readiness-grid">
            <div className={`readiness-cell ${!issue.hasLinkedPr ? 'ok' : 'no'}`}>
              {!issue.hasLinkedPr ? (
                <CheckCircle2 size={14} aria-hidden="true" />
              ) : (
                <XCircle size={14} aria-hidden="true" />
              )}
              <span>{!issue.hasLinkedPr ? 'Sem PR vinculado' : 'PR já vinculado'}</span>
            </div>

            <div className={`readiness-cell ${noReservationStatus}`}>
              {noReservationStatus === 'ok' && <CheckCircle2 size={14} aria-hidden="true" />}
              {noReservationStatus === 'warn' && <AlertCircle size={14} aria-hidden="true" />}
              {noReservationStatus === 'no' && <XCircle size={14} aria-hidden="true" />}
              <span>{noReservationLabel}</span>
            </div>

            <div
              className={`readiness-cell ${issue.repoRecentMergedPrs > 0 ? 'ok' : 'warn'}`}
            >
              {issue.repoRecentMergedPrs > 0 ? (
                <CheckCircle2 size={14} aria-hidden="true" />
              ) : (
                <AlertCircle size={14} aria-hidden="true" />
              )}
              <span>{prsLabel}</span>
            </div>

            <div className={`readiness-cell ${issue.repoHasContributing ? 'ok' : 'no'}`}>
              {issue.repoHasContributing ? (
                <CheckCircle2 size={14} aria-hidden="true" />
              ) : (
                <XCircle size={14} aria-hidden="true" />
              )}
              {issue.contributingUrl ? (
                <a
                  className="readiness-link"
                  href={issue.contributingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Guia CONTRIBUTING
                </a>
              ) : (
                <span>Sem CONTRIBUTING</span>
              )}
            </div>
          </div>
        </div>

        <div className="readiness-block inspector-animate">
          <div className="block-label">
            Contexto · {issue.language} ·{' '}
            {issue.repoSource === 'curado' ? 'Curado' : 'Descoberto'} ·{' '}
            <span className="num">{formatCompact(issue.repoStars)}</span> estrelas · push{' '}
            {formatRelativeAge(issue.repoPushedAt, referenceIso).toLowerCase()}
          </div>
          <div className="tags-row">
            {issue.labels.map((label) => (
              <span key={label} className="tag-chip">
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="command-box inspector-animate">
          <div className="starter-head">
            <div className="starter-tabs" role="tablist" aria-label="Material de apoio inicial">
              <button
                type="button"
                role="tab"
                className="starter-tab"
                aria-selected={starterTab === 'git'}
                onClick={() => setStarterTab('git')}
              >
                Comandos Git
              </button>
              <button
                type="button"
                role="tab"
                className="starter-tab"
                aria-selected={starterTab === 'templates'}
                onClick={() => setStarterTab('templates')}
              >
                Templates PR
              </button>
            </div>

            {starterTab === 'git' && (
              <button
                type="button"
                className="btn ghost sm"
                onClick={() =>
                  handleCopy('git', gitCommands, 'Comandos git copiados para a área de transferência.')
                }
              >
                {copiedKey === 'git' ? (
                  <Check size={13} aria-hidden="true" />
                ) : (
                  <Copy size={13} aria-hidden="true" />
                )}
                <span>{copiedKey === 'git' ? 'Copiado' : 'Copiar'}</span>
              </button>
            )}
          </div>

          {starterTab === 'git' ? (
            <pre className="command-pre">{gitCommands}</pre>
          ) : (
            <div className="template-stack">
              <div className="template-item">
                <div className="template-item-head">
                  <span>1. Pedir a issue nos comentários</span>
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={() =>
                      handleCopy('claim', claimComment, 'Mensagem para pedir a issue copiada.')
                    }
                  >
                    {copiedKey === 'claim' ? (
                      <Check size={13} aria-hidden="true" />
                    ) : (
                      <Copy size={13} aria-hidden="true" />
                    )}
                    <span>{copiedKey === 'claim' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <p className="template-text">{claimComment}</p>
              </div>

              <div className="template-item">
                <div className="template-item-head">
                  <span>2. Descrição pronta de Pull Request</span>
                  <button
                    type="button"
                    className="btn ghost sm"
                    onClick={() =>
                      handleCopy('pr', prTemplate, 'Template de descrição de PR copiado.')
                    }
                  >
                    {copiedKey === 'pr' ? (
                      <Check size={13} aria-hidden="true" />
                    ) : (
                      <Copy size={13} aria-hidden="true" />
                    )}
                    <span>{copiedKey === 'pr' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <p className="template-text">{prTemplate}</p>
              </div>
            </div>
          )}
        </div>

        <div className="inspector-actions inspector-animate">
          <button
            type="button"
            className="btn"
            onClick={() => onToggleSave(issue.id)}
          >
            <Bookmark size={14} aria-hidden="true" />
            <span>{isSaved ? 'Na minha fila' : 'Salvar na fila'}</span>
          </button>
          <a
            className="btn primary"
            href={issue.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Abrir no GitHub</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>

        {issue.contributingUrl && (
          <a
            className="btn ghost sm inspector-animate"
            href={issue.contributingUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <FileText size={13} aria-hidden="true" />
            <span>Ler guia CONTRIBUTING do projeto</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        )}
      </aside>
    </>
  );
}
