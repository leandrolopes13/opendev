export const AUTHOR_NAME = 'Leandro Lopes';
export const AUTHOR_ORG = 'PublicidadeBH';
export const AUTHOR_GITHUB = 'https://github.com/leandrolopes13';

const DEFAULT_REPO_URL = 'https://github.com/leandrolopes13/opendev';
const DEFAULT_SITE_URL = 'https://leandrolopes13.github.io/opendev';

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

export function getSiteBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) {
    const { origin, pathname } = window.location;
    const segments = pathname.split('/').filter(Boolean);
    return segments[0] ? `${origin}/${segments[0]}` : origin;
  }
  return DEFAULT_SITE_URL;
}

export function getSuggestRepoUrl(): string {
  return `${getRepoUrl()}/issues/new?template=sugerir-repositorio.yml`;
}

export function getDataUrl(): string {
  return `${import.meta.env.BASE_URL}data/radar.json`;
}

export function getFeedUrl(): string {
  return `${import.meta.env.BASE_URL}feed.xml`;
}

export function getBadgeMarkdown(owner: string, repo: string): string {
  const endpoint = `${getSiteBaseUrl()}/badges/${owner}--${repo}.json`;
  const encodedEndpoint = encodeURIComponent(endpoint);
  return `[![Issues livres no OpenDev](https://img.shields.io/endpoint?url=${encodedEndpoint})](${getSiteBaseUrl()}/)`;
}
