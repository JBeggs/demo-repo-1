/**
 * SSRF-safe multi-page site analyzer.
 *
 * Validates each target URL, performs a single fetch per URL with a timeout,
 * and extracts a structural/visual blueprint plus per-page content from HTML.
 *
 * Rules:
 * - http: and https: protocols only.
 * - Blocks localhost, loopback, link-local, all RFC1918/IPv6 private ranges,
 *   AWS/GCP metadata IPs (169.254.x.x, fd00::, etc.).
 * - Single fetch per URL — NO automatic retries or fallbacks.
 * - Returns clear, real error messages on failure.
 */

import dns from 'node:dns/promises';

const FETCH_TIMEOUT_MS = 15_000;
const SUBPAGE_FETCH_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 1_024 * 512; // 512 KB
export const MAX_CRAWL_PAGES = 8;
const MAX_IMAGES_PER_PAGE = 5;
const MAX_BODY_TEXT_CHARS = 4_000;
const USER_AGENT = 'SiteBuilder-Analyzer/1.0 (clone-preview)';

// ---------------------------------------------------------------------------
// SSRF URL validation
// ---------------------------------------------------------------------------

/** IPv4 private/reserved ranges. */
const PRIVATE_IPV4 = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^0\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^198\.51\.100\./,
  /^203\.0\.113\./,
  /^192\.0\.2\./,
  /^192\.88\.99\./,
  /^255\.255\.255\.255$/,
  /^240\./,
];

function isPrivateIpv4(ip: string): boolean {
  return PRIVATE_IPV4.some((re) => re.test(ip));
}

function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase().replace(/^\[|\]$/g, '');
  if (lower === '::1') return true;
  if (lower.startsWith('::ffff:')) {
    const v4 = lower.slice('::ffff:'.length);
    return isPrivateIpv4(v4);
  }
  if (lower.startsWith('fe80:')) return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
  if (lower === '::' || lower === '0:0:0:0:0:0:0:0' || lower === '0:0:0:0:0:0:0:1') return true;
  return false;
}

export class SiteCloneValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SiteCloneValidationError';
  }
}

export class SiteCloneFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SiteCloneFetchError';
  }
}

/** Validates URL shape and resolves the hostname IP to block SSRF. */
export async function validateCloneUrl(raw: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    throw new SiteCloneValidationError(`Invalid URL: ${raw}`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new SiteCloneValidationError('URL must use http or https');
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');

  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    if (isPrivateIpv4(hostname)) {
      throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
    }
  } else if (hostname.includes(':')) {
    if (isPrivateIpv6(hostname)) {
      throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
    }
  } else {
    if (hostname === 'localhost') {
      throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
    }
    let address: string;
    try {
      const result = await dns.lookup(hostname, { family: 4 });
      address = result.address;
    } catch {
      try {
        const result = await dns.lookup(hostname, { family: 6 });
        address = result.address;
      } catch {
        throw new SiteCloneFetchError(`Could not resolve hostname: ${hostname}`);
      }
    }

    if (/^\d+\.\d+\.\d+\.\d+$/.test(address)) {
      if (isPrivateIpv4(address)) {
        throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
      }
    } else if (isPrivateIpv6(address)) {
      throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
    }
  }

  return parsed;
}

// ---------------------------------------------------------------------------
// Blueprint types
// ---------------------------------------------------------------------------

export type SiteBlueprintHeading = { level: 1 | 2 | 3; text: string };

export type SiteBlueprintImage = { src: string; alt: string };

export type SiteBlueprintPage = {
  url: string;
  path: string;
  title: string;
  metaDescription: string;
  headings: SiteBlueprintHeading[];
  bodyText: string;
  images: SiteBlueprintImage[];
};

export type SiteContactInfo = {
  emails: string[];
  phones: string[];
  socialLinks: string[];
};

export type SiteCrawlError = {
  url: string;
  message: string;
};

export type SiteBlueprint = {
  /** Root URL that was analyzed. */
  url: string;
  title: string;
  metaDescription: string;
  navItems: string[];
  headings: SiteBlueprintHeading[];
  colorHints: string[];
  fontFamilies: string[];
  layoutHints: string[];
  pages: SiteBlueprintPage[];
  contactInfo: SiteContactInfo;
  crawlErrors: SiteCrawlError[];
};

