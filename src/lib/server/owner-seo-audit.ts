import type { SiteConfig } from '@/lib/site-config';
import { mergeSeoSettings } from '@/lib/site-config-commerce';
import { ownerSeoPagesForConfig, pageSeoEntry, type OwnerSeoPageId } from '@/lib/seo/page-seo';

export const SEO_TITLE_MAX = 60;
export const SEO_TITLE_MIN = 20;
export const SEO_DESC_MIN = 70;
export const SEO_DESC_MAX = 160;

const PAGE_NAMES: Record<string, string> = {
  home: 'Home',
  shop: 'Shop',
  about: 'About',
  contact: 'Contact',
  faq: 'FAQ',
  shipping: 'Shipping',
  returns: 'Returns',
  privacy: 'Privacy',
  terms: 'Terms',
  blog: 'Blog',
};

export type SeoFinding = {
  page: OwnerSeoPageId;
  field: 'title' | 'description' | 'image' | 'index';
  problem: 'missing' | 'too long' | 'too short' | 'duplicate' | 'hidden';
};

export type SeoPageAudit = {
  page: OwnerSeoPageId;
  title?: string;
  description?: string;
  findings: SeoFinding[];
};

function lengthProblem(
  text: string | undefined,
  min: number,
  max: number
): 'missing' | 'too long' | 'too short' | null {
  if (!text) return 'missing';
  if (text.length > max) return 'too long';
  if (text.length < min) return 'too short';
  return null;
}

/**
 * Checks the owner's saved SEO text page by page: missing (the site then uses an automatic default), too long or
 * too short for a search result, the same title on two pages, a page hidden from search, and no share image.
 */
export function auditSeo(config: SiteConfig): SeoPageAudit[] {
  const global = mergeSeoSettings(config.seo);
  const pages = ownerSeoPagesForConfig(config).filter((p) => p !== 'defaults');
  const audits: SeoPageAudit[] = pages.map((page) => {
    const entry = pageSeoEntry(config, page);
    const title = entry?.title?.trim() || (page === 'home' ? global.siteTitle?.trim() : undefined) || undefined;
    const description =
      entry?.metaDescription?.trim() || (page === 'home' ? global.metaDescription?.trim() : undefined) || undefined;
    const findings: SeoFinding[] = [];
    const t = lengthProblem(title, SEO_TITLE_MIN, SEO_TITLE_MAX);
    if (t) findings.push({ page, field: 'title', problem: t });
    const d = lengthProblem(description, SEO_DESC_MIN, SEO_DESC_MAX);
    if (d) findings.push({ page, field: 'description', problem: d });
    if (entry?.noIndex || (page === 'home' && global.noIndex)) {
      findings.push({ page, field: 'index', problem: 'hidden' });
    }
    if (page === 'home') {
      const image =
        entry?.ogImageUrl?.trim() ||
        global.ogImageUrl?.trim() ||
        config.heroImageUrl?.trim() ||
        config.logoUrl?.trim();
      if (!image) findings.push({ page, field: 'image', problem: 'missing' });
    }
    return { page, title, description, findings };
  });
  const seen = new Map<string, SeoPageAudit>();
  for (const a of audits) {
    if (!a.title) continue;
    const key = a.title.toLowerCase();
    const first = seen.get(key);
    if (first) {
      first.findings.push({ page: first.page, field: 'title', problem: 'duplicate' });
      a.findings.push({ page: a.page, field: 'title', problem: 'duplicate' });
    } else {
      seen.set(key, a);
    }
  }
  return audits;
}

function describeFinding(f: SeoFinding): string {
  if (f.field === 'index') return 'hidden from search (noindex is on)';
  if (f.field === 'image') return 'no share image (no OG image, hero or logo)';
  const what = f.field === 'title' ? 'title' : 'description';
  if (f.problem === 'missing') return `${what} not set (the site uses an automatic default)`;
  if (f.problem === 'duplicate') return `${what} is the same as another page`;
  const [min, max] = f.field === 'title' ? [SEO_TITLE_MIN, SEO_TITLE_MAX] : [SEO_DESC_MIN, SEO_DESC_MAX];
  return `${what} is ${f.problem} (limit ${f.problem === 'too long' ? max : min})`;
}

/** The audit as plain lines for the AI prompt: one line per page, with the saved text and its length. */
export function seoAuditText(config: SiteConfig): string {
  return auditSeo(config)
    .map((a) => {
      const saved = [
        `title ${a.title ? `"${a.title}" (${a.title.length})` : 'none'}`,
        `description ${a.description ? `"${a.description}" (${a.description.length})` : 'none'}`,
      ].join('; ');
      const problems = a.findings.length ? a.findings.map(describeFinding).join('; ') : 'no problems';
      return `- ${PAGE_NAMES[a.page] ?? a.page} page: ${saved}. Problems: ${problems}.`;
    })
    .join('\n');
}
