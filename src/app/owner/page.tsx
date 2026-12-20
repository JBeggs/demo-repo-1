import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OwnerPageClient } from './owner-page-client';

export default async function OwnerPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; mockOwner?: string; tab?: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  const sp = await searchParams;
  const demo = sp.demo === 'owner-editor';
  const mockOwner = sp.mockOwner === '1';
  return (
    <OwnerPageClient
      config={config}
      language={config?.preferredLanguage || 'en'}
      demoEditor={demo}
      mockOwner={mockOwner}
      initialTab={sp.tab}
    />
  );
}