// ---------------------------------------------------------------------------
// HTML helpers
// ---------------------------------------------------------------------------

/** Decodes common HTML entities. */
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  rsquo: '\u2019',
  lsquo: '\u2018',
  rdquo: '\u201D',
  ldquo: '\u201C',
  hellip: '…',
};

export function decodeEntities(text: string): string {
  return text
    .replace(/&([a-z]+);/gi, (full, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? full)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/** Strips HTML tags, decodes entities, and normalises whitespace. */
export function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

/** Extracts up to `max` captures of a regex across a string. */
function allMatches(re: RegExp, str: string, group = 1, max = 50): string[] {
  const results: string[] = [];
  let m: RegExpExecArray | null;
  const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
  while ((m = r.exec(str)) !== null && results.length < max) {
    const val = m[group]?.trim();
    if (val) results.push(val);
  }
  return results;
}

function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

/** Removes script/style/noscript/svg blocks from HTML. */
export function stripNonContentBlocks(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ');
}

/** Normalised pathname key for deduplication (trailing slash stripped except root). */
export function normalizedPagePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

const NON_HTML_PATH_RE =
  /\.(pdf|jpe?g|png|gif|webp|svg|ico|zip|rar|7z|tar|gz|mp4|webm|mp3|wav|css|js|json|xml|woff2?|ttf|eot)(\?|#|$)/i;

/** Returns true when the path clearly targets a non-HTML asset. */
export function isNonHtmlAssetPath(pathname: string): boolean {
  return NON_HTML_PATH_RE.test(pathname);
}

/** Whether an href should be skipped when discovering crawl targets. */
export function shouldSkipCrawlHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed || trimmed === '#' || trimmed.startsWith('#')) return true;
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('mailto:') || lower.startsWith('tel:') || lower.startsWith('javascript:')) {
    return true;
  }
  return false;
}

/** True when `candidate` is same-origin with `origin` (scheme + host). */
export function isSameOriginUrl(candidate: URL, origin: string): boolean {
  try {
    const base = new URL(origin);
    return candidate.protocol === base.protocol && candidate.host === base.host;
  } catch {
    return false;
  }
}

/**
 * Resolves an href against the page URL; returns null when the link should not be crawled.
 */
export function resolveInternalCrawlUrl(
  href: string,
  pageUrl: string,
  siteOrigin: string
): URL | null {
  if (shouldSkipCrawlHref(href)) return null;
  let resolved: URL;
  try {
    resolved = new URL(href, pageUrl);
  } catch {
    return null;
  }
  if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
  if (!isSameOriginUrl(resolved, siteOrigin)) return null;
  if (isNonHtmlAssetPath(resolved.pathname)) return null;
  resolved.hash = '';
  return resolved;
}

function extractHrefAttributes(fragment: string): string[] {
  return allMatches(/<a\b[^>]*\shref=["']([^"']+)["']/gi, fragment, 1, 80);
}

/**
 * Discovers same-origin HTML page URLs from nav, header, footer, and optional sitemap XML.
 */
export function discoverInternalPageUrls(
  html: string,
  pageUrl: string,
  siteOrigin: string,
  sitemapXml?: string
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  function addHref(href: string) {
    const resolved = resolveInternalCrawlUrl(href, pageUrl, siteOrigin);
    if (!resolved) return;
    const key = normalizedPagePath(resolved.pathname);
    if (seen.has(key)) return;
    seen.add(key);
    ordered.push(resolved.toString());
  }

  const navRegions = allMatches(/<nav\b[^>]*>([\s\S]*?)<\/nav>/gi, html, 1, 8);
  for (const nav of navRegions) {
    for (const href of extractHrefAttributes(nav)) addHref(href);
  }

  const headerRegions = allMatches(/<header\b[^>]*>([\s\S]*?)<\/header>/gi, html, 1, 4);
  for (const header of headerRegions) {
    for (const href of extractHrefAttributes(header)) addHref(href);
  }

  const footerRegions = allMatches(/<footer\b[^>]*>([\s\S]*?)<\/footer>/gi, html, 1, 4);
  for (const footer of footerRegions) {
    for (const href of extractHrefAttributes(footer)) addHref(href);
  }

  if (sitemapXml) {
    const locs = allMatches(/<loc>\s*([^<\s]+)\s*<\/loc>/gi, sitemapXml, 1, 40);
    for (const loc of locs) addHref(loc);
  }

  return ordered;
}

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_RE =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g;

