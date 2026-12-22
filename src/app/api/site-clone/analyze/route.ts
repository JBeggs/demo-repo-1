/**
 * POST /api/site-clone/analyze
 *
 * SSRF-safe multi-page analyzer. Validates each URL, fetches pages once (capped),
 * and returns a structured site blueprint for clone review and launch.
 *
 * Rules:
 * - Single fetch per URL — NO retries or fallbacks.
 * - Returns clear error messages (plain or debug-detailed per SHOW_DEBUG_ERRORS).
 * - No authentication required (the blueprint is structural/public info only).
 */

import { NextResponse } from 'next/server';

/** Allow multi-page crawl (up to 8 pages) within Vercel serverless limits. */
export const maxDuration = 60;
import {
  analyzeSiteUrl,
  SiteCloneValidationError,
  SiteCloneFetchError,
} from '@/lib/server/site-clone-analyzer';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { url?: unknown };
  const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';

  if (!rawUrl) {
    return NextResponse.json({ error: 'url is required' }, { status: 400 });
  }

  try {
    const result = await analyzeSiteUrl(rawUrl);
    return NextResponse.json({ blueprint: result.blueprint });
  } catch (err) {
    if (err instanceof SiteCloneValidationError) {
      return NextResponse.json({ error: err.message, code: 'invalid_url' }, { status: 400 });
    }
    if (err instanceof SiteCloneFetchError) {
      const userMessage = showDebugErrorsEnabled()
        ? err.message
        : `Could not fetch the site. Check the URL and try again.`;
      return NextResponse.json({ error: userMessage, code: 'fetch_failed' }, { status: 422 });
    }
    const msg =
      showDebugErrorsEnabled() && err instanceof Error
        ? err.message
        : 'Site analysis failed. Try again.';
    return NextResponse.json({ error: msg, code: 'analysis_failed' }, { status: 502 });
  }
}
