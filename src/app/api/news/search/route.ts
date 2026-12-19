import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';

export async function GET(request: Request) {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') {
    return NextResponse.json({ results: [] });
  }
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').toLowerCase().trim();
  if (q.length < 2) return NextResponse.json({ results: [] });
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  if (!loaded.ok) {
    return NextResponse.json(
      {
        results: [],
        error: loaded.message,
        showDebugErrors: showDebugErrorsEnabled(),
        debugError: loaded.debugDetail ? { message: loaded.debugDetail } : undefined,
      },
      { status: 503 }
    );
  }
  const articles = loaded.articles;
  const results = articles
    .filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.excerpt || '').toLowerCase().includes(q) ||
        (a.tags || []).some((t) => t.toLowerCase().includes(q))
    )
    .slice(0, 20)
    .map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt }));
  return NextResponse.json({ results });
}