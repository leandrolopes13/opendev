import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  X,
  XCircle,
} from 'lucide-react';
import type { RadarIssue } from '../types/radar';
import { buildGitCommands, formatCompact, formatRelativeAge } from '../utils/format';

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
  const [copied, setCopied] = useState(false);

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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(gitCommands);
      setCopied(true);
      onCopySuccess('Comandos git copiados para a área de transferência.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopySuccess('Copie manualmente o bloco de comandos abaixo.');
    }
  };

  const checks = [
    { label: 'Sem PR vinculado', ok: !issue.hasLinkedPr },
    { label: 'Sem responsável', ok: !issue.hasAssignee },
    { label: 'Repo ativo (<30d)', ok: issue.repoActiveRecent },
    { label: 'Guia CONTRIBUTING', ok: issue.repoHasContributing },
  ];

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
            {checks.map((check) => (
              <div
                key={check.label}
                className={`readiness-cell ${check.ok ? 'ok' : 'no'}`}
              >
                {check.ok ? (
                  <CheckCircle2 size={14} aria-hidden="true" />
                ) : (
                  <XCircle size={14} aria-hidden="true" />
                )}
                <span>{check.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="readiness-block inspector-animate">
          <div className="block-label">
            Contexto · {issue.language} ·{' '}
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
          <div className="command-head">
            <span>Comandos iniciais</span>
            <button
              type="button"
              className="btn ghost sm"
              onClick={handleCopy}
            >
              {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
          <pre className="command-pre">{gitCommands}</pre>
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
      </aside>
    </>
  );
}
