const DEFAULT_REPO_URL = 'https://github.com/leandro/opendev';

export function getRepoUrl(): string {
  const configured = import.meta.env.VITE_REPO_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }

  if (typeof window !== 'undefined') {
    const { hostname, pathname } = window.location;
    if (hostname.endsWith('.github.io')) {
      const owner = hostname.replace(/\.github\.io$/, '');
      const segments = pathname.split('/').filter(Boolean);
      const repo = segments[0] || `${owner}.github.io`;
      return `https://github.com/${owner}/${repo}`;
    }
  }

  return DEFAULT_REPO_URL;
}

export function getSuggestRepoUrl(): string {
  return `${getRepoUrl()}/issues/new?template=sugerir-repositorio.yml`;
}

export function getDataUrl(): string {
  return `${import.meta.env.BASE_URL}data/radar.json`;
}
