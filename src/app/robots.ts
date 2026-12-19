import type { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { absoluteUrl, siteHasGlobalNoIndex } from '@/lib/seo/page-seo';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const config = await loadSiteConfigFromDisk();
  if (config && siteHasGlobalNoIndex(config)) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}