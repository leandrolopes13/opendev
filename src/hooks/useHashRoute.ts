import { useCallback, useEffect, useState } from 'react';
import type { ViewId } from '../types/radar';

const VALID_VIEWS: ViewId[] = ['issues', 'panorama', 'repositorios', 'salvas'];

function parseHash(): ViewId {
  if (typeof window === 'undefined') return 'issues';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as ViewId;
  return VALID_VIEWS.includes(raw) ? raw : 'issues';
}

export function useHashRoute(): [ViewId, (view: ViewId) => void] {
  const [view, setView] = useState<ViewId>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => {
      setView(parseHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextView: ViewId) => {
    setView(nextView);
    if (typeof window !== 'undefined') {
      const targetHash = `#${nextView}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, []);

  return [view, navigate];
}
