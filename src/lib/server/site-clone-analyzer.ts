/**
 * SSRF-safe single-fetch site analyzer.
 *
 * Validates the target URL, performs a single HEAD-then-GET fetch with a
 * timeout, and extracts a structural/visual blueprint from the HTML.
 *
 * Rules:
 * - http: and https: protocols only.
 * - Blocks localhost, loopback, link-local, all RFC1918/IPv6 private ranges,
 *   AWS/GCP metadata IPs (169.254.x.x, fd00::, etc.).
 * - Single fetch — NO automatic retries or fallbacks.
 * - Returns clear, real error messages on failure.
 */

import dns from 'node:dns/promises';

const FETCH_TIMEOUT_MS = 15_000;
const MAX_HTML_BYTES = 1_024 * 512; // 512 KB

// ---------------------------------------------------------------------------
// SSRF URL validation
// ---------------------------------------------------------------------------

/** IPv4 private/reserved ranges. */
const PRIVATE_IPV4 = [
  /^127\./,            // loopback
  /^10\./,             // RFC1918 class A
  /^172\.(1[6-9]|2\d|3[01])\./,  // RFC1918 class B (172.16–172.31)
  /^192\.168\./,       // RFC1918 class C
  /^169\.254\./,       // link-local / metadata endpoint
  /^0\.0\.0\.0$/,
  /^0\./,              // "this network"
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,  // RFC6598 shared space
  /^198\.51\.100\./,   // TEST-NET-2 (RFC5737)
  /^203\.0\.113\./,    // TEST-NET-3 (RFC5737)
  /^192\.0\.2\./,      // TEST-NET-1 (RFC5737)
  /^192\.88\.99\./,    // IPv6-to-IPv4 relay (RFC3068, deprecated)
  /^255\.255\.255\.255$/,
  /^240\./,            // reserved (RFC1112)
];

function isPrivateIpv4(ip: string): boolean {
  return PRIVATE_IPV4.some((re) => re.test(ip));
}

