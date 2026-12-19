export const dynamic = 'force-dynamic';

import { notFound } from 'next/navigation';
import { generateStorefrontStaticPageMetadata } from '@/lib/seo/generate-storefront-page-metadata';

export async function generateMetadata() {
  return generateStorefrontStaticPageMetadata('about', '/about');
}
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { aboutPageEnabled } from '@/lib/storefront/storefront-site';
import { StorefrontPage } from '@/components/storefront/with-storefront';

export default async function AboutPage() {
  const config = await loadSiteConfigFromDisk();
  if (!config || !aboutPageEnabled(config)) notFound();
  return <StorefrontPage view="about" />;
}