const SOCIAL_HOSTS = [
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'twitter.com',
  'x.com',
  'youtube.com',
  'tiktok.com',
  'pinterest.com',
];

function extractSocialLinksFromHtml(html: string, pageUrl: string): string[] {
  const links: string[] = [];
  const hrefs = allMatches(/<a\b[^>]*\shref=["']([^"']+)["']/gi, html, 1, 120);
  for (const href of hrefs) {
    let resolved: URL;
    try {
      resolved = new URL(href, pageUrl);
    } catch {
      continue;
    }
    const host = resolved.hostname.replace(/^www\./, '');
    if (SOCIAL_HOSTS.some((s) => host === s || host.endsWith(`.${s}`))) {
      links.push(resolved.toString());
    }
  }
  return unique(links);
}

/** Extracts public contact details from page HTML. */
export function extractContactInfoFromHtml(html: string, pageUrl: string): SiteContactInfo {
  const text = stripTags(stripNonContentBlocks(html));
  const emails = unique((text.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase())).slice(0, 10);
  const phones = unique((text.match(PHONE_RE) ?? []).map((p) => p.trim())).slice(0, 10);
  const socialLinks = extractSocialLinksFromHtml(html, pageUrl).slice(0, 15);
  return { emails, phones, socialLinks };
}

/** Merges contact info from multiple pages (deduped, capped). */
export function mergeContactInfo(parts: SiteContactInfo[]): SiteContactInfo {
  return {
    emails: unique(parts.flatMap((p) => p.emails)).slice(0, 15),
    phones: unique(parts.flatMap((p) => p.phones)).slice(0, 15),
    socialLinks: unique(parts.flatMap((p) => p.socialLinks)).slice(0, 20),
  };
}

function pickMainContentHtml(html: string): string {
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (mainMatch) return mainMatch[1];
  const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  if (articleMatch) return articleMatch[1];
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  return bodyMatch ? bodyMatch[1] : html;
}

