/** GitHub / Vercel project name derived from company display name (shared client + server). */

const MAX_REPO_NAME_LEN = 90;
const DEFAULT_SITE_REPO_SUFFIX = '-website';

function normalizeSiteRepoSuffix(raw: string | undefined): string {
  if (raw === undefined || raw === '') return DEFAULT_SITE_REPO_SUFFIX;
  return raw.startsWith('-') ? raw : `-${raw}`;
}

/** Server + build-time (publish API). */
export function getSiteRepoSuffix(): string {
  return normalizeSiteRepoSuffix(process.env.SITE_REPO_SUFFIX);
}

/** Browser preview in publish panel — set NEXT_PUBLIC_SITE_REPO_SUFFIX to match server. */
export function getPublicSiteRepoSuffix(): string {
  return normalizeSiteRepoSuffix(
    process.env.NEXT_PUBLIC_SITE_REPO_SUFFIX ?? process.env.SITE_REPO_SUFFIX
  );
}

export function slugifyRepoName(input: string, maxLen = MAX_REPO_NAME_LEN): string {
  let s = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
  if (s.length > maxLen) {
    s = s.slice(0, maxLen).replace(/-+$/, '');
  }
  return s;
}

export function companyNameSlug(company: { name: string; slug: string }): string {
  const fromName = slugifyRepoName(company.name.trim());
  if (fromName) return fromName;
  const fromSlug = slugifyRepoName(company.slug.trim());
  return fromSlug || 'store';
}

function withSiteRepoSuffix(slugPart: string, suffix: string): string {
  const maxBase = Math.max(1, MAX_REPO_NAME_LEN - suffix.length);
  const trimmed =
    slugPart.length > maxBase ? slugPart.slice(0, maxBase).replace(/-+$/, '') : slugPart;
  return `${trimmed}${suffix}`;
}

export function baseRepoNameFromCompany(
  company: { name: string; slug: string },
  suffix = getSiteRepoSuffix()
): string {
  return withSiteRepoSuffix(companyNameSlug(company), suffix);
}

export function legacySiteSlugRepoName(companySlug: string): string {
  return `site-${slugifyRepoName(companySlug)}`;
}

/** Pre–`-website` repos (company slug only, no site- prefix). */
export function legacyBareRepoNameFromCompany(company: { name: string; slug: string }): string {
  return companyNameSlug(company);
}

/** Collision suffix: `everloom-website-2`, `everloom-website-3`, … */
export function repoNameWithSuffix(base: string, suffixIndex: number): string {
  if (suffixIndex <= 1) return base;
  const suffix = `-${suffixIndex}`;
  const trimmed =
    base.length + suffix.length > MAX_REPO_NAME_LEN
      ? base.slice(0, MAX_REPO_NAME_LEN - suffix.length).replace(/-+$/, '')
      : base;
  return `${trimmed}${suffix}`;
}

export function previewRepoNameForCompany(company: { name: string; slug: string }): string {
  return baseRepoNameFromCompany(company, getPublicSiteRepoSuffix());
}

export function parseRepoNameFromFullName(full?: string): string | null {
  if (!full) return null;
  const idx = full.lastIndexOf('/');
  return idx >= 0 ? full.slice(idx + 1) : full;
}