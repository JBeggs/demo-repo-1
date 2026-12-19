/** Git repo Cursor agents commit brand image deliverables into (Riverside Herald pattern). */
export function brandRepoUrl(): string {
  const explicit =
    process.env.CURSOR_BRAND_REPO_URL?.trim() ||
    process.env.CURSOR_RESEARCH_REPO_URL?.trim();
  if (explicit) return explicit;
  const slug = process.env.GITHUB_REPO?.trim() || 'JBeggs/site-builder-new';
  if (!/^[\w.-]+\/[\w.-]+$/.test(slug)) {
    throw new Error('GITHUB_REPO must be owner/repo for Cursor brand images');
  }
  return `https://github.com/${slug}`;
}