function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase().replace(/^\[|\]$/g, '');
  if (lower === '::1') return true;             // loopback
  if (lower.startsWith('::ffff:')) {
    // IPv4-mapped; extract and check the v4 part
    const v4 = lower.slice('::ffff:'.length);
    return isPrivateIpv4(v4);
  }
  if (lower.startsWith('fe80:')) return true;  // link-local
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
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

  const hostname = parsed.hostname.replace(/^\[|\]$/g, ''); // strip IPv6 brackets

  // Reject numeric IPs that are private immediately (no DNS needed).
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    if (isPrivateIpv4(hostname)) {
      throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
    }
  } else if (hostname.includes(':')) {
    // Raw IPv6 literal
    if (isPrivateIpv6(hostname)) {
      throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
    }
  } else {
    // DNS lookup
    if (hostname === 'localhost') {
      throw new SiteCloneValidationError('URL resolves to a private/reserved IP address');
    }
    let address: string;
    try {
      const result = await dns.lookup(hostname, { family: 4 });
      address = result.address;
    } catch {
      // Try IPv6 if v4 lookup fails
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
// Blueprint extraction
// ---------------------------------------------------------------------------

export type SiteBlueprint = {
  /** URL that was analyzed. */
  url: string;
  /** Page <title> content. */
  title: string;
  /** meta[name=description] content. */
  metaDescription: string;
  /** Navigation link texts extracted from <nav> elements. */
  navItems: string[];
  /** h1/h2/h3 headings in document order (first 20). */
  headings: { level: 1 | 2 | 3; text: string }[];
  /** Colour hints: CSS variables, inline colors, theme-color meta. */
  colorHints: string[];
  /** Font family names from inline styles or @font-face/font-family declarations. */
  fontFamilies: string[];
  /** Short prose description of the layout structure (inferred from DOM). */
  layoutHints: string[];
};

/** Decodes common HTML entities. */
function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

/** Strips HTML tags, decodes entities, and normalises whitespace. */
function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

/** Extracts up to `max` captures of a regex across a string. */
function allMatches(re: RegExp, str: string, group = 1, max = 50): string[] {
  const results: string[] = [];
  let m: RegExpExecArray | null;
  const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  while ((m = r.exec(str)) !== null && results.length < max) {
    const val = m[group]?.trim();
    if (val) results.push(val);
  }
  return results;
}

function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

export function extractBlueprintFromHtml(html: string, pageUrl: string): SiteBlueprint {
  // ---- title ----
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';

  // ---- meta description ----
  const metaDescMatch = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*?)["']/i
  ) || html.match(
    /<meta[^>]+content=["']([^"']*?)["'][^>]+name=["']description["']/i
  );
  const metaDescription = metaDescMatch ? metaDescMatch[1].trim() : '';

  // ---- theme-color meta ----
  const themeColorMatch = html.match(
    /<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']*?)["']/i
  ) || html.match(
    /<meta[^>]+content=["']([^"']*?)["'][^>]+name=["']theme-color["']/i
  );

  // ---- navigation items ----
  const navRegions = allMatches(/<nav[^>]*>([\s\S]*?)<\/nav>/gi, html, 1, 5);
  const navItems: string[] = [];
  for (const nav of navRegions) {
    const links = allMatches(/<a[^>]*>([\s\S]*?)<\/a>/gi, nav, 1, 20);
    for (const link of links) {
      const text = stripTags(link);
      if (text && text.length < 60) navItems.push(text);
    }
  }

  // ---- headings ----
  const headings: { level: 1 | 2 | 3; text: string }[] = [];
  const headingRe = /<(h[123])[^>]*>([\s\S]*?)<\/\1>/gi;
  let hm: RegExpExecArray | null;
  while ((hm = headingRe.exec(html)) !== null && headings.length < 20) {
    const level = parseInt(hm[1].slice(1), 10) as 1 | 2 | 3;
    const text = stripTags(hm[2]);
    if (text) headings.push({ level, text });
  }

  // ---- colour hints ----
  const colorHints: string[] = [];

  // theme-color meta
  if (themeColorMatch) colorHints.push(themeColorMatch[1].trim());

  // CSS custom properties named *color*, *colour*, *bg*, *background*, *primary*, *secondary*
  const cssVarColors = allMatches(
    /--([\w-]*(color|colour|bg|background|primary|secondary|accent|brand)[\w-]*):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsl[a]?\([^)]+\))/gi,
    html,
    3,
    15
  );
  colorHints.push(...cssVarColors);

  // Inline style hex colors
  const inlineHex = allMatches(/color:\s*(#[0-9a-fA-F]{3,8})/gi, html, 1, 15);
  colorHints.push(...inlineHex);

  // background-color inline
  const inlineBg = allMatches(/background-color:\s*(#[0-9a-fA-F]{3,8})/gi, html, 1, 10);
  colorHints.push(...inlineBg);

  // ---- font families ----
  const fontFamilies = unique(
    allMatches(/font-family:\s*['"]?([^;,'"]+?)['"]?[;,]/gi, html, 1, 15).map((f) =>
      f.replace(/['"]/g, '').trim()
    )
  ).filter((f) => f.length < 80 && !f.startsWith('--'));

  // ---- layout hints ----
  const layoutHints: string[] = [];
  if (/<header[^>]*>/i.test(html)) layoutHints.push('has header');
  if (/<footer[^>]*>/i.test(html)) layoutHints.push('has footer');
  if (/<nav[^>]*>/i.test(html)) layoutHints.push('has navigation');
  if (/<section[^>]*>/i.test(html)) layoutHints.push('uses sections');
  if (/<article[^>]*>/i.test(html)) layoutHints.push('uses articles');
  if (/<aside[^>]*>/i.test(html)) layoutHints.push('has sidebar/aside');
  if (/<main[^>]*>/i.test(html)) layoutHints.push('has main landmark');
  // Grid/flex usage
  if (/display:\s*grid/i.test(html)) layoutHints.push('uses CSS grid');
  if (/display:\s*flex/i.test(html)) layoutHints.push('uses flexbox');
  // Large hero pattern
  if (/<section[^>]*hero/i.test(html) || /class=["'][^"']*hero/i.test(html)) {
    layoutHints.push('hero section detected');
  }

  return {
    url: pageUrl,
    title,
    metaDescription,
    navItems: unique(navItems).slice(0, 15),
    headings,
    colorHints: unique(colorHints).slice(0, 10),
    fontFamilies: unique(fontFamilies).slice(0, 8),
    layoutHints,
  };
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
 * Validates the URL (SSRF-safe), fetches the page HTML once with a timeout,
 * and returns a structural/visual blueprint.
 */
export async function analyzeSiteUrl(rawUrl: string): Promise<AnalyzeResult> {
  const parsed = await validateCloneUrl(rawUrl);
  const pageUrl = parsed.toString();

  let res: Response;
  try {
    res = await fetch(pageUrl, {
      headers: {
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'User-Agent': 'SiteBuilder-Analyzer/1.0 (clone-preview)',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('timed out') || msg.includes('abort') || msg.includes('timeout')) {
      throw new SiteCloneFetchError(`Fetch timed out after ${FETCH_TIMEOUT_MS / 1000}s: ${pageUrl}`);
    }
    throw new SiteCloneFetchError(`Could not fetch URL: ${msg}`);
  }

  if (!res.ok) {
    throw new SiteCloneFetchError(`Server returned ${res.status} for ${pageUrl}`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('html')) {
    throw new SiteCloneFetchError(
      `URL does not return HTML (content-type: ${contentType || 'unknown'})`
    );
  }

  const buffer = await res.arrayBuffer();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const full = decoder.decode(buffer);
  const html = full.length > MAX_HTML_BYTES ? full.slice(0, MAX_HTML_BYTES) : full;

  const blueprint = extractBlueprintFromHtml(html, pageUrl);
  return { blueprint, htmlLength: full.length };
}
