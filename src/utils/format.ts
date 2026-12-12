const integerFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
});

const compactFormatter = new Intl.NumberFormat('pt-BR', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const shortDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
});

export function formatInt(value: number): string {
  return integerFormatter.format(value);
}

export function formatCompact(value: number): string {
  if (value < 1000) return integerFormatter.format(value);
  return compactFormatter.format(value);
}

export function formatStamp(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return '—';
  return dateTimeFormatter.format(new Date(parsed));
}

export function formatShortDate(isoDay: string): string {
  const parts = isoDay.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDay;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return shortDateFormatter.format(date);
}

export function formatRelativeAge(isoDate: string, referenceIso: string): string {
  const targetMs = Date.parse(isoDate);
  const refMs = Date.parse(referenceIso);
  if (Number.isNaN(targetMs) || Number.isNaN(refMs)) return '—';

  const diffDays = Math.max(0, Math.floor((refMs - targetMs) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 14) return `${diffDays} dias`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks < 8) return `${weeks} sem`;
  const months = Math.floor(diffDays / 30);
  return `${months} ${months === 1 ? 'mês' : 'meses'}`;
}

export function buildGitCommands(repoUrl: string, repoFullName: string, issueNumber: number): string {
  const folder = repoFullName.split('/')[1] || 'repositorio';
  const branch = `contrib/issue-${issueNumber}`;
  return `git clone ${repoUrl}.git\ncd ${folder}\ngit checkout -b ${branch}`;
}
