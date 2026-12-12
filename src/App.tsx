import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  ExternalLink,
  FolderGit2,
  GitPullRequest,
  ListChecks,
  Menu,
  RefreshCw,
  Rss,
  Search,
  X,
} from 'lucide-react';
import type { RadarData, ViewId } from './types/radar';
import {
  AUTHOR_GITHUB,
  AUTHOR_NAME,
  AUTHOR_ORG,
  getDataUrl,
  getFeedUrl,
  getRepoUrl,
} from './config';
import { formatInt, formatStamp } from './utils/format';
import { useHashRoute } from './hooks/useHashRoute';
import { useSavedQueue } from './hooks/useSavedQueue';
import { BrandMark } from './components/BrandMark';
import { Toast } from './components/Toast';
import { IssuesView } from './components/IssuesView';
import { OverviewView } from './components/OverviewView';
import { ReposView } from './components/ReposView';
import { SavedQueueView } from './components/SavedQueueView';

export function App() {
  const [view, navigate] = useHashRoute();
  const [data, setData] = useState<RadarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('todas');
  const [selectedRepo, setSelectedRepo] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const { entries, isSaved, toggleSave, updateStage, updateNote, removeSaved } =
    useSavedQueue();

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(getDataUrl(), { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const parsed = (await response.json()) as RadarData;
      setData(parsed);
    } catch {
      setError('Não foi possível carregar o snapshot radar.json.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleSave = useCallback(
    (issueId: string) => {
      const added = toggleSave(issueId);
      notify(added ? 'Issue salva na sua fila local.' : 'Issue removida da sua fila.');
    },
    [toggleSave, notify]
  );

  const handleNavigate = (nextView: ViewId) => {
    navigate(nextView);
    setMobileMenuOpen(false);
  };

  const handleOpenIssuesWithLanguage = (language: string) => {
    setSelectedLanguage(language);
    setSelectedRepo('');
    navigate('issues');
  };

  const handleOpenIssuesWithRepo = (repoFullName: string) => {
    setSelectedRepo(repoFullName);
    setSelectedLanguage('todas');
    navigate('issues');
  };

  const handleClearGlobalFilters = () => {
    setSelectedLanguage('todas');
    setSelectedRepo('');
    setSearchQuery('');
  };

  const repoUrl = getRepoUrl();
  const feedUrl = getFeedUrl();

  return (
    <div className="app-shell">
      <div
        className={`mobile-backdrop${mobileMenuOpen ? ' open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar${mobileMenuOpen ? ' open' : ''}`} aria-label="Navegação principal">
        <div className="brand-row">
          <BrandMark />
          <div>
            <div className="brand-name">OpenDev</div>
            <div className="brand-scope">Comunidade PT-BR</div>
          </div>
          {mobileMenuOpen && (
            <button
              type="button"
              className="btn ghost sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fechar menu"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="nav-group-label">Radar</div>
        <nav className="nav-list">
          <button
            type="button"
            className="nav-item"
            aria-current={view === 'issues' ? 'page' : undefined}
            onClick={() => handleNavigate('issues')}
          >
            <ListChecks aria-hidden="true" />
            <span>Fila de issues</span>
            {data && <span className="nav-count">{formatInt(data.summary.cleanFreeIssues)}</span>}
          </button>

          <button
            type="button"
            className="nav-item"
            aria-current={view === 'panorama' ? 'page' : undefined}
            onClick={() => handleNavigate('panorama')}
          >
            <BarChart3 aria-hidden="true" />
            <span>Panorama</span>
          </button>

          <button
            type="button"
            className="nav-item"
            aria-current={view === 'repositorios' ? 'page' : undefined}
            onClick={() => handleNavigate('repositorios')}
          >
            <FolderGit2 aria-hidden="true" />
            <span>Repositórios</span>
            {data && <span className="nav-count">{formatInt(data.summary.trackedRepos)}</span>}
          </button>
        </nav>

        <div className="nav-group-label">Pessoal</div>
        <nav className="nav-list">
          <button
            type="button"
            className="nav-item"
            aria-current={view === 'salvas' ? 'page' : undefined}
            onClick={() => handleNavigate('salvas')}
          >
            <Bookmark aria-hidden="true" />
            <span>Minha fila</span>
            {entries.length > 0 && <span className="nav-count">{formatInt(entries.length)}</span>}
          </button>
        </nav>

        <div className="sidebar-footer">
          <p className="sidebar-meta">
            100% estático no GitHub Pages. Dados atualizados por GitHub Actions a cada 6h.
          </p>
          <a
            className="sidebar-link"
            href={feedUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Rss size={14} aria-hidden="true" />
            <span>Feed RSS de issues</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
          <a
            className="sidebar-link"
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitPullRequest size={14} aria-hidden="true" />
            <span>Código no GitHub</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
          <a
            className="author-credit"
            href={AUTHOR_GITHUB}
            target="_blank"
            rel="noopener noreferrer"
          >
            <strong>Desenvolvido por {AUTHOR_NAME}</strong>
            <span>{AUTHOR_ORG}</span>
          </a>
        </div>
      </aside>

      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="menu-toggle"
            aria-label="Abrir navegação"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={16} aria-hidden="true" />
          </button>

          <div className="search-box">
            <Search className="search-icon" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              className="search-input"
              aria-label="Buscar por título, repositório, linguagem ou label"
              placeholder="Buscar issue, repositório ou linguagem..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="search-shortcut" aria-hidden="true">
              /
            </span>
          </div>
        </div>

        <div className="topbar-right">
          {data && (
            <span className="stamp">
              Atualizado {formatStamp(data.generatedAt)}
            </span>
          )}
        </div>
      </header>

      <main className="work-sheet">
        {loading && !data && (
          <div aria-busy="true" aria-label="Carregando dados do radar">
            <div className="skeleton-bar" style={{ width: '240px', height: '28px', marginBottom: '10px' }} />
            <div className="skeleton-bar" style={{ width: '420px', maxWidth: '100%', height: '18px', marginBottom: '24px' }} />
            <div className="skeleton-bar" style={{ width: '100%', height: '92px', marginBottom: '24px' }} />
            <div className="skeleton-bar" style={{ width: '100%', height: '320px' }} />
          </div>
        )}

        {error && !data && (
          <div className="error-box" role="alert">
            <div>
              <strong>Falha ao ler dados locais do radar.</strong>
              <p className="title-sub">{error}</p>
            </div>
            <button type="button" className="btn" onClick={() => void loadData()}>
              <RefreshCw size={14} aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </div>
        )}

        {data && view === 'issues' && (
          <IssuesView
            data={data}
            searchQuery={searchQuery}
            selectedLanguage={selectedLanguage}
            selectedRepo={selectedRepo}
            onLanguageChange={setSelectedLanguage}
            onClearGlobalFilters={handleClearGlobalFilters}
            isSaved={isSaved}
            onToggleSave={handleToggleSave}
            onNotify={notify}
          />
        )}

        {data && view === 'panorama' && (
          <OverviewView
            data={data}
            onOpenIssuesWithLanguage={handleOpenIssuesWithLanguage}
            onOpenIssuesWithRepo={handleOpenIssuesWithRepo}
            onOpenAllRepos={() => handleNavigate('repositorios')}
          />
        )}

        {data && view === 'repositorios' && (
          <ReposView
            data={data}
            searchQuery={searchQuery}
            onOpenRepoIssues={handleOpenIssuesWithRepo}
            onNotify={notify}
          />
        )}

        {data && view === 'salvas' && (
          <SavedQueueView
            data={data}
            entries={entries}
            onUpdateStage={updateStage}
            onUpdateNote={updateNote}
            onRemove={(id) => {
              removeSaved(id);
              notify('Issue removida da sua fila.');
            }}
            onGoToIssues={() => handleNavigate('issues')}
            onNotify={notify}
          />
        )}
      </main>

      <Toast message={toastMessage} />
    </div>
  );
}