/** Readable body copy with non-content tags removed. */
export function extractBodyTextFromHtml(html: string, maxChars = MAX_BODY_TEXT_CHARS): string {
  const main = pickMainContentHtml(html);
  const cleaned = stripNonContentBlocks(main);
  const text = stripTags(cleaned);
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars).trim()}…`;
}

function extractImagesFromHtml(html: string, pageUrl: string): SiteBlueprintImage[] {
  const images: SiteBlueprintImage[] = [];
  const imgRe = /<img\b([^>]*?)>/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRe.exec(html)) !== null && images.length < MAX_IMAGES_PER_PAGE) {
    const attrs = m[1];
    const srcMatch = attrs.match(/\ssrc=["']([^"']+)["']/i);
    if (!srcMatch) continue;
    let src = srcMatch[1].trim();
    if (!src || src.startsWith('data:')) continue;
    try {
      src = new URL(src, pageUrl).toString();
    } catch {
      continue;
    }
    const altMatch = attrs.match(/\salt=["']([^"']*)["']/i);
    const alt = altMatch ? decodeEntities(altMatch[1].trim()) : '';
    images.push({ src, alt });
  }
  return images;
}

function extractHeadingsFromHtml(html: string): SiteBlueprintHeading[] {
  const headings: SiteBlueprintHeading[] = [];
  const headingRe = /<(h[123])\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let hm: RegExpExecArray | null;
  while ((hm = headingRe.exec(html)) !== null && headings.length < 20) {
    const level = parseInt(hm[1].slice(1), 10) as 1 | 2 | 3;
    const text = stripTags(hm[2]);
    if (text) headings.push({ level, text });
  }
  return headings;
}

function extractTitleAndMeta(html: string): { title: string; metaDescription: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';

  const metaDescMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*?)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*?)["'][^>]+name=["']description["']/i);
  const metaDescription = metaDescMatch ? metaDescMatch[1].trim() : '';
  return { title, metaDescription };
}

function extractVisualHints(html: string): {
  colorHints: string[];
  fontFamilies: string[];
  layoutHints: string[];
} {
  const themeColorMatch =
    html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']*?)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*?)["'][^>]+name=["']theme-color["']/i);

  const colorHints: string[] = [];
  if (themeColorMatch) colorHints.push(themeColorMatch[1].trim());

  colorHints.push(
    ...allMatches(
      /--([\w-]*(color|colour|bg|background|primary|secondary|accent|brand)[\w-]*):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsl[a]?\([^)]+\))/gi,
      html,
      3,
      15
    )
  );
  colorHints.push(...allMatches(/color:\s*(#[0-9a-fA-F]{3,8})/gi, html, 1, 15));
  colorHints.push(...allMatches(/background-color:\s*(#[0-9a-fA-F]{3,8})/gi, html, 1, 10));

  const fontFamilies = unique(
    allMatches(/font-family:\s*['"]?([^;,'"]+?)['"]?[;,]/gi, html, 1, 15).map((f) =>
      f.replace(/['"]/g, '').trim()
    )
  ).filter((f) => f.length < 80 && !f.startsWith('--'));

  const layoutHints: string[] = [];
  if (/<header[^>]*>/i.test(html)) layoutHints.push('has header');
  if (/<footer[^>]*>/i.test(html)) layoutHints.push('has footer');
  if (/<nav[^>]*>/i.test(html)) layoutHints.push('has navigation');
  if (/<section[^>]*>/i.test(html)) layoutHints.push('uses sections');
  if (/<article[^>]*>/i.test(html)) layoutHints.push('uses articles');
  if (/<aside[^>]*>/i.test(html)) layoutHints.push('has sidebar/aside');
  if (/<main[^>]*>/i.test(html)) layoutHints.push('has main landmark');
  if (/display:\s*grid/i.test(html)) layoutHints.push('uses CSS grid');
  if (/display:\s*flex/i.test(html)) layoutHints.push('uses flexbox');
  if (/<section[^>]*hero/i.test(html) || /class=["'][^"']*hero/i.test(html)) {
    layoutHints.push('hero section detected');
  }

  return {
    colorHints: unique(colorHints).slice(0, 10),
    fontFamilies: unique(fontFamilies).slice(0, 8),
    layoutHints,
  };
}

function extractNavItems(html: string): string[] {
  const navRegions = allMatches(/<nav[^>]*>([\s\S]*?)<\/nav>/gi, html, 1, 5);
  const navItems: string[] = [];
  for (const nav of navRegions) {
    const links = allMatches(/<a[^>]*>([\s\S]*?)<\/a>/gi, nav, 1, 20);
    for (const link of links) {
      const text = stripTags(link);
      if (text && text.length < 60) navItems.push(text);
    }
  }
  return unique(navItems).slice(0, 15);
}

/** Per-page content slice used in multi-page crawls. */
export function extractPageFromHtml(html: string, pageUrl: string): SiteBlueprintPage {
  const { title, metaDescription } = extractTitleAndMeta(html);
  const parsed = new URL(pageUrl);
  return {
    url: pageUrl,
    path: normalizedPagePath(parsed.pathname),
    title,
    metaDescription,
    headings: extractHeadingsFromHtml(html),
    bodyText: extractBodyTextFromHtml(html),
    images: extractImagesFromHtml(html, pageUrl),
  };
}

export function extractBlueprintFromHtml(html: string, pageUrl: string): SiteBlueprint {
  const page = extractPageFromHtml(html, pageUrl);
  const visual = extractVisualHints(html);
  const contactInfo = extractContactInfoFromHtml(html, pageUrl);
  return {
    url: pageUrl,
    title: page.title,
    metaDescription: page.metaDescription,
    navItems: extractNavItems(html),
    headings: page.headings,
    colorHints: visual.colorHints,
    fontFamilies: visual.fontFamilies,
    layoutHints: visual.layoutHints,
    pages: [page],
    contactInfo,
    crawlErrors: [],
  };
}

// ---------------------------------------------------------------------------
// Fetch helpers (single attempt, no retry)
// ---------------------------------------------------------------------------

type FetchHtmlSuccess = { ok: true; html: string; fullLength: number };
type FetchHtmlFailure = { ok: false; message: string };

async function fetchHtmlOnce(pageUrl: string, timeoutMs: number): Promise<FetchHtmlSuccess | FetchHtmlFailure> {
  let res: Response;
  try {
    res = await fetch(pageUrl, {
      headers: {
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'User-Agent': USER_AGENT,
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('timed out') || msg.includes('abort') || msg.includes('timeout')) {
      return { ok: false, message: `Fetch timed out after ${timeoutMs / 1000}s: ${pageUrl}` };
    }
    return { ok: false, message: `Could not fetch URL: ${msg}` };
  }

  if (!res.ok) {
    return { ok: false, message: `Server returned ${res.status} for ${pageUrl}` };
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('html')) {
    return {
      ok: false,
      message: `URL does not return HTML (content-type: ${contentType || 'unknown'})`,
    };
  }

  const buffer = await res.arrayBuffer();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const full = decoder.decode(buffer);
  const html = full.length > MAX_HTML_BYTES ? full.slice(0, MAX_HTML_BYTES) : full;
  return { ok: true, html, fullLength: full.length };
}

async function tryFetchSitemap(siteOrigin: string): Promise<string | undefined> {
  const sitemapUrl = `${siteOrigin.replace(/\/$/, '')}/sitemap.xml`;
  try {
    await validateCloneUrl(sitemapUrl);
  } catch {
    return undefined;
  }
  let res: Response;
  try {
    res = await fetch(sitemapUrl, {
      headers: { Accept: 'application/xml,text/xml,*/*', 'User-Agent': USER_AGENT },
      redirect: 'follow',
      signal: AbortSignal.timeout(SUBPAGE_FETCH_TIMEOUT_MS),
    });
  } catch {
    return undefined;
  }
  if (!res.ok) return undefined;
  const text = await res.text();
  return text.length > MAX_HTML_BYTES ? text.slice(0, MAX_HTML_BYTES) : text;
}

// ---------------------------------------------------------------------------
// Main analysis entry point
// ---------------------------------------------------------------------------

export type AnalyzeResult = {
  blueprint: SiteBlueprint;
  /** Truncated raw HTML length in characters (for diagnostics). */
  htmlLength: number;
};

/**
 * Validates the URL (SSRF-safe), crawls up to {@link MAX_CRAWL_PAGES} same-origin pages,
 * and returns a structural/visual blueprint with per-page content.
 */
export async function analyzeSiteUrl(rawUrl: string): Promise<AnalyzeResult> {
  const parsed = await validateCloneUrl(rawUrl);
  const rootUrl = parsed.toString();
  const siteOrigin = parsed.origin;

  const rootFetch = await fetchHtmlOnce(rootUrl, FETCH_TIMEOUT_MS);
  if (!rootFetch.ok) {
    throw new SiteCloneFetchError(rootFetch.message);
  }

  const rootHtml = rootFetch.html;
  const blueprint = extractBlueprintFromHtml(rootHtml, rootUrl);
  const pages: SiteBlueprintPage[] = [...blueprint.pages];
  const crawlErrors: SiteCrawlError[] = [];
  const contactParts: SiteContactInfo[] = [blueprint.contactInfo];

  const rootPath = normalizedPagePath(parsed.pathname);
  const crawledPaths = new Set<string>([rootPath]);

  const sitemapXml = await tryFetchSitemap(siteOrigin);
  const discovered = discoverInternalPageUrls(rootHtml, rootUrl, siteOrigin, sitemapXml);

  const queue: string[] = [];
  for (const candidate of discovered) {
    try {
      const cParsed = new URL(candidate);
      const key = normalizedPagePath(cParsed.pathname);
      if (crawledPaths.has(key)) continue;
      crawledPaths.add(key);
      queue.push(candidate);
    } catch {
      // skip malformed URLs from discovery
    }
  }

  while (queue.length > 0 && pages.length < MAX_CRAWL_PAGES) {
    const nextUrl = queue.shift()!;
    let validated: URL;
    try {
      validated = await validateCloneUrl(nextUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      crawlErrors.push({ url: nextUrl, message });
      continue;
    }
    const pageUrl = validated.toString();

    const subFetch = await fetchHtmlOnce(pageUrl, SUBPAGE_FETCH_TIMEOUT_MS);
    if (!subFetch.ok) {
      crawlErrors.push({ url: pageUrl, message: subFetch.message });
      continue;
    }

    const page = extractPageFromHtml(subFetch.html, pageUrl);
    pages.push(page);
    contactParts.push(extractContactInfoFromHtml(subFetch.html, pageUrl));
  }

  blueprint.pages = pages;
  blueprint.crawlErrors = crawlErrors;
  blueprint.contactInfo = mergeContactInfo(contactParts);

  return { blueprint, htmlLength: rootFetch.fullLength };
}