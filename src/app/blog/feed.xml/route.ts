import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';

export async function GET() {
  const config = await loadSiteConfigFromDisk();
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  if (!config) return new Response('Not configured', { status: 404 });

  const items: { title: string; slug: string; excerpt?: string; publishedAt?: string }[] = [];
  // Articles are loaded on blog pages via API; RSS uses published slugs when available
  const channel = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>${escapeXml(config.name)} Blog</title>
<link>${base}/blog</link>
<description>${escapeXml(config.description)}</description>
${items
  .map(
    (post) => `<item>
<title>${escapeXml(post.title)}</title>
<link>${base}/blog/${post.slug}</link>
<guid>${base}/blog/${post.slug}</guid>
<description>${escapeXml(post.excerpt || '')}</description>
</item>`
  )
  .join('\n')}
</channel>
</rss>`;

  return new Response(channel, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      case '"':
        return '&quot;';
      default:
        return c;
    }
  });
}