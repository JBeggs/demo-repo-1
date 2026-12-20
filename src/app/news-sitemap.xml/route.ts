import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { showDebugErrorsEnabled } from '@/lib/server/show-debug-errors';

export async function GET() {
  const config = await loadSiteConfigFromDisk();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  if (!config || config.siteMode !== 'news') {
    return new Response('Not a news site', { status: 404 });
  }
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  if (!loaded.ok) {
    const body = showDebugErrorsEnabled() && loaded.debugDetail && loaded.debugDetail !== loaded.message
      ? `${loaded.message}\n${loaded.debugDetail}`
      : loaded.message;
    return new Response(body, {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const articles = loaded.articles;
  const urls = articles
    .map(
      (a) => `
  <url>
    <loc>${siteUrl}/articles/${a.slug}</loc>
    <news:news>
      <news:publication>
        <news:name>${config.name}</news:name>
        <news:language>${config.preferredLanguage || 'en'}</news:language>
      </news:publication>
      <news:publication_date>${a.published_at || ''}</news:publication_date>
      <news:title>${a.title}</news:title>
    </news:news>
  </url>`
    )
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
  ${urls}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}