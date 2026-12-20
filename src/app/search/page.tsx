import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { NewsSearchClient } from './news-search-client';

export default async function NewsSearchPage() {
  const config = await loadSiteConfigFromDisk();
  if (!config || config.siteMode !== 'news') notFound();

  return (
    <StorefrontChildPage activeNav="search" mainClassName="mx-auto max-w-2xl px-4 py-10">
      <NewsSearchClient />
    </StorefrontChildPage>
  );
}