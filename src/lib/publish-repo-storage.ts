const PREFIX = 'publish_github_repo_name_';

export function storePublishRepoName(companyId: string, repoName: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`${PREFIX}${companyId}`, repoName);
}

export function getStoredPublishRepoName(companyId: string): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(`${PREFIX}${companyId}`);
}