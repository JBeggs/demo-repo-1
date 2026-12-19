import type { MetadataRoute } from 'next';
import {
  SitemapBuildError,
  buildSitemapEntries,
  sitemapFailurePlainBody,
} from '@/lib/server/sitemap-entries';

/** Do not prerender at build — backend may be unreachable on Vercel build workers. */
export const dynamic = 'force-dynamic';
export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sitemapXml(entries: MetadataRoute.Sitemap): string {
  let content = '<?xml version="1.0" encoding="UTF-8"?>\n';
  content += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const item of entries) {
    content += '<url>\n';
    content += `<loc>${escapeXml(item.url)}</loc>\n`;
    if (item.lastModified) {
      const serialized =
        item.lastModified instanceof Date ? item.lastModified.toISOString() : item.lastModified;
      content += `<lastmod>${serialized}</lastmod>\n`;
    }
    content += '</url>\n';
  }
  content += '</urlset>\n';
  return content;
}

/** 503 with the real error text when config, products, or article list fails. */
export async function GET() {
  let entries: MetadataRoute.Sitemap;
  try {
    entries = await buildSitemapEntries();
  } catch (err) {
    if (err instanceof SitemapBuildError) {
      return new Response(sitemapFailurePlainBody(err), {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    throw err;
  }
  return new Response(sitemapXml(entries